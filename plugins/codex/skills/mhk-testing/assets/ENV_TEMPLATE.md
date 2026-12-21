<!-- Generated from adapters/codex/package/skills/mhk-testing/assets/ENV_TEMPLATE.md.tmpl; edit core/ or adapters/ and run npm run build:plugins. -->

Shape for `<tests>/.env.example`; the project details are illustrative.

It is committed and lists the names; `<tests>/.env` holds the values and is gitignored. One URL name per address the tests call: `BASE_URL` for the API, `APP_URL` only for pages served apart from it, and `<SERVICE>_URL` for a service on a target that the tests call directly (`AUTH_URL`). A client repository has one values file per target, `<tests>/.env.<target>`, all with these names, and leaves the target services' URLs empty here: the skill's Targets table names each host. Use plain `KEY=value` lines so every tool can read them. Group the names and say where each group's values come from. Write no value except non-secret machine defaults, such as the local base URL with the test port.

```text
# Copy to <tests>/.env (gitignored; a client repository: <tests>/.env.<target>, one per target) and fill in. KEY=value lines (read by <tools>).
# <Value notes from the playbooks, e.g. quote numeric-looking values (phones, OTP): Hurl infers numbers and drops the leading zero.>
# Machine
BASE_URL=http://localhost:<test port>
APP_URL=http://localhost:<dev server port>
# Identities (local test accounts; ask a teammate)
<ROLE>_<FIELD>=
# Fixed codes (<file and key where development settings define them>)
<NAME>=
# Reference data ids (<store, and how to find each>)
<NAME>_ID=
```

Later groups, when a project needs them: external sandbox accounts and device ids.
