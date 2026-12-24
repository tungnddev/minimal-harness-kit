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
| Test support in the app, only when you approve it on its own | committed | Product code: in development only, a capture that stores what can't be undone (messages, payments, legal records) instead of sending it, read by a test hook, and fakes that answer paid calls with an answer the test sets, proposed by the skill when a test first needs one |
| `.evidence/<time>_<feature>/` | gitignored | What each run leaves: screenshots, small text proofs and `REPORT.md`. The 2 newest runs of each feature are kept |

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

Writing tests is the slow part: in real use, an agreed case list became a report in 2 to 9 minutes, the tests written and run. Rerunning API and web tests takes seconds, plus about a minute for the report; mobile flows are slower.

## Decisions and reasons

| Topic | Decision | Why |
| --- | --- | --- |
| Trigger | Tests run only when you ask: no root-file line, hook or CI step. The description names "verify or test a change" and says that "verify the diff" means running it | The description loads the skill from natural prompts. Without the "verify" wording, "verify the diff" loaded nothing and the agent only read the code |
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
| Smoke flow | The main entity only, never a feature. An app whose backend is elsewhere also creates one record. It runs at setup and when a test fails for no clear reason, never as part of a check; each test file checks its own identities | Only a create found in the app proves that the app and the API reach the same backend. When a test fails for no clear reason, the smoke flow tells a broken setup from a broken feature. Run every round, it only repeated what it sets off |
| Passing without evidence | Counts as a failure in the first run | Flows once passed while no screenshot reached the run folder |
| Failing reruns | Moved selector: update the test. Requested behaviour change: update the case and name the request. Anything else: a regression, test unchanged | Without this, the agent can report intended behaviour as a bug, or edit the expectation and hide a regression |
| State recipes | Written when a test first needs the state, after asking about unsure steps; the setup writes none | The setup can't know which states features will need, and a recipe drafted then would be a guess that never ran |
| Production | Never a target. A service with no other environment is captured or faked in development when you chose that; otherwise its cases are not covered | |
| Change checks and code review | They complement each other. A finding needs a failing run. The verdict names what passed, never "the change works" | Timing, failures midway and conventions stay with review. Reviews after passing checks still found real issues |
| Evidence names | `<yyyy-mm-dd_HHmm>_<feature>`, the 2 newest per feature kept | The newest run sorts last, and running one feature never deletes another's only record |
| Screens | Screenshots are opened before a case is called a pass | A passing assert can sit next to an error on screen |
| Test hooks | The project's test hooks, or development-only endpoints you approve, over tests that connect to the database | Tests that held database settings broke on them and on field names; endpoints using the app's own connections didn't |
| Outside effects | What can't be undone (messages, charges and payouts, legal records, orders placed with partners) uses the provider's test mode or is captured in development and read by a test hook. The setup builds the capture when creating the main entity sets one off, and the smoke flow proves it; an effect only some features set off gets it before the first test that would. A charge, payout or legal record never runs without one of them. Calls paid per use (identity checks, maps, AI) answer from a development fake whose answers are copied from a real response, built when a test first needs it, or run within a limit. Data other people read (analytics, a shared bucket) goes to a development resource or is turned off. Otherwise turned off, or left on | Setup already finds what creating the main entity sets off, and every test creates one, so waiting only moves the build into a feature. Turned off, a message to the wrong person goes unseen. Messages are one case of many: payments, legal records, paid lookups and shared data carry the same risk or cost. Capture and fakes sit in the app's own development mode at the one function each effect goes through, not in a mock server. A fake lets a test choose a fail answer the real service can't give on demand; copied from a real response, it drifts less from the service. In the browser, a third-party request the test doesn't check may be stubbed with `page.route`, as Playwright recommends; the app's own API never is. This replaces the 0.5.0 "no mocks for now" |
| Jobs | Kept out of the way without product code where config allows: a separate worker left unstarted, the setting that turns them off, or their own job storage, new for each run. Otherwise they run, and the skill says what runs at start and when. A job under test: its work on the test's own records (twice: nothing changes the second time), its calling read from what the runner registers, and one run through the runner after asking, only when the job or its registration changed. A switch is product code, proposed only when a test is disturbed | In-process runners rarely have a switch, so turning them off at setup would mean product code no feature asked for. A job harms only through what it sets off and writes, which the capture and `data.md` already govern. A second instance on shared job storage takes the developer's jobs, and a start can catch up on missed runs. Queue frameworks agree: an end-to-end test runs the real job and fakes only what it calls; testing work and calling apart avoids a run per test, and the one runner run catches what only the runner builds. The deployed time zone, several instances and real data volume show only in deployment, so they stay under "Not checked" |
| Gotchas | Only traps that would make a test pass or fail for the wrong reason, or report a false bug, in more than one feature. A trap of one feature goes in its test file; product bugs and product-code traps go in the report | The skill is edited with every feature and has no separate review. A trap that fails loudly on one screen costs one try to fix from the code; a silent one costs a wrong verdict |
| Warnings before approval | What reaches beyond the test's own records (product code, a message or charge to someone, a write to records others use, a job over every due record) comes first, under its own heading, with the safe alternative, and gets its own yes | Reviews are usually approved in one tap. The model often warns on its own, but not reliably: a run that would notify every user of one role sat as a plain bullet next to the build step |

Sources for the outside-effects and jobs rows:
- **Jobs:** [Sidekiq testing](https://github.com/mperham/sidekiq/wiki/Testing) and [best practices](https://sidekiq.org/wiki/Best-Practices) (jobs can run twice) · [Rails ActiveJob::TestHelper](https://api.rubyonrails.org/classes/ActiveJob/TestHelper.html) · [Laravel fakes](https://laravel.com/php/docs/9.x/mocking.md) · [Celery testing](https://docs.celeryq.dev/en/v5.2.4/userguide/testing.html) (eager mode only imitates a worker) · [Hangfire unit tests](https://docs.hangfire.io/en/latest/background-methods/writing-unit-tests.html) and [recurrent tasks](https://docs.hangfire.io/en/latest/background-methods/performing-recurrent-tasks.html) · [Hangfire forum: jobs backfilled after downtime](https://discuss.hangfire.io/t/hangfire-backfills-jobs/6534) · [Testing scheduled jobs](https://helpmetest.com/blog/testing-scheduled-jobs-cron-tasks/) (schedule and logic apart; time zones)
- **Second instances and queues:** [Supabase: jobs on a restored copy](https://supabase.com/docs/guides/troubleshooting/how-to-stop-pg_cron-jobs-from-running-on-a-restored-project-or-branch) · [CNCF: split queues in shared development environments](https://www.cncf.io/blog/2025/03/19/split-queues-to-share-cloud-development-environments/)
- **Messages, payments and login codes:** [Mailpit](https://github.com/axllent/mailpit) · [Anymail testing](https://anymail.dev/en/stable/tips/testing/) · [Twilio test credentials](https://www.twilio.com/docs/iam/test-credentials) · [Firebase test phone numbers](https://firebase.google.com/docs/auth/android/phone-auth) · [Stripe test clocks](https://docs.stripe.com/billing/testing/test-clocks) · [reCAPTCHA test keys](https://developers.google.com/recaptcha/docs/faq)
- **Fakes:** [Fowler: Contract Test](https://martinfowler.com/bliki/ContractTest.html) and [Self Initializing Fake](https://www.martinfowler.com/bliki/SelfInitializingFake.html) · [Google: don't mock types you don't own](https://testing.googleblog.com/2020/07/testing-on-toilet-dont-mock-types-you.html)
- **Browser, time and devices:** [Playwright best practices](https://playwright.dev/docs/best-practices) and [network mocking](https://playwright.dev/docs/network) · [.NET TimeProvider testing](https://learn.microsoft.com/en-us/dotnet/core/extensions/timeprovider-testing) · [StoreKit testing in Xcode](https://developer.apple.com/documentation/xcode/setting-up-storekit-testing-in-xcode) · [Google Play billing testing](https://developer.android.com/google/play/billing/billing_testing)

## What real use changed in 0.5.1

0.5.1 comes from the first two weeks of real use: one backend with an admin web and one mobile app, about ten features and changes.

What held up:
- An agreed case list became a report in 2 to 9 minutes.
- No test was weakened to make it pass.
- The agent started and stopped its own instance.
- The "Not checked" lists were honest.
- Runs found real product bugs, which a person then confirmed.
- Confirming the cases first let the person redirect the work before any test was written.

What went wrong, why 0.5.0 did it, and the fix:

| Seen in use | Why 0.5.0 did it | Fix in 0.5.1 |
| --- | --- | --- |
| "Verify the diff" loaded no skill, and the agent only read the code. A reworded description loaded every time | The description said "check a change with tests". "Verify" alone reads as code review | The description says "verify or test a change", that "verify the diff" means running it against the app, and that the skill isn't for code review |
| The newest run was hard to find among the folders | Names started with the feature, so the agent could find a feature's previous run and show its screens side by side | Names start with the time: `.evidence/<yyyy-mm-dd_HHmm>_<feature>/`. A feature's runs are still found with `*_<feature>` |
| Showing each screen next to the previous run's was done once in about eight reruns | The line was written before any rerun existed | Cut |
| Pruning deleted a feature's only run record when other features ran | One limit across all features: the 10 newest folders | The 2 newest folders per feature; a run prunes only its own feature |
| Folders named in the 0.5.0 pattern stayed after the change to the new names | The new cleanup matches only the new names, and deleting by an old pattern could hit folders it didn't create | The migration note tells you to delete old folders by hand; nothing deletes them for you |
| The smoke flow ran in almost every check and in every round after a fix, repeating whatever its create sets off | The API identity check lived only at the top of the smoke file, since Hurl can't share requests. The skill said to check identities before the first run, and "rerun every file that calls a changed route" matched the smoke flow's login | Each test file checks its own identities. The smoke flow runs only when a test fails for no clear reason, or when a change touches login or the identity check. After a fix, only the files that failed and those that call what the fix changed rerun |
| Code reviews after passing checks still found real issues. Half were a limit only the screen enforced, such as a locked field or a link the upload never makes, or another route or message returning what a new permission guards | Normal depth left awkward inputs and other callers to deep, and nothing said the API must hold what the screen holds | Two more must-checks at normal depth: send the screen's limits through the API, and check every route and message that returns what a changed permission guards |
| A run reported "the change works", and a review then found three issues | Nothing said how to word the verdict | The verdict names what passed ("the 9 agreed cases pass"), and "Not checked" names what the depth left out |
| A run was marked pass while its screenshot showed a raw error popup. A person, not the agent, spotted a wrong price on screen | Asserts checked elements, and nothing said to look at the picture | Screenshots are opened before a case is called a pass |
| Checks run right after writing code stayed in the run folder and were lost when it was deleted | "Leave a one-off check in the run folder" left "one-off" to judgement | A "What to save" section: lasting cases go to the kind's file, and only checks tied to something temporary stay in the run folder. The report lists both |
| Tests that connected to the database broke on connection settings and field names, and a wrong diagnosis blocked one run. Development-only test endpoints using the app's own connections made the whole flow run | The design preferred reaching the store directly and treated an app hook as the exception | The backend playbook prefers the project's test hooks. With none, it proposes development-only endpoints as product code you approve |
| Tests sent pushes to real devices registered in the development database. To stop them, the agent patched a temporary copy of the build | The setup found what creating the main entity sets off and asked only whether tests may do it | The setup asks about everything the server sets off outside itself, by kind, and recommends capturing what can't be undone in development, read by a test hook. When creating the main entity sets one off, the capture is built during setup as its own product-code diff, and the smoke flow proves it. Otherwise it is proposed before the first test that would. Paid calls get a development fake, and shared data a development resource |
| A test instance started on the developer's job storage, and its first start caught up the previous night's missed runs: jobs that complete every due record, money included. They failed and stayed in the developer's retry list, and the agent saw it only after the start. It then added a jobs switch as product code | Discovery noted only how to run a job now, and nothing said how a second instance treats jobs | Jobs stay out of the way through config where it allows (their own job storage, new for each run), with no product code at setup; otherwise the skill says what runs at start and when. A job test checks its work and its calling apart, and runs it through the runner once, after asking. A switch is proposed only when a job disturbs a test |
| A review listed a run that would add a notification for every user of one role as a plain bullet next to "build the app" | Only "state what the smoke flow writes and sets off", with no shape | A **Before you approve** block, apart from the files, for product code and anything reaching beyond the test's own records, each with its own yes. The skill does the same before such a run |
| A new recipe left the skill line saying the state couldn't be reached. Files the app exported stayed in the repository | No line asked for either | Adding a recipe, helper or hook updates the lines it replaces. A run deletes the files it created outside `.evidence/` |
| A test found its record by list position, and leftovers from earlier runs pushed the record to the next page | Nothing said how to find a record | The frontend playbook finds a created record by its tag, through search or filter |
| Mobile `run.sh` kept a `_99-failure.png` on a passing run with a skipped optional tap. An unquoted value with spaces ran as a command | It copied every failure capture whatever the exit status, and it read the values file as shell | It copies captures only for a failed run and reads `KEY=value` lines as text. The migration note flags copies from 0.5.0; it never edits them |
| The first iOS run failed on a selector | The playbook offered a Flutter `Key`, untried; [Maestro sees only `Semantics` identifiers](https://docs.maestro.dev/platform-support/flutter) | It names the `Semantics` identifier. The smoke flow then passed on an iOS simulator |

`/mhk:migrate` (`$mhk-migrate`) brings an existing skill's method lines up to date. The new setup questions come with an optional `/mhk:testing` rerun.

### The 0.5.1 trial

Before release, one backend was migrated and set up again from the 0.5.1 drafts:
- **Migrate:** 0.43M tokens, no scanner subagent, within the 0.3–0.6M target. Two text items were added to the note after this run.
- **Setup rerun:** 5.5M tokens with one scout. The capture was built during setup as its own diff. The smoke flow found the create's push and message in it, and nothing was sent.
- **Rows above from this run:** the job storage and the old evidence folders.
- **Capture gap:** the capture went in after a check that skips one phone number format, so messages to such numbers still went out in development. It was fixed in the project, and in [0.5.2](#what-real-use-changed-in-052) for every project.
- **Not run yet:** the outside effects other than messages, the job lines and **Before you approve**.

## What real use changed in 0.5.2

| Seen in use | Why 0.5.1 did it | Fix in 0.5.2 |
| --- | --- | --- |
| Gotchas grew with each feature. Of the lines written at setup, none was in the wrong place; of the six that feature runs added, four were: a detail of one screen, a product bug, a note on writing product code, and a place to read a result | The setup keeps only lines an agent couldn't get from the code, but the skill itself said only "When you hit a new trap, add it here" | A trap goes in Gotchas when missing it would make a test pass or fail for the wrong reason, or report a false bug, in more than one feature, on the line about the same route or screen. Everything else has its own place: the feature's test file, Results, `data.md`, or the report |
| The capture skipped one phone number format and still sent those messages | The capture line said where to store, not that it comes before every check on the send path | The capture stores each effect before any check that would skip the send |
| A seeded login replaced a login made through the page, so a permissions test ran as the wrong admin | The playbook said to seed the session before opening the page, not that `addInitScript` reruns on every navigation | When a case also logs in through the page, the session is seeded once per tab |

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
| `mobile.md` | Maestro | Run on an Android emulator; the smoke flow also on an iOS simulator. Feature flows on iOS and the notes its header lists are not run yet |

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
| A push the backend sent or skipped | The captured message, through the test hook; without a capture, the record the code writes, read from the database | |
| Push arrival | Android: `adb shell dumpsys notification`. iOS: delivery to a simulator. Neither run yet | A device farm for behaviour on real phones |
| The payload sent to a push service | Manual, on a phone | The service's dry run, such as FCM `validate_only` |
| A camera or OCR step | The gallery when the app allows it, not run yet; otherwise manual | An image in the emulator's virtual camera scene |
| A printer or card reader | Manual | The device SDK's preview or a fake printer |
| A service with no test environment | Captured when it can't be undone, a development fake when it is paid per use, if you chose them; otherwise not covered, manual where a person can do it | Recorded responses |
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

- Feature flows on iOS simulators, extra devices and the mobile notes not run yet.
- A rerun to try the outside effects other than messages, the job lines and **Before you approve**.
- Reruns of client-repository skills, and runs on a shared target.
- Cutting the provisional lines that trials never show firing ([GENERATION_EVAL.md](GENERATION_EVAL.md) lists them).
- Only if needed: runs across several repositories, screenshot comparison once a feature has more than about ten screens, an automatic trigger ([NEXT_PHASE.md](NEXT_PHASE.md)), and a dedicated test database.
