<!-- Generated from core/testing/playbooks/backend.md; edit core/ or adapters/ and run npm run build:plugins. -->

# Backend testing playbook

Default tool: Hurl, plain-text HTTP requests with asserts.

## Applies when

The repository serves an HTTP API: route or controller registration, an API spec, or a server entry point. Background jobs and queue consumers belong to this playbook.

## Ask

- The test port, when the developer's own instance uses a fixed port: suggest a free one, the `BASE_URL` default in `.env.example`.
- What the server sets off outside itself, when discovery found any: how tests handle each, recommending per kind. Each is handled during this setup only when the start or the smoke flow would set it off and it can't be undone; otherwise at the first test that needs it. Or a switch the project has that turns one off, or leave it on.
  - Effects that can't be undone (messages, charges and payouts, legal records such as invoices, orders placed with partners): the provider's test mode, or capture: in development, store each one instead of sending it, read through a test hook. A catcher the project already uses, such as Mailpit for email, counts.
  - Calls paid per use (identity checks, maps, AI): a development fake whose answer a test sets (pass, fail, an error), or real calls within a limit per run.
  - Data other people read (analytics, a shared bucket, queue or index): a development resource, or the switch that turns it off.

## Start/stop

- Start the server on the test port, in the background, with the settings the developer uses locally (development environment, local database). Pass the port, and in a client repository the target's switch (an environment name, env vars), on the command line; don't edit launch settings or config files.
- Scheduled jobs and queue consumers that start with the app: keep them out of the way without product code where the project allows: leave a separate worker process unstarted, pass the setting that turns them off, or give them their own job storage or queue names through the config, new for each run, so a start has nothing to catch up. Otherwise they run: the skill says what runs at start and at which times. When they would sweep data other people use, ask before the first start.
- Start the services it needs (database, cache, broker) the way the project does, such as its compose file, and stop only what you started.
- When the developer's own instance may be running, never build into its output or stop it. With a build step, build the working tree into a temporary folder and start from there (.NET: `dotnet build --no-restore -p:OutDir=<tmp>/bin/ -p:IntermediateOutputPath=<tmp>/obj/`, then `dotnet <tmp>/bin/<App>.dll`).

## Design

- Many cases per feature, chained in one file.
- A state or a read the API can't give (moving times back, resetting a rate limit, a field no route returns): use the project's test hooks. With none, propose development-only test endpoints that use the app's own connections, as product code the user approves, rather than tests that connect to the database themselves.
- An outside effect nothing covers yet: before the first run that would set it off, propose a test mode, or extending the capture or a fake to it, as product code the user approves. A fake, in development only, returns the answer a test hook sets, a pass by default, each answer copied from a real response (the provider's sandbox or docs), not invented from the code. Never run a charge, payout or legal record unless it is captured or the running config shows a test mode (a sandbox host, a test key, never printed); list it under "Not checked". Read captured effects like any other result: who got one, what it said, who didn't.
- An effect another service or a job applies later: poll for it (`[Options]` with `retry`), never a fixed sleep.
- A job under test: test its work and its calling apart. Work: put the test's own records in the due state, run the method the job calls for them (through a test hook when needed), and check them; run it again: nothing may change. Calling: read what the runner registers (job, method, schedule, time zone, queue) rather than waiting for it. Run it through the runner's own trigger (a call, a command or a dashboard page) only when the job, its registration or what it depends on changed, after asking, since it handles every due record: that alone shows the runner can build and run it. The deployed time zone, several instances and real data volume go under "Not checked". A test a job disturbs: propose their own job storage or a switch, as product code the user approves.

## Run

- Files: `<tests>/api/<feature>.hurl`.
- From the repository root: `hurl --test --continue-on-error --variables-file <tests>/.env --variable run=$(( $(date +%s) % 90000000 + 10000000 )) <tests>/api/<feature>.hurl`
- The `run` variable is 8 digits with no leading zero, new on every run. Build unique values from it with Hurl's variable syntax, such as a phone made of `09` followed by `run`.

## Evidence

- Save Hurl's console output, stdout and stderr, as `hurl.log` in the run folder: that is the API evidence.
- Never use `--report-html`, `--report-json`, `--report-junit` or any other `--report-*` flag: the reports store tokens and passwords.

## Tool notes

- Put the cleanup requests at the end of each file; `--continue-on-error` still runs them after a failed assert.
- Hurl infers variable types: quote numeric-looking values in `.env` (`PHONE="09…"`), or the leading zero is dropped.
- Hurl 8 JSONPath filters (`$[?(…)]`) return a single object, not a list, when one item matches: assert with `exists` or `not exists`, not `count`.
- A role whose login can't be scripted has no API cases: list them as not covered.
- Hurl sends one request at a time. A race case, the same write twice at once, runs as two `curl` calls started together (`&`, then `wait`), printing only their status codes.
- An export: Hurl checks only the response. Fetch the file and check its column titles and one known row with a short script.
- A push payload the provider would reject: check it with the provider's dry run, such as FCM's `validate_only`, never by delivering it.
- Hurl has no include: each file logs in for itself, passes tokens on with `[Captures]`, and copies the login, identity-check, create and cleanup requests from `data.md`.

## Setup if missing

- An install hint only (`brew install hurl`, or the release binary). Hurl needs no config file.
- The smoke file, `<tests>/api/smoke.hurl`, from the login, identity-check and main-entity requests in `data.md`.
- Capture, when creating the main entity sets off an effect that can't be undone and the user chose it: in development only, the one function each effect goes through (a message channel, a payment or invoice client) stores each one (kind, recipients or target, content, data, time) instead of sending it, before any check that would skip the send, and a test hook reads them by recipient, kind or time and clears them. It turns on with the switch the project already uses for development, such as its environment name; elsewhere the path is unchanged. The review says so, and reports list that path as not checked.
