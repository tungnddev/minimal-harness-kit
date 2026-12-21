# Testing

This guide describes the testing workflow shipped in the Claude and Codex packages, and why it works the way it does. For installation, see [INSTALL.md](INSTALL.md); for source layout, targets and package checks, see [ARCHITECTURE.md](ARCHITECTURE.md#testing). Acceptance checks are in [GENERATION_EVAL.md](GENERATION_EVAL.md).

The aim is less manual testing: the agent prepares the data, runs the tests and reports with evidence, and a person reviews the report.

## Set up

Run `/mhk:testing` in Claude Code or `$mhk-testing` in Codex, once per repository. It scans, asks once for what the code can't show, and proposes every file as a diff.

| File | Git | Purpose |
| --- | --- | --- |
| `SKILL.md` in `.claude/skills/testing-<project>/` or `.agents/skills/testing-<project>/` | committed, owned by mhk | How to run, design and report tests here, and the project's traps |
| `data.md` beside it, when tests run against persistent state | committed, owned by mhk | Which data tests may use, and how |
| `<tests>/.env.example` | committed | Names of the values tests need |
| `<tests>/.env`, or one `<tests>/.env.<target>` per target | gitignored | The values. You fill them |
| Test setup, shared helpers and a smoke flow, only when missing | committed | Ordinary project files once approved |
| `.evidence/<feature>_<time>/` | gitignored | What each run leaves: screenshots, small text proofs and `REPORT.md` |

`<tests>` is the project's own tests folder, or `e2e/` when it has none. A rerun finds the skill by its `<!-- mhk:generated -->` marker, keeps the lines you and your agent added, and proposes a change only with evidence.

The review ends with **Approve**, **Approve and run the first test** or **Change something**. The first run executes only the smoke flow: the logins, the identity checks and the main entity. Drafted requests come from reading code and have never been called, so this is where a wrong label or field shows up.

## Use

Ask in ordinary words. The skill loads by its description, also for a teammate without mhk.

| Ask | What happens |
| --- | --- |
| "Create tests for this feature" | Lists the acceptance criteria and waits for your confirmation, then writes and runs the tests |
| "Re-run the order tests" | Runs every kind that exists for the feature: API, web and mobile |
| "Check this change" | Lists what changed and who else calls it, reruns the matching tests, and adds cases for what matters. Say `quick` or `deep` to change the depth |

Each case in `REPORT.md` is **pass**, **fail**, **blocked** (a prerequisite stopped it) or **inconclusive** (it ran but couldn't show the result). "Manual checks" lists the steps left for a person, and "Not checked" lists what a change check left out.

Writing tests is the slow part, at about ten minutes for a feature in trials. Rerunning API and web tests takes seconds, plus about a minute for the report; mobile flows are slower.

## Decisions and reasons

| Topic | Decision | Why |
| --- | --- | --- |
| Trigger | Tests run only when you ask: no root-file line, hook or CI step | In trials the skill's description was enough to load it from natural prompts |
| Skill name | `testing-<project>`, one skill at the repository root, never `verify` | The project part avoids clashes in sessions with several repositories. A skill in a subfolder loads only after the agent touches a file there. A project skill named `verify` replaces Claude Code's bundled one |
| What the prompts hold | Limits, the report's shape and project facts. How to test is left to the model unless a run showed it getting that wrong | A fixed method goes stale as models improve |
| Expected values | From the requirement, never from the code; a disagreement is reported | Reading them from the code hides the bug. In a trial this showed a date that differed from the requirement |
| App lifecycle | The agent starts the app without asking and stops only what it started. It asks before using an instance it didn't start | Asking first cost minutes and the answer was always yes. An instance already running may be an older build |
| Values | You fill the values file; nothing asks for them in chat | Chat transcripts are stored |
| Tool reports | Never kept as evidence, and the flags are named in the skill | Playwright, Hurl and Maestro reports hold tokens and typed passwords. "Leave report options alone" didn't stop the agent; naming the flags did |
| One home per request | A shared helper where the tool can share code; `data.md` for Hurl, which can't | A request written twice had to be fixed twice |
| Unique data | A `run` number passed on the command line, eight digits with no leading zero | Told only "use unique values", the agent wrote fixed ones. Hurl drops a leading zero |
| Action under test | Through the UI; everything around it through the API | Told only "prepare state through the API", the agent also replaced the submit it was meant to test |
| Reading results | The page, API, file or device first; a read-only database query last, marked in the report | A database read can pass while a person sees nothing |
| Smoke flow | The main entity only, never a feature. An app whose backend is elsewhere also creates one record | Only a create found in the app proves that the app and the API reach the same backend. When a test fails for no clear reason, the smoke flow tells a broken setup from a broken feature |
| Passing without evidence | Counts as a failure in the first run | Flows once passed while no screenshot reached the run folder |
| Failing reruns | Moved selector: update the test. Requested behaviour change: update the case and name the request. Anything else: a regression, test unchanged | Without this, the agent can report intended behaviour as a bug, or edit the expectation and hide a regression |
| State recipes | Written when a test first needs the state, after asking about unsure steps; the setup writes none | The setup can't know which states features will need, and a recipe drafted then would be a guess that never ran |
| Production | Never a target. Cases that need a service with no other environment are not covered; no mocks for now | |
| Change checks and code review | They complement each other. A finding needs a failing run | Timing, failures midway and conventions stay with review |

## Playbooks

mhk ships one playbook per platform in `core/testing/playbooks/`, read only at generation time. The method shared by every kind lives in the skill template. Each playbook has the same sections, and each section fills one part of the generated skill:

| Section | Fills |
| --- | --- |
| Applies when | Discovery: how to recognize the platform |
| Ask | The questions only the user can answer, such as devices |
| Start/stop, Run | Layout and run |
| Design | The design lines for this kind |
| Evidence | What proof looks like for this kind |
| Tool notes | Gotchas: the default tool's quirks |
| Setup if missing | The drafted setup, helpers and smoke flow |

| Playbook | Default tool | Status |
| --- | --- | --- |
| `backend.md` | Hurl | Run in trials |
| `frontend.md` | Playwright | Run in trials, on desktop |
| `mobile.md` | Maestro | Run on an Android emulator. iOS and the notes its header lists are not run yet |

A tool the project already uses wins over the default: discovery answers the same sections from its config, and the review marks those lines as not trial-tested.

### Add a platform or a tool

A new platform is one new file with these sections; the build needs no change. Some UI lines repeat across playbooks. That is accepted, because the generator reads only the ones that match and each must make sense alone.

| Project type | Change |
| --- | --- |
| Desktop app (Electron) | Add `desktop.md`: each test launches the built app with Playwright's `_electron.launch`. Native menus and file dialogs aren't in the DOM |
| CLI tool | Add `cli.md`: build once, run each case in a temporary folder, check exit code, output and files. No screenshots, and often no `data.md` |
| gRPC service | Add tool notes to `backend.md` (`grpcurl`). GraphQL needs nothing new |
| Another tool for a covered platform | Add a section to that platform's playbook |

## Manual checks: collect now, automate later

A step no tool can take doesn't stop a case: the agent prepares everything before it and hands the step over in `REPORT.md`, and the skill collects the ones that recur. Automate one only when it keeps recurring and a route below costs less than doing it by hand.

| Step | Now | Possible route |
| --- | --- | --- |
| A push the backend sent or skipped | The record the code writes, read from the database | An API or log line the project adds |
| Push arrival | Android: `adb shell dumpsys notification`. iOS: delivery to a simulator. Neither run yet | A device farm for behaviour on real phones |
| The payload sent to a push service | Manual, on a phone | The service's dry run, such as FCM `validate_only` |
| A camera or OCR step | The gallery when the app allows it, not run yet; otherwise manual | An image in the emulator's virtual camera scene |
| A printer or card reader | Manual | The device SDK's preview or a fake printer |
| A service with no test environment | Not covered; manual where a person can do it | Recorded responses or a fake service, which would reopen "no mocks" |
| Code that runs only in production | Not checked | A development switch the project adds |
| A state that needs time to pass | Times moved on a record the test created | A clock with a test offset in the project's code |
| A screen that reads the device's own time | Manual | |

## States that need time to pass

Some states exist only after time has passed, such as an action allowed only after a start time. The tempting shortcut is to switch the check off, which leaves it untested and can ship it disabled. The skill prefers the project's own clock control. Without one, it moves back the times of a record the test created, together with any times copied from them, and asks you before the first write to the store. It never changes the machine's or the device's clock.

The report names the code that a clock with a test offset would replace. An offset is better than a frozen clock, which can hang code that waits and drift from the database. Adding one stays your choice.

What other teams do (researched December 2026):

| Technique | Where time is controlled | Cost |
| --- | --- | --- |
| An injected clock: [Java `Clock`](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/time/Clock.html), [.NET `TimeProvider`](https://learn.microsoft.com/en-us/dotnet/core/extensions/timeprovider-testing), [Dart `clock`](https://pub.dev/packages/clock) | App code | Every direct time read has to change |
| Travel per test: [Rails `travel_to`](https://api.rubyonrails.org/classes/ActiveSupport/Testing/TimeHelpers.html) | App process | Doesn't reach the database or the browser |
| [Stripe test clocks](https://stripe.dev/blog/test-clocks-how-we-made-it-easier-to-test-stripe-billing-integrations) | The product, as an API for testers | A platform investment |
| [An offset stored in the database](https://testdouble.com/insights/fake-time-in-a-postgres-database-for-testing-efficiency) | App and database together | Every `now()` call is replaced |
| [Back door manipulation](http://xunitpatterns.com/Back%20Door%20Manipulation.html): set the state directly | Data | Ties tests to the schema, so wrap it in helpers |
| [Playwright `page.clock`](https://playwright.dev/docs/clock), [Cypress `cy.clock`](https://docs.cypress.io/api/commands/clock) | Browser | Doesn't reach the server |
| [libfaketime](https://github.com/wolfcw/libfaketime), or changing the machine's clock | Operating system | Changing the clock is global, so tests run one at a time; a device needs root |
| Run the job now: [Hangfire](https://docs.hangfire.io/en/latest/background-methods/performing-recurrent-tasks.html), [Temporal](https://docs.temporal.io/develop/typescript/testing-suite) | Job runner | A test server can differ from the real one |

See also Mark Seemann on [test-double clocks](https://blog.ploeh.dk/2022/06/27/test-double-clocks/) and GitLab on [time-sensitive flaky tests](https://docs.gitlab.com/development/testing_guide/unhealthy_tests/).

## Next

- iOS simulators, extra devices and the mobile notes not run yet.
- Reruns of client-repository skills, and runs on a shared target.
- Cutting the provisional lines that trials never show firing ([GENERATION_EVAL.md](GENERATION_EVAL.md) lists them).
- Only if needed: runs across several repositories, screenshot comparison once a feature has more than about ten screens, an automatic trigger ([NEXT_PHASE.md](NEXT_PHASE.md)), and a dedicated test database.
