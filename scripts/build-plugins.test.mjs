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
  assert.match(codex.get('skills/mhk-rules-add/SKILL.md'), /^---\nname: mhk-rules-add\n/);
  assert.match(codex.get('skills/mhk-rules-add/agents/openai.yaml'), /allow_implicit_invocation: false/);
  assert.match(codex.get('skills/mhk-migrate/SKILL.md'), /^---\nname: mhk-migrate\n/);
  assert.match(codex.get('skills/mhk-migrate/agents/openai.yaml'), /allow_implicit_invocation: false/);

  // Commands run only when typed; the host enforces it, not the command body.
  for (const command of ['rules', 'rules-add', 'memory', 'doctor', 'migrate']) {
    const frontmatter = claude.get(`commands/${command}.md`).match(/^---\n([\s\S]*?)\n---\n/)[1];
    assert.match(frontmatter, /^disable-model-invocation: true$/m);
  }
  assert.match(claude.get('commands/doctor.md').match(/^---\n([\s\S]*?)\n---\n/)[1], /^disallowed-tools: Write, Edit, NotebookEdit$/m);
  assert.match(codex.get('skills/mhk-doctor/SKILL.md'), /^---\nname: mhk-doctor\n/);
  assert.match(codex.get('skills/mhk-doctor/agents/openai.yaml'), /allow_implicit_invocation: false/);

  const addWorkflow = await readFile(path.join(repositoryRoot, 'core/rules/add-workflow.md.tmpl'), 'utf8');
  const rulesReminder = await readFile(path.join(repositoryRoot, 'core/rules/reminder.md.tmpl'), 'utf8');
  const doctorWorkflow = await readFile(path.join(repositoryRoot, 'core/doctor/workflow.md.tmpl'), 'utf8');
  const rootBlocks = await readFile(path.join(repositoryRoot, 'core/shared/root-blocks.md.tmpl'), 'utf8');
  const memoryStore = await readFile(path.join(repositoryRoot, 'core/memory/store.md.tmpl'), 'utf8');
  const versionFile = await readFile(path.join(repositoryRoot, 'core/shared/version-file.md.tmpl'), 'utf8');
  const versionCheck = await readFile(path.join(repositoryRoot, 'core/shared/version-check.md.tmpl'), 'utf8');
  const migrateWorkflow = await readFile(path.join(repositoryRoot, 'core/migrate/workflow.md.tmpl'), 'utf8');
  const { version } = JSON.parse(await readFile(path.join(repositoryRoot, 'package.json'), 'utf8'));
  const migration_notes = await migrationTable(repositoryRoot, version);
  for (const [platform, files, entry, doctor, writers, migrate] of [
    ['claude', claude, 'commands/rules-add.md', 'commands/doctor.md', ['commands/rules.md', 'commands/memory.md'], 'commands/migrate.md'],
    ['codex', codex, 'skills/mhk-rules-add/SKILL.md', 'skills/mhk-doctor/SKILL.md', ['skills/mhk-rules/SKILL.md', 'skills/mhk-memory/SKILL.md'], 'skills/mhk-migrate/SKILL.md'],
  ]) {
    const discovery = await readFile(path.join(repositoryRoot, `adapters/${platform}/fragments/rule-discovery.md`), 'utf8');
    const variables = {
      root_file: platform === 'claude' ? 'CLAUDE.md' : 'AGENTS.md',
      rules_dir: platform === 'claude' ? '.claude/rules' : '.mhk/rules',
      rules_command: platform === 'claude' ? '`/mhk:rules`' : '`$mhk-rules`',
      rules_add_command: platform === 'claude' ? '`/mhk:rules-add`' : '`$mhk-rules-add`',
      memory_command: platform === 'claude' ? '`/mhk:memory`' : '`$mhk-memory`',
      migrate_command: platform === 'claude' ? '`/mhk:migrate`' : '`$mhk-migrate`',
      platform_key: platform,
      version,
      migration_notes,
    };
    const shared = { root_blocks: rootBlocks, version_file: versionFile, version_check: versionCheck, memory_store: memoryStore };
    const expected = renderTemplate(addWorkflow, variables, { ...shared, rule_discovery: discovery, rules_reminder: rulesReminder });
    assert.ok(files.get(entry).includes(expected.trimEnd()));
    // Both doctors check against the same ownership contract, version file and store format the writers use.
    const checks = renderTemplate(doctorWorkflow, variables, shared);
    assert.ok(files.get(doctor).includes(checks.trimEnd()));
    // Every writer runs the same version check; migrate is the one workflow that moves the entry.
    for (const writer of writers) {
      assert.ok(files.get(writer).includes(renderTemplate(versionCheck, variables, {}).trimEnd()), `${platform}/${writer}`);
    }
    assert.ok(files.get(migrate).includes(renderTemplate(migrateWorkflow, variables, shared).trimEnd()));
    assert.doesNotMatch(files.get(migrate), /repo-cartographer|testing-scout/);
  }

  // The platform question is the only source choice; the old explicit modes are gone.
  assert.match(claude.get('commands/rules.md'), /^argument-hint: "\[path\]"$/m);
  assert.match(claude.get('commands/rules.md'), /\*\*Import and verify Codex rules \(recommended\)\*\*/);
  assert.match(codex.get('skills/mhk-rules/SKILL.md'), /\*\*Import and verify existing Claude rules \(recommended\)\*\*/);
  for (const files of [claude, codex]) {
    for (const [filename, content] of files) {
      assert.doesNotMatch(content, /mhk:rules migrate|mhk-rules migrate|Explicit `(?:migrate|fresh)`|explicitly requested `migrate`/, filename);
    }
  }
  // Only the migrate notes still describe how to convert older markers.
  for (const filename of ['commands/rules.md', 'commands/rules-add.md', 'templates/RULES_TEMPLATE.md']) {
    assert.doesNotMatch(claude.get(filename), /upgrad(?:e|ing) (?:its |their )?markers|Legacy markers/, filename);
  }
  assert.equal(claude.get('migrations/rules/0.3.0.md').includes('CLAUDE.md'), true);
  assert.equal(codex.get('skills/mhk-migrate/references/migrations/rules/0.3.0.md').includes('AGENTS.md'), true);
  assert.match(migration_notes, /\| rules \| 0\.3\.0, 0\.3\.2 \|\n\| memory \| none \|/);
  // The rules block's one fixed section reaches both root templates, rules-add and the 0.3.2 note.
  for (const [files, names, command] of [
    [claude, ['templates/CLAUDE_TEMPLATE.md', 'commands/rules-add.md', 'migrations/rules/0.3.2.md'], '`/mhk:rules-add`'],
    [codex, ['skills/mhk-rules/assets/AGENTS_TEMPLATE.md', 'skills/mhk-rules-add/SKILL.md', 'skills/mhk-migrate/references/migrations/rules/0.3.2.md'], '`$mhk-rules-add`'],
  ]) {
    for (const name of names) assert.ok(files.get(name).includes(`## Keeping rules current\n- When the user corrects`) && files.get(name).includes(command), name);
  }
  // 0.3.2's new discovery is offered, never required, so upgrading costs only a migrate.
  assert.match(claude.get('migrations/rules/0.3.2.md'), /## New discovery\nKind: rerun\nRerun: optional\n/);

  // Each layer owns its own root block; the rules templates carry no memory pointer.
  for (const [files, rootTemplate, memoryBlock, memoryTemplate] of [
    [claude, 'templates/CLAUDE_TEMPLATE.md', 'templates/MEMORY_BLOCK.md', 'templates/MEMORY_TEMPLATE.md'],
    [codex, 'skills/mhk-rules/assets/AGENTS_TEMPLATE.md', 'skills/mhk-memory/assets/MEMORY_BLOCK.md', 'skills/mhk-memory/assets/MEMORY_TEMPLATE.md'],
  ]) {
    assert.match(files.get(rootTemplate), /<!-- mhk:rules:begin -->[\s\S]*<!-- mhk:rules:end -->/);
    assert.doesNotMatch(files.get(rootTemplate), /mhk:managed|\.mhk\/memory/);
    assert.match(files.get(memoryBlock), /<!-- mhk:memory:begin -->[\s\S]*\.mhk\/memory\/MEMORY\.md[\s\S]*<!-- mhk:memory:end -->/);
    // Both platforms regenerate the same shared index, so its header must match exactly.
    assert.ok(files.get(memoryTemplate).includes('# Team memory\n\nFacts about this repository, one file each beside this index. Read the ones relevant to the task.\n'));
  }
  assert.match(claude.get('templates/MEMORY_BLOCK.md'), /@\.mhk\/memory\/MEMORY\.md /);
  assert.doesNotMatch(codex.get('skills/mhk-memory/assets/MEMORY_BLOCK.md'), /@\.mhk/);
  assert.match(codex.get('skills/mhk-memory/SKILL.md'), /^---\nname: mhk-memory\n/);
  assert.match(codex.get('skills/mhk-memory/agents/openai.yaml'), /allow_implicit_invocation: false/);
  assert.match(claude.get('commands/rules.md'), /<!-- mhk:memory:begin -->[^\n]*`\/mhk:memory`/);
  assert.match(codex.get('skills/mhk-rules/SKILL.md'), /<!-- mhk:memory:begin -->[^\n]*`\$mhk-memory`/);

  const claudeRules = claude.get('templates/RULES_TEMPLATE.md');
  const codexRules = codex.get('skills/mhk-rules/assets/RULES_TEMPLATE.md');
  assert.match(claudeRules, /\.claude\/rules\//);
  assert.match(claudeRules, /one-line signpost/);
  assert.doesNotMatch(claudeRules, /Codex|AGENTS\.md|\.mhk\/rules/);
  assert.match(codexRules, /\.mhk\/rules\//);
  assert.match(codexRules, /not loaded automatically/);
  assert.doesNotMatch(codexRules, /Claude|CLAUDE\.md|\.claude\/rules/);
  assert.match(codexRules, /<!-- mhk:generated -->/);

  const core = await readFile(path.join(repositoryRoot, 'core/rules/cartographer.md'), 'utf8');
  assert.doesNotMatch(core, /Claude|Codex|root pointer|root instruction|<rules-dir>|Term map/);
  assert.match(core, /applies_to/);
  assert.match(core, /task:/);
  assert.match(core, /summary:/);
  assert.ok(claude.get('agents/repo-cartographer.md').includes(core.trimEnd()));
  assert.ok(codex.get('skills/mhk-rules/references/repo-cartographer.md').includes(core.trimEnd()));
  for (const name of ['backend', 'frontend', 'mobile']) {
    assert.equal(claude.get(`playbooks/rules/${name}.md`), codex.get(`skills/mhk-rules/references/playbooks/${name}.md`));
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
    ['codex', 'skills/mhk-rules-add/SKILL.md'],
    ['codex', 'skills/mhk-rules-add/agents/openai.yaml'],
    ['codex', 'skills/mhk-doctor/SKILL.md'],
    ['claude', 'references/codex-import.md'],
    ['claude', 'commands/migrate.md'],
    ['codex', 'skills/mhk-migrate/SKILL.md'],
    ['claude', 'commands/rules-add.md'],
    ['claude', 'commands/doctor.md'],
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
  await mkdir(path.join(root, 'core/testing/playbooks'), { recursive: true });
  await writeFile(path.join(root, 'core/testing/playbooks/backend.md'), '# Testing backend\n');
  await assert.rejects(assemblePlugins(root), /core\/testing\/playbooks has no playbook destination/);

  await rm(path.join(root, 'core/testing'), { recursive: true });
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
  await mkdir(path.join(root, 'core/memory/migrations'), { recursive: true });
  await writeFile(path.join(root, 'core/memory/migrations/0.3.0.md'), '# Memory\n\n## Item\nKind: edit\n');
  await assert.rejects(assemblePlugins(root), /core\/memory\/migrations has no migration destination/);
});
