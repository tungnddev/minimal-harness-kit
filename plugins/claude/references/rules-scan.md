<!-- Generated from adapters/claude/package/references/rules-scan.md.tmpl; edit core/ or adapters/ and run npm run build:plugins. -->

# Route: setup and rescan

Read this for setup, when Claude has no owned rules, and for `rescan`.

## Source

| Situation | Behavior |
| --- | --- |
| Owned Claude guidance exists (rescan) | Recheck and update it; do not automatically import Codex changes. |
| Only Codex MHK guidance exists | Ask once: **Import and verify Codex rules (recommended)** or **Fresh scan**. Wait for the choice. |
| Neither platform has owned guidance | Fresh scan, retaining human guidance as policy/context. |

When `$ARGUMENTS` already makes the choice, such as importing Codex rules again or a fresh scan, follow it without asking. To import, read `${CLAUDE_PLUGIN_ROOT}/references/codex-import.md`; if there is no Codex MHK output, report that. A choice is not approval to write. For fresh scans and rescans, invoke `repo-cartographer` read-only with the inventory and permitted sources below. An import follows its source inventory and targeted verification instead of a full discovery scan.

## Inventory before scanning

Build a numbered inventory of every managed command, rule, Unconfirmed entry, signpost, catalog row, exemplar, anti-exemplar, divergence-resolution comment, and existing deny restriction. Retain source file/item identity, filenames, ordering, scope, evidence, and human resolutions. Include marked rule files without signposts and signposts with missing targets. Read unowned guidance as policy/context and label it unowned; never adopt it as generated state.

For discovery, pass this inventory explicitly to `repo-cartographer`, along with the target repository and allowed evidence: repository code, configuration, documentation, `CLAUDE.md`, and `.claude/rules/`. Exclude generated Codex guidance from fresh discovery; read human instructions as policy/context. Explicitly exclude `.mhk/memory/`, native personal memory stores, transcripts and `history.jsonl`, including linked reads and broad searches: conversations are read only by collect, in this session. If no owned Claude guidance exists, pass an empty owned inventory plus any human policy context. For an import, use the reference's import inventory alongside this destination inventory.

On a rescan, require a `source` and `disposition` (`verified`, `correction`, `obsolete`, or `unresolved`) for every existing inventory item, with current evidence; additional discoveries are `new`. Check relevant sources without a usage census; retain explicit policy independently of adoption. Reconcile every inventory number before drafting: absence from a fresh scan is not evidence of obsolescence. Preserve verified content by default; the shared audit below may propose justified consolidation with item-to-destination accounting and approval. Preserve settled human decisions. If evidence is unavailable, report the item as unresolved rather than silently dropping it.

## Output particulars

- Use `${CLAUDE_PLUGIN_ROOT}/templates/CLAUDE_TEMPLATE.md` for the root block and `${CLAUDE_PLUGIN_ROOT}/templates/RULES_TEMPLATE.md` for detailed documents. Templates illustrate shape, not facts; include only useful sections. Keep `paths:` first and the exact `<!-- mhk:generated -->` trailer on owned topic files.
- When competing exemplar shapes require a project-intent decision, show representative paths and resolve that ambiguity with the user. Preserve a short in-band resolution beside the relevant exemplar or anti-exemplar, in the root or topic document that owns it. Never choose by a version-name suffix or re-ask a settled decision without materially changed evidence.

### Select and check

Use the cartographer's compact report to choose useful overview guidance. Keep the target repository read-only until approval. Reuse its sources; make targeted reads only where a consequential claim is unsupported or unclear. Search once for a counterexample to each claim that says all, every, never or only, and recheck each wiring step against what actually loads it. For each variant pair the report leaves open, check which variant recent commits add with a read-only history search, such as `git log -S`. Ask once about every pair that stays unclear, showing where each variant lives, and keep each answer as a brief in-band comment beside its rule. Do not repeat the scan or require a separate evidence/decision table.

Check that named paths, commands, and APIs have support. Preserve command working directories and prerequisites. List only commands that exist; omit a missing kind instead of stating that it is absent. Name the narrowest existing command that checks a change, such as analyze, lint or typecheck on the touched package. Distinguish inspection from execution. Keep observed preferences scoped, preserve explicit policy and known exceptions, and describe exemplars by the aspect they illustrate. Ask only for consequential missing information or project intent, respecting settled decisions. Omit weak new claims; account for unresolved existing items rather than silently dropping them.

### Render concise guidance

- Put the repository overview, useful commands, essential cross-cutting rules, and topic routing in the `CLAUDE.md` rules block, ending with its fixed `## Keeping rules current` section. Omit unnecessary sections.
- Name a legacy variant and where it still lives in the rule that replaces it, so nearby code isn't copied.
- Put scoped rules, compact reuse tables, and relevant exemplar pointers/wiring in `.claude/rules/<topic>.md`, translating applicability into `paths:`. Keep each detail in one home; leave implementation details in source code.
- Prefer a short instruction or purpose plus a source pointer. Retain policy provenance, settled choices, and exceptions that change its meaning. Omit confidence labels, counts, scan history, and routine evidence from coding context.
- Preserve useful existing wording, filenames, ordering, and human content. Explain corrections, consolidations, and proposed removals. Unchanged supported guidance should produce no diff; shortening is not permission to discard confirmed requirements.

For every `.claude/rules/` document, add a one-line signpost under `### Reuse before building new` in `CLAUDE.md`. Use the finding's `task` and `summary` to make its relevance clear during planning and file creation, before a matching read loads the scoped document. Keep the detail in that document.

For example:

```
- UI: reuse the shared widget/dialog catalog before building new ones — see .claude/rules/ui-catalog.md
```

Keep short, consequential guardrails discoverable in the root even when their details live in a scoped document. Where possible, combine the guardrail and signpost in one line instead of adding a duplicate rule above it. Preserve applicability; visibility must not turn a scoped requirement into a global one. Mention relevant exemplars in the topic's signpost when needed for planning.

For every hard-constraint finding, retain its instructional rule and separately propose `permissions.deny` additions in `.claude/settings.json`. Translate the reported operation into `Read(./<glob>)` and/or `Edit(./<glob>)` only where those tools match the intended restriction. Report unsupported operations rather than pretending a tool-specific entry enforces them. Only append entries and preserve other settings. Present this configuration diff separately for explicit approval.

### Review and apply

Read the root and topic documents together before approval, including relevant human guidance. Check working pointers, supported wording, important exceptions, obvious contradictions (including human guidance, such as "follow the surrounding code", that leads to a legacy variant), and duplicate meaning. Check each exemplar against the proposed rules; if it breaks one, choose another or name the deviation. Consider ordinary work and new-file creation: can the agent find the necessary guidance without unrelated documents? Keep this a brief review, not a full application audit or mandatory task-size report.

Check root signposts for planning/new files and overlapping `paths:` for ordinary edits, including unscoped rules. Narrow irrelevant loading only where applicability supports it; a consumer catalog must remain visible to callers. A topic whose `paths:` match most source files loads in almost every session; keep it as brief as a root rule, or narrow it. Report important loading gaps without introducing another reference directory.

Resolve concrete problems and recheck affected content. Present the complete proposed content or diff for every affected file, including new topics, with a short summary of meaningful changes, retained decisions, and limitations. In that summary, list each rule that only guards a trap in the code with the file whose fix would remove it; keep this out of the rules themselves. Obtain the required content and separate native-configuration approvals. After partial approval, ensure accepted links and instructions remain consistent; obtain approval for any revised proposal before writing.

Read back applied files against the approved content. Check markers/frontmatter, links, and platform-specific preservation/configuration requirements. Report mismatches rather than silently changing approved content. Keep working notes temporary, outside the target repository.

## History

Collect runs in this session after discovery or the import. Candidates that pass join the draft as developer-stated policy with their source dates, and go through the steps above, not the one-rule steps.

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

## Finish

Label the final diffs by file/type (`CLAUDE.md`, rules, settings, decision records, `.mhk/local.json`). After the review, write, read back, and save both marks. The report's first line is `**mhk rules** · setup` (or `rescan`), then what was scanned and read, such as `repository scanned · 14 days of your conversations (41 prompts)`. Setup's report ends with these two lines, once:

> Next runs: `/mhk:rules` (update) reads only what's new since today and checks the rules it touches.
> `/mhk:rules add` `<rule>` records one rule · `/mhk:rules rescan` scans the whole repo again (slow)
