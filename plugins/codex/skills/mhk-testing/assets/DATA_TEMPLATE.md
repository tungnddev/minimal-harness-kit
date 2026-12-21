<!-- Generated from adapters/codex/package/skills/mhk-testing/assets/DATA_TEMPLATE.md.tmpl; edit core/ or adapters/ and run npm run build:plugins. -->

Shape for `.agents/skills/testing-<project>/data.md`; the project details are illustrative.

Each kind's heading carries its fixed rule; the tables are slots filled from discovery and the user's answers. States are written by the skill when a test first needs one, never by the setup. Values never go here: name the `.env` variable instead. A client repository names its target's services in the title, lists what tests may write or set off on each target, names `<tests>/.env.<target>` for the variables, and adds the roles and services it can't act as with their API login.

```markdown
# Test data — <Project> (<store, e.g. local MongoDB `<database>`>)

Follow the rule for each kind.
- <target>: <what tests may write or set off there, from the user's answer>

## 1. Identity — reuse, never modify
| Role | Login | Variables (`<tests>/.env`) | Notes |
|---|---|---|---|
| <role> | <helper and endpoint, e.g. `common/api_login.js` (`POST /api/login`); the login request or flow; or the saved session when login can't be scripted> | <VARIABLE_NAMES> | <what the account must be: gates, limits, fixed codes by file and key; how it is created once on a fresh machine (seed script, sign-up, an admin), never by a test> |
- <Identity check: `<helper>`, printing only status fields.>

## 2. Reference — read-only (need a variant → create a new record, never edit the default)
| Name | How to find | Notes |
|---|---|---|
| <name> | <request or query; an id variable in `<tests>/.env` when the API can't find it by code> | <why tests need it> |

## 3. Context — find by criteria → else create → mismatch: ask the user, record the decision here
| Name | Criteria | Find | If missing |
|---|---|---|---|
| <name> | <what makes a record usable> | <helper, request or query> | <how to create it, or ask> |
- <On a shared target, a record the test changes is one it created, never one it found.>

## 4. Under test — always fresh, tagged, cleaned up
- Create through the API in each test: <per entity, its helper and endpoint (`<helper>`, `POST …`), and the request for Hurl>.
- Unique per run: <fields>.
- Dates and times relative to the run, never fixed values.
- Tag everything you create: <entity field> starts with `autotest-<feature>-`.
- Clean up at the end of the test: <per entity, its helper or request, and what it releases; or, when this repository owns the local store, the project's reset or seed command before the run>.
- <An entity with no cleanup: create it only on a target that allows leftovers above, or not at all.>
- <Paths never to use for setup or cleanup, and effects that can't be undone, each with its reason.>
- <When a request changes, change it in its helper<, and here for Hurl>.>

## States — one recipe per state, reused
| State | Recipe | Roles | Notes |
|---|---|---|---|
| <a state tests start from that takes several steps or roles, e.g. an order the test driver accepted> | <helper, or the requests for Hurl; the times it moves> | <roles it logs in as> | <what the user told you when it was written> |

<!-- mhk:generated -->
```
