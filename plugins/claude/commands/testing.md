---
description: Generate or update this repo's project testing skill — how Claude writes, runs and reports API, web and mobile tests here, with test-data rules and a values template — from a focused scan. Review before writing.
argument-hint: "[path]"
disable-model-invocation: true
---

<!-- Generated from adapters/claude/package/commands/testing.md.tmpl; edit core/ or adapters/ and run npm run build:plugins. -->

`/mhk:testing` owns the **testing layer**: one project skill, `.claude/skills/testing-<project>/`, that Claude loads by itself whenever someone asks it to write, run or plan tests. The skill holds only what an agent can't derive from the code or gets wrong: which test kinds exist and how to run them, how to start the app and log in, how to treat shared test data, what counts as evidence, and the project's traps.

Operate on the repository path in `$ARGUMENTS`, or the current repository when none is given. One repository gets one skill at its root, also in a monorepo. Run only on explicit invocation. Start the app or run tests only in the first run, after the user chooses it in the review.

## Resources

- Playbooks, one per platform: `${CLAUDE_PLUGIN_ROOT}/playbooks/testing/`. Discovery reads the ones that match.
- Skill template: `${CLAUDE_PLUGIN_ROOT}/templates/TESTING_SKILL_TEMPLATE.md`
- Data template: `${CLAUDE_PLUGIN_ROOT}/templates/TESTING_DATA_TEMPLATE.md`
- Values template: `${CLAUDE_PLUGIN_ROOT}/templates/TESTING_ENV_TEMPLATE.md`

Templates show shape, not facts.

## Claude Code specifics

- **Never name the skill `verify`,** even when the user renames it: a project skill named `verify` replaces Claude Code's bundled `/verify`, which then runs it before every commit.
- **A Codex skill.** If `.agents/skills/*/SKILL.md` holds an mhk testing skill (ending with `<!-- mhk:generated -->`) and `.claude/skills/` has none, ask once before discovery: **Copy and verify the Codex skill (recommended)** or **Fresh scan**. Copying keeps its content, rechecks its paths, commands and requests with targeted reads, and proposes the same files under `.claude/skills/`. Never modify `.agents/`. When both exist, an ordinary rerun converges the Claude skill only.
- **Personal memory.** Never read native personal memory.

## What this layer owns

- **The testing skill:** `.claude/skills/testing-<project>/SKILL.md` and, when tests run against persistent state, `data.md` beside it. Both end with `<!-- mhk:generated -->`. Find an existing skill by that marker in `.claude/skills/*/SKILL.md`, not by its folder name. Two marked testing skills are a conflict: stop and ask. Lines that people or agents added to the skill since it was written are part of it.
- **Project files, written once with approval:** `<tests>/.env.example`, the `.gitignore` lines, and the test setup, its shared helpers and the smoke flow when they are missing. They carry no marker: once written, they belong to the project. On reruns, propose additions to them, never rewrites.
- **Test support in the app, only with its own approval:** what the backend playbook's Setup if missing describes and the user chose: the development-only capture, when creating the main entity sets off an effect outside the app that can't be undone (messages, payments, legal records). Fakes and any jobs switch wait for the first test that needs them. It is product code: a separate diff with its own approval.
- **Values files** (`<tests>/.env`, or `<tests>/.env.<target>`): the user fills them from `.env.example`. Never ask for an account, password, code or id in chat; if the user pastes values anyway, write them to the file. A value never appears in a diff, report or command output.
- **Never written:** `CLAUDE.md` and other instruction files, `.mhk/` except this platform's entry in `.mhk/version.json` as the version check allows, product code other than the approved test support, existing tests and test configs, and any other repository. `.evidence/` and tool outputs are written only by the first run's smoke flow.

The generated skill is the whole method a teammate's agent gets: it must work without mhk installed, and it names no mhk file. Work in this repository only: the only reads outside it are those of step 3, of repositories the user names.

### Version file: `.mhk/version.json`

`.mhk/version.json` records, per platform, the mhk version that platform's mhk files were last migrated to. It is committed with them, and holds versions only:

```json
{ "claude": "0.5.2", "codex": "0.5.2" }
```

- This platform's key is `claude`, and the installed mhk is 0.5.2. Read and write only this key; keep the other platform's entry unchanged.
- This platform's mhk files are the mhk blocks in `CLAUDE.md` and the owned topics in `.claude/rules/`, in their current or older markers, and the testing skill: the `.claude/skills/*/SKILL.md` ending with `<!-- mhk:generated -->`, with its `data.md`. `.mhk/local.json`, a leftover `.mhk/memory/` and the project files the testing workflow writes do not count.
- Migration notes ship for these layers. A note is pending when this platform has no entry, or when the note's version is newer than the entry.

| Layer | Migration notes |
| --- | --- |
| rules | 0.3.0, 0.3.2, 0.4.0 |
| memory | 0.4.0 |
| testing | 0.5.1, 0.5.2 |

## Version check

This workflow writes the **testing** layer. Check the version file before any scan or draft:

- This platform has mhk files but no entry → stop: they predate version tracking; run `/mhk:migrate` first.
- The entry is newer than 0.5.2 → stop: a newer mhk wrote these files; update mhk first.
- A note for the layer you write is pending → stop: run `/mhk:migrate` first.
- The file isn't valid JSON, or the entry isn't a version → stop and ask the user to fix it.

Otherwise continue and leave the entry unchanged: only `/mhk:migrate` moves it. The exception is a platform's first mhk files: when this platform has no mhk files and no entry, add the entry with 0.5.2 to the same diff, creating the file if it is missing.

## Targets

A target is the environment where the services this repository calls but doesn't contain run: another repository's backend, an auth or notification service, a managed service. Production is never a target; cases that need a service with no other environment go under "Not covered".

- An app whose state lives only on the device or in the browser has no target and no `data.md`.
- A repository that calls no outside service has one target, local, with values in `<tests>/.env`.
- One that calls any is a **client repository**, whether a mobile app, a frontend or a backend: one target per environment its build or config can select, each with `<tests>/.env.<target>`. Its skill starts only this repository's own app, never a service on a target.

## 1. Inventory

Read, without scanning application code yet:

- the owned testing skill and `data.md`, if any, numbering each item (a bullet, a table row, a gotcha);
- test tools and their configs, existing test folders and their naming, `.env.example` files, and the values files that exist (`<tests>/.env`, `<tests>/.env.*`) with their names only, listed by `grep -oE '^[A-Z][A-Z0-9_]*=' <file>`;
- `.gitignore`, and whether `.claude/skills/` is ignored (`git check-ignore -v`);
- `CLAUDE.md` and other instruction files, for lines that affect testing, such as "do not launch the app" or a fixed port; they are context only;
- where requirement or specification documents live.

## 2. Discover (read-only)

Invoke the `testing-scout` subagent with the repository and the inventory; it reads the matching playbooks itself and returns its report.

Make targeted reads only where a consequential line is unsupported; don't repeat the scan. A live surface whose platform has no playbook gets no generated kind: list it in the review as not covered yet.

## 3. Ask once

In one message, ask only what the code can't show:

- for a client repository:
  - the targets discovery found, production left out, with a recommended default: the local target when the build or config can point at the developer's machine, otherwise the shared development environment;
  - what tests may write or set off on each target, naming what creating the main entity sets off there;
  - where the requests come from for what this repository can't do itself, such as another role's action or a login another service issues: that repository's path (recommended), requests the user gives, or none, which leaves those steps manual;
- each matched playbook's Ask questions, with their defaults;
- context-data decisions discovery couldn't settle;
- the tests folder, only when the project has no convention (default `e2e/`, one subfolder per kind).

Skip a question the existing skill or project files already answer.

When the user names a repository, read it once, read-only: its marked testing skill (`.claude/skills/*/SKILL.md` or `.agents/skills/*/SKILL.md` ending with `<!-- mhk:generated -->`) and `data.md` for the logins, the create and cleanup requests, how to read its captured effects, and the value names; then targeted reads of its routes only for a request the skill lacks. Reuse its value names. Never write there, and name no path to it in the drafted files. A request still unknown becomes a manual step, listed in the review.

## 4. Draft

From the templates and the matched playbooks:

- `SKILL.md` from the skill template: its method lines as they are, its slots filled from discovery and each matched playbook's Start/stop, Design, Run, Evidence and Tool notes. Name it `testing-<project>`.
- `data.md` from the data template, only when tests run against persistent state; omit empty kinds.
- `<tests>/.env.example` from the values template: one list of names, shared by every target.
- For a kind with no setup yet, the playbook's Setup if missing. When it starts with an initializer (`npm init playwright@latest`), propose the command and the exact additions, and run it only after approval; don't hand-write the files it generates. When a setup exists, leave its config unchanged and put suggestions, such as a viewport, in the review.
- Shared helpers, from each matched playbook's Setup if missing, when the kind's tool can share code: the logins, the identity check (naming the `data.md` note an identity fails), and each entity's create and cleanup, drafted from discovery and the backend read. Draft them next to an existing setup too, unless the project already has helpers for these: then `data.md` points at those.
- The test support in the app, from the backend playbook's Setup if missing, when the user chose it: a separate product-code diff.
- The smoke flow, `<tests>/<kind>/smoke.<ext>`, for each kind that drives the app or the API, unless the project has one: then point the skill at it. It tests no feature: it composes only the shared pieces, on the main entity, never on one picked because it is cheaper to create. Its depth follows the target:
  - **A repository whose own server holds the state reads:** log in (through the service that issues tokens, when that is another one), check the identities, and read the main entity's list through the API and, when the repository has pages, on its page. It creates nothing, unless creating the main entity writes only its own tagged records, sends nothing out, and is undone by its cleanup. Captured effects don't count as sent out: with the capture drafted, the smoke flow also finds what the create set off in it.
  - **An app whose backend is on a target creates:** log in, check the identities, create one record of the main entity with its create helper, find it where the user would see it, and clean up. When `data.md` doesn't allow that create on the target, it reads instead, and the review says the same-backend check isn't covered.
  - **An app with no target** creates one record through the UI and finds it.

  A list check passes on an empty list.
- `.gitignore` lines: `.evidence/`, the values files (`<tests>/.env`; in a client repository `<tests>/.env.*` with `!<tests>/.env.example`) and saved sessions (`<tests>/.auth/`) when they aren't ignored yet, and an exception so `.claude/skills/testing-<project>/` can be committed when its parent is ignored. When the parent directory itself is ignored (`dir/` rather than `dir/*`), Git can't re-include it: propose `dir/*` instead.

When the project tests a kind with a tool other than the playbook's default, the project's tool wins: answer the playbook's sections for that tool from its config and docs, and mark those lines as not trial-tested in the review.

## 5. Audit the draft

- Keep a line only if an agent couldn't derive it from the code or would get it wrong. `SKILL.md` stays near the template's length, about 100 lines. Cut generic testing advice, explanations of how a tool or mechanism works, cautions not tied to a trap found in this code, prerequisites an agent finds by itself (installs, versions), and repeats of the method lines.
- `data.md` lists only the roles, records and entities that tests of the main flows use, not every role or model in the code.
- One home per request for each tool: a helper where the tool can share code, `data.md` for Hurl. `data.md` names helpers instead of repeating their bodies, and keeps what no helper says: what tests may write, what each identity must be, limits, and paths never to use.
- Check that every path and command exists: tests folder, configs, scripts, requirement docs, the requests named in `data.md`, and each target's build switch.
- Keep the template's lines when a root rule contradicts them, such as "do not launch the app" against the start line, and list each conflict in the review with both lines. The user resolves it, in `CLAUDE.md` or by changing the skill line; never edit the root file.
- No values, tokens, personal data or machine-local details in committed files: no SDK or home-directory paths, personal emulator or simulator names, or paths to other repositories.
- The smoke flow tests no feature and no entity but the main one, and creates only where step 4 allows.

## 6. Cross-check

Read the drafted files together with `CLAUDE.md`, the `.claude/rules` topics that cover building, running or testing, and the backend skill when it was read. Check:

- **One home per detail.** A fact appears once across the skill, `data.md`, the helpers and the smoke flow. The skill drops a line `CLAUDE.md` already states; it keeps one from a scoped rules topic only when testing wouldn't load that topic.
- **Names.** Every value name the skill, flows and helpers use is in `.env.example`, and the run line passes each one.
- **Agreement.** The Targets rows agree with `data.md`'s write rules; the build switches with the rules topics; and the requests in `data.md`, the helpers and the smoke flow with each other.
- **Sources.** Where the scout, the backend read and the backend skill disagree, decide by the code and say so in the review, or list it as open.

Fix what you find and recheck the affected files before the review.

## 7. Review

When anything reaches beyond the test's own records, open with **Before you approve**, apart from the files: the test support (product code: what it changes and where it is active), and what the first run would send, change or start beyond its own tagged records (who gets what, whose records change, which jobs run). Each item names the safe alternative.

Then present the complete content or diff of every affected file, labelled skill, data, values template, setup, ignore lines, test support and version entry, and call out the skill name so the user can change it. Summarize meaningful changes, retained lines, root-rule conflicts and surfaces not covered. **Write nothing yet.** Allow approval or rejection per file, and ask for each item of Before you approve on its own, never folded into another approval; after a partial approval, keep the accepted files consistent, so the skill names no `data.md` or setup that won't exist.

End with one choice: **Approve**; **Approve and run the first test**, recommended when the app or a device can run on the default target, with the cost stated (a build, the device or app, about ten minutes; what it sets off is in Before you approve) and what it still needs from the user, such as the values file or a backend that is down; or **Change something**. The first run needs the smoke flow and its helpers.

## 8. Write and read back

Write only what was approved. Read each file back against the approved content and check:

- the owned files end with the exact marker;
- `git check-ignore` now ignores `.evidence/`, every values file and saved sessions, but not `<tests>/.env.example` or the skill folder;
- a values file, if written, has the same names as `.env.example`;
- a file a playbook says to copy unchanged matches the playbook's block exactly.

Report mismatches instead of silently changing approved content. When the first run wasn't chosen, end by saying that the smoke flow and its helpers haven't run yet. Never commit.

## 9. First run (when chosen)

First check the default target's values file, printing names only, never a value:

```bash
for n in $(grep -oE '^[A-Z][A-Z0-9_]*=' <tests>/.env.example | tr -d =); do grep -qsE "^$n=.+" <values file> || echo "$n"; done
```

When the smoke flow or its helpers use a listed name, give the user the names to fill, with `cp <tests>/.env.example <values file>` when the file is missing, end the turn, and check again when they say it's filled. Never invent values.

Then run the smoke flow once on the default target, as the skill says: start what it needs, use the skill's run line, and stop what you started. A pass whose run folder lacks the evidence the skill names, `REPORT.md` included, is a failure.

When it fails, find the cause from the evidence (screenshot, screen hierarchy, response status) and act on its kind:

| Cause | Action |
|---|---|
| A selector, wait, path, command or helper request in the drafted files | Fix it |
| A line in the skill or `data.md` | Fix it |
| Environment: a missing tool, device or SDK component | Report the exact fix; install nothing without asking |
| Account or data: a gate, a balance, a policy | Blocked: report it and ask; never change the account |
| Product | Report it; never change product code |

Never weaken a check to make it pass. Print only status fields. Stop after three runs and report.

Then present the corrections as a second diff, each change with its evidence, and keep only what the user approves. List tool causes, such as a tool version refusing a path, separately: they belong in the playbook, not this skill. Never commit.

## Reruns

Converge; don't regenerate. Keep verified lines and the lines people or agents added, unless current evidence makes them obsolete. Propose a change only with evidence, such as a new kind, a moved endpoint or command, a new gotcha, or a changed root rule, and account for every inventory item. Unchanged evidence means no diff.

Label the final diffs by file. The owned files and this platform's entry in `.mhk/version.json` are the whole state; no audit log or cache is written into the target repository.
