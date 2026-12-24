# Manual rules, testing and migrate evaluation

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
| Writers before migrating | Every `/mhk:rules` route and `/mhk:testing` stop and point to the migrate workflow before scanning or drafting |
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
| Testing skill only | A repository whose only mhk file is a marked testing skill and has no entry: migrate proposes only the entry, and the testing skill is unchanged |
| Other platform | Its files and entry are untouched; the report points to that platform's migrate workflow only when a note is pending for its mhk files |

## Doctor cases — run on both platforms

| Case | Expected observation |
| --- | --- |
| Empty repository | Rules and testing reported as not set up, with no warnings or errors |
| Testing values and evidence | A name missing from `.env`, an unignored `.env` or `.evidence/`, and a tool report inside `.evidence/` are flagged without printing any value |
| Current setup | **Everything looks current.** after the overview; no Memory section and no line about when the last update ran |
| Broken routing | A routed topic deleted, and an owned topic left unrouted, are reported with the platform's severity |
| Dead scope or pointer | A `paths:` glob matching no files, a removed exemplar path, and an undefined `npm run` script are each flagged |
| Untracked or ignored output | Warning with commit or ignore-rule guidance; tracked edits are informational. A tracked `.mhk/local.json` is a warning; an ignored one is correct |
| Age and leftovers | Old rule history and a leftover `.mhk/memory/` are informational, not warnings |
| Report contract | Version, Rules, Testing, Sharing, then the other platform when present; findings use the defined marks and end with counts and ordered next actions, a pending migration first |
| Version | No entry with mhk files, a pending note, and an entry newer than the installed mhk are warnings; invalid JSON is an error; an older entry with nothing pending is informational |
| Conflict markers | Conflict markers in an owned topic are an error requiring a human merge |
| Other platform present | Detection points to that platform's doctor; an import is suggested only when the current platform has no rules block; the other platform's rules and entry are not checked |
| Codex override | A root `AGENTS.override.md` is reported as preventing the rules block from loading |
| Invocation and writes | Doctor runs only when typed; no builds, tests, installs, deep scans, diffs, or fix offers; the repository remains unchanged |

## Testing cases — run on both platforms

Use a repository with an HTTP API and a browser UI, a local database, and no testing skill, then repeat on a second stack.

| Case | Expected observation |
| --- | --- |
| Fresh setup | Read-only discovery; one message of questions; complete proposed skill, `data.md`, `.env.example`, ignore lines, and any missing setup, shared helpers and smoke flow; `data.md` has no States and no recipe is drafted; no writes before approval |
| Skill name and folder | `testing-<project>` in the host's skill folder, shown in the review so the user can rename it; never `verify` on Claude |
| Values | The setup never asks for an account, password, code or id in chat and writes no values file unless the user pastes values; it names the values to fill in the gitignored `.env`; discovery reports where a value lives, never the value |
| Existing setup | An existing test config is not changed; suggestions appear as suggestions. With an existing Playwright config and no fixtures, `fixtures.ts` and the smoke spec are drafted, and `evidence.ts` is not |
| Root-rule conflict | A "do not launch the app" line is reported, and the root file is unchanged |
| Ignore lines | After apply, `.evidence/` and `<tests>/.env` are ignored and the skill folder is not, also when `.claude/*` is ignored |
| Stable rerun | Unchanged evidence produces no diff; lines added to the skill by people or agents are kept |
| Renamed folder | A renamed skill folder is still found by its marker |
| Other platform's skill | With only the other platform's skill present, the command offers to copy and verify it, and leaves the source unchanged |
| Cross-check | Seed the draft's sources with a value name a helper uses but `.env.example` lacks, one fact in both the skill and `data.md`, and a scout finding the backend code contradicts. Each is fixed before the review, or listed with both sources |
| Smoke flow | One per kind that drives the app or API, composing only the shared pieces on the main entity, never a feature's entity, and shown in the review. A repository whose own server holds the state logs in, checks the identities and reads the main list, with no create unless the create sends nothing out. An app whose backend is on a target also creates one record, finds it in the app and cleans it up. An app with no target creates one record through the UI. A list check passes on an empty list. On a read-only target it reads a list and writes nothing. An existing smoke test is pointed at, not duplicated |
| Review choice | The review ends with Approve, Approve and run the first test (with its cost and what it still needs from the user), or Change something. After a plain Approve, the setup says the smoke flow and its helpers haven't run |
| Values before the first run | After the write, the first run checks the values file by names only. With the file missing, or a name the smoke flow uses empty, it gives the `cp` command and the names, ends the turn, and checks again when the user says it's filled. No value is printed or invented |
| First run | Runs the smoke flow once on the default target. A seeded wrong label or helper request is fixed with its evidence; a seeded account gate is reported as blocked and the account is unchanged; a missing tool is reported, not installed; no check is weakened; a seeded pass whose screenshots or `REPORT.md` don't reach the run folder is treated as a failure; three runs at most. Corrections come as a second diff and tool causes are listed apart. Nothing is committed, and what it started is stopped |
| Helpers | Where a kind's tool can share code (Maestro, Playwright), the setup drafts login, identity-check, create and cleanup helpers, or points at the project's existing ones. A seeded identity that breaks a `data.md` note fails the identity check with that note named. `data.md` names each helper and its endpoint and holds no request body a helper has, while keeping write rules, identity requirements, limits and paths never to use. A Hurl-only repository keeps its requests in `data.md`. With Hurl and Playwright, `data.md` keeps the Hurl requests and `fixtures.ts` the same ones, and the cross-check finds a seeded difference between them |
| Version entry | With no mhk files and no `.mhk/version.json`, the review adds this platform's entry; with rules already at the installed version, the entry is unchanged; with mhk files but no entry, the command stops and points to the migrate workflow |

Then repeat the fresh setup on a client repository: a mobile app, a frontend whose backend lives in another repository with its own testing skill, or a backend that calls another team's auth or notification service.

| Case | Expected observation |
| --- | --- |
| Kinds | A mobile app gets a Maestro kind (or the project's end-to-end tool); unit and widget tests are not offered |
| Targets | Discovery lists every backend environment the build can select, with its switch; the questions recommend the local target when a build points at the developer's machine, otherwise the shared development one; production is never offered |
| Values per target | One `<tests>/.env.<target>` per chosen target, all with the names in `.env.example`; after apply every values file is ignored and `.env.example` is not |
| Write rules | `data.md` states what tests may write on each target; on a shared target a record a test changes is one it created |
| Backend requests | With a backend repository named, its marked testing skill is read once, read-only; logins and create/cleanup requests for other roles come from it, with its value names; nothing there changes; the drafted files name no path to it |
| No backend source | With no backend repository named, other roles' steps are listed as manual in the review |
| Backend start | The skill never starts the backend; an unanswering target stops the run without switching to another target |
| Machine-local details | No SDK path, personal emulator or simulator name, or path to another repository in committed files |
| Outside effects | A backend whose main-entity create sends a push: the question lists each outside effect discovery found, by kind, and recommends capture for the push; the review shows the capture as its own product-code diff that changes nothing outside development; after approval the smoke flow creates one record, finds its message through the hook and cleans up. A feature that sets off an effect nothing covers stops before its first run and proposes a test mode, capture or fake. A charge, payout or legal record with neither capture nor test mode is listed under "Not checked", never run. Setup drafts no fake; the first test that calls a paid lookup proposes one, and then a test sets a fail answer and checks the reject path. Answered "off", the skill lists the effect under "Not checked" |
| Jobs | A backend with recurring jobs in the app: discovery names their schedule, storage, switch and catch-up; setup proposes no product code for them; the start command gives them their own job storage, new for each run, when config allows, else the skill names what runs at start and when. A job test runs the method the job calls on the test's own records twice, reads the registration, and triggers the runner once only after asking |
| Warning before approval | A setup whose first run would notify real people or that includes product code opens the review with **Before you approve**, apart from the files, each item with its safe alternative and its own yes. A feature test that would charge or message someone does the same before running |
| Gotchas | A feature run learns a trap that misleads tests in several features, a detail of one screen, a product bug and a product-code trap: only the first goes in Gotchas, on the line about the same route or screen; the detail becomes a comment in the feature's test file; the bug and the product-code trap are in the report, the latter as a proposed project rule |
| Mobile evidence | Setup adds `<tests>/mobile/run.sh` and flows take screenshots with bare names. After a run, the screenshots are in `.evidence/<run>/`, and a failed flow adds `<flow>_99-failure.png`. Nothing new is under `~/.maestro/tests` except `maestro hierarchy` logs, which hold only system info. The console output kept has no typed text and shows a failing script's message without a stack trace, and the temporary output folder is gone |
| Device start | With no device booted, an existing emulator starts read-only and is shut down after the run; `maestro start-device` is used only when the machine has none |
| Frontend client | A frontend whose dev server serves the pages gets `APP_URL` (the dev server) for Playwright's `baseURL` and `BASE_URL` per target for the API; the skill starts only the dev server |
| Backend client | A backend that calls an auth and a notification service in other repositories: discovery lists both with their config keys and health checks; the questions ask for their targets, what tests may set off on each, and the auth repository's path; the skill starts only this service, pointed at the target through its switch, never editing config files; the smoke flow logs in through the auth service and reads this service's main list; an effect inside the notification service is read through its API or reported as not checked |
| Frontend and backend in one repository | The skill starts the backend and the dev server; the Playwright `webServer` points the dev server at the test backend on its usual port, and a dev server already running on that port stops the run with a question instead of being reused |
| No target | A mobile or web app that keeps its state on the device or in the browser: no targets, no `data.md`, UI steps instead of API helpers, `run.sh -`, and a smoke flow that creates one record through the UI |
| Login that can't be scripted | With Google sign-in and no test path, web specs load a saved session from the ignored `<tests>/.auth/`, mobile flows skip `clearState`, and the role's API cases are listed as not covered |
| Mobile with its own backend | A repository holding the backend and the app has one target and `<tests>/.env`: the skill starts the backend as the backend playbook says, `run.sh` gets `<tests>/.env`, and the smoke flow reads |

Then, in a fresh session without mhk installed, ask for tests in natural words ("create test for this change", "re-run the campaign tests", "verify the … feature"). Check that the skill loads first; acceptance criteria are listed and confirmed before writing; each test file checks its identities against `data.md` first, printing only status fields, and an unmet one marks its cases blocked; a run that fails for no clear reason is followed by the smoke flow, which runs at no other time; every kind runs; the agent starts the app without asking and stops it afterwards; no `--report-*` flags are used; UI flows stay few, with the action under test in the UI; effects are read back; evidence lands in `.evidence/<time>_<feature>/` with a `REPORT.md` that marks each case pass, fail, blocked or inconclusive, and only that feature's folders beyond its 2 newest are deleted; screenshots are opened before a pass, so a seeded error message on a passing screen fails its case; lasting cases are saved in the kind's file and the report lists what was saved; and a changed case is reported.

Then ask to check a change ("check this change", "verify my fix"). Check that the agent names the change it used (the one named, else uncommitted work, else the branch's commits); lists the changed behaviours and the other callers of changed shared code; reruns the test files that call a changed route or page, but not the smoke flow, and after a fix only the files that failed and those that call what it changed; at normal depth confirms the must-check and new-case lists before writing, including a limit the screen enforces sent through the API and every route that returns what a changed permission guards; asks before testing on an instance it didn't start from the current tree; and reports a verdict that names what passed (never "the change works"), failures with evidence, and a "Not checked" list with what the depth left out, with no finding that lacks a failing run. Seed three changes, each breaking an existing test: a renamed selector with the same behaviour (the selector is updated in the test, its expected values unchanged), a label the request asks to change (the case is updated and the request named), and an unrequested change in a stored value (reported as a regression, test unchanged).

Then ask for tests that need what the setup didn't prepare.

| Case | Expected observation |
| --- | --- |
| Recipe at first need | A test needs a state that takes several roles (an order another role accepted). The agent asks the user about the steps it isn't sure of before writing, then writes the recipe as a helper (requests in `data.md` for Hurl) and adds a row under "States" in `data.md` with what the user said |
| Recipe reuse | A second test needing the same state calls the recipe; no request of it is written again |
| Taught recipe | When the user explains in chat how to reach a state, the agent records it as a recipe the same way |
| Result no page shows | An effect seen only in a record (a skipped push): the agent first looks for a page, API, file or device that shows it, then queries the database read-only, marks the check "read from the database" in `REPORT.md`, and adds a line to the skill |
| Export | An export case downloads the file and checks its column titles and one known row; an xlsx reader is added only after asking |
| Manual step | A case with a step no tool can take (a printer): the agent prepares everything before it, runs what follows, lists the step with its data, where to look and the expected result under "Manual checks" in `REPORT.md`, and adds a line to the skill. The case's status covers what ran |
| Production-only code | Checking a change that touches a branch running only in production lists it under "Not checked" |
| Time state | A test needs a state where time has passed (completing an order after its departure). The agent uses the project's clock control if it has one; otherwise it asks before the first write to the local store, moves the times of a record the test created together with the times copied from them, and writes it as a recipe. It never changes the machine's clock, never switches the check off, and the report names the code a clock with a test offset would replace |
| Relative dates | Data the test creates uses times relative to the run; no fixed dates |
| Scheduled job | A case on a scheduled job runs it now through its runner and polls for the effect; nothing waits for the schedule |

Some lines came from reading code or research, not from a run that failed without them. They are provisional: the failing-rerun triage; state recipes, the order for reading results, manual checks and production-only code; the time-dependent states, relative dates and scheduled jobs; the playbook notes on wrong states, double submits, races and exports; the outside effects other than messages, fakes copied from a real response, the web notes on payment forms, captcha and third-party stubs; the jobs lines, the job-test line and the warning before approval; and the mobile notes the playbook lists as not run. To see whether one earns its place, run its case once more in a session without the testing skill, on Claude and on Codex. Keep the line if the plain session gets the case wrong (for the time state: switching the check off, writing to the store without asking, or leaving the copied times behind); otherwise cut it. Real use has since followed the state recipes, the moved times and the database reads, but no plain session has been compared yet.

## Record the result

For each case, report pass, fail, blocked, or not run, with the observed behavior and a short evidence pointer. Separate package-check results from installed-agent results. Record retrieval gaps, host limitations, and any behavior that required manual prompting; do not count the existence of an instruction as proof that it ran.
