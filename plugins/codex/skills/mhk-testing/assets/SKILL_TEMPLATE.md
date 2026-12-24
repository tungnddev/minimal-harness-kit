<!-- Generated from adapters/codex/package/skills/mhk-testing/assets/SKILL_TEMPLATE.md.tmpl; edit core/ or adapters/ and run npm run build:plugins. -->

Shape for `.agents/skills/testing-<project>/SKILL.md`; the project details are illustrative.

Text in `<angle brackets>` is a slot: fill it from discovery and the matched playbooks, or drop the line when the project has nothing for it. The other lines are the method for every kind of test: keep them, adjusting only the wording to the project's kinds. A project without a server drops the start/stop lines; one without UI drops the screenshot lines and the UI-flow limit; one without `data.md` drops its lines. A repository with one local target or none drops the Targets section. A client repository keeps it, writes `<tests>/.env.<target>` wherever this shape says `<tests>/.env`, and starts only its own app (a server, a dev server or a device), never a service on a target. Aim for about 100 lines.

- `name` is the folder name: `testing-<project>`, a short product name in lowercase with hyphens.
- The `description`: keep its verbs and its last two sentences, and name the project and its kinds with their tools; a client repository names its targets instead of "the local app". Add "with screenshot evidence" when a UI kind exists. It must not read like a unit-test or TDD skill, and never contains `: `, which breaks the YAML.

```markdown
---
name: testing-<project>
description: Write, generate, update, run or plan tests and test cases for <Project> — <kind> tests (<tool>) and <kind> tests (<tool>) against the local app, with screenshot evidence. Use whenever asked to test a feature, create test cases, or verify or test a change (uncommitted diff, commit, branch, PR) — "verify the diff" means run it against the app, not only read it. Not for code review or docs-only changes.
---

# Testing <Project>

## Layout and run
- <Kind> (<surface it covers>): <tool> files in `<tests>/<kind>/<feature>.<ext>`. Run from <cwd>:
  `<run command, from the playbook's Run>`
- <One bullet per kind.>
- Running a feature's tests means every kind that exists for it, unless the user names one.
- Values (<accounts, base URL, ids>) come from `<tests>/.env` (gitignored; `<tests>/.env.example` lists the names).
  When it is missing (`cp <tests>/.env.example <tests>/.env`) or a name you need is empty, tell the user which names
  to fill and wait; never ask for values in chat.
- The app must answer at `BASE_URL`<, the pages at `APP_URL`>. If it doesn't, start it on that port in the background yourself,
  without asking<, pointed at the target with `<switch>`>:
  `<start command, one per process>`
  (<how to avoid clashing with the developer's own instance: its port, and how jobs and queue consumers stay out of the way, or what they run at start and when>).
  <What the app sets off outside itself (<messages, payments>) is captured in that instance and read through `<hook>`<;
  paid calls (<…>) answer from a fake set through `<hook>`>; an effect only turned off (`<switch>`) goes under "Not checked".>
  Stop the instance you started when the run ends, pass or fail; never stop the developer's own.
  An instance you didn't start may run an older build or point at another backend: ask before using it.

## Targets
| Target | Switch | Services |
|---|---|---|
| <name> | <the build or config switch, e.g. `--flavor staging -t lib/main_staging.dart`> | <each service's host as in the repository; who brings it up> |
- Use `<default target>` unless the user names one. <A change whose backend part isn't deployed yet runs on `<local target>`.>
- Never start a service on a target. Check that the target's services answer; if one doesn't, say so and stop. Never switch to another target.
- An effect inside a service on the target is read through its API where `data.md` allows; otherwise report it as not checked.
- Never use production: `<production host>`, `<production build>`.

## How to design tests here
1. Start from acceptance criteria in `<requirements folder>` (or ask). List them and confirm before writing.
   Expected values come from the requirement; if the code disagrees, report it.
   If you drop or change an agreed case while writing, say so in the report.
2. Test in flows: prepare, do the action, read the result back with a later read (not the action's own response), clean up.
   <Per kind, from the playbook's Design: e.g. few UI flows, other state through the API, the action under test through the UI; many API cases chained in one file.>
3. Data: follow `data.md`. <Logins, setup and cleanup go through the helpers `data.md` names: reuse or extend one
   rather than writing its request again.>
   A state that takes several steps or roles to reach, such as an order another role accepted, comes from its recipe
   under "States" in `data.md`. When none fits, or the user explains how to reach one, first ask the user about each
   step you aren't sure of (the role, the request, the data), then write the recipe <as a helper, or as requests in
   `data.md` for Hurl> and add its row: state, recipe, roles, what the user told you.
   A state that needs time to pass, such as a departure already gone, is a recipe too: prefer the project's clock
   control<: `<how>`>, else move back the times of a record the test created, with the times copied from them<, through
   `<request>`> or in the local store, asking the user before the first such write. Never change the machine's or the
   device's clock. When a case moves times, the report says so and names the code a clock with a test offset would replace.
   Each test file starts by checking that each identity it uses meets its notes in `data.md`, through the API<, with
   `<identity-check helper>`>. When one doesn't, its cases are blocked: say so and ask; never fix the account from a test.
4. Never change product code or weaken a test to make it pass; report the bug instead.
   Before a run or change that reaches beyond the test's own records (product code, even test support; a message,
   charge or invoice to someone; a write to records other people use; a job over every due record), put it first,
   under its own heading: what it does, to whom, and the safe alternative. Get a yes for it alone.
   Run `<smoke flow>` only when a test fails for no clear reason: if it fails too, look for the cause in the setup, not
   the feature. It is not part of a check or a rerun, unless the change touches what it covers (login, the identity check).

## What to save
- Save every lasting case in its kind's file, also a check you run right after writing code. Leave a check only in the
  run folder when it depends on what won't last (a temporary endpoint, a fixed record id, a current count): could
  someone rerun it next month on another machine, and would a failure mean a real bug? Split a run that has both.
- `REPORT.md` lists what was saved and what wasn't, with the reason.

## Checking a change
When asked to check, verify or test a change, test what it touches, not the whole app:
1. The change: what the user names (commit, range, branch, PR, files), else the uncommitted work (new files too), else
   the branch's commits since the main branch, else ask; say which, and read it with its request. List its changed
   behaviours and the other callers of each changed shared function or endpoint.
2. Must-check: a rule the user asked for, a path other callers rely on, money or anything that can't be undone, a main
   journey, a limit the screen enforces (a locked field, a hidden option: send it through the API too), and every route
   or message, older ones included, that returns what a changed permission guards. Everything else, callers in other
   repositories and code that runs only in production go under "Not checked", one reason each.
3. Rerun every test file that calls a changed route or page, except the smoke flow. When one fails: a selector, route or
   helper the change moved, update it in the test; a behaviour the request changes or removes, update or delete the case
   and name the request; anything else is a regression: report it and leave the test. Write cases only for must-checks
   no test covers, by the rules above, and save them as "What to save" says. After a fix, rerun only the files that
   failed and those that call what the fix changed.
4. Depth, normal unless the user asks: quick reruns only. Normal also writes the must-check cases, with at most one new UI
   flow per changed journey and about three in all; show both lists in one message and confirm first. Deep also covers every
   caller, awkward inputs and wrong states, has a separate agent design cases from the request, and breaks the change in a
   temporary copy, never the working tree, to see each new case fail.
5. In `REPORT.md` and your reply: the change you checked, the verdict naming what passed ("the 9 agreed cases pass",
   never "the change works"), each failure with its evidence, any "Manual checks", then "Not checked", with what the
   depth left out. No failing run, no finding: a risk you only see in the code goes under "Not checked".

## Results and manual checks
- Read each result where people see it: the page, the API, the file an export writes (download and parse it)<, the
  device>. Only when none of them shows it, query the record the code writes, read-only, and mark that check "read
  from the database" in the report.
- A step no tool here can take (a printer, a real phone, a service with no test environment): prepare everything
  before it, run what you can after it, and list it under "Manual checks" in `REPORT.md` with what to do, the data
  you prepared, where to look and the expected result. The case's status covers what ran.
- Add each new place to read a result and each new manual step as a line here.
- <Result: where to read it, e.g. a push the app skipped leaves no `status` on its notification record (read from the database).>
- <Manual step: why no tool here can take it; what to look at.>

## Evidence
- Every run you do writes `.evidence/<yyyy-mm-dd_HHmm>_<feature>/` (gitignored). Then delete that feature's folders
  beyond its 2 newest, never another feature's.
- <Per kind, from the playbook's Evidence: e.g. the test screenshots each checkpoint as `<case>_<nn>-<step>.png`, and the screen when a case fails.>
- Use the tools as the project has them set up, with no report flags (<the tools' report flags>): their files
  hold tokens and passwords. <API evidence from the playbook, e.g. save Hurl's console output as `hurl.log`.> The run folder holds only what the tests and you write.
  Delete the files the run created elsewhere in the repository, such as an export the app saved.
- What <a screenshot or log> can't show: a small text proof (request + key response fields, changed DB fields,
  log or side-effect line). Never tokens, secrets or personal data; commands you run print only the fields a check needs.
- Before you call a case pass, open its screenshots: an error message, a wrong value (`NaN`, a raw code, an empty
  field) or a missing element fails it, even when every assert passed.
- Finish with `REPORT.md`: one section per case with its status (pass, fail, blocked when a prerequisite stopped it,
  inconclusive when it ran but couldn't show the result), <screenshots inline>, what to look at.

## Gotchas
- <Project traps found by discovery: auth hand-off between API and UI, error format, time zones, checks against the current time, side effects of creating records, default filters, shared code that several apps or roles call, UI traps.>
- <Tool notes from the matched playbooks that this project will hit.>
- Add a trap here when missing it would make a test pass or fail for the wrong reason, or report a false bug, in more
  than one feature; extend the line about the same route or screen when there is one. A trap of one feature goes as a
  comment in its test file, a new place to read a result under Results, what tests may write in `data.md`. A product
  bug goes in the report; a product-code trap, in the report as a proposed project rule.
  If a line in this skill steered you wrong, fix it and say so in your report. When you add a recipe, helper or hook,
  update the lines it replaces.

<!-- mhk:generated -->
```
