# Rules

This guide describes the rules workflow shipped in the Claude and Codex packages. For installation, see [INSTALL.md](INSTALL.md); for source layout and package checks, see [ARCHITECTURE.md](ARCHITECTURE.md). Installed-agent acceptance checks are in [GENERATION_EVAL.md](GENERATION_EVAL.md).

## Choose a workflow

| Task | Claude Code | Codex |
| --- | --- | --- |
| Set up rules, or update them from your conversations and the code changes since your last run | `/mhk:rules` (or `/mhk:rules update`) | `$mhk-rules` (or `$mhk-rules update`) |
| Verify and add one rule | `/mhk:rules add <rule>` | `$mhk-rules add <rule>` |
| Run the full discovery scan again | `/mhk:rules rescan` | `$mhk-rules rescan` |
| Import the other platform's rules | `/mhk:rules` on a repository without Claude rules, then **Import and verify** | `$mhk-rules` on a repository without Codex rules, then **Import and verify** |
| Generate or refresh the project testing skill | `/mhk:testing` | `$mhk-testing` |
| Bring mhk files up to the installed version | `/mhk:migrate` | `$mhk-migrate` |
| Inspect surface health without writes | `/mhk:doctor` | `$mhk-doctor` |

Every invocation operates on one repository, including its modules. The testing layer is independent of rules; see [TESTING.md](TESTING.md). Free text works too: "check the export rules" runs an update limited to those rules, and "add: CSV headers are Vietnamese" runs `add`. When the route isn't clear, the command asks which one you mean and does nothing until it is. A rescan runs only on the word `rescan` or after you confirm it.

For a repository used with both agents, set up each platform. Each platform has its own rules documents, and each run compares with the other platform's rules read-only and proposes porting what's missing. Commit approved output yourself so teammates receive it in their checkouts. No workflow commits for you.

## Files and ownership

| Content | Claude Code | Codex |
| --- | --- | --- |
| Root guidance | `CLAUDE.md` | `AGENTS.md` |
| Detailed rules | `.claude/rules/<topic>.md` | `.mhk/rules/<topic>.md` |
| Optional native restriction proposals | `.claude/settings.json` | `.codex/config.toml` |
| Decision records, from the first one you accept | `docs/decisions/`, `docs/adr/` or `doc/adr/` | Same folder |
| Version of this platform's mhk files (committed) | `.mhk/version.json`, key `claude` | Same file, key `codex` |
| This machine's last run (gitignored) | `.mhk/local.json`, `rules.claude` | Same file, `rules.codex` |

The root file has one mhk block:

```html
<!-- mhk:rules:begin -->
...project rules and topic routing...
<!-- mhk:rules:end -->
```

Text outside the block remains human-authored. Duplicate, mixed, or unmatched markers require resolution before the block can be written, and merge-conflict markers in an owned file stop every route. A `<!-- mhk:memory:begin -->` block from before 0.4.0 is retired: only migrate removes it.

Owned rule documents have `paths:` frontmatter and a trailing `<!-- mhk:generated -->` marker. Unmarked rule files are preserved. Older rules-block markers and the long generated-file trailer are still recognized as mhk files, but only the migrate workflow converts them.

## Versions and migration

`.mhk/version.json` records, per platform, the mhk version that platform's files were last migrated to:

```json
{ "claude": "0.4.0", "codex": "0.4.0" }
```

Each release that changes what a layer writes ships a migration note: short instructions for converting the older shape, each item marked `edit`, `restructure`, `remove`, `flag` (ask a person) or `rerun` (needs new evidence, so name the command and whether it's optional). After updating mhk, run `/mhk:migrate` or `$mhk-migrate`. It reads only this platform's mhk files, the notes newer than its entry, and any file or pattern a note item names; it shows one diff per file, and after approval writes the files and sets the entry to the installed version. It never scans the code or sets up a missing layer, and it never commits. Unchanged files mean no diff; when no note is pending, the only change is the version entry.

The rules workflow checks the file first. It stops and points to migrate when this platform has mhk files but no entry, or when a rules note is pending, and it refuses to write when the entry is newer than the installed mhk. It never moves an existing entry itself; a platform's first mhk files add it. The file holds versions only, so losing it is safe: the next migrate checks every note, and notes match only the older shape.

## Rules lifecycle

### Setup and rescan

Setup runs when this platform has no owned rules. It inventories existing guidance, chooses discovery or an import, verifies findings, drafts concise rules, and reviews root and topic documents together. It checks pointers, scope, exceptions, contradictions, duplication, and whether planning or new-file tasks can find relevant guidance. Absolute claims get a counterexample search, wiring is checked against what actually loads it, and exemplars are checked against the proposed rules. Confirmed project policy survives incomplete adoption in code. Coexisting variants of a convention are marked scoped or legacy from written policy, a correctness reason or the direction of recent commits, never from how often each appears. The pairs that stay unclear are asked about once, and each answer stays beside its rule. The review summary also lists each rule that only guards a trap in the code, with the file whose fix would remove it.

If only the other platform has mhk rules, setup offers **Import and verify** or a fresh scan before deep analysis; an invocation that already says which skips the question. An import verifies source guidance against current evidence and translates it for the destination agent. The source platform stays unchanged. This is an explicit import, not ongoing synchronization.

Setup also reads your recent conversations (below), asking how far back: 14 days by default, another date, or skip history. Rules learned from them join the same draft and review. Discovery itself never sees conversations.

`rescan` reruns discovery on existing rules, with a source and a disposition (`verified`, `correction`, `obsolete`, `unresolved`) for every existing item, and collects like setup. It is the expensive route, so it runs only when you ask. The update suggests it, with a reason, when a migration note asks for new discovery, when folders or manifests appear that no rule covers, or when a change is too large to check line by line.

### Update

A plain `/mhk:rules` on a repository with rules is an update. It works from two marks this machine keeps in `.mhk/local.json`:

1. **Check.** It diffs the tree from `checked_commit` to HEAD, so it covers everyone's merged work, and checks the rules that the changes or your conversations could affect against the current code. It reads no more than one check of every rule, and names what it didn't review. With no baseline (a new machine, or the first run after migrate) it checks every rule once.
2. **Collect.** It reads what you said since `collected_at` (below).
3. **One rule in.** Every new or changed rule, whether it came from a conversation or the check, goes through the same steps as `add`.
4. **Review.** One report and one diff per file, approved per item. Then it saves the marks.

Code that breaks a rule is reported, never fixed: the rule stays, and the team decides whether to fix the code or change the rule. Two rules that contradict each other, such as after two branches merge, are shown with the commit and date of each; neither is picked. A conversation that changes a rule is shown as a policy change with the commit that last changed the rule, never applied as a quiet edit. A rule that only the other platform has is proposed as a port.

An update limited to named rules, topics or paths ("check the export rules") checks only those, collects only when asked, and leaves the marks unchanged.

### Collect: what you said

Collect reads only what this developer said, on this machine, for this platform:

- **Claude Code:** prompts in `~/.claude/history.jsonl` for this repository and its worktrees; from its transcripts, only question-and-answer pairs and approved plans (plus the assistant message before a bare pick such as "apply 2"); and native memory notes changed in the window.
- **Codex:** user messages in `~/.codex/sessions/` whose working directory is this repository (plus the assistant message before a bare pick). Never Codex's own memories.

Everything is read-only, filtered with a shell command, restated rather than copied, and stripped of secrets, personal data and machine paths. A source the host won't let it read is reported and skipped.

A candidate becomes a rule only when all six hold: you said it (the agent's own inference doesn't count, and a rule you declined is out); it binds future work (not one task's scope, "for now", a one-off fix, or still exploring); the code can't defend it; it's specific to this project; it applies to everyone, not just how you like to work; and it isn't a rule yet on either platform. Within one window, a rule said several times is one candidate, and when you changed your mind only the latest statement counts. Test and run traps are listed for the testing skill, and everything else is listed under "Not recorded" with a reason.

### Add

`add` takes one rule, from the command or from free text that states it: targeted verification → wording and placement proposal → approval → apply and read back. A rule you state now is your policy even when the code differs; the conflict is shown, not used to reject it. It can create a minimal rules block or a focused topic and its routing, but does not run the cartographer, collect, or change `.mhk/local.json`. An existing duplicate produces no change.

### Native restrictions

A rule that forbids reading or editing certain files is a hard constraint. Every route that writes rules (setup, the update, rescan and `add`) proposes its native restriction beside the rule, as a separate diff with its own approval: `permissions.deny` entries in `.claude/settings.json`, or the `mhk` profile in `.codex/config.toml` after a fixture test. Guidance alone does not enforce a filesystem or tool restriction, and a rule never claims enforcement that doesn't exist. Claude's `Read`/`Edit` entries block Claude's file tools, not shell commands.

### Decision records

When a rule comes from you picking one of several named options, and the reason compares them, the run also records why in the repository's decision folder (`docs/decisions/`, `docs/adr/` or `doc/adr/`). The record follows the folder's own naming and template, or else is named `<date of the choice>-<title>.md` in MADR 4.0.0 minimal form: the problem, each option with its main pro and con, and `Chosen option: "<option>", because <reason>`. When you took the agent's recommendation without giving a reason, the record says so. The rule line keeps the result and ends with `(why: <record path>)`.

Requirement changes, bug fixes, choices that end with their task, and choices whose reason fits in one clause of the rule get no record. No rule, no record. A record that replaces an older one marks the older one `superseded by <file name>`; nothing else in an accepted record changes. Records are never numbered and there's no index file, so two branches never collide.

Records are always on. Each one is approved or rejected on its own in the review, and rejecting one skips only that record. With no decision folder, the first record you accept creates `docs/decisions/`. To turn records off on your machine, add `"decisions": "off"` to this platform's entry in `.mhk/local.json` (`rules.claude` or `rules.codex`); remove it to turn them back on.

### Review and the reminder

The complete proposed diff goes to review before writes. Applied output is read back and checked. Unchanged, already-audited guidance produces no diff.

Every rules block ends with a fixed `## Keeping rules current` section. When the user corrects how code should be written and a new agent would make the same mistake, the agent offers once, after the task, to record the rule: it quotes the rule and suggests `/mhk:rules add` or `$mhk-rules add`. It never adds the rule itself and doesn't ask again after a no. A forgotten offer isn't lost: the next update finds the correction in the conversation. When a rule steered it wrong, it names that rule and suggests rerunning the rules workflow.

## Teams

The committed rules are the shared knowledge; git carries them and your normal code review approves them. Each developer's update reads only their own conversations, and checks everyone's committed changes since that developer's last check, so either one person or everyone can run it. A new teammate's first run chooses how much of their own history to read and checks every rule once.

| Situation | What happens |
| --- | --- |
| Two developers teach the same rule on different branches | After both merge, the next update proposes merging the duplicate |
| Two developers teach opposite rules | The next update reports both lines with the commit and date of each; nothing is picked |
| A conversation contradicts a committed rule | Proposed as a policy change with the rule's commit and date |
| A preference only one developer has | Not a project rule; the report points to that developer's own instructions file |
| Two branches add decision records | Dated names and no index file, so nothing collides |

`.mhk/local.json` stays gitignored: a committed date would be wrong for every teammate.

## Retrieval and verification limits

Claude natively loads path-scoped rules, with root signposts for planning and creation. Codex's `paths:` fields are metadata: root index rows direct the agent to open relevant documents. These are differences in retrieval, not missing plugin workflows. A selected root `AGENTS.override.md` replaces `AGENTS.md`, preventing its rules block from loading; the workflow reports this without deleting the override. Both rules workflows preserve the other platform's files.

## Doctor: setup health and next actions

Run `/mhk:doctor` in Claude Code or `$mhk-doctor` in Codex, optionally specifying a repository path. Both doctors check surface health from one shared checklist: block markers, conflict markers in owned topics, topic routing, `paths:` globs that match nothing, pointers and named scripts that no longer exist, a leftover `.mhk/memory/`, the testing skill's pointers, value names and ignore lines, and whether mhk files are tracked by Git (and `.mhk/local.json` isn't). Codex's also checks for a root `AGENTS.override.md`. Each reports its own platform, detects the other platform without auditing its rules, and points to that platform's doctor. It suggests an import only when the current platform lacks a rules block, and it reports this platform's version entry and any pending migration first.

Reports use Version, Rules, Testing, Sharing, then the other platform when present, with these marks:

| Mark | Meaning | Example |
| --- | --- | --- |
| `✓` | Healthy | Rules block and topics are consistent |
| `!` | Warning: drift, sharing risk, or a pending migration | Empty scope glob, stale pointer, untracked output, a tracked `.mhk/local.json`, files from before version tracking |
| `✗` | Error: broken loading or invalid state | Missing routed topic, malformed block, conflict markers |
| `·` | Information | Layer not set up, rule age, tracked edits, a leftover `.mhk/memory/`, a version entry behind with no format changes |

The final line gives error/warning counts and next actions in order, or **Everything looks current.** with optional next steps. Doctor warns about nothing for how long ago the last update ran.

Doctor never writes, stages, proposes diffs, offers to run fixes, or runs builds, tests, installs, or deep scans. It does not judge whether a rule is true or whether native restrictions are effective. Run `/mhk:rules` for content verification. A clean doctor report establishes surface health only.

Package tests and drift checks validate assembly and references. They do not establish installed-agent behavior, native enforcement, or fresh-session retrieval. Those need the [manual acceptance checks](GENERATION_EVAL.md).
