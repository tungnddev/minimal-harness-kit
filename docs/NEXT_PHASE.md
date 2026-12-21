# Next phase: new MHK components

Status: proposed scope, not implemented.

MHK already ships **rules** for Claude and Codex (set up, updated from conversations and code changes, and added one at a time) and, since 0.5.0, **testing** (a project skill for writing and running API, web and mobile tests), plus migrate and a read-only doctor on both. See [the current setup](RULES.md) and [the testing layer](TESTING.md). Both plugins are implemented; their main difference is native rule loading. The additions below are proposals, not current commands or automatic behavior.

Next, we focus on two additions, plus research for a third:

| Component | Purpose |
| --- | --- |
| **AI capabilities** | Find useful existing skills, MCP integrations, and other AI tools; sync the project selection; check availability and duplicate roles. |
| **Work verification** | Use the selected tools to check the agent's completed work and report what actually passed or failed. |
| **Codebase foundation** (research) | Find what in the code itself makes the agent wrong, propose fixes and checks, and cover new projects and badly built ones. |

## 1. AI capabilities: find, sync, and verify

**Goal:** give the project a small, useful AI toolkit that can be reused on the current machine, another machine, or another supported agent.

MHK recommends and manages references to existing marketplace tools. Their publishers maintain them. MHK does not create or maintain its own replacement skills or MCP servers.

### Find: generate the project's selection

```text
Read the project context and inspect available AI tools
→ identify a useful capability that is missing
→ find suitable existing marketplace tools
→ check their purpose, compatibility, and overlap
→ propose a small selection
→ user reviews once
→ save the approved selection and project usage
```

Start with existing rules and project documentation. Avoid another full repository scan. An already available tool may be sufficient; recommending nothing new is a valid result.

For each selected tool, save only:

| Information | Example meaning |
| --- | --- |
| Name and source | Exact skill/plugin/MCP identity and publisher or marketplace location |
| Version | Selected release or revision; explicitly say when pinning is unavailable |
| Role | What this tool does for the project |
| When to use | The tasks or project area where it is relevant |
| Project usage | Short instructions pointing to existing app, test, or setup documentation |
| Supported agent | Where this selection is usable, including relevant limitations |

Example, illustrating the record rather than prescribing a tool:

```text
Name/source: <existing browser tool and publisher>
Version: <selected version>
Role: browser interaction for web verification
Use when: checking changes to interactive web behavior
Project usage: launch through README instructions; check the affected route
Supported agent: <verified host support>
```

Save the approved selection, not every tool detected on the developer's machine. Use existing native configuration where it already stores the required details. Keep credentials and machine-specific state local.

### Sync: make the selection usable here

```text
Read the saved project selection
→ compare it with tools available to the current agent
→ report missing tools, version differences, and unsupported entries
→ apply authorized installation/configuration changes through existing mechanisms
→ check availability again
```

Sync works on the current machine too: it helps bring the actual setup into agreement with the project's selection. Merely listing a tool does not prove it is installed or usable.

Keep project usage guidance consistent across supported agents while respecting their configuration differences. Do not silently upgrade selected versions or uninstall unrelated global tools. When local configuration is not visible, report that limitation.

### Verify capabilities: prevent duplicate roles

This check concerns the **toolkit**, not application correctness.

- Is the selected tool available to this agent and usable for its stated role?
- Does its version/configuration agree with the selection?
- Do two selected tools perform the same job for the same project scope?
- Are their usage instructions overlapping or contradictory?

**Default: one selected primary tool for each role within the same scope.** If a candidate duplicates an existing role, propose keeping the existing tool or replacing it; do not silently add both. An intentional exception needs a clear reason and separate usage boundaries.

Compare actual roles, not just names or package types. A skill that explains browser testing and an MCP that supplies browser actions can complement each other. Two browser integrations competing for the same task usually need a selection decision.

MHK should report overlaps with visible global tools. It cannot guarantee their deactivation unless the host supports that change and it is authorized.

**Expected result:** a concise, usable toolkit with clear roles and no unexplained duplicates.

## 2. Work verification: check the completed result

**Goal:** before the agent reports relevant implementation work complete, use suitable tools to check that the requested behavior works.

The testing layer covers the explicit part: asked to check a change, the project's testing skill runs the matching tests and reports the four outcomes below. What remains here is the automatic trigger and work the testing skill's tools don't reach.

Build, tests, and lint remain part of verification. Add direct behavioral checks through existing browser, web, mobile, or other selected capabilities when the task needs them.

### How it works

```text
Agent finishes a relevant implementation change
→ identify the expected behavior from the request and project requirements
→ choose the relevant checks and available tools
→ run the checks
→ compare actual observations with the expected behavior
→ report one of four outcomes for each check
```

MHK decides what needs checking and coordinates the selected provider. The provider performs its existing role. Reuse an existing verification skill when suitable instead of creating another skill with the same responsibility.

Illustrative checks:

| Change | What to observe |
| --- | --- |
| Web form validation | Invalid input shows the expected message and does not submit |
| Mobile navigation | The changed action opens the expected screen with the expected state |
| Duplicate payment handling | Duplicate submission in a test environment does not create a second payment |

Expected behavior must come from the request or established requirements. If an important expectation is unclear, clarify it rather than inventing a passing condition.

### Four outcomes

| Outcome | Meaning | Example |
| --- | --- | --- |
| **Pass** | The check ran and the expected behavior was observed. | Invalid input was rejected as required. |
| **Fail** | The check ran and observed behavior contradicted the expectation. | Invalid input was accepted. |
| **Blocked** | A prerequisite prevented the check from running. | The required browser tool or simulator was unavailable. |
| **Inconclusive** | The check ran but did not establish the result. | A success message appeared, but the stored result could not be inspected. |

Report the check, outcome, and brief evidence. A passing build does not turn a blocked behavioral check into a pass. Keep screenshots and logs with the task rather than adding them to permanent rules or memory.

### When it runs

The target is automatic verification of relevant completed changes, enabled through a project-approved policy. It should not run after every conversational answer.

Use only checks relevant to the task. Skip unrelated checks before execution. Avoid repeating successful checks unless relevant code, expectations, or environment has changed. Bound execution and retries, and use approved test targets.

First establish that explicit verification works on a real task, then connect the supported automatic trigger for each agent. Report host limitations honestly.

**Expected result:** the agent's completion report states what was checked, what happened, and what remains unverified.

The implementation order is capability selection and sync, capability checks for duplicate roles, then work verification and its automatic trigger. General SDK setup stays in the README. Command names and file formats can be settled when implementation begins.

## 3. Codebase foundation: research for new and badly built projects

Status: research from 2026-11-17 to 2026-11-20, not scoped. It starts after the testing release (0.5.0).

**Problem.** Rules are derived from the code. That works when the code has one right way to do each task. It fails in three cases:
- A legacy variant is the majority, so the agent copies it.
- The code itself is a trap, so the rules only warn about it.
- There is no code yet (greenfield), or the code is AI slop with no consistent base. Deriving rules from that writes the mess down as convention.

### Lessons from Lauren Tan

The sources are Tan's guide part 2, write-ups of her 2026-08 Maven workshop and interviews, and the pstack plugin (`cursor/plugins/pstack`).

| Lesson | Source |
| --- | --- |
| Trust order: the codebase itself, then static analysis (types, lint, CI), then prose (rules, skills), then review. Prose and review tools are the weak layers. | Inverse trust pyramid, workshop |
| Make the shortest path the correct path. Escape hatches and repeated workarounds prove the architecture is wrong. | Workshop; guide part 2 |
| Dune: feature folders (about 80% of work stays in one directory), bans such as `useEffect` in product code, and strict CI that agents absorb. "Principles, not code." | Workshop |
| Grok Bot began as a vibe-coded prototype, and moving it to Dune took 600+ PRs. Prototyping is planning with code; plans are deleted afterwards. | Guide part 2, workshop |
| Encode a mistake class in this order: architecture, then a type or lint check whose error names the fix and fails only on new occurrences, then tests, then docs. Prove each check fails on a real mistake. | pstack `correct` |
| Pin behaviour before a refactor: "Type check and lint are not a pin." | pstack refactoring playbook |
| Each piece of state has one owner, each task one way, and callers know as little as possible. Migrate callers, then delete the legacy API. | pstack `architect`, principles |
| Scaffold first: CI, tests and shared types go before features. | pstack foundational-thinking |

### Evidence from two repositories

Read-only scans, plus one build on a scratch copy, on 2026-11-19 and 2026-11-20:

| Finding | Flutter member app (127k lines) | .NET admin backend (58k lines) |
| --- | --- | --- |
| Existing check | `dart analyze`: 2,146 issues, not run in CI, and Dart has no baseline file. `dart analyze <files>` works per file. | `dotnet build`: 0 errors, 90 warnings, so it's readable |
| Already enforced but buried | `implementation_imports` is on, with 5 live violations, because the `ui` barrel doesn't export `FileType` | none |
| Proven new check | none can be expressed in config. Dart has no banned-API setting, so only severity promotion is possible | `DateTime.Now` ban with BannedApiAnalyzers and `BannedSymbols.txt`; 34 existing files exempted in `.editorconfig`. Passes on HEAD, fails a planted violation, and the message names `UtcNow` |
| Code traps behind rules | `Routes.instance` builds a new object on every call. The generic `BlocLoadSuccessful<T>` pushes extra state into bloc fields | `BaseRepository` partial updates reset non-nullable fields (79 properties). The same logic is copied 3 times |
| Variant behaviour after rules | The latest AI-assisted commit copied `setState(() {})` after changing a bloc field, a pattern no rule named (28 exist) | The rule named `.Now` as legacy; later commits added 49 `UtcNow` to 1 `.Now` |
| Missed follow-up | — | `ScheduledNotificationService` follow-ups weren't in the rules, and a later commit had to add the reschedule on trip change |

What these show:
- Lint generation alone is too thin to be a feature: about 0 to 2 config-only checks per repository.
- Rules that name the legacy variant are followed.
- Unnamed variants and code traps are where the agent goes wrong.

### Existing tools

- **Readiness scorers.** Factory Agent Readiness has 9 pillars, 5 levels, `/readiness-report` and `/readiness-fix`. ambient-code's AgentReady has 13 categories in 4 weighted tiers. Both mainly check that things exist, and that misjudges both repositories above:
  - The Flutter app scores "lint and tests present", yet it has 2,146 buried issues and empty test stubs.
  - The backend scores "no linter", yet its build is a readable gate.
- **Review tools:** `/code-review`, cursor-team-kit's code-quality review and `deslop`, pstack `no-comments`. Diff review sees the change, not the codebase.
- **Scaffolders:** `flutter create`, Very Good CLI, `dotnet new`, `create-next-app` and `create-t3-app` ship lint, tests and CI.

### Rejected directions

| Direction | Reason |
| --- | --- |
| Standards-based codebase review, clean-architecture generator, boilerplate catalog | Generic advice the model already knows. It has no answer key, so it can't be benchmarked; boilerplates go stale; and layered clean architecture spreads one feature over many folders, against Tan's feature folders |
| Refactor list for the whole codebase | Can't be verified without pinned behaviour, and it duplicates review tools |
| Diff review as the fix for a slop codebase | Every new diff copies the code around it |
| `/mhk:rules` first on a slop codebase | It derives the majority mess as convention |
| A lint generator in the rules layer | Too few checks per repository, stacks without config-only bans, and checks that would come before anyone confirms the canonical variant. Decided 2026-11-20; the reasons are in [DESIGN.md](DESIGN.md). |

### Proposed direction

**A. Codebase findings command.** An explicit command, run after rules, that reads the confirmed rules and commands. The name is still open; the working name was `/mhk:enforce`.

A finding is kept only if it passes all three tests:
1. It names files.
2. There is evidence it makes the agent wrong: a rule that exists only to work around it, a variant the agent copied, or a commit that repeated it.
3. Its fix can be checked: copies drop to one, a rule can be deleted, a check holds it, or a test pins it.

Kinds of finding:
- duplication;
- traps;
- two owners of one piece of state;
- unnamed legacy variants;
- a missing shared path;
- code that breaks a confirmed rule.

Each finding gets a verdict with its fix, or goes into one batched question to the user. A fix can be:
- a code change, which stays the user's work;
- a check;
- a rule.

Checks:
- use the project's existing tool;
- are proven: pass on HEAD with an exemption list, and fail a planted violation;
- are approved separately, like `permissions.deny`, and written as project files;
- carry a message that names the fix.

The exemption list doubles as the fix list. The report starts with the existing check's baseline. The command never edits product code. Checks are one kind of fix, not the feature: the counts above leave too few config-only checks per repository for lint generation alone.

**B. Greenfield.** There is no generator; the decisions are what's specific to the project.

- Per stack, a short set of decision questions, seeded by real brownfield traps:
  - how time is stored;
  - whether partial updates skip unset fields;
  - what each package's entry file exports;
  - who owns screen state;
  - how a missing translation fails;
  - which files are generated;
  - how a repeated write is blocked;
  - what must follow a write.
- `/mhk:rules add` records the answers.
- Checks go in from day one, with nothing to exempt.
- The agent scaffolds with the official generator.
- The first real feature becomes the example. Then run `/mhk:rules` and `/mhk:testing`.

**C. Bad or AI-slop codebase.** First decide: rewrite or rescue.
- **Rewrite** when the project is small and no users depend on its edge cases. The old code then serves as the prototype.
- **Rescue** in this order:
  1. Pin the main journeys. This needs a testing mode where the expected result is today's output.
  2. Build the gate: strict types, lint including anti-slop rules, and CI with an exemption list.
  3. Write a one-page principles list and record it with `/mhk:rules add`.
  4. Migrate one feature at a time: callers first, then delete the legacy variant.
  5. Sweep dead code, narrating comments and duplicate helpers.
  6. Add diff review last.
- Run `/mhk:rules` only once canonical patterns exist.

### Open questions

- The name of the command.
- Two small rules changes about existing checks, held for a decision:
  - the Commands line names the per-file form of the check, such as `dart analyze <files>`;
  - a rule names the existing lint that already enforces it, such as "`implementation_imports` flags this; import the barrel".
- Whether a check may add a dev-only analyzer package, such as BannedApiAnalyzers, or must use only what the project already has.
- Dart: is promoting existing lints to errors enough, or do some checks stay report-only?
- How to benchmark it, for example tasks planted on known traps and variants.
- The shape of the testing "pin before refactor" mode.
