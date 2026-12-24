---
name: mhk-migrate
description: Bring a repository's Codex mhk files up to the installed mhk version after an update, by applying the released migration notes without a code scan. Use only when explicitly invoked.
---

<!-- Generated from adapters/codex/package/skills/mhk-migrate/SKILL.md.tmpl; edit core/ or adapters/ and run npm run build:plugins. -->

# mhk migrate for Codex

Upgrade one repository's Codex mhk files — the `AGENTS.md` rules and memory blocks, the owned `.mhk/rules/*.md` files and the owned testing skill in `.agents/skills/` — to the installed mhk, 0.5.2. Use the path given with the invocation, otherwise the current Git repository. Run it after updating mhk, or when another mhk skill or `$mhk-doctor` asks for it. Operate only on explicit invocation.

- **Notes:** `references/migrations/<layer>/<version>.md` in this skill, one file per release that changed a layer's files.
- **Claude files** (`CLAUDE.md`, `.claude/`) and the `claude` entry are out of scope. When Claude has mhk files (an mhk block in `CLAUDE.md`, marked topics in `.claude/rules/` or a marked testing skill in `.claude/skills/`) and a note below is pending for them (no `claude` entry, or a note newer than it), end the report with one line: run `/mhk:migrate` in Claude Code.
- **Overrides.** A root `AGENTS.override.md` replaces `AGENTS.md`: report that the migrated blocks will not load while it does. Never edit overrides.

## What this command does

It brings this platform's existing mhk files up to the format of the installed mhk, 0.5.2, by applying the migration notes released since they were last migrated. Then it records 0.5.2 in `.mhk/version.json`. It is the fast path after updating mhk:

- It never scans the code, never invokes a discovery subagent, and never runs builds, tests, installs or generators. A note item may ask for a targeted read of a file or pattern it names; a note that needs new evidence names the command to rerun instead.
- It changes only mhk-owned text: the mhk blocks in `AGENTS.md`, the owned topics in `.mhk/rules/`, and the owned testing skill in `.agents/skills/`. Unlike the other workflows, it may edit every mhk block of this platform, but only as a note directs. Text outside mhk-owned files is reported, never edited.
- It never sets up a layer that isn't there: `$mhk-rules` sets up rules, `$mhk-testing` sets up testing, and the doctor lists what is not set up. Converting an older form of a layer that is there is a migration, not a setup.
- It changes only this platform's files and this platform's entry in `.mhk/version.json`.

### mhk blocks in `AGENTS.md`

mhk writes to `AGENTS.md` only inside its rules block, `<!-- mhk:rules:begin -->` … `<!-- mhk:rules:end -->`, which `$mhk-rules` owns.

- Everything outside it is human-authored: preserve it, and read it as policy/context.
- Add a missing rules block at the end of the file. Create `AGENTS.md` if it does not exist.
- Validate the block's markers before writing. A duplicate, mixed, or unmatched pair is a conflict: stop and ask.
- `<!-- mhk:memory:begin -->` … `<!-- mhk:memory:end -->` is a retired block. Only `$mhk-migrate` removes it; every other workflow leaves it unchanged and never reads it as evidence.
- Older markers still mark mhk files: `<!-- mhk:managed:begin -->` … `<!-- mhk:managed:end -->` and `<!-- BEGIN: ai-guide -->` … `<!-- END: ai-guide -->` for the rules block, and the trailer `<!-- mhk:generated - managed by /mhk:rules; edits may be overwritten -->` on topic files. Read them as owned; only `$mhk-migrate` converts them, and every workflow writes only the current forms.

### Version file: `.mhk/version.json`

`.mhk/version.json` records, per platform, the mhk version that platform's mhk files were last migrated to. It is committed with them, and holds versions only:

```json
{ "claude": "0.5.2", "codex": "0.5.2" }
```

- This platform's key is `codex`, and the installed mhk is 0.5.2. Read and write only this key; keep the other platform's entry unchanged.
- This platform's mhk files are the mhk blocks in `AGENTS.md` and the owned topics in `.mhk/rules/`, in their current or older markers, and the testing skill: the `.agents/skills/*/SKILL.md` ending with `<!-- mhk:generated -->`, with its `data.md`. `.mhk/local.json`, a leftover `.mhk/memory/` and the project files the testing workflow writes do not count.
- Migration notes ship for these layers. A note is pending when this platform has no entry, or when the note's version is newer than the entry.

| Layer | Migration notes |
| --- | --- |
| rules | 0.3.0, 0.3.2, 0.4.0 |
| memory | 0.4.0 |
| testing | 0.5.1, 0.5.2 |

## 1. Inventory

Read `AGENTS.md`, the owned topics in `.mhk/rules/`, the owned testing skill and its `data.md` in `.agents/skills/`, and `.mhk/version.json`. Find each layer's files by their markers, current or older. Stop and ask the user to fix it by hand when a marker pair is duplicated, mixed or unmatched, when two testing skills carry the marker, when `.mhk/version.json` isn't valid JSON, or when this platform's entry isn't a version.

## 2. Pick the notes

- This platform has no mhk files: there is nothing to migrate. Say which command sets up each layer, and write nothing.
- The entry is newer than 0.5.2: stop. A newer mhk wrote these files; update mhk first.
- Otherwise, for each layer that has files, take its pending notes, oldest first. With no entry, every note is pending. Notes describe the older shape, so files already in the current shape match nothing.
- Nothing pending and the entry is 0.5.2: report that the files are up to date, and write nothing.
- Nothing pending and the entry is older or missing: the only change is the entry.

## 3. Draft

Read each picked note. Each item has one kind:

| Kind | Action |
| --- | --- |
| `edit` | Change text inside mhk-owned files. |
| `restructure` | Rename, move or split mhk-owned files or markers, keeping their content. |
| `remove` | Delete an mhk-owned file or section that mhk no longer uses. |
| `flag` | Needs a person: show the evidence and ask; change nothing. |
| `rerun` | Needs new evidence from the code: name the command to run, why, and whether its `Rerun:` line says optional or required; change nothing. |

Apply the items in version order to a draft kept outside the repository. Where two items touch the same text, the later note wins. Apply an item only where its Find matches, and leave everything else exactly as it is, including lines people added inside the blocks. Make a targeted read only where an item asks for one: a file it names, or a search for patterns it names, including `git log -S`.

## 4. Review

Before writing anything, present:

1. one complete diff per affected file, each change labelled with its note version and item title;
2. each flag, with the lines involved and its question;
3. each rerun, with the command, the reason, and whether it is optional or required;
4. text outside mhk-owned files that an item matched, as a report only;
5. the entry change, such as `"codex": "0.2.0"` → `"codex": "0.5.2"`, or the new file.

Allow approval or rejection per file. A rejected change and an unanswered flag both count as reviewed: the entry still moves, so they are not raised again. Rejecting the whole migration writes nothing, the entry included.

## 5. Write and read back

Write only the approved files. Then set this platform's entry to 0.5.2, keeping the other platform's entry, and create `.mhk/version.json` if it is missing. Read each file back against the approved content, and check that every block's markers are single, current and well-formed, and that every owned topic and testing-skill file ends with the exact `<!-- mhk:generated -->`. Report mismatches instead of silently changing approved content. Never commit.
