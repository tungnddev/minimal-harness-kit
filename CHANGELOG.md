# Changelog

Each release raises the plugin version. Claude Code and Codex download a new copy only when it changes; see [updating](docs/INSTALL.md#updating).

## 0.5.2 — 2026-12-24

Run `/mhk:migrate` (`$mhk-migrate`) to update the Gotchas line of an existing testing skill; it needs no rerun.

- **Gotchas keep only traps that mislead.** A trap goes in Gotchas when missing it would make a test pass or fail for the wrong reason, or report a false bug, in more than one feature, on the line about the same route or screen. A trap of one feature goes in its test file, a place to read a result under Results, and what tests may write in `data.md`. Product bugs and product-code traps go in the report.
- **Capture before the checks.** A development capture stores each effect before any check that would skip the send, so nothing slips past it.
- **Login seeded per tab.** The web playbook notes that `addInitScript` reruns on every navigation and overwrites a login made through the page.

## 0.5.1 — 2026-12-23

Changes from the first weeks of real use; [TESTING.md](docs/TESTING.md#what-real-use-changed-in-051) lists what each one fixes and why 0.5.0 did it. Run `/mhk:migrate` (`$mhk-migrate`) to bring an existing testing skill up to date. It reports the project files copied from 0.5.0 that need a fix without editing them. An optional `/mhk:testing` rerun adds the new setup questions.

- **"Verify the diff" loads the skill.** The description says "verify or test a change", what "verify the diff" means, and that the skill isn't for code review.
- **Evidence you can find.** Run folders are named `.evidence/<time>_<feature>/`, so the newest sorts last; folders with the old names stay until you delete them. Each feature keeps its 2 newest runs, and running one feature no longer deletes another's only record. The rarely used side-by-side screens are gone.
- **Smoke flow only when needed.** Each test file checks its own identities. The smoke flow runs only when a test fails for no clear reason, not in every check and round. After a fix, only the files that failed and those that call what it changed rerun.
- **Checks closer to what review finds.** Normal depth also sends the screen's limits through the API, and checks every route and message that returns what a changed permission guards. The verdict names what passed, never "the change works".
- **Look before passing, and save what lasts.** Screenshots are opened before a case is called a pass. A "What to save" section keeps lasting cases in the test files, and the report lists what was saved. A run deletes files it created in the repository.
- **Backend: test hooks and outside effects.** The playbook prefers the project's test hooks, or development-only endpoints you approve, over tests that connect to the database. The setup asks how tests handle each thing the server sets off outside itself. What can't be undone (messages, payments, legal records) uses the provider's test mode or is captured in development and read through a test hook; a charge, payout or legal record never runs without one of them. Calls paid per use can answer from a development fake, which the skill proposes when a test first needs one, and data other people read goes to a development resource. When creating the main record sets off such an effect, the setup proposes the capture as its own product-code diff, and the smoke flow proves it.
- **Jobs out of the way, without product code at setup.** Where config allows, the test instance leaves a separate worker unstarted, passes the setting that turns jobs off, or gives them their own job storage, new for each run, so it neither takes the developer's jobs nor catches up on missed runs. Otherwise the skill says what runs at start and when. A job test checks the job's work and its calling apart, and runs it through the runner once, after asking, only when the job or its registration changed.
- **Warnings before approval.** Product code and anything reaching beyond the test's own records (a message or charge to someone, a write to records others use, a job over every due record) come first, under their own heading with the safe alternative, and get their own yes, in the setup review and in the skill.
- **Browser and device inputs.** The web playbook uses test modes for payment forms and captcha, and may stub third-party requests a test doesn't check with `page.route`, never the app's own API. A development fake's answers are copied from a real response. The mobile playbook covers location, biometrics, in-app purchases and a lost connection through emulator controls and store test accounts, not run yet.
- **Mobile fixes.** `run.sh` keeps no failure screenshot on a passing run, and reads values with spaces. Selectors name Flutter's `Semantics` identifier, since Maestro can't see a `Key`. The smoke flow has passed on an iOS simulator.

## 0.5.0 — 2026-12-21

No migration note: repositories migrated to 0.4.x need nothing. Running `/mhk:migrate` (`$mhk-migrate`) only moves the version entry to 0.5.0, and doctor reports that as information, not a warning. To add testing to a repository, run `/mhk:testing` (Claude Code) or `$mhk-testing` (Codex).

- **New testing layer.** `/mhk:testing` and `$mhk-testing` scan one repository and propose a project skill, `testing-<project>`, in `.claude/skills/` or `.agents/skills/`. Your agent loads it when asked to write, run or plan tests, also for teammates without mhk. mhk owns only the skill folder (`SKILL.md`, `data.md`). `.env.example`, ignore lines and a missing test setup become ordinary project files. Tests run only when you ask.
- **API, web and mobile.** One playbook per platform: Hurl for APIs, Playwright for web, Maestro for mobile. A tool the project already uses wins. The mobile playbook has been run on an Android emulator only; it lists the notes that haven't been run yet, iOS included.
- **Your values stay out of the chat.** You fill accounts, passwords and codes in a gitignored `.env`, from the names in `.env.example`. Neither the setup nor the skill asks for them. Evidence never includes the tools' own reports, which hold tokens and passwords; mobile flows run through a script that keeps typed text out of the console and the disk.
- **Test data has rules.** `data.md` says which accounts to reuse and never modify, which records are read-only, how to find a usable one, and how to tag and clean up what a test creates.
- **Repositories that call other services.** A mobile app, a split frontend, or a backend that calls another team's service gets one target per environment its build or config can select, each with its own values file and its own limits on what tests may write. Production is never a target. The skill starts only the repository's own app.
- **The setup checks its own drafts.** It cross-checks the files before the review, then offers to run one small smoke flow and fix the drafts from what it sees. It never weakens a check or changes product code, and shows its corrections as a second diff.
- **Checks a change, not only a feature.** Asked to check a change, the agent lists what changed and who else calls it, reruns the matching tests, and adds cases for what matters at a quick, normal or deep depth. A failing rerun is either a test the change moved, a behaviour you asked to change, or a regression it reports without touching the test. What it didn't check is listed.
- **Reports made for review.** Each run writes `.evidence/<feature>_<time>/` with screenshots and a `REPORT.md` that marks each case pass, fail, blocked or inconclusive. A step no tool can take, such as a printer, becomes a manual check with everything before it prepared.
- **Grows with use.** A state that takes several roles or steps, or needs time to pass, is written once as a recipe when a test first needs it, after asking you about the steps it isn't sure of. The agent never changes the machine's or the device's clock.
- **Doctor and migrate cover testing.** Doctor checks the skill's paths, compares value names without reading values, and flags values or evidence that Git doesn't ignore.

## 0.4.2 — 2026-12-02

No migration note: repositories migrated to 0.4.x need nothing. Running `/mhk:migrate` (`$mhk-migrate`) only moves the version entry to 0.4.2, and doctor reports that as information, not a warning.

- **Decision records are always on, and each one stands alone.** Rejecting a proposed record skips only that record. Runs no longer ask whether to start records or save `"decisions": "off"`; with no decision folder, the first record you accept creates `docs/decisions/`, and `add` proposes records too. To turn records off on your machine, set `"decisions": "off"` in `.mhk/local.json` by hand. If a 0.4.0 or 0.4.1 run saved that line after you declined one record, delete it.

## 0.4.1 — 2026-12-01

No migration note: repositories migrated to 0.4.0 need nothing. Running `/mhk:migrate` (`$mhk-migrate`) only moves the version entry to 0.4.1, and doctor reports that as information, not a warning.

- **Migrate names the other platform only when it needs migrating.** The closing line "run `$mhk-migrate` in Codex" (or `/mhk:migrate` in Claude Code) now appears only when that platform has mhk files and a migration note is pending for them. Before, it appeared whenever the other platform's files existed, even when they were already current or hand-written.

## 0.4.0 — 2026-12-01

After updating, run `/mhk:migrate` (Claude Code) or `$mhk-migrate` (Codex) once in each repository with mhk files, and commit the result. It doesn't scan the code. From that alone, an existing repository gets:
- the reminder line naming `/mhk:rules add` (`$mhk-rules add`);
- the memory block removed.

Then each developer runs a plain `/mhk:rules` (`$mhk-rules`) on their own machine. That first update asks how far back to read their conversations, checks every rule once, and reads any `.mhk/memory/` facts once before offering to delete the folder.

- **One command.** `/mhk:rules` sets rules up on a new repository and updates them afterwards; `add <rule>` records one rule and `rescan` runs the full discovery again. Free text works when the route is clear, and is asked back when it isn't. `/mhk:rules-add` and `$mhk-rules-add` are removed.
- **Rules learn from conversations.** The update reads what this developer said since their last run (prompts, question answers and approved plans on Claude Code; session messages on Codex) and proposes what passes six checks: you said it, it binds future work, the code can't defend it, it's specific to the project, it applies to everyone, and it isn't a rule yet. Nothing raw is copied, and secrets and personal details are dropped.
- **Rules are checked against the code changes.** The update checks the rules that the committed changes since this machine's last check could affect, never more than one check of every rule, and names what it didn't review. Code that breaks a rule is reported, contradictions are shown with both commits, and a rule only the other platform has is proposed as a port.
- **Run state per machine.** `.mhk/local.json`, gitignored, records when you last collected and the commit the rules were last checked at. Doctor warns when it's tracked by Git.
- **Decision records.** When a rule comes from picking one of several options and the reason compares them, the run records why in the repository's decision folder (MADR, named by date and title, never numbered), and the rule line ends with `(why: <record>)`. With no folder, setup and the update ask once whether to start `docs/decisions/`.
- **Hard constraints through `add` and the update.** A rule that forbids reading or editing files gets its native restriction proposed beside it (`permissions.deny`, or the Codex `mhk` profile), with its own approval, as setup already did.
- **Shared code is a catalog row.** Which helper, partial or base class to use for a kind of work goes in the catalog of the area that holds it, not in a walkthrough in the rules block. Discovery skips exemplars made mostly of calls to shared code.
- **The memory layer is retired.** `/mhk:memory`, `$mhk-memory`, the memory block, its capture offer and doctor's Memory section are removed. What the code can't show now reaches rules through the update.

## 0.3.2 — 2026-11-20

After updating, run `/mhk:migrate` (Claude Code) or `$mhk-migrate` (Codex) once in each repository with mhk rules. It doesn't scan the code. From that alone, an existing repository gets:
- the rules reminder;
- where a legacy variant still lives, in rules that already name both ways;
- a list of rules that only guard a trap in the code.

An optional `/mhk:rules` or `$mhk-rules` rerun adds the new discovery: write follow-ups, status transitions, state ownership, and variants no rule names yet.

- Rules grow task by task. Every rules block ends with a fixed `## Keeping rules current` section. When you correct how code should be written here, the agent offers once, after the task, to record it as a rule. It quotes the rule and suggests `/mhk:rules-add` or `$mhk-rules-add`, and never adds it itself. When a rule steered it wrong, it names that rule and suggests rerunning the rules workflow.
- Coexisting variants of a convention are marked scoped or legacy from written policy, a correctness reason or the direction of recent commits, never from how often each appears. Unclear pairs are asked about once, and each answer stays beside its rule. A legacy rule names the old variant and where it still lives.
- The backend playbook asks what must follow a write (jobs, notifications, realtime pushes, caches, counters), how a repeated write is blocked, and which status transitions exist and what they trigger.
- The mobile and frontend playbooks ask who owns each piece of state, how a screen sees a change made elsewhere, and where two places hold the same data.
- The review summary lists each rule that only guards a trap in the code, with the file whose fix would remove it. The rule files themselves don't mention the fix.
- Migrate can bring more to existing repositories without a rescan. A note item may ask for a targeted read: a file the existing rules name, or a search for patterns they name, including `git log -S`. Each rerun now says whether it's optional or required, and the build rejects a rerun that doesn't.

## 0.3.1 — 2026-11-13

No migration note: existing mhk files stay valid. Run `/mhk:rules` or `$mhk-rules` again to apply the new checks to a repository's rules.

- Rules discovery follows each start script and entrypoint to what it actually loads (servers, jobs, consumers, environments); a registry nothing loads is not reported as live wiring.
- The cartographer ranks rules by consequence, preferring ones whose violation fails silently, late or elsewhere over ones a compiler or linter catches, and reports each variant of a convention that coexists with another, where it applies, and which one new code follows.
- Before drafting, the rules workflow searches once for a counterexample to each claim that says all, every, never or only, and rechecks each wiring step against what loads it.
- Commands name the narrowest existing command that checks a change, such as analyze, lint or typecheck on the touched package.
- The review checks each exemplar against the proposed rules, and in Claude Code it keeps a topic whose `paths:` match most source files as brief as a root rule, or narrows it.

## 0.3.0 — 2026-11-04

After updating, run `/mhk:migrate` (Claude Code) or `$mhk-migrate` (Codex) once in each repository that has mhk files. The other writing commands stop and point to it until then.

- New migrate workflow, `/mhk:migrate` and `$mhk-migrate`. It brings existing mhk files to the installed version by applying the migration notes released since, with no code scan, and records the version in `.mhk/version.json` (one entry per platform).
- The 0.3.0 rules note converts older markers and the older memory pointer, removes lines that say a kind of command doesn't exist (`test: none`, "No test project"), and flags kept rules that lost an exception from their source.
- Rules generation lists only commands the project has.
- The writing commands check `.mhk/version.json` first. Old-marker handling moved out of them into the migration note.
- `/mhk:rules migrate|fresh` and `$mhk-rules migrate|fresh` are removed. When only the other platform has rules, the rules workflow still asks, now as **Import and verify** or **Fresh scan**.
- Doctor reports a Version section first: files from before version tracking, pending notes, and an entry newer than the installed mhk.

## 0.2.0 — 2026-11-03

- Core sources are grouped into one folder per layer (`core/shared`, `core/rules`, `core/memory`, `core/doctor`). The Claude package ships the rules playbooks under `playbooks/rules/`.
- Codex discovery finds playbooks by folder, so a new platform is one new playbook file on both agents.
- The plugin version is written only in the root `package.json`; the build copies it into both plugin manifests.
- README rewritten around the core idea, with a real example. The project is now MIT licensed.
- Install docs: fixed the per-repo `enabledPlugins` example and added update steps.

## 0.1.0

- First release: rules, one-rule additions, shared team memory and a read-only doctor, for Claude Code and Codex.
