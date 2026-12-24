---
description: Set up project rules, or update them from your conversations and the code changes since your last run. `add <rule>` records one rule; `rescan` rescans the whole repo.
argument-hint: "[update (default) | add <rule> | rescan]"
disable-model-invocation: true
---

<!-- Generated from adapters/claude/package/commands/rules.md.tmpl; edit core/ or adapters/ and run npm run build:plugins. -->

`/mhk:rules` owns the rules layer: the CLAUDE.md rules block, the scoped `.claude/rules/*.md` files, the exemplar pointers and the `permissions.deny` additions. It sets the layer up, keeps it current, rescans it and adds single rules. Operate on one repository: the current one, or a path in `$ARGUMENTS`. A path inside a repository still targets its single harness; there is no monorepo fan-out.

## Inventory, then the route

Read `CLAUDE.md`, `.claude/rules/`, `.claude/settings.json` and `.mhk/local.json`, and check whether root `AGENTS.md` or `.mhk/rules/` holds Codex mhk rules. Validate the rules-block markers, stop on merge-conflict markers in an owned file, and run the version check below. Then pick the route:

| Request | Route | Read |
| --- | --- | --- |
| Nothing or `update`, and this platform has no owned rules | setup | `${CLAUDE_PLUGIN_ROOT}/references/rules-scan.md` |
| Nothing or `update`, and owned rules exist | update | `${CLAUDE_PLUGIN_ROOT}/references/rules-update.md` |
| `rescan` | rescan | `${CLAUDE_PLUGIN_ROOT}/references/rules-scan.md` |
| `add <rule>` | add | `${CLAUDE_PLUGIN_ROOT}/references/rules-add.md` |
| Other text, clear | The matching route: a rule to record → add; rules, topics or paths to check → an update limited to them; importing Codex rules → setup's import; a path → the target | That route's reference |
| Other text, unclear | Repeat the request back and ask which route it means: update, add, rescan, or a check of named rules. Ask again until it's clear; never guess | — |

Rescan runs only on the word or a confirmed question. Read only the chosen route's reference. Name the route in the report's first line, such as `**mhk rules** · add · 1 rule`.

## Every route

- **Never writes** Codex files (`AGENTS.md`, overrides, `.mhk/rules/`, `.codex/`), native memory, the testing skill, files outside the repository, or human text: anything outside the rules block and marked topics. The exceptions are appended `permissions.deny` entries, and in the decision folder, new records and the status of a record that a new one replaces. In `.mhk/`, it writes only this platform's entries in `version.json` and `local.json`, and deletes a leftover `memory/` only after approval.
- **Never commits.** Never runs builds, tests or installs. Only setup and rescan run discovery (`repo-cartographer`).
- Every write waits for approval of its exact diff; settings changes get their own approval.

## What mhk owns vs what it must never touch

mhk manages **only what it can prove it created**; everything else is the user's and is preserved untouched. Ownership is signalled **in-band**, so it travels with the file. The side files are `.mhk/version.json`, which records versions, and the gitignored `.mhk/local.json`, which records this machine's marks.

### mhk blocks in `CLAUDE.md`

mhk writes to `CLAUDE.md` only inside its rules block, `<!-- mhk:rules:begin -->` … `<!-- mhk:rules:end -->`, which `/mhk:rules` owns.

- Everything outside it is human-authored: preserve it, and read it as policy/context.
- Add a missing rules block at the end of the file. Create `CLAUDE.md` if it does not exist.
- Validate the block's markers before writing. A duplicate, mixed, or unmatched pair is a conflict: stop and ask.
- `<!-- mhk:memory:begin -->` … `<!-- mhk:memory:end -->` is a retired block. Only `/mhk:migrate` removes it; every other workflow leaves it unchanged and never reads it as evidence.
- Older markers still mark mhk files: `<!-- mhk:managed:begin -->` … `<!-- mhk:managed:end -->` and `<!-- BEGIN: ai-guide -->` … `<!-- END: ai-guide -->` for the rules block, and the trailer `<!-- mhk:generated - managed by /mhk:rules; edits may be overwritten -->` on topic files. Read them as owned; only `/mhk:migrate` converts them, and every workflow writes only the current forms.

- **CLAUDE.md** — this command owns only the rules block. Never read human content as state to regenerate, and never modify it. If CLAUDE.md has no rules block, add one *alongside* the existing content (don't merge into it, don't overwrite the file).
- **Scoped `.claude/rules/*.md`** — a file mhk generates carries a trailing `<!-- mhk:generated -->` provenance marker (see `${CLAUDE_PLUGIN_ROOT}/templates/RULES_TEMPLATE.md`). Only propose changes to files that carry it. A rules file *without* the marker was hand-written: leave it alone, never overwrite or delete it.
- **`permissions.deny`** — only ever *append* entries; never remove one you didn't add, and never touch any other key in `.claude/settings.json`. Keep settings proposals separate from guidance, and create `.claude/settings.json` only for approved additions. After applying, verify the JSON parses and other settings are preserved.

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

## Version check

This command writes the **rules** layer. Check the version file before any scan or draft:

- This platform has mhk files but no entry → stop: they predate version tracking; run `/mhk:migrate` first.
- The entry is newer than 0.5.2 → stop: a newer mhk wrote these files; update mhk first.
- A note for the layer you write is pending → stop: run `/mhk:migrate` first.
- The file isn't valid JSON, or the entry isn't a version → stop and ask the user to fix it.

Otherwise continue and leave the entry unchanged: only `/mhk:migrate` moves it. The exception is a platform's first mhk files: when this platform has no mhk files and no entry, add the entry with 0.5.2 to the same diff, creating the file if it is missing.
