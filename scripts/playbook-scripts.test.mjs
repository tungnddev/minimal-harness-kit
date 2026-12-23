import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmod, mkdir, mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';

const repositoryRoot = fileURLToPath(new URL('../', import.meta.url));
const hasBash = spawnSync('bash', ['-c', 'exit 0']).status === 0;

// The first fenced block in `lang` in a playbook, with the list indent removed: the file a project receives.
async function playbookBlock(file, lang) {
  const text = await readFile(path.join(repositoryRoot, file), 'utf8');
  const match = text.match(new RegExp('^( *)```' + lang + '\\n([\\s\\S]*?)^\\1```', 'm'));
  assert.ok(match, `${file}: no ${lang} block`);
  return match[2].split('\n').map(line => line.slice(match[1].length)).join('\n');
}

// Stands in for Maestro 2.11: records its arguments; writes what Maestro writes into --test-output-dir
// (a checkpoint screenshot, a failing step's capture named after the step, and a commands.json holding
// a typed password); echoes the typed text, a script error and its Java stack trace; and fails, or exits
// with STUB_EXIT (a passing run whose skipped optional step still left a capture).
const maestroStub = `#!/usr/bin/env bash
printf '%s\\n' "$@" > "$STUB_ARGS"
out=
while [ $# -gt 0 ]; do
  if [ "$1" = --test-output-dir ]; then out=$2; shift; fi
  shift
done
flow="$out/2026-11-10_110527/smoke"
mkdir -p "$flow/takeScreenshot" "$flow/screenshots"
printf 'png' > "$flow/takeScreenshot/smoke_01-home.png"
printf 'failure' > "$flow/screenshots/step-007-inputText-secret123.png"
[ -n "\${STUB_SECOND_FAILURE-}" ] && printf 'second' > "$flow/screenshots/step-012-runScript.png"
printf '{"inputText":"secret123"}' > "$flow/commands.json"
echo 'Input text secret123'
echo 'Tap on "Login"'
echo 'maestro.js.JsEvaluationException: Error: Identity check failed: driver documents_ok'
printf '\\tat maestro.cli.runner.TestRunner.runSingle(TestRunner.kt:72)\\n'
printf '    at kotlinx.coroutines.DispatchedTask.run(DispatchedTask.kt:100)\\n'
exit "\${STUB_EXIT-3}"
`;

async function runScript(env = {}, values = 'e2e/.env.dev') {
  const work = await mkdtemp(path.join(tmpdir(), 'mhk-run-sh-'));
  const repo = path.join(work, 'repo');
  const bin = path.join(work, 'bin');
  await mkdir(path.join(repo, 'e2e', 'mobile'), { recursive: true });
  await mkdir(bin);
  await writeFile(path.join(repo, 'e2e', 'mobile', 'run.sh'), await playbookBlock('core/testing/playbooks/mobile.md', 'bash'));
  await writeFile(path.join(repo, 'e2e', '.env.example'), 'BASE_URL=\nDRIVER_PHONE=\nDRIVER_PASSWORD=\nDRIVER_NAME=\nUNSET_NAME=\n');
  // Quoted and unquoted values, one with spaces and a $ that the shell would expand; a comment line.
  await writeFile(path.join(repo, 'e2e', '.env.dev'), "# test values\nBASE_URL=http://localhost:5199\nDRIVER_PHONE=\"0900000000\"\nDRIVER_PASSWORD='secret123 &x'\nDRIVER_NAME=Auto Test $HOME\n");
  await writeFile(path.join(repo, 'e2e', '.env'), "BASE_URL=http://localhost:5100\n");
  await writeFile(path.join(bin, 'maestro'), maestroStub);
  await chmod(path.join(bin, 'maestro'), 0o755);
  const result = spawnSync('bash', ['e2e/mobile/run.sh', values, '.evidence/smoke_run', 'e2e/mobile/smoke.yaml'], {
    cwd: repo,
    encoding: 'utf8',
    env: { ...process.env, PATH: `${bin}${path.delimiter}${process.env.PATH}`, STUB_ARGS: path.join(work, 'args'), DEVICE: '', ...env },
  });
  const args = (await readFile(path.join(work, 'args'), 'utf8')).trimEnd().split('\n');
  // The folder run.sh made with mktemp, wherever the platform puts it (macOS ignores TMPDIR here).
  const outputFolder = path.dirname(args[args.indexOf('--test-output-dir') + 1]);
  return { work, repo, outputFolder, result, args };
}

test('mobile run.sh keeps typed values out of the console and the disk, and copies only screenshots', { skip: !hasBash && 'bash is not available' }, async () => {
  const { work, repo, outputFolder, result, args } = await runScript({ DEVICE: 'emulator-5554' });
  try {
    assert.ok(path.isAbsolute(outputFolder) && !outputFolder.startsWith(repo), 'Maestro\'s output goes outside the repository');
    assert.equal(result.status, 3, 'Maestro\'s exit status passes through');
    assert.match(result.stdout, /Tap on "Login"/);
    assert.doesNotMatch(result.stdout + result.stderr, /input text|secret123/i, 'typed text is dropped from the console');
    assert.match(result.stdout, /Identity check failed: driver documents_ok/, 'a failing script\'s message stays');
    assert.doesNotMatch(result.stdout, /^\s+at /m, 'Java stack-trace lines are dropped');
    const evidence = path.join(repo, '.evidence', 'smoke_run');
    assert.deepEqual((await readdir(evidence)).sort(), ['smoke_01-home.png', 'smoke_99-failure.png'], 'only screenshots are copied, the failing step\'s renamed');
    assert.equal(await readFile(path.join(evidence, 'smoke_99-failure.png'), 'utf8'), 'failure');
    assert.ok(!existsSync(outputFolder), 'the temporary output folder is deleted');

    assert.deepEqual(args.slice(0, 3), ['--device', 'emulator-5554', 'test']);
    const passed = args.flatMap((arg, i) => (args[i - 1] === '-e' ? [arg] : []));
    for (const value of ['BASE_URL=http://localhost:5199', 'DRIVER_PHONE=0900000000', 'DRIVER_PASSWORD=secret123 &x', 'DRIVER_NAME=Auto Test $HOME', 'UNSET_NAME=']) {
      assert.ok(passed.includes(value), `every name in .env.example is passed: ${value.split('=')[0]}`);
    }
    assert.ok(passed.some(arg => /^RUN=[1-9]\d{7}$/.test(arg)), 'RUN is 8 digits with no leading zero');
    assert.ok(args.includes('--test-output-dir') && args.includes('--debug-output'));
  } finally {
    await rm(work, { recursive: true, force: true });
    await rm(outputFolder, { recursive: true, force: true });
  }
});

test('mobile run.sh reads the values file it is given, passes no device when DEVICE is unset, and numbers a second failure capture', { skip: !hasBash && 'bash is not available' }, async () => {
  const { work, repo, outputFolder, args } = await runScript({ STUB_SECOND_FAILURE: '1' }, 'e2e/.env');
  try {
    assert.equal(args[0], 'test');
    assert.ok(args.includes('BASE_URL=http://localhost:5100'), 'a repository serving its own backend passes <tests>/.env');
    assert.ok(!args.includes('--device'));
    assert.deepEqual((await readdir(path.join(repo, '.evidence', 'smoke_run'))).sort(), ['smoke_01-home.png', 'smoke_99-failure-2.png', 'smoke_99-failure.png']);
  } finally {
    await rm(work, { recursive: true, force: true });
    await rm(outputFolder, { recursive: true, force: true });
  }
});

test('mobile run.sh keeps no failure capture when the run passes', { skip: !hasBash && 'bash is not available' }, async () => {
  const { work, repo, outputFolder, result } = await runScript({ STUB_EXIT: '0' });
  try {
    assert.equal(result.status, 0);
    assert.deepEqual(await readdir(path.join(repo, '.evidence', 'smoke_run')), ['smoke_01-home.png'], 'a skipped optional step leaves no failure screenshot');
  } finally {
    await rm(work, { recursive: true, force: true });
    await rm(outputFolder, { recursive: true, force: true });
  }
});

test('mobile run.sh runs with no values file when given -', { skip: !hasBash && 'bash is not available' }, async () => {
  const { work, outputFolder, result, args } = await runScript({}, '-');
  try {
    assert.equal(result.status, 3, 'Maestro runs, and its exit status passes through');
    assert.ok(args.includes('BASE_URL='), 'names in .env.example are passed empty');
  } finally {
    await rm(work, { recursive: true, force: true });
    await rm(outputFolder, { recursive: true, force: true });
  }
});
