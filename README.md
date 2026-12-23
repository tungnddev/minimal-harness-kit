<div align="center">

# Minimal Harness Kit

### Teach your AI agent how your project works.

Turn your codebase into useful rules, and keep them current from your conversations and code changes.<br>
Keep them in Git, ready for the next session and the next teammate.

[![Plugin packages](https://github.com/tungnddev/minimal-harness-kit/actions/workflows/plugins.yml/badge.svg)](https://github.com/tungnddev/minimal-harness-kit/actions/workflows/plugins.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

**Claude Code · Codex · Native agent files · You approve every change**

[The idea](#the-idea) · [What's included](#whats-included) · [Example](#see-it-on-a-sample-repo) · [Get started](#get-started) · [How it's built](#how-its-built)

</div>

---

Your project has a way of doing things: the command that actually runs the tests, the helper everyone should reuse, the business rule behind an unusual implementation. That knowledge is spread across code, conversations and people's heads, and your AI agent starts every session without it.

**`mhk` turns that knowledge into project context your agent can use.** It scans your repository for rules worth following, then keeps them current from what you tell your agent and what changes in the code. You review and commit the result.

## The idea

**Only what your agent would miss.** Your agent already knows its languages, frameworks and good practice, so `mhk` writes down only what it can't work out from the code or tends to get wrong: the command that really runs the tests, the middleware every route needs, the helper to reuse, the reason behind an odd implementation. Everything else is left to the agent's own judgment.

**Native files only.** The output is what your agent already reads: `CLAUDE.md` and `.claude/rules/` for Claude Code, `AGENTS.md` and linked topics for Codex. No server, no background process.

**Generate once, then it works without `mhk`.** The method stays in the plugin; your repo gets only the result. Once committed, every teammate's agent follows the rules, tests the project's way and offers to record a correction as a new rule, on any machine, with no `mhk` installed. You need `mhk` only to set up and update.

**You stay in control.** Every change is a diff you approve, existing guidance is kept, and `mhk` never commits for you.

## What's included

| Layer | What your agent gets | Claude Code | Codex |
| --- | --- | --- | --- |
| **Rules** | Real commands, project rules, helpers to reuse and examples to follow, in `CLAUDE.md` + `.claude/rules/` or `AGENTS.md` + `.mhk/rules/` | `/mhk:rules`<br>`/mhk:rules add <rule>`<br>`/mhk:rules rescan` | `$mhk-rules`<br>`$mhk-rules add <rule>`<br>`$mhk-rules rescan` |
| **Testing** | A project skill for writing and running API, web and mobile tests against your local app or a development backend, with test-data rules and screenshot evidence, in `.claude/skills/` or `.agents/skills/` | `/mhk:testing` | `$mhk-testing` |

A plain `/mhk:rules` sets rules up on a new repository and updates them afterwards: it reads what you told your agent since your last run and checks the rules that the code changes since then could affect. When a rule comes from choosing between options, it also records why in your decision folder (`docs/decisions/`, MADR) and the rule points to it.

**In a team,** each developer's update reads only their own conversations and checks everyone's committed changes. Rules reach teammates through Git and your normal code review.

`/mhk:testing` writes one project skill, `testing-<project>`: how to start the app and log in, which test data is safe to use, and what counts as evidence. You fill the accounts and codes yourself in a gitignored `.env`. From then on, ask in ordinary words ("test this feature", "check this change"): your agent confirms the cases, runs them with Hurl, Playwright or Maestro, and leaves screenshots and a `REPORT.md` for you to review. Tests run only when you ask.

More layers are planned; see [What's next](#whats-next).

Two more commands work across all layers. They maintain what the layers wrote and add nothing your agent reads:

| Command | What it does | Claude Code | Codex |
| --- | --- | --- | --- |
| **Doctor** | A read-only check of what's set up, broken or stale | `/mhk:doctor` | `$mhk-doctor` |
| **Migrate** | After an mhk update, brings existing mhk files to the new format without rescanning | `/mhk:migrate` | `$mhk-migrate` |

## See it on a sample repo

A small npm-workspaces app: an Express order API and a React staff web app. Its README says every API route needs staff auth and prices are integer cents. `/mhk:rules` proposed this root block (trimmed):

```markdown
<!-- mhk:rules:begin -->
# Shopfront

npm-workspaces monorepo: `api/` is the Express 4 order API (TypeScript ESM run with tsx, port 4000); `web/` is the React 18 + Vite staff web app (port 5173).

## Commands
- dev: `npm run dev` (repo root) — starts api and web together
- test: `npm test` (repo root) — Vitest, API workspace only; web has no tests

## Project-specific rules
- Money is integer cents end to end; never use floats for prices (README policy). Existing fields carry a `Cents` suffix (`totalCents`).

### Reuse before building new
- API routes: every route except `/health` must go through `requireStaff` (README policy) — mount new routers in `api/src/server.ts` behind it, take `storeId` only from `requireStaff`, and follow the `orders.ts` router exemplar — see .claude/rules/api.md
- Web pages: render prices with the shared `<Money cents>` component; follow `OrdersPage.tsx` for page layout but not its data fetching — see .claude/rules/web.md
<!-- mhk:rules:end -->
```

<details>
<summary>The scoped topic it points to: <code>.claude/rules/api.md</code> (trimmed)</summary>

```markdown
---
paths:
  - "api/src/**"
---

# API (`api/`)

- Mount each router in `api/src/server.ts` as `app.use('/api/<resource>', requireStaff, <resource>Router)`. Only `/health` is registered without `requireStaff` (README policy).
- Incoming money must be integer cents. Don't copy the `Number(req.body.totalCents)` coercion in the `orders.ts` POST handler — it accepts floats and `NaN`.

| Name | Purpose | Import / location |
| --- | --- | --- |
| `requireStaff` | Staff gate: 401 `{ error: 'unauthorized' }` when the `Authorization` header is missing; otherwise sets `storeId` to the bearer token text before the first `.`. Does not verify signature, expiry, or role. | `./middleware/auth.js` (`api/src/middleware/auth.ts`) |

<!-- mhk:generated -->
```

</details>

The two README policies became rules that cite their source, the shared `requireStaff` and `<Money>` became things to reuse, and code that breaks a policy was flagged instead of offered as an example.

## Get started

```sh
# Claude Code
claude plugin marketplace add tungnddev/minimal-harness-kit
claude plugin install mhk@minimal-harness-kit

# Codex
codex plugin marketplace add tungnddev/minimal-harness-kit
codex plugin add mhk@minimal-harness-kit-codex
```

Then work inside your project: in Claude Code run `/reload-plugins` first; in Codex start a new session.

Start with `/mhk:rules` (`$mhk-rules` in Codex): review the proposed diff and commit it. When you correct a convention, the agent suggests `/mhk:rules add` so the rules grow as you work. Run `/mhk:rules` again about once a week: it picks up what you said and what changed since your last run. When you want your agent to test features, run `/mhk:testing` (`$mhk-testing`) once. After updating mhk, run `/mhk:migrate` once per repository. Commands run only when you type them.

[Team installation and updates →](docs/INSTALL.md) · [Rules in depth →](docs/RULES.md) · [Testing in depth →](docs/TESTING.md)

## Why not just…

| Instead of… | The gap | With `mhk` |
| --- | --- | --- |
| A hand-written `CLAUDE.md`, or a one-off generated draft | It starts the file; keeping it true is manual | Updates check the rules the code changes touch and propose only justified changes |
| The agent's built-in memory | It lives on one machine, for one person | Corrections you approve become committed rules the whole team loads |
| Generic rule packs | The same advice for every repo, loaded on every task | Only project-specific rules, each with its source |
| A memory server or custom tooling | Another service every teammate must install or connect to | Native files only; nothing runs |

## How it's built

```mermaid
flowchart LR
  core["core/<br/>shared method: discovery,<br/>workflows, playbooks, templates"] --> build["build and<br/>validation"]
  adapters["adapters/<br/>Claude and Codex specifics"] --> build
  build --> claude["plugins/claude"] --> crepo["your repo:<br/>CLAUDE.md, .claude/rules/,<br/>.claude/skills/"]
  build --> codex["plugins/codex"] --> xrepo["your repo:<br/>AGENTS.md, .mhk/rules/,<br/>.agents/skills/"]
```

- **One method, two agents.** Both plugins are built from one shared source, with concrete instructions for each host.
- **Checked builds.** The build rejects broken templates and references; CI fails when committed packages drift from source.
- **Explicit invocation.** Commands never start themselves (`disable-model-invocation`, `allow_implicit_invocation: false`).
- **Ownership travels with the file.** `mhk` changes only blocks and files it marked as its own. Two side files: the committed `.mhk/version.json` records which mhk version each platform's files follow, and the gitignored `.mhk/local.json` records when you last updated, on your machine.

[Design principles →](docs/DESIGN.md) · [Architecture →](docs/ARCHITECTURE.md)

## What's next

Next for testing: mobile feature flows on iOS simulators and extra devices, reruns of client-repository skills, then more platforms, one playbook each. We're also exploring project tool selection: helping teams choose useful AI capabilities and share that setup ([proposed next steps](docs/NEXT_PHASE.md)). The standalone CLI is currently a placeholder.

## Documentation and contributing

[Rules](docs/RULES.md) · [Testing](docs/TESTING.md) · [Installation](docs/INSTALL.md) · [Design](docs/DESIGN.md) · [Architecture](docs/ARCHITECTURE.md) · [Evaluation](docs/GENERATION_EVAL.md)

Edit shared behavior in `core/` and platform behavior in `adapters/`, then run `npm run build:plugins`, `npm test` and `npm run check:plugins`. The `plugins/` directories hold the generated installable packages; see the [maintainer guide](docs/ARCHITECTURE.md#maintainer-workflow).

## License

[MIT](LICENSE)
