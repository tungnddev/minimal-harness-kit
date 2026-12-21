<!-- Generated from core/testing/playbooks/backend.md; edit core/ or adapters/ and run npm run build:plugins. -->

# Backend testing playbook

Default tool: Hurl, plain-text HTTP requests with asserts.

## Applies when

The repository serves an HTTP API: route or controller registration, an API spec, or a server entry point. Background jobs and queue consumers belong to this playbook.

## Ask

- The test port, when the developer's own instance uses a fixed port: suggest a free one, the `BASE_URL` default in `.env.example`.

## Start/stop

- Start the server on the test port, in the background, with the settings the developer uses locally (development environment, local database). Pass the port, and in a client repository the target's switch (an environment name, env vars), on the command line; don't edit launch settings or config files.
- Start the services it needs (database, cache, broker) the way the project does, such as its compose file, and stop only what you started.
- When the developer's own instance may be running, never build into its output or stop it. With a build step, build the working tree into a temporary folder and start from there (.NET: `dotnet build --no-restore -p:OutDir=<tmp>/bin/ -p:IntermediateOutputPath=<tmp>/obj/`, then `dotnet <tmp>/bin/<App>.dll`).

## Design

- Many cases per feature, chained in one file.
- An effect another service or a job applies later: poll for it (`[Options]` with `retry`), never a fixed sleep. A scheduled job is run now through its runner's trigger (a call, a command or a dashboard page) rather than waiting for its time.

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
- Hurl has no include: each file logs in for itself, passes tokens on with `[Captures]`, and copies the login, create and cleanup requests from `data.md`.

## Setup if missing

- An install hint only (`brew install hurl`, or the release binary). Hurl needs no config file.
- The smoke file, `<tests>/api/smoke.hurl`, from the login, identity-check and main-entity requests in `data.md`.
