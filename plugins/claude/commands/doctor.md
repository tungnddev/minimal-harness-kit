---
description: Fast, read-only health check of this repo's mhk rules and testing skill — what is set up, what is broken or stale, and which command fixes it. Writes nothing.
argument-hint: "[path]"
disable-model-invocation: true
disallowed-tools: Write, Edit, NotebookEdit
---

<!-- Generated from adapters/claude/package/commands/doctor.md.tmpl; edit core/ or adapters/ and run npm run build:plugins. -->

`/mhk:doctor` gives a fast, **read-only** overview of the mhk layers in one repository: the path in `$ARGUMENTS`, or the current repository when none is given. It diagnoses and routes; every fix belongs to another command that the user runs deliberately. Never invoke `repo-cartographer`: the deep scan belongs to `/mhk:rules`.

## Ground rules

- **Read-only.** Create, edit, move, delete, format, or stage nothing, in the repository or anywhere else. Run no build, test, install, or code-generation command and no discovery scan. Use `git` only for read-only queries such as `git ls-files`, `git status --porcelain`, `git check-ignore`, `git log`, and `git rev-list --count`.
- **Fast.** Batch the work: list the mhk files and search them for markers in a few calls; read `CLAUDE.md`, the owned topics, `.mhk/version.json`, and the testing skill once each. Check every pointer by existence (a listing or glob), never by opening its target.
- **Surface health, not verification.** Doctor checks that mhk's files are well-formed and consistent, are shared through Git, and still name paths, globs, and scripts that exist. It never judges whether a rule or a skill line is still *true*: `/mhk:rules` and a `/mhk:testing` rerun re-verify content against the code. A clean report is not verification.
- **Owned content only.** Text outside mhk blocks and unmarked files in `.claude/rules/` are human-authored: count them, never flag them.

## Report

Print only the report, in this shape (illustrative values):

```markdown
**mhk doctor** · `services/api` · CLAUDE.md · mhk 0.5.2

**Version** · `/mhk:migrate`
- ! rules migration 0.4.0 pending — `/mhk:rules` stops until it runs

**Rules** · `/mhk:rules`
- ✓ rules block — 14 instructions · 4 topics · 3 exemplars
- ✗ `.claude/rules/payments.md` is routed from CLAUDE.md but missing
- ! `.claude/rules/api.md` — `paths:` glob `src/api/**` matches no files

**Testing** · `/mhk:testing`
- ✓ `.claude/skills/testing-shop/` — 2 kinds (API, web) · data.md · 7 value names, `.env` in sync

**Sharing**
- ! `.claude/rules/api.md` is untracked, so teammates won't receive it → commit it
- · rules last changed 3 months ago, 212 commits since

**1 error · 3 warnings** → run `/mhk:migrate`, then `/mhk:rules`, then commit the untracked file
```

- Marks: `✓` healthy · `!` warning: works today but is drifting, at risk, or waiting on a migration · `✗` error: guidance will not load, points at nothing, or blocks the next workflow · `·` information: a neutral fact or an optional layer that is not set up. A layer that is not set up is never a warning or an error.
- Sections in this order: Version, Rules, Testing, Sharing, then the other platform when present. A healthy section is a single `✓` line with its overview counts; otherwise give the overview line, then one line per finding.
- On a `!` or `✗` line whose fix is not the section's command (a commit, a human merge), name the fix after `→`. Collapse repeated findings of one kind into one line with up to three examples and "and N more".
- End with one line: the error and warning counts, then the commands to run in order, errors first. A pending migration comes first, because the other writing commands stop until it runs. With no `!` or `✗`, end with **Everything looks current.**, plus any optional next step suggested by a `·` line.
- Report counts and paths only: never file bodies and never matched sensitive text. Propose no diffs or rewritten content, and do not offer to run a fix; the user runs the next command deliberately.

## Checks

### Version
- This platform has no mhk files → skip the section, or give one `·` line if it still has an entry.
- `.mhk/version.json` isn't valid JSON, or this platform's entry isn't a version → `✗`: every writing workflow stops on it until it is fixed by hand.
- mhk files but no entry → `!` they predate version tracking; every writing workflow stops until `/mhk:migrate` runs.
- Entry newer than 0.5.2 → `!` a newer mhk wrote these files → update mhk.
- A pending note for a layer that has files → `!` name the layer and the note versions; that layer's writing workflows stop until `/mhk:migrate` runs. Older markers are part of this finding; don't report them again.
- Older markers while nothing is pending → `!` → remove this platform's entry, then `/mhk:migrate` checks every note.
- Entry older than 0.5.2, nothing pending → `·` no format changes since the entry; `/mhk:migrate` only updates the entry.
- Otherwise `✓` at 0.5.2. Never check the other platform's entry.

### `CLAUDE.md`
- Missing: the rules layer is not set up.
- The rules block appears at most once and opens and closes with markers of the same generation. A duplicate, mixed, or unmatched pair is `✗`: every writing workflow stops on it until it is fixed by hand. Ignore a retired memory block here; Version reports its pending note.
- Content but no rules block → `·` human guidance only; `/mhk:rules` adds its block alongside it.

### Rules layer
- **Block.** Present? Count its instructions, routed topics, and exemplar pointers. Absent → `·` not set up.
- **Topics.** Split `.claude/rules/*.md` into owned (ending with the exact `<!-- mhk:generated -->`) and hand-written. A file ending with the older trailer is owned too; see Version. Merge-conflict markers in the rules block or an owned topic → `✗`: every route of `/mhk:rules` stops until a human merges them.
- **Routing.** Every owned topic must be reachable from the rules block, and every routed topic must exist; see the platform section.
- **Scope.** Each owned topic starts with `paths:` frontmatter; missing or malformed → `!`. Each glob should match at least one tracked file (`git ls-files -- '<glob>'`, or a glob search outside Git); a glob that matches nothing → `!` stale scope.
- **Pointers.** Repository paths named in the rules block and owned topics (inline-code paths, `mirror <path>` exemplars, relative links) must exist. Skip placeholders, illustrative examples, URLs, package imports, and globs. Missing → `!` stale pointer.
- **Commands.** A listed command that runs a named script or target (`npm run <x>`, `pnpm <x>`, `yarn <x>`, `make <x>`, `just <x>`) must be defined in the manifest at its stated working directory. Undefined → `!`. Never run the command.
- **Leftover store.** A `.mhk/memory/` folder → `·` the next `/mhk:rules` update reads its facts once and offers to delete it.

### Testing layer
- **Skill.** The owned testing skill is the `.claude/skills/*/SKILL.md` ending with `<!-- mhk:generated -->`. None → `·` not set up. More than one → `✗`: `/mhk:testing` stops until one is removed by hand. Report its folder and the test kinds its Layout and run section lists. A `data.md` beside it without the marker → `!`.
- **Pointers.** Repository paths the skill and `data.md` name (tests folder, configs, helpers, requirement docs) must exist; skip slots such as `<feature>`. Missing → `!` stale pointer.
- **Values.** The skill names `<tests>/.env.example`; missing → `!`. The values files are `<tests>/.env`, or one `<tests>/.env.<target>` per target the skill's Targets section lists. Compare variable names only: list each one's names with `grep -oE '^[A-Z][A-Z0-9_]*=' <tests>/.env`, never open it, and never print a value. A name in `.env.example` but not in a values file → `!`. No values file → `·`: each developer creates them from `.env.example`.
- **Ignored.** A values file or a saved session (`<tests>/.auth/`) not ignored (`git check-ignore`) → `✗`: its secrets would be committed. `.evidence/` not ignored → `!`.
- **Evidence.** A tool report inside `.evidence/` (`playwright-report/`, `test-results/`, the output of a Hurl `--report-*` flag) → `!`: tool reports hold tokens and passwords; delete it by hand.

### Sharing
- Outside a Git repository, say so in one `·` line and skip this section.
- `CLAUDE.md`, owned topics, `.mhk/version.json`, the testing skill, or `<tests>/.env.example` untracked or ignored → `!` teammates won't receive them; the fix is committing them or dropping the ignore rule. Tracked files with uncommitted changes → `·`.
- `.mhk/local.json` tracked (`git ls-files`) → `!` one machine's marks reach every teammate → untrack it and ignore it. Untracked or ignored is correct; say nothing.
- **Freshness.** One `·` line: when `CLAUDE.md` and the owned topics last changed (`git log -1`) and how many commits have landed since. This is context, not a defect; a long gap is a reason to run `/mhk:rules`, which re-verifies.

## Ownership contract

The writing workflows follow this contract. Check the repository against it; doctor itself writes nothing.

### mhk blocks in `CLAUDE.md`

mhk writes to `CLAUDE.md` only inside its rules block, `<!-- mhk:rules:begin -->` … `<!-- mhk:rules:end -->`, which `/mhk:rules` owns.

- Everything outside it is human-authored: preserve it, and read it as policy/context.
- Add a missing rules block at the end of the file. Create `CLAUDE.md` if it does not exist.
- Validate the block's markers before writing. A duplicate, mixed, or unmatched pair is a conflict: stop and ask.
- `<!-- mhk:memory:begin -->` … `<!-- mhk:memory:end -->` is a retired block. Only `/mhk:migrate` removes it; every other workflow leaves it unchanged and never reads it as evidence.
- Older markers still mark mhk files: `<!-- mhk:managed:begin -->` … `<!-- mhk:managed:end -->` and `<!-- BEGIN: ai-guide -->` … `<!-- END: ai-guide -->` for the rules block, and the trailer `<!-- mhk:generated - managed by /mhk:rules; edits may be overwritten -->` on topic files. Read them as owned; only `/mhk:migrate` converts them, and every workflow writes only the current forms.

### Version file: `.mhk/version.json`

`.mhk/version.json` records, per platform, the mhk version that platform's mhk files were last migrated to. It is committed with them, and holds versions only:

```json
{ "claude": "0.5.2", "codex": "0.5.2" }
```

- This platform's key is `claude`, and the installed mhk is 0.5.2. Read and write only this key; keep the other platform's entry unchanged.
- This platform's mhk files are the mhk blocks in `CLAUDE.md` and the owned topics in `.claude/rules/`, in their current or older markers, and the testing skill: the `.claude/skills/*/SKILL.md` ending with `<!-- mhk:generated -->`, with its `data.md`. `.mhk/local.json`, a leftover `.mhk/memory/` and the project files the testing workflow writes do not count.
- Migration notes ship for these layers. A note is pending when this platform has no entry, or when the note's version is newer than the entry.

| Layer | Migration notes |
| --- | --- |
| rules | 0.3.0, 0.3.2, 0.4.0 |
| memory | 0.4.0 |
| testing | 0.5.1, 0.5.2 |

### Run state: `.mhk/local.json`

`.mhk/local.json` holds this machine's marks for `/mhk:rules`. It is gitignored: conversations and checks are per developer and per machine.

```json
{ "rules": { "claude": { "collected_at": "2026-11-27T10:40:00+07:00", "checked_commit": "<full sha>" } } }
```

- Read and write only `rules.claude`; keep everything else in the file.
- `collected_at`: the end of the last collect window. A "skip history" answer sets it too.
- `checked_commit`: HEAD when the rules were last checked against everything since the previous baseline. Setup and rescan check everything, so they set it.
- `decisions`: `"off"` turns decision records off for this developer. Only the developer sets it, by hand; runs keep it as it is and never write it.
- No baseline: no entry for this platform, or a `checked_commit` that isn't in this clone.
- Only setup, the update and rescan write it, after the review ends, even when every item was rejected. An abandoned run, `add` and a scoped update leave it unchanged.
- The first write shows the new file in the diff, plus a `.mhk/local.json` line in `.gitignore` unless `git check-ignore` already ignores it. Later runs save the marks with the review's approval, and the report's last line says what was saved.

## Claude Code specifics

- **Routing.** Claude loads a `.claude/rules/` topic only when a file matching its `paths:` is read, so each owned topic also needs a one-line signpost in the rules block naming its path. A signpost whose file is missing → `✗`. An owned topic with no signpost → `!`: it is invisible during planning and new-file creation.
- **Scope.** A `paths:` glob that matches nothing means the topic never loads. A topic without `paths:` loads in every session; count it toward context size.
- **Context size.** `CLAUDE.md` and unscoped topics load in every session. Approaching ~200 lines combined → `!`.
- **Hard constraints.** If `.claude/settings.json` exists, it must parse as JSON; otherwise `✗` (Claude Code's own `/doctor` shows the parse error). Report how many `permissions.deny` entries it has; none is fine.
- **A `verify` skill.** A project skill named `verify` (`.claude/skills/verify/`) → `!`: it replaces Claude Code's bundled `/verify`, which then runs it before every commit. Renaming it is the user's call.
- **Codex side.** Detect it without checking it: if root `AGENTS.md` has an mhk rules block or `.mhk/rules/` exists, add a **Codex** section with one `·` line: Codex rules present; check them with `$mhk-doctor` in Codex. If Codex has mhk rules and `CLAUDE.md` has no rules block, add that `/mhk:rules` offers to import and verify them. An mhk testing skill in `.agents/skills/` adds one `·` line: Codex testing skill present.
