<!-- Generated from adapters/claude/package/references/rules-update.md.tmpl; edit core/ or adapters/ and run npm run build:plugins. -->

# Route: update

Read this for an update, or a check limited to the rules, topics or paths the request names.

## Update the rules

An update checks the rules against what changed since this platform's last check, then collects what this developer said since their last run. A scoped update checks only the rules, topics or paths the request names against the current code, collects only when the request asks, and leaves `.mhk/local.json` unchanged.

### Order of work

1. Read this platform's marks in `.mhk/local.json`. With no baseline, ask the collect window and check every rule once against the current code.
2. Check the existing rules and draft their edits.
3. Collect.
4. Put each candidate, port and edit through the one-rule steps, with the decision record of any that qualifies. Compare them with the rules as they'll look after step 2's edits.
5. Report, review, write and read back.
6. Save the marks.

### Check

The changes are the tree diff from `checked_commit` to HEAD, so they include teammates' merged work. Uncommitted work is out of scope.

Check the rules that your conversations or the code changes since the last check could affect, against the current code. Read as much of the changes as the check needs, never more than one check of every rule against the current code. In the report, name what you didn't review.

| Finding | Output |
| --- | --- |
| Code that breaks a rule | A report only. The rule stays; the team decides whether to fix the code or change the rule. |
| Two rules that contradict each other, such as after a merge | Both lines, with the commit and date of each. Pick neither. |
| A conversation that changes a rule | A policy change, showing the commit and date that last changed the rule (`git log -L`). Never a quiet edit. |
| A rule only on the other platform | A port, checked like a new rule. Once both platforms have it, propose nothing back. |

Everything else (a rule holds, is outdated, points at something gone, duplicates another, or is unclear) becomes an edit or a question through the one-rule steps.

### Report

The first line names the route, the window and the counts, such as `**mhk rules** · update · since 2026-11-20, your last run on this machine · 14 prompts · 27 changed files · 9 rules checked`, or `first run on this machine · 14 days of your conversations · every rule checked (86)`. Then these sections, omitting empty ones:

1. What was read: counts, and what wasn't reviewed.
2. New rules, each with its placement, reason and source: date and kind, never the raw text.
3. Ports from the other platform.
4. Rule updates and merges.
5. Decision records.
6. Native restrictions: each with its rule and its limits, approved separately.
7. Contradictions and policy changes.
8. Code that breaks a rule.
9. Questions.
10. "For the testing skill", and personal preferences.
11. Not recorded, each with a one-line reason.
12. `/mhk:rules rescan`, only with a reason: a migration note asked for new discovery; folders or manifests appeared that no rule's `paths:` cover (name them); or a change too large to review line by line.
13. The marks saved.

With nothing new: "Nothing new since 2026-11-20: 0 prompts, 0 changed files." Then save the marks.

### Review, write, save

Show the complete diff per file, grouped by destination, with approval per item and per file. Write only what was approved, through the one-rule re-read and read-back. Then save the marks: `collected_at` when collect ran, and `checked_commit` when the check covered everything since the baseline. A scoped update saves nothing. Never commit.

### Collect from conversations

**Window:** from this platform's `collected_at` to now. With no entry, ask once:

- **Read your conversations from the last 14 days (recommended)**
- **From another date**
- **Skip history**

Free text in the request can set it ("read from October").

**Sources:** only this developer's, on this machine, for this platform.

- `~/.claude/history.jsonl`: prompts in the window whose `project` is this repository, a folder inside it, or one of its worktrees (`git worktree list`). Skip slash commands and `!` shell lines.
- This repository's transcripts in `~/.claude/projects/` (the folders for those `project` paths): only question-and-answer pairs (AskUserQuestion) and approved plans (ExitPlanMode); for a bare pick such as "apply 2", the assistant message just before it.
- Native memory notes in `~/.claude/projects/<project>/memory/` changed in the window.

The other platform's rules, read-only: the rules block in `AGENTS.md` and the topics in `.mhk/rules/`.

Once, on either platform: the fact files in a leftover `.mhk/memory/`. After the review, offer to delete the folder.

Never read the other platform's sessions, teammates' machines, cloud sessions or other clones of the repository. For every source:

- Read-only. Filter with a read-only shell command; never load a whole transcript.
- Restate; never copy raw text into the repository. Drop anything secret, personal, or a machine path.
- If a source can't be read, say so and continue.

**What becomes a rule.** A candidate must pass all six:

1. **This developer said it:** a correction, a stated intent, or an explicit choice. The agent's own inference doesn't count. A rule the developer declined when the agent offered it is out.
2. **It binds future work.** These don't: the scope of one task ("this task only migrates"), "for now" or "not now", a one-off data or ops fix, a question, or still exploring.
3. **The code can't defend it.** A competent developer or a fresh agent reading only the code would get it wrong, or undo it believing it's a fix. A feature the code implements fails this.
4. **It's specific to this project,** not generic advice.
5. **It applies to everyone who works here,** not just how this developer likes to work. "I run the app myself, don't start it" is personal: point to the developer's own instructions file and write nothing there. When unsure, ask: "team rule, or just you?"
6. **It isn't a rule yet, on either platform.** A narrower or older rule on this platform gets an edit. A rule only on the other platform gets a port. A rule that contradicts it is a policy change.

**Within one batch:** the same rule said in several sessions is one candidate, with the latest date. When the developer changed their mind in the window, only the latest statement counts; the earlier one is "not recorded: superseded".

**Everything else:** a run or test trap is listed "for the testing skill", and nothing is written. Anything unclear becomes a question. The rest goes under "Not recorded", with a one-line reason.

### Decision records

Records live in the repository's decision folder: `docs/decisions/`, `docs/adr/` or `doc/adr/`. If it already has records, follow their naming and template. Otherwise name a record `<date of the choice>-<title-with-dashes>.md` and use MADR 4.0.0 minimal (`status`, `date`, Context and Problem Statement, Considered Options, Decision Outcome, More Information). Never number records or keep an index file.

- A rule that came from the developer picking one of at least two named options (a question, an approved plan's alternatives, the assistant message before a bare pick), where the reason compares them, gets a record. That includes a rule that already exists. When one clause gives the reason, the rule's reason is enough. A choice whose result isn't a rule gets no record.
- The record states the problem, each option with its main pro and con as stated then, and `Chosen option: "<option>", because <reason>`. The reason is the developer's words, else "recommended by the agent, accepted" with the agent's reason. `date` is the date of the choice. Omit `decision-makers`. More Information: "Recorded by `/mhk:rules` from <source>, <date>."
- The rule line ends `(why: <record path>)`. For an existing rule, that suffix is the only change.
- A choice from an older conversation whose option the code doesn't have yet: ask whether it's still the plan before recording.
- A record that replaces an older one sets the older one's status to `superseded by <file name>` in the same change. Change nothing else in an accepted record.
- Report under "Decision records": each record with its rule line, then "decisions found · records proposed · accepted".

Each record is its own review item. Rejecting one skips only that record; never save it as a setting or stop proposing later ones. With no decision folder, the first accepted record creates `docs/decisions/`. Record nothing when this platform's entry in `.mhk/local.json` has `"decisions": "off"`, which only the developer sets.

### One rule in

Every new or changed rule goes through these steps, whether the developer just stated it or it came from a conversation or the check.

- Read the rules block and the topics it could belong to, and the other platform's rules read-only. If it already exists, point to it and change nothing. A narrower or older rule gets an edit; a contradiction is shown with both lines.
- Verify the paths, APIs and commands it names with targeted reads.
- A rule the developer states now is their policy: when the code differs, record it with that authority and show the conflict; never reject it because the code doesn't follow it yet. A rule from an older conversation is a proposal until the review approves it.
- Omit generic advice. Keep the developer's meaning and scope in a short instruction, with its reason when an agent would otherwise undo it.
- Place it in an owned topic whose `paths:` fit, the rules block for a cross-cutting rule, or a new focused topic. A rule about which shared code to use is a row, or an edited row, in that area's catalog. Insert it in the section it belongs to, and keep other wording and order unchanged.
- Topic files under `.claude/rules/` start with `paths:` and end with `<!-- mhk:generated -->`. Never overwrite an unmarked file.

For every `.claude/rules/` document, add a one-line signpost under `### Reuse before building new` in `CLAUDE.md`. Use the finding's `task` and `summary` to make its relevance clear during planning and file creation, before a matching read loads the scoped document. Keep the detail in that document.

For example:

```
- UI: reuse the shared widget/dialog catalog before building new ones — see .claude/rules/ui-catalog.md
```

Keep short, consequential guardrails discoverable in the root even when their details live in a scoped document. Where possible, combine the guardrail and signpost in one line instead of adding a duplicate rule above it. Preserve applicability; visibility must not turn a scoped requirement into a global one. Mention relevant exemplars in the topic's signpost when needed for planning.

A rule that forbids reading or editing certain files is a hard-constraint finding. For every hard-constraint finding, retain its instructional rule and separately propose `permissions.deny` additions in `.claude/settings.json`. Translate the reported operation into `Read(./<glob>)` and/or `Edit(./<glob>)` only where those tools match the intended restriction. Report unsupported operations rather than pretending a tool-specific entry enforces them. Only append entries and preserve other settings. Present this configuration diff separately for explicit approval.

Show the exact diff and a brief verification result or limitation; the stated text doesn't approve wording or placement. Before writing, re-read the affected sources and destinations; if they changed, revise and ask again. After writing, read back against the approved content: markers, `paths:`, the trailer, links, and human text.
