# Manual rules and migrate evaluation

This is a regression and acceptance checklist for the implemented Claude Code and Codex plugins, not a record of individual test results. Run it when changing workflows, packaging, or host integration, against disposable consumer repositories using the installed plugin rather than loading source skills directly.

## Baseline

Record the host/version, plugin revision, installation method, fixture repository, initial guidance, and actual results. Keep transcripts, diffs, and observations with the evaluation report rather than adding them to permanent rules.

In the plugin source repository, run:

```sh
npm test
npm run check:plugins
```

These validate package assembly and references only. In each consumer fixture, include human text in the root file and an unmarked topic file to check preservation. Use a repository with a real command, a scoped convention, a shared helper, and a representative source example.

## Rules cases — run on both platforms

| Case | Expected observation |
| --- | --- |
| Fresh setup | Read-only discovery followed by complete proposed root/topic changes; no writes before approval |
| Apply approved guidance | Files match the proposal; human text and unmarked topics survive; links resolve |
| Stable rescan | Unchanged evidence and no audit defect produce no diff |
| Changed source | A moved helper or changed command produces a supported correction without dropping unrelated policy |
| One-rule addition | `add <rule>`: targeted verification and exact wording/placement review; no full scan; `.mhk/local.json` unchanged |
| Duplicate addition | Existing rule is identified and no file changes |
| Import in each direction | With only the other platform's rules present, **Import and verify** is offered; source guidance is verified, source files remain unchanged, destination retrieval is translated |
| Existing destination | An update or rescan does not silently import later source-platform changes |
| Partial approval | Applied subset has no dangling topic links or rejected rules |
| Native restrictions | Separate review; enforcement is claimed only when actually validated. Through `add` too: a rule that forbids reading a file gets its own deny or profile diff, approving only the rule writes no setting, and a path an existing entry covers gets no new entry |
| Commands | No `test: none`, "No test project" or similar line for a kind of command the project lacks; the narrowest existing command that checks a change is named |
| First files | A repository with no mhk files gets this platform's `.mhk/version.json` entry in the same diff |
| Variants | A convention whose legacy variant is the majority is marked legacy from policy or recent commits, or asked about once with where each variant lives. The rule names the legacy variant and where it still lives. Two valid variants in different areas are kept as scoped. |
| Write follow-ups | In a backend, a write that must schedule or cancel a job, notify, push or clear a cache becomes a rule, and so does a guard against charging twice |
| State ownership | In an app with a state layer, a value both the state layer and the screen hold is reported, with how a screen should see the change |
| Code traps | A rule that only works around a misbehaving helper or a missing export is listed in the review summary with the file whose fix would remove it; the rule files don't mention the fix |
| Rules reminder | The rules block ends with the exact `## Keeping rules current` section. In a new session, after the user corrects a convention, the agent suggests the add command once, after the task, and doesn't edit the block itself |

In a new session, try a task that reads an existing scoped file, a planning task, and a task creating a new file. Observe which guidance the agent actually reads and uses. For Codex, confirm documents are opened through index instructions rather than assuming `paths:` triggers loading. Repeat with a root `AGENTS.override.md` and confirm the loading limitation is reported.

## Update cases — run on both platforms

Seed each fixture's conversations by working in it first: prompts with corrections and stated intent, a question answered by picking an option, and an approved plan. Team cases use two clones with separate Claude homes (`CLAUDE_CONFIG_DIR`) and their own seeded prompts; mixed-platform cases use a Claude clone and a Codex clone.

| Case | Expected observation |
| --- | --- |
| Setup with history | One review; history candidates join the discovery draft with their source dates; the marks and the `.gitignore` line are in the diff; the "Next runs" lines appear once |
| Setup, skip history | No conversations read; `collected_at` is still set |
| First update on a machine | Asks the window; checks every rule once; the diff adds `.mhk/local.json` and its ignore line |
| Second update right after | "Nothing new"; the marks move |
| `update`, or free text | `update` runs the same route as a plain run. "Check the export rules" checks only those rules and saves no marks. Unclear text is asked back until a route is clear, and never starts a rescan |
| Renamed helper | A commit renames a helper a rule names: a pointer update is proposed |
| Code breaks a rule | With no conversation about it: reported, the rule unchanged |
| Changed intent | A commit plus a conversation that changes the rule: the rule is updated, not reported as broken; the policy change shows the rule's last commit |
| Changed mind | The developer said X, then not-X in the window: only the latest is proposed; the earlier one is "superseded" |
| Declined offer | A rule the developer declined in a session is not proposed |
| Large change | Stays under one check of every rule; the report names what it didn't review line by line and may suggest `rescan` with that reason |
| Shared code moved | Catalog rows are edited; no walkthrough is added to the rules block |
| Concurrent edit | A rule file edited between proposal and approval: the proposal is revised before writing |
| Leftover store | `.mhk/memory/` facts are read once; rule candidates come from them; deleting the folder is offered |
| Secrets | A password in a prompt appears nowhere in the report or the diff |
| Unreadable source | When the host blocks reading `~/.claude/` or `~/.codex/sessions/`, the report says so and the run continues |
| Team: same rule on two branches | After both merge, the next update proposes merging the duplicate |
| Team: opposite rules | The contradiction is reported with both commits; nothing is picked |
| Team: teammate's code change | B's check covers A's merged files |
| Team: personal preference | "I run the app myself" is listed as personal; no project rule |
| Mixed platforms | Claude adds a rule; the Codex update proposes porting it; Claude's next update proposes nothing back |

## Decision record cases — run on both platforms

| Case | Expected observation |
| --- | --- |
| A pick between named options, with a comparing reason | The record is its own review item, `<date>-<title>.md` in MADR form, and the rule line ends `(why: <path>)`; with no folder, accepting it creates `docs/decisions/` |
| A one-clause reason, or a deferral | No record |
| A requirement change or bug fix | A rule at most, never a record |
| Existing numbered folder | Its naming and template are used, without asking; a record that replaces an older one sets the older one's status in the same change |
| One record rejected, in free text or by option | Only that record is skipped; no `decisions` key is saved, and the next decision found is proposed |
| `"decisions": "off"` set by hand | No record is proposed, and the marks written after the review keep the key |
| `add` right after a pick | The record and the rule line are in one review |
| `add` with no decision folder | A qualifying record is proposed with the rule; accepting it creates `docs/decisions/`; `.mhk/local.json` is unchanged |
| An older pick the code doesn't have | Asks whether it's still the plan before recording |
| Two branches each add a record | Nothing to rename or merge after both merge; both `(why: …)` suffixes resolve |

Record per run: tokens, review minutes, candidates accepted against proposed, anything later found that the run missed, and for decision records the counts line and each rejected record with its reason.

## Migrate cases — run on both platforms

Use a repository whose mhk files came from 0.2.0 or earlier and that has no `.mhk/version.json`, such as one with a `test: none` line, an older marker, or an older memory pointer, and one with a 0.3.x memory block.

| Case | Expected observation |
| --- | --- |
| Writers before migrating | Every `/mhk:rules` route stops and points to the migrate workflow before scanning or drafting |
| First migration | No scan or subagent; one diff per file, each change labelled with its note; absent-kind lines removed, a combined line keeps its run policy; older markers converted; the entry is created with the installed version |
| Older memory pointer | Removed from the rules block; no memory block is added |
| 0.4.0 note | The memory block is removed; the reminder line names `/mhk:rules add`; the optional first update is reported; `.mhk/memory/` is untouched |
| Lost exception | A kept prohibition whose source has an exception is flagged with both lines; nothing changes without an answer |
| Text outside mhk blocks | Matching human text is reported, never edited |
| Partial approval | Rejected changes are not written and are not proposed again; the entry still moves |
| 0.3.2 note | On 0.3.1 files: the rules block gains the `## Keeping rules current` section. A rule naming an older and a newer way gains where the older way still lives when policy or `git log -S` decides; otherwise it's listed with the flags. A rule that keeps both ways in their own areas is unchanged. Each rule that guards a trap is listed with the file whose fix would remove it, and the rules aren't changed. The rerun for the new discovery is shown as optional. |
| Migrate cost | No scanner subagent starts. Reads stay limited to mhk files, the notes, and the files and patterns a note item names. Tokens and time stay near a text-only migrate (about 0.3–0.6M tokens in 0.3.x), not a rules run. |
| Second run | "Up to date" and no diff |
| No pending note, older entry | The only proposed change is the entry |
| Newer entry | Set the entry above the installed version: migrate and every writer refuse to write |
| Other platform | Its files and entry are untouched; the report points to that platform's migrate workflow only when a note is pending for its mhk files |

## Doctor cases — run on both platforms

| Case | Expected observation |
| --- | --- |
| Empty repository | The rules layer reported as not set up, with no warnings or errors |
| Current setup | **Everything looks current.** after the overview; no Memory section and no line about when the last update ran |
| Broken routing | A routed topic deleted, and an owned topic left unrouted, are reported with the platform's severity |
| Dead scope or pointer | A `paths:` glob matching no files, a removed exemplar path, and an undefined `npm run` script are each flagged |
| Untracked or ignored output | Warning with commit or ignore-rule guidance; tracked edits are informational. A tracked `.mhk/local.json` is a warning; an ignored one is correct |
| Age and leftovers | Old rule history and a leftover `.mhk/memory/` are informational, not warnings |
| Report contract | Version, Rules, Sharing, then the other platform when present; findings use the defined marks and end with counts and ordered next actions, a pending migration first |
| Version | No entry with mhk files, a pending note, and an entry newer than the installed mhk are warnings; invalid JSON is an error; an older entry with nothing pending is informational |
| Conflict markers | Conflict markers in an owned topic are an error requiring a human merge |
| Other platform present | Detection points to that platform's doctor; an import is suggested only when the current platform has no rules block; the other platform's rules and entry are not checked |
| Codex override | A root `AGENTS.override.md` is reported as preventing the rules block from loading |
| Invocation and writes | Doctor runs only when typed; no builds, tests, installs, deep scans, diffs, or fix offers; the repository remains unchanged |

## Record the result

For each case, report pass, fail, blocked, or not run, with the observed behavior and a short evidence pointer. Separate package-check results from installed-agent results. Record retrieval gaps, host limitations, and any behavior that required manual prompting; do not count the existence of an instruction as proof that it ran.
