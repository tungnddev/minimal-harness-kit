---
name: mhk-rules
description: Set up project rules, or update them from your conversations and the code changes since your last run (the default, or `update`). `add <rule>` records one rule; `rescan` rescans the whole repo. Use only when explicitly invoked.
---

<!-- Generated from adapters/codex/package/skills/mhk-rules/SKILL.md.tmpl; edit core/ or adapters/ and run npm run build:plugins. -->

# mhk rules for Codex

`$mhk-rules` owns one repository's Codex rules layer: a rules block in root `AGENTS.md`, focused `.mhk/rules/*.md` documents, and — separately — native permission proposals. It sets the layer up, keeps it current, rescans it and adds single rules. Operate only on explicit invocation.

## 1. Resolve the target

Resolve the target from the invocation, otherwise the current Git repository. A module or package path inside a repository still belongs to that repository's single harness. Never span multiple repositories. Do not follow a rule file, symlink, or link that resolves outside the target; report the boundary instead.

## 2. Shallow inventory (read-only, no deep scan yet)

Read, without scanning application code:

- root `AGENTS.md` and `AGENTS.override.md`;
- `.mhk/rules/` and which files carry the exact `<!-- mhk:generated -->` marker;
- `CLAUDE.md` (and whether it has an mhk rules block, in current or older markers), `.claude/rules/`, `.claude/settings.json`;
- `.codex/config.toml`;
- `.mhk/version.json`, then run the version check in §5 before any deep analysis;
- `.mhk/local.json`.

Validate the rules-block markers, and stop on merge-conflict markers in an owned file.

**Record the contents** (or a cryptographic digest) and existence of every file you read here and every destination you may write, including destinations that do not exist yet. Extend this record as verification reads additional sources or identifies destinations. You will compare against it before applying, to detect concurrent changes.

## 3. Pick the route

| Request | Route | Read |
| --- | --- | --- |
| Nothing or `update`, and Codex has no owned rules | setup | [scan.md](references/scan.md) |
| Nothing or `update`, and owned Codex rules exist | update | [update.md](references/update.md) |
| `rescan` | rescan | [scan.md](references/scan.md) |
| `add <rule>` | add | [add.md](references/add.md) |
| Other text, clear | The matching route: a rule to record → add; rules, topics or paths to check → an update limited to them; importing Claude rules → setup's import; a path → the target | That route's reference |
| Other text, unclear | Repeat the request back and ask which route it means: update, add, rescan, or a check of named rules. Ask again until it's clear; never guess | — |

Rescan runs only on the word or a confirmed question. Read only the chosen route's reference. Name the route in the report's first line, such as `**mhk rules** · add · 1 rule`.

## 4. Every route

- Never writes Claude files (`CLAUDE.md`, `.claude/`), native memory, the testing skill, files outside the repository, or human text: anything outside the rules block and marked documents. The exceptions are mhk-owned `.codex/config.toml` entries, and in the decision folder, new records and the status of a record that a new one replaces. In `.mhk/`, it writes only this platform's entries in `version.json` and `local.json`, and deletes a leftover `memory/` only after approval.
- Never commits. Never runs builds, tests or installs. Only setup and rescan run discovery (the repo-cartographer method).
- Every write waits for approval of its exact diff; native configuration gets its own approval.

### Protected-path baseline

Before drafting, snapshot root `CLAUDE.md` and the complete `.claude/` tree, including hidden, ignored, and untracked entries. Record each path's existence and type, directory membership, and the contents or a cryptographic digest of every regular file. Record absent roots explicitly, so creating a previously absent tree is detectable. Record symlink targets without following them outside the repository; report any unresolved boundary or unreadable entry. Hashing for preservation does not make every file a source of policy evidence.

Keep this baseline in session state or an ephemeral location outside the target repository, never as a committed bookkeeping file. If a complete baseline cannot be obtained, resolve that validation gap before writing; do not claim the protected paths are unchanged without a baseline. Keep the source/destination record from §2 as well, extending it throughout the route.

## 5. Output contract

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

### Run state: `.mhk/local.json`

`.mhk/local.json` holds this machine's marks for `$mhk-rules`. It is gitignored: conversations and checks are per developer and per machine.

```json
{ "rules": { "codex": { "collected_at": "2026-11-27T10:40:00+07:00", "checked_commit": "<full sha>" } } }
```

- Read and write only `rules.codex`; keep everything else in the file.
- `collected_at`: the end of the last collect window. A "skip history" answer sets it too.
- `checked_commit`: HEAD when the rules were last checked against everything since the previous baseline. Setup and rescan check everything, so they set it.
- `decisions`: `"off"` turns decision records off for this developer. Only the developer sets it, by hand; runs keep it as it is and never write it.
- No baseline: no entry for this platform, or a `checked_commit` that isn't in this clone.
- Only setup, the update and rescan write it, after the review ends, even when every item was rejected. An abandoned run, `add` and a scoped update leave it unchanged.
- The first write shows the new file in the diff, plus a `.mhk/local.json` line in `.gitignore` unless `git check-ignore` already ignores it. Later runs save the marks with the review's approval, and the report's last line says what was saved.

**Version check.** This skill writes the **rules** layer. Check the version file before any scan or draft:

- This platform has mhk files but no entry → stop: they predate version tracking; run `$mhk-migrate` first.
- The entry is newer than 0.5.2 → stop: a newer mhk wrote these files; update mhk first.
- A note for the layer you write is pending → stop: run `$mhk-migrate` first.
- The file isn't valid JSON, or the entry isn't a version → stop and ask the user to fix it.

Otherwise continue and leave the entry unchanged: only `$mhk-migrate` moves it. The exception is a platform's first mhk files: when this platform has no mhk files and no entry, add the entry with 0.5.2 to the same diff, creating the file if it is missing.

**Root `AGENTS.md`.** This skill owns only the rules block. If `AGENTS.md` has no rules block, add one alongside the existing content — never reinterpret the file as owned. Omit routine evidence labels and empty sections. Treat ~80 lines as a warning; the host's `project_doc_max_bytes` ceiling is a limit to report against, not the content budget.

**Detailed documents.** `.mhk/rules/<topic>.md`: `paths:` frontmatter first, one topic, evidence where useful, exact trailing `<!-- mhk:generated -->`. `paths:` is mhk metadata; Codex does not load these files by glob. Never write that it does.

**Loading conflicts.** Codex selects at most one instruction file per directory on the path from the repository root to the session's working directory. A selected root `AGENTS.override.md` replaces the root `AGENTS.md`; report that the generated root block will not load in that case. An override in a deeper directory replaces only that directory's `AGENTS.md`: the root file still loads, while deeper guidance can supersede conflicting root instructions. Distinguish a file excluded from loading from a conflict between loaded instructions; never delete overrides. Check the actual load path and selected files, and report when their combined size approaches the host size limit.

**Claude sources.** Claude files read during an import or a port stay read-only: their older markers are recognized, never converted by this skill.

**Ownership.** Modify or remove only provably mhk-owned content: the rules block, and `.mhk/rules/` files with the exact marker. An unowned destination file is a conflict — propose a non-colliding destination or ask; never overwrite or delete it. Keep native permission proposals out of instructional files and never equate a rule sentence with enforcement.

## 6. Review

Before writing anything, present:

1. the route's summary: the import or scan summary with the shared audit summary, the update report, or the verified rule;
2. every add / change / remove, and every unresolved finding with its question;
3. the complete proposed content or diff for **every** affected file — including new, untracked files;
4. native permission changes as a separately labeled diff, with each restriction's status: enforced (validated), advisory, unsupported, unverified, or inactive due to configuration precedence.

Allow approval or rejection of individual rules, files, and permission changes. After a partial approval, apply only an internally consistent subset: every accepted index row must point to a document that will exist, and a rejected document must not leave a dangling index row or root reference. Resolve dependent approvals before writing; if an approval would leave an inconsistency, say so and ask.

## 7. Apply and validate

Immediately before writing, re-read every source and destination in the record started in §2 and extended during the route, checking both contents and existence, including sources read during the audit. Re-snapshot the protected paths and compare their complete path sets, types, symlink targets, and file contents/digests with the protected-path baseline. If anything changed during review, recompute the affected proposal and show it again instead of applying a stale diff; refresh the baseline only after accounting for those changes. Preserve human content and existing verified ordering.

After writing, read back the outputs against the approved content; report mismatches without silently rewriting the proposal. Validate:

- rules-block markers are single and well-formed, and a retired memory block in `AGENTS.md`, if any, is unchanged; `.mhk/rules/` frontmatter parses and each owned file ends with the exact marker;
- every index link resolves; no two index rows target the same document for unrelated topics; no duplicate destinations;
- `paths:` globs match intended files;
- TOML parses, if `.codex/config.toml` changed;
- `CLAUDE.md` and `.claude/` are **byte-for-byte unchanged** versus the protected-path baseline: compare the complete path sets, entry types, symlink targets, and contents/digests, detecting additions and deletions as well as edits. Include roots recorded as absent. Do not rely on `git diff`, which omits untracked files. Report any mismatch or unreadable entry as a failed or incomplete validation; never claim preservation succeeded or overwrite a concurrent change to make the comparison pass.

State plainly in the final report that the index is **model-directed retrieval**, not automatic path-triggered loading, and that native configuration may need a trusted project and a new session to take effect.
