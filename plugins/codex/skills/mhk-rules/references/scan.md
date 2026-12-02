<!-- Generated from adapters/codex/package/skills/mhk-rules/references/scan.md.tmpl; edit core/ or adapters/ and run npm run build:plugins. -->

# Route: setup and rescan

Read this for setup, when Codex has no owned rules, and for `rescan`.

## Choose the source

| Situation | Behavior |
| --- | --- |
| Owned Codex output exists (rescan) | Re-verify and converge it with the [repo-cartographer.md](repo-cartographer.md) method. Do not automatically import later Claude changes. |
| Claude mhk output exists, owned Codex output does not | Ask once, before any deep analysis: **Import and verify existing Claude rules (recommended)** or **Fresh scan with Codex**. Wait for the answer. |
| Neither exists | Fresh scan. |
| Only human-authored guidance exists | Treat it as policy and context. Fresh scan, adding owned output alongside it where safe. |

"Import and verify" is recommended because it starts from a curated inventory; it is still the user's choice. When the invocation already makes the choice, such as importing Claude rules again or a fresh scan, follow it without asking. To import, follow [import.md](import.md); if the Claude sources are missing, report that and do not invent an import. A fresh scan follows [repo-cartographer.md](repo-cartographer.md), preserving human guidance and ownership boundaries. **Choosing is not approval to write.**

A clean Claude harness or a clean doctor result on either platform is not verification. The doctors check surface health only.

Fresh scans must work with no Claude files present and no Claude plugin installed.

## Workflow after selection

1. Load the selected reference and each playbook in `playbooks/`, beside this reference, that matches a live package. Establish the protected-path baseline before verification and review.
2. Verify (import) or discover (scan) candidates read-only, producing the working report defined in [repo-cartographer.md](repo-cartographer.md). Read-only is an instruction here, not a tool-enforced sandbox; do not claim isolation. Discovery never reads conversations, session files, `.mhk/memory/` or personal memory stores.
3. Resolve ambiguities that affect canonical exemplars, policies, or conflicting output (competing exemplar clusters, unresolved import items).
4. Apply the candidate verification and selection steps below, then draft the root block from [AGENTS_TEMPLATE.md](../assets/AGENTS_TEMPLATE.md) and detailed documents from [RULES_TEMPLATE.md](../assets/RULES_TEMPLATE.md). Templates show shape, not facts. The root block holds a short repository description, verified common commands with working directories, essential guardrails, and the detailed-rule index; exemplars or consequential uncertainty only where useful, preserving in-band human resolutions beside their relevant guidance.
5. If any hard constraint exists, evaluate native restrictions separately with [permissions.md](permissions.md).
6. Collect from conversations (below) and add its candidates to the draft.
7. Audit the complete rendered draft with the audit steps below, revise and recheck affected guidance, then present the review.
8. Obtain independent approvals for rule content and for native configuration.
9. Re-read, apply, validate, and save both marks.

## Rescan

Re-verify existing Codex items and look for relevant new discoveries with the [repo-cartographer.md](repo-cartographer.md) method, passing it the existing items so its report accounts for each source item and its disposition. Compare current evidence with every owned item — root-block lines, index rows, `.mhk/rules/` files, catalog rows, exemplars: correct stale locations and commands with targeted reads, without a prevalence census. Preserve verified wording, filenames, ordering, and human resolutions by default, including in-band `divergence resolved` comments unless the clusters have materially changed. The shared audit may propose a justified correction or consolidation with each original item accounted for, the reason, and the destination of retained meaning. Unchanged evidence and no concrete audit defect mean no diff. Remove obsolete or redundant owned content only with evidence/reason and approval.

### Select and check

Use the cartographer's compact report to choose useful overview guidance. Keep the target repository read-only until approval. Reuse its sources; make targeted reads only where a consequential claim is unsupported or unclear. Search once for a counterexample to each claim that says all, every, never or only, and recheck each wiring step against what actually loads it. For each variant pair the report leaves open, check which variant recent commits add with a read-only history search, such as `git log -S`. Ask once about every pair that stays unclear, showing where each variant lives, and keep each answer as a brief in-band comment beside its rule. Do not repeat the scan or require a separate evidence/decision table.

Check that named paths, commands, and APIs have support. Preserve command working directories and prerequisites. List only commands that exist; omit a missing kind instead of stating that it is absent. Name the narrowest existing command that checks a change, such as analyze, lint or typecheck on the touched package. Distinguish inspection from execution. Keep observed preferences scoped, preserve explicit policy and known exceptions, and describe exemplars by the aspect they illustrate. Ask only for consequential missing information or project intent, respecting settled decisions. Omit weak new claims; account for unresolved existing items rather than silently dropping them.

### Render concise guidance

- Put the repository overview, useful commands, essential cross-cutting rules, and topic routing in the `AGENTS.md` rules block, ending with its fixed `## Keeping rules current` section. Omit unnecessary sections.
- Name a legacy variant and where it still lives in the rule that replaces it, so nearby code isn't copied.
- Put scoped rules, compact reuse tables, and relevant exemplar pointers/wiring in `.mhk/rules/<topic>.md`, translating applicability into `paths:`. Keep each detail in one home; leave implementation details in source code.
- Prefer a short instruction or purpose plus a source pointer. Retain policy provenance, settled choices, and exceptions that change its meaning. Omit confidence labels, counts, scan history, and routine evidence from coding context.
- Preserve useful existing wording, filenames, ordering, and human content. Explain corrections, consolidations, and proposed removals. Unchanged supported guidance should produce no diff; shortening is not permission to discard confirmed requirements.

For every `.mhk/rules/` document, add a row to the `### Detailed rules and catalogs` table in `AGENTS.md`: the finding's `task` (including creating new files), optional path predicate from `applies_to`, specific coverage from `summary`, and a direct relative link.

For example:

```
| Creating or editing UI/presentation code — screens, widgets, dialogs (`**/presentation/**`) | shared design-system widgets, dialogs, list views, and formatters to reuse | [ui-catalog](.mhk/rules/ui-catalog.md) |
```

Tell Codex to read matching documents during planning and before creating or editing files, without opening every document on every task. These files are not loaded automatically; the index is their retrieval route. A short consequential guardrail can live in the relevant row instead of being repeated above the table. Preserve its scope, and identify any relevant exemplar in the coverage column.

For every hard-constraint finding, retain its instructional rule and pass `operation`, `pattern`, `reason`, and `evidence` to [permissions.md](../references/permissions.md). Evaluate native restrictions separately and obtain independent approval for configuration changes. A rule sentence does not establish enforcement; report unsupported, unverified, advisory, and inactive restrictions accurately.

### Review and apply

Read the root and topic documents together before approval, including relevant human guidance. Check working pointers, supported wording, important exceptions, obvious contradictions (including human guidance, such as "follow the surrounding code", that leads to a legacy variant), and duplicate meaning. Check each exemplar against the proposed rules; if it breaks one, choose another or name the deviation. Consider ordinary work and new-file creation: can the agent find the necessary guidance without unrelated documents? Keep this a brief review, not a full application audit or mandatory task-size report.

Check the selected instruction files and `AGENTS.md` index within the target repository. Its task rows must support planning/new files and route consumers to relevant `.mhk/rules/` documents without unrelated catalogs. This is model-directed retrieval, not automatic glob loading. Respect instruction conflicts and host limits; report important gaps or unavailable external context without adding another reference directory.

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

- Session files under `~/.codex/sessions/` in the window whose `session_meta` `cwd` is this repository or a folder inside it: user messages, and for a bare pick such as "apply 2", the assistant message just before it.
- Never Codex's own memories.

The other platform's rules, read-only: the rules block in `CLAUDE.md` and the topics in `.claude/rules/`.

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
- The record states the problem, each option with its main pro and con as stated then, and `Chosen option: "<option>", because <reason>`. The reason is the developer's words, else "recommended by the agent, accepted" with the agent's reason. `date` is the date of the choice. Omit `decision-makers`. More Information: "Recorded by `$mhk-rules` from <source>, <date>."
- The rule line ends `(why: <record path>)`. For an existing rule, that suffix is the only change.
- A choice from an older conversation whose option the code doesn't have yet: ask whether it's still the plan before recording.
- A record that replaces an older one sets the older one's status to `superseded by <file name>` in the same change. Change nothing else in an accepted record.
- Report under "Decision records": each record with its rule line, then "decisions found · records proposed · accepted".

Each record is its own review item. Rejecting one skips only that record; never save it as a setting or stop proposing later ones. With no decision folder, the first accepted record creates `docs/decisions/`. Record nothing when this platform's entry in `.mhk/local.json` has `"decisions": "off"`, which only the developer sets.

## Finish

The report's first line is `**mhk rules** · setup` (or `rescan`), then what was scanned and read, such as `repository scanned · 14 days of your conversations (41 prompts)`. Setup's report ends with these two lines, once:

> Next runs: `$mhk-rules` (update) reads only what's new since today and checks the rules it touches.
> `$mhk-rules add` `<rule>` records one rule · `$mhk-rules rescan` scans the whole repo again (slow)
