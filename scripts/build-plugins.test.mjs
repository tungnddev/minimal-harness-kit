import assert from 'node:assert/strict';
import { cp, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { assemblePlugins, buildPlugins, compareVersions, migrationTable, renderTemplate, validateMigrationNote, validatePackage } from './build-plugins.mjs';

const repositoryRoot = fileURLToPath(new URL('../', import.meta.url));

test('templates resolve scalar values and fragments without interpreting host syntax', () => {
  assert.equal(renderTemplate('${CLAUDE_PLUGIN_ROOT}/{{folder}}\n{{> behavior }}',
    { folder: 'rules', root_file: 'CLAUDE.md' },
    { behavior: 'Read {{root_file}}.' }), '${CLAUDE_PLUGIN_ROOT}/rules\nRead CLAUDE.md.');
});

test('invalid templates fail instead of shipping unresolved instructions', () => {
  assert.throws(() => renderTemplate('{{unknown}}', {}, {}), /Unknown variable/);
  assert.throws(() => renderTemplate('{{> missing }}', {}, {}), /Unknown fragment/);
  assert.throws(() => renderTemplate('{{#if codex}}', {}, {}), /unsupported template syntax/);
  assert.throws(() => renderTemplate('{{root_file}}', { root_file: '{{unknown}}' }, {}), /Unresolved/);
  assert.throws(() => renderTemplate('{{> first }}', {}, {
    first: '{{> second }}', second: '{{> first }}',
  }), /Circular fragment/);
});

test('packages retain host entry points and render only their own rule behavior', async () => {
  const packages = await assemblePlugins();
  const claude = packages.get('claude');
  const codex = packages.get('codex');
  assert.match(claude.get('agents/repo-cartographer.md'), /^---\nname: repo-cartographer\n/);
  assert.match(claude.get('agents/repo-cartographer.md'), /tools: Read, Grep, Glob\n---/);
  assert.match(claude.get('agents/repo-cartographer.md'), /\nomitClaudeMd: true\n[\s\S]*?\n---/);
  assert.match(codex.get('skills/mhk-rules/SKILL.md'), /^---\nname: mhk-rules\n/);
  assert.match(codex.get('skills/mhk-rules/agents/openai.yaml'), /allow_implicit_invocation: false/);
  for (const route of ['scan', 'update', 'add']) assert.ok(codex.has(`skills/mhk-rules/references/${route}.md`), route);
  assert.match(codex.get('skills/mhk-migrate/SKILL.md'), /^---\nname: mhk-migrate\n/);
  assert.match(codex.get('skills/mhk-migrate/agents/openai.yaml'), /allow_implicit_invocation: false/);

  // Commands run only when typed; the host enforces it, not the command body.
  assert.deepEqual([...claude.keys()].filter(name => name.startsWith('commands/')).sort(), ['commands/doctor.md', 'commands/migrate.md', 'commands/rules.md', 'commands/testing.md']);
  for (const command of ['rules', 'doctor', 'migrate', 'testing']) {
    const frontmatter = claude.get(`commands/${command}.md`).match(/^---\n([\s\S]*?)\n---\n/)[1];
    assert.match(frontmatter, /^disable-model-invocation: true$/m);
  }
  assert.match(claude.get('commands/doctor.md').match(/^---\n([\s\S]*?)\n---\n/)[1], /^disallowed-tools: Write, Edit, NotebookEdit$/m);
  assert.match(codex.get('skills/mhk-doctor/SKILL.md'), /^---\nname: mhk-doctor\n/);
  assert.match(codex.get('skills/mhk-doctor/agents/openai.yaml'), /allow_implicit_invocation: false/);
  assert.match(claude.get('agents/testing-scout.md'), /^---\nname: testing-scout\n[\s\S]*?\nomitClaudeMd: true\ntools: Read, Grep, Glob\n---/);
  assert.match(codex.get('skills/mhk-testing/SKILL.md'), /^---\nname: mhk-testing\n/);
  assert.match(codex.get('skills/mhk-testing/agents/openai.yaml'), /allow_implicit_invocation: false/);

  const read = source => readFile(path.join(repositoryRoot, source), 'utf8');
  const shared = {
    root_blocks: await read('core/shared/root-blocks.md.tmpl'),
    version_file: await read('core/shared/version-file.md.tmpl'),
    version_check: await read('core/shared/version-check.md.tmpl'),
    local_state: await read('core/shared/local-state.md.tmpl'),
    rules_reminder: await read('core/rules/reminder.md.tmpl'),
    rules_one_rule: await read('core/rules/one-rule.md.tmpl'),
    rules_decisions: await read('core/rules/decisions.md.tmpl'),
    rules_collect: await read('core/rules/collect.md.tmpl'),
  };
  const addWorkflow = await read('core/rules/add-workflow.md.tmpl');
  const updateWorkflow = await read('core/rules/update-workflow.md.tmpl');
  const doctorWorkflow = await read('core/doctor/workflow.md.tmpl');
  const migrateWorkflow = await read('core/migrate/workflow.md.tmpl');
  const testingWorkflow = await read('core/testing/workflow.md.tmpl');
  const { version } = JSON.parse(await read('package.json'));
  const migration_notes = await migrationTable(repositoryRoot, version);
  for (const [platform, files, router, scan, update, add, doctor, migrate, testing] of [
    ['claude', claude, 'commands/rules.md', 'references/rules-scan.md', 'references/rules-update.md', 'references/rules-add.md', 'commands/doctor.md', 'commands/migrate.md', 'commands/testing.md'],
    ['codex', codex, 'skills/mhk-rules/SKILL.md', 'skills/mhk-rules/references/scan.md', 'skills/mhk-rules/references/update.md', 'skills/mhk-rules/references/add.md', 'skills/mhk-doctor/SKILL.md', 'skills/mhk-migrate/SKILL.md', 'skills/mhk-testing/SKILL.md'],
  ]) {
    const fragments = { ...shared };
    for (const name of ['rule_discovery', 'permission_proposals', 'collect_sources']) {
      fragments[name] = await read(`adapters/${platform}/fragments/${name.replaceAll('_', '-')}.md`);
    }
    const variables = {
      root_file: platform === 'claude' ? 'CLAUDE.md' : 'AGENTS.md',
      rules_dir: platform === 'claude' ? '.claude/rules' : '.mhk/rules',
      rules_command: platform === 'claude' ? '`/mhk:rules`' : '`$mhk-rules`',
      rules_add_command: platform === 'claude' ? '`/mhk:rules add`' : '`$mhk-rules add`',
      rules_rescan_command: platform === 'claude' ? '`/mhk:rules rescan`' : '`$mhk-rules rescan`',
      migrate_command: platform === 'claude' ? '`/mhk:migrate`' : '`$mhk-migrate`',
      testing_command: platform === 'claude' ? '`/mhk:testing`' : '`$mhk-testing`',
      testing_dir: platform === 'claude' ? '.claude/skills' : '.agents/skills',
      platform_key: platform,
      version,
      migration_notes,
    };
    const render = source => renderTemplate(source, variables, fragments).trimEnd();
    // Each route reference carries only its own steps.
    assert.ok(files.get(add).includes(render(addWorkflow)), `${platform}/${add}`);
    assert.ok(files.get(update).includes(render(updateWorkflow)), `${platform}/${update}`);
    for (const name of [update, add]) assert.ok(files.get(name).includes(render(shared.rules_one_rule)), `${platform}/${name}`);
    for (const name of [scan, update]) assert.ok(files.get(name).includes(render(shared.rules_collect)), `${platform}/${name}`);
    for (const name of [router, scan]) assert.ok(!files.get(name).includes('### One rule in'), `${platform}/${name}`);
    assert.ok(!files.get(add).includes('### Collect from conversations'), `${platform}/${add}`);
    // A hard constraint gets its native restriction on every route that writes rules, once each, and the router stays lean.
    const proposals = fragments.permission_proposals.trimEnd();
    for (const name of [scan, update, add]) assert.equal(files.get(name).split(proposals).length - 1, 1, `${platform}/${name}`);
    assert.ok(!files.get(router).includes(proposals));
    // The router holds the shared contract, so the version check lives there and not in the route references; the testing entry point is the other writer.
    for (const writer of [router, testing]) assert.ok(files.get(writer).includes(renderTemplate(shared.version_check, variables, {}).trimEnd()), `${platform}/${writer}`);
    assert.ok(files.get(router).includes(render(shared.local_state)), `${platform}/${router}`);
    assert.match(files.get(router), /Rescan runs only on the word or a confirmed question\./);
    for (const name of [scan, update, add]) assert.ok(!files.get(name).includes('Check the version file before any scan or draft'), `${platform}/${name}`);
    assert.match(files.get(update), /never more than one check of every rule against the current code/);
    // Both doctors check against the same ownership contract, version file and run state the router uses.
    assert.ok(files.get(doctor).includes(render(doctorWorkflow)));
    assert.ok(files.get(migrate).includes(render(migrateWorkflow)));
    assert.doesNotMatch(files.get(migrate), /repo-cartographer|testing-scout/);

    // Decision records are one fragment: once in each route reference that collects or adds, nowhere else.
    const decisions = render(shared.rules_decisions);
    for (const [filename, content] of files) {
      const expected = [scan, update, add].includes(filename) ? 1 : 0;
      assert.equal(content.split(decisions).length - 1, expected, `${platform}/${filename}`);
      assert.equal(content.split('(why: ').length - 1, expected, `${platform}/${filename}`);
    }
    // Both testing entry points run one workflow; only the discovery step differs.
    const testingScan = await read(`adapters/${platform}/fragments/testing-scan.md`);
    assert.ok(files.get(testing).includes(renderTemplate(testingWorkflow, variables, { ...fragments, testing_scan: testingScan }).trimEnd()), `${platform}/${testing}`);
  }

  // The hint names the default; the platform question is the only source choice.
  assert.match(claude.get('commands/rules.md'), /^argument-hint: "\[update \(default\) \| add <rule> \| rescan\]"$/m);
  assert.match(codex.get('skills/mhk-rules/SKILL.md'), /^description: .*\(the default, or `update`\)/m);
  assert.match(claude.get('references/rules-scan.md'), /\*\*Import and verify Codex rules \(recommended\)\*\*/);
  assert.match(codex.get('skills/mhk-rules/references/scan.md'), /\*\*Import and verify existing Claude rules \(recommended\)\*\*/);
  for (const files of [claude, codex]) {
    for (const [filename, content] of files) {
      assert.doesNotMatch(content, /mhk:rules migrate|mhk-rules migrate|Explicit `(?:migrate|fresh)`|explicitly requested `migrate`/, filename);
      // The retired commands are never named.
      assert.doesNotMatch(content, /\/mhk:rules-add|\$mhk-rules-add|\/mhk:memory\b|\$mhk-memory|mhk-memory\//, filename);
    }
  }
  // Only the migrate notes still describe how to convert older markers.
  for (const filename of ['commands/rules.md', 'references/rules-add.md', 'templates/RULES_TEMPLATE.md']) {
    assert.doesNotMatch(claude.get(filename), /upgrad(?:e|ing) (?:its |their )?markers|Legacy markers/, filename);
  }
  assert.equal(claude.get('migrations/rules/0.3.0.md').includes('CLAUDE.md'), true);
  assert.equal(codex.get('skills/mhk-migrate/references/migrations/rules/0.3.0.md').includes('AGENTS.md'), true);
  assert.match(migration_notes, /\| rules \| 0\.3\.0, 0\.3\.2, 0\.4\.0 \|\n\| memory \| 0\.4\.0 \|\n\| testing \| 0\.5\.1, 0\.5\.2 \|/);
  // The rules block's one fixed section reaches both root templates, both add references and the 0.3.2 note.
  for (const [files, names, command] of [
    [claude, ['templates/CLAUDE_TEMPLATE.md', 'references/rules-add.md', 'migrations/rules/0.3.2.md'], '`/mhk:rules add`'],
    [codex, ['skills/mhk-rules/assets/AGENTS_TEMPLATE.md', 'skills/mhk-rules/references/add.md', 'skills/mhk-migrate/references/migrations/rules/0.3.2.md'], '`$mhk-rules add`'],
  ]) {
    for (const name of names) assert.ok(files.get(name).includes(`## Keeping rules current\n- When the user corrects`) && files.get(name).includes(command), name);
  }
  // 0.3.2's new discovery is offered, never required, and now names the rescan.
  assert.match(claude.get('migrations/rules/0.3.2.md'), /## New discovery\nKind: rerun\nRerun: optional\n[\s\S]*`\/mhk:rules rescan`/);
  // 0.4.0 finds the old add command by the text both platforms' old line shares.
  assert.match(claude.get('migrations/rules/0.4.0.md'), /## Add command in the reminder\nKind: edit\n[\s\S]*?`rules-add`[\s\S]*?`\/mhk:rules add`/);
  assert.match(codex.get('skills/mhk-migrate/references/migrations/rules/0.4.0.md'), /`\$mhk-rules add`/);

  // The memory layer is retired: it ships only the note that removes its block.
  for (const [files, rootTemplate, router, memoryNote] of [
    [claude, 'templates/CLAUDE_TEMPLATE.md', 'commands/rules.md', 'migrations/memory/0.4.0.md'],
    [codex, 'skills/mhk-rules/assets/AGENTS_TEMPLATE.md', 'skills/mhk-rules/SKILL.md', 'skills/mhk-migrate/references/migrations/memory/0.4.0.md'],
  ]) {
    assert.deepEqual([...files.keys()].filter(name => /MEMORY|mhk-memory|commands\/memory/.test(name)), []);
    assert.match(files.get(rootTemplate), /<!-- mhk:rules:begin -->[\s\S]*<!-- mhk:rules:end -->/);
    assert.doesNotMatch(files.get(rootTemplate), /mhk:managed|\.mhk\/memory/);
    assert.doesNotMatch(files.get(router), /\| Memory \| `<!--|[Tt]eam memory/);
    assert.match(files.get(memoryNote), /## Memory block retired\nKind: remove\n/);
  }

  const claudeRules = claude.get('templates/RULES_TEMPLATE.md');
  const codexRules = codex.get('skills/mhk-rules/assets/RULES_TEMPLATE.md');
  assert.match(claudeRules, /\.claude\/rules\//);
  assert.match(claudeRules, /one-line signpost/);
  assert.doesNotMatch(claudeRules, /Codex|AGENTS\.md|\.mhk\/rules/);
  assert.match(codexRules, /\.mhk\/rules\//);
  assert.match(codexRules, /not loaded automatically/);
  assert.doesNotMatch(codexRules, /Claude|CLAUDE\.md|\.claude\/rules/);
  assert.match(codexRules, /<!-- mhk:generated -->/);

  const fingerprint = await read('core/shared/fingerprint.md');
  const core = renderTemplate(await read('core/rules/cartographer.md.tmpl'), {}, { repo_fingerprint: fingerprint });
  assert.doesNotMatch(core, /Claude|Codex|root pointer|root instruction|<rules-dir>|Term map/);
  assert.match(core, /applies_to/);
  assert.match(core, /task:/);
  assert.match(core, /summary:/);
  assert.ok(claude.get('agents/repo-cartographer.md').includes(core.trimEnd()));
  assert.ok(codex.get('skills/mhk-rules/references/repo-cartographer.md').includes(core.trimEnd()));
  for (const name of ['backend', 'frontend', 'mobile']) {
    assert.equal(claude.get(`playbooks/rules/${name}.md`), codex.get(`skills/mhk-rules/references/playbooks/${name}.md`));
  }

  // Rules and testing discovery share one fingerprint step.
  const scout = renderTemplate(await read('core/testing/discovery.md.tmpl'), {}, { repo_fingerprint: fingerprint });
  assert.ok(core.includes(fingerprint.trimEnd()) && scout.includes(fingerprint.trimEnd()));
  assert.ok(claude.get('agents/testing-scout.md').includes(scout.trimEnd()));
  assert.ok(codex.get('skills/mhk-testing/references/discovery.md').includes(scout.trimEnd()));
  for (const name of ['backend', 'frontend', 'mobile']) {
    assert.equal(claude.get(`playbooks/testing/${name}.md`), codex.get(`skills/mhk-testing/references/playbooks/${name}.md`));
  }

  // The generated skill lives in each host's native skill folder and is owned only by its trailing marker.
  for (const [skill, data, directory] of [
    [claude.get('templates/TESTING_SKILL_TEMPLATE.md'), claude.get('templates/TESTING_DATA_TEMPLATE.md'), '.claude/skills'],
    [codex.get('skills/mhk-testing/assets/SKILL_TEMPLATE.md'), codex.get('skills/mhk-testing/assets/DATA_TEMPLATE.md'), '.agents/skills'],
  ]) {
    assert.ok(skill.includes(`\`${directory}/testing-<project>/SKILL.md\``));
    assert.match(skill, /\nname: testing-<project>\ndescription: Write, generate, update, run or plan tests[^\n]*Use whenever asked to test a feature, create test cases, or verify or test a change \(uncommitted diff, commit, branch, PR\) — "verify the diff" means run it against the app, not only read it\. Not for code review or docs-only changes\.\n/);
    assert.match(skill, /<!-- mhk:generated -->\n```\n$/);
    assert.match(data, /<!-- mhk:generated -->\n```\n$/);
    assert.doesNotMatch(skill + data, /\bmhk:testing|\$mhk-testing/);
  }
});

test('both plugin manifests carry the root package version', async () => {
  const packages = await assemblePlugins();
  const { version } = JSON.parse(await readFile(path.join(repositoryRoot, 'package.json'), 'utf8'));
  assert.match(version, /^\d+\.\d+\.\d+$/);
  assert.equal(JSON.parse(packages.get('claude').get('.claude-plugin/plugin.json')).version, version);
  assert.equal(JSON.parse(packages.get('codex').get('.codex-plugin/plugin.json')).version, version);
});

test('broken and escaping package references are rejected', async () => {
  const packages = await assemblePlugins();
  for (const [platform, filename] of [
    ['codex', 'skills/mhk-rules/references/scan.md'],
    ['codex', 'skills/mhk-rules/references/update.md'],
    ['codex', 'skills/mhk-rules/references/add.md'],
    ['codex', 'skills/mhk-doctor/SKILL.md'],
    ['claude', 'references/codex-import.md'],
    ['claude', 'commands/migrate.md'],
    ['codex', 'skills/mhk-migrate/SKILL.md'],
    ['claude', 'references/rules-scan.md'],
    ['claude', 'references/rules-update.md'],
    ['claude', 'references/rules-add.md'],
    ['claude', 'commands/doctor.md'],
    ['claude', 'commands/testing.md'],
    ['claude', 'agents/testing-scout.md'],
    ['codex', 'skills/mhk-testing/SKILL.md'],
    ['codex', 'skills/mhk-testing/references/discovery.md'],
  ]) {
    const incomplete = new Map(packages.get(platform));
    incomplete.delete(filename);
    assert.throws(() => validatePackage(platform, incomplete), /missing required file/);
  }
  const codex = new Map(packages.get('codex'));
  codex.delete('skills/mhk-rules/references/permissions.md');
  assert.throws(() => validatePackage('codex', codex), /missing or external package reference/);
  const claude = new Map(packages.get('claude'));
  claude.delete('templates/CLAUDE_TEMPLATE.md');
  assert.throws(() => validatePackage('claude', claude), /missing plugin-root reference/);
  const escaped = new Map(packages.get('codex'));
  escaped.set('skills/mhk-rules/SKILL.md', escaped.get('skills/mhk-rules/SKILL.md') + '\n[external](../../../core/rules/cartographer.md)\n');
  assert.throws(() => validatePackage('codex', escaped), /external package reference/);
});

test('fresh builds are repeatable; checks report drift without writing; invalid sources write nothing', async t => {
  const root = await mkdtemp(path.join(tmpdir(), 'mhk-build-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  for (const directory of ['core', 'adapters', 'package.json']) {
    await cp(path.join(repositoryRoot, directory), path.join(root, directory), { recursive: true });
  }
  assert.ok((await buildPlugins({ root })).length > 0);
  assert.deepEqual(await buildPlugins({ root }), []);
  assert.deepEqual(await buildPlugins({ root, check: true }), []);

  const destination = path.join(root, 'plugins/claude/playbooks/rules/backend.md');
  const original = await readFile(destination, 'utf8');
  await writeFile(destination, 'Manual edit\n');
  assert.deepEqual(await buildPlugins({ root, check: true }), ['plugins/claude/playbooks/rules/backend.md']);
  assert.equal(await readFile(destination, 'utf8'), 'Manual edit\n');
  await buildPlugins({ root });
  assert.equal(await readFile(destination, 'utf8'), original);

  const extra = path.join(root, 'plugins/codex/stale.md');
  await writeFile(extra, 'Do not silently delete this\n');
  await assert.rejects(buildPlugins({ root }), /unexpected package files/);
  assert.equal(await readFile(extra, 'utf8'), 'Do not silently delete this\n');
  await rm(extra);

  // Even a valid change in the first package must not be written if the second fails.
  const playbook = path.join(root, 'core/rules/playbooks/backend.md');
  await writeFile(playbook, '# Changed shared playbook\n');
  const skill = path.join(root, 'adapters/codex/package/skills/mhk-rules/SKILL.md.tmpl');
  await writeFile(skill, '{{> nonexistent }}\n');
  await assert.rejects(buildPlugins({ root }), /Unknown fragment/);
  assert.equal(await readFile(destination, 'utf8'), original);
});

test('every layer playbook folder needs a destination on each platform', async t => {
  const root = await mkdtemp(path.join(tmpdir(), 'mhk-build-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  for (const directory of ['core', 'adapters', 'package.json']) {
    await cp(path.join(repositoryRoot, directory), path.join(root, directory), { recursive: true });
  }
  await mkdir(path.join(root, 'core/review/playbooks'), { recursive: true });
  await writeFile(path.join(root, 'core/review/playbooks/backend.md'), '# Review backend\n');
  await assert.rejects(assemblePlugins(root), /core\/review\/playbooks has no playbook destination/);

  await rm(path.join(root, 'core/review'), { recursive: true });
  await rm(path.join(root, 'core/rules/playbooks'), { recursive: true });
  await assert.rejects(assemblePlugins(root), /playbook destination declared for missing core\/rules\/playbooks/);
});

test('migration notes need a version name, a known kind per item, and no newer version than the package', () => {
  assert.equal(compareVersions('0.10.0', '0.9.1') > 0, true);
  assert.equal(compareVersions('1.2.3', '1.2.3'), 0);
  const note = '# Rules\n\n## Item\nKind: edit\nFind: x\n';
  assert.equal(validateMigrationNote('rules', '0.3.0.md.tmpl', note, '0.3.0'), '0.3.0');
  assert.throws(() => validateMigrationNote('rules', 'next.md', note, '0.3.0'), /name must be/);
  assert.throws(() => validateMigrationNote('rules', '0.4.0.md', note, '0.3.0'), /newer than the package/);
  assert.throws(() => validateMigrationNote('rules', '0.3.0.md', note.replace('edit', 'rewrite'), '0.3.0'), /needs Kind/);
  assert.throws(() => validateMigrationNote('rules', '0.3.0.md', '# Rules\n', '0.3.0'), /no items/);
  assert.throws(() => validateMigrationNote('doctor', '0.3.0.md', note, '0.3.0'), /not a versioned layer/);
  // A rerun item must say whether users can skip the full scan it asks for.
  const rerun = '# Rules\n\n## Item\nKind: rerun\nFind: x\n';
  assert.throws(() => validateMigrationNote('rules', '0.3.0.md', rerun, '0.3.0'), /needs Rerun: optional \| required/);
  assert.throws(() => validateMigrationNote('rules', '0.3.0.md', rerun + 'Rerun: maybe\n', '0.3.0'), /needs Rerun/);
  assert.equal(validateMigrationNote('rules', '0.3.0.md', rerun + 'Rerun: optional\n', '0.3.0'), '0.3.0');
});

test('every layer migrations folder needs a destination on each platform', async t => {
  const root = await mkdtemp(path.join(tmpdir(), 'mhk-build-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  for (const directory of ['core', 'adapters', 'package.json']) {
    await cp(path.join(repositoryRoot, directory), path.join(root, directory), { recursive: true });
  }
  await mkdir(path.join(root, 'core/doctor/migrations'), { recursive: true });
  await writeFile(path.join(root, 'core/doctor/migrations/0.3.0.md'), '# Doctor\n\n## Item\nKind: edit\n');
  await assert.rejects(assemblePlugins(root), /core\/doctor\/migrations has no migration destination/);
});
