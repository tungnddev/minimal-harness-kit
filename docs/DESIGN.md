# Design principles

Why `mhk` is built the way it is. The [README](../README.md) covers *what* it does; this covers *why* every choice was made.

## Two checks on every change

`mhk` gives an agent what it needs to check its own work in one repository, from two sides:

- **Code: is it written the way this project writes code?** Rules hold that standard. The agent reads them while it writes and when it reviews a diff.
- **Behavior: does it work when it runs?** The testing skill holds how to run the app here, so the agent runs the change and shows evidence.

Each catches what the other can't. A diff can follow every rule and still break a screen, and reading code can't show what the running app shows. In real use, reviews after passing tests still found real issues: a limit only the screen enforced, or another route returning what a new permission guards. So both stay, as separate layers that work alone.

What an agent can trust most is the codebase itself, then automated checks (types, lint, tests, CI), then prose (rules, skills), then review. Prose is the weak layer, which shapes the rules and testing layers:
- rules hold only what an agent would miss, and point at the project's real commands;
- tests are kept as code that reruns, not as prose an agent must follow;
- a rule that only works around the code names the file whose fix would remove it.

The layers mhk doesn't reach yet, the codebase itself and checks that run on their own, are the next phase ([NEXT_PHASE.md](NEXT_PHASE.md)).

## One rules layer, scanned and taught

Repository knowledge lives in one layer: rules, owned by **`/mhk:rules`** on Claude and **`$mhk-rules`** on Codex. See [RULES.md](RULES.md) for the complete lifecycle.

- **Scanned.** Setup and `rescan` select guidance supported by a read-only scan and current project policy: real commands, project-specific constraints and preferences, shared surfaces worth reusing, sound exemplars, and protected files. Confirmed policy survives incomplete code adoption.
- **Taught.** The knowledge a scan can't show (business rules, corrections, the reason behind an odd implementation) surfaces in conversations, so the update reads what each developer said since their last run and proposes what passes the bar as rules, with their reasons. During normal work, a fixed section at the end of the rules block has the agent suggest `/mhk:rules add` when the user corrects a convention, and nothing is written until the user runs it.
- **Checked.** The update checks the rules that the committed changes since the last check could affect, against the current code, never spending more than one check of every rule.

A rule is where knowledge belongs because agents load scoped rules exactly when they touch the area. When a rule came from choosing between options and its reason compares them, a decision record in the repository's decision folder holds the comparison, and the rule line points to it.

The memory layer (a committed `.mhk/memory/` store with its own block and capture offer) was retired in 0.4.0: almost nothing used it, and its useful part, knowledge the code can't show, now reaches rules. Its block is removed only by migrate.

## Testing, a generated method

The testing layer is a project skill telling the agent how to write, run and report tests in this repository: the test kinds and their commands, how to start the app and log in, the four kinds of test data, what counts as evidence, and the project's traps. It lives in the host's native skill folder and loads by its description, so it needs no root block and works for a teammate without mhk installed. mhk keeps the method (playbooks, templates) and uses it only at generation time. Owned by **`/mhk:testing`** on Claude and **`$mhk-testing`** on Codex.

The aim is less manual testing: the agent prepares the data, runs the tests and reports with evidence, and a person reviews the report. The skill grows with use. It records a recipe for each multi-step or time-dependent state when a test first needs one, asking the developer about what it isn't sure of. A step no tool can take yet becomes a manual check with everything before it prepared, collected for later automation rather than forced into a test. The skill holds limits, the report's shape and project facts; how to test is left to the model unless a run showed it getting that wrong.

Each layer works without the other. The rules workflows never write the testing skill; an update lists the run and test traps it hears "for the testing skill" instead. See [TESTING.md](TESTING.md) for each decision and its reason.

## The principles

- **Shared source, concrete installed instructions.** Discovery methodology and playbooks live in `core/`. Build-time templates substitute names and insert complete adapter paragraphs for loading and permissions. Each installed package contains resolved instructions for its own platform, with no runtime term map. The scanner reports facts and applicability; workflows choose output paths and native behavior. Generated plugin packages are committed and checked against source in CI. See [ARCHITECTURE.md](ARCHITECTURE.md).

- **Idempotent convergence.** A plain `/mhk:rules` sets up a fresh repository and updates it afterwards, proposing only justified corrections, consolidations and new rules. Nothing new still means no diff. There is nothing to initialize; the first run is onboarding.

- **In-band ownership; two small side files.** mhk manages only what it can prove it created: its rules block in `CLAUDE.md` or `AGENTS.md` and rules files carrying an `<!-- mhk:generated -->` marker. The rules block's older markers (`<!-- mhk:managed:begin/end -->`, `<!-- BEGIN/END: ai-guide -->`) and the long `<!-- mhk:generated - managed by … -->` trailer are still recognized as owned, and only the migrate workflow converts them. The testing skill's `SKILL.md` and `data.md` carry the same marker; the values template, ignore lines and test setup it writes become project files. Human content outside managed blocks and unmarked rule files is preserved. Claude `permissions.deny` entries are only ever appended. In the decision folder, `/mhk:rules` adds records and changes only the status of a record a new one replaces. Ownership travels *with* the file, so nothing can fall out of sync the way a side manifest would. There are two side files. The committed `.mhk/version.json` holds only the mhk version each platform's files were last migrated to: no ownership, decisions, inventory or hashes. Losing it is safe, because the next migration checks every note and notes match only the older shape. The per-machine, gitignored `.mhk/local.json` holds when this developer last collected and the commit the rules were last checked at; a committed date would be wrong for every teammate.

- **Migrate with notes, not with a rescan.** A rescan costs a full discovery pass (one real run read about 15.7M tokens over 24 minutes), so an mhk update must not require one. Each release that changes what a layer writes ships a short migration note describing the older shape and its conversion. The migrate workflow applies the notes newer than the platform's entry to owned text only, flags what needs a person, and names a rerun when new code evidence is needed. A note item may ask for a targeted read of a file or pattern the existing output names, so a release brings what it can to existing repositories without a rescan. Each rerun says whether it's optional; a required rerun is only for output that is wrong without it. The other writing workflows stop while a note for their layer is pending, so old knowledge lives only in the notes.

- **Overview-first discovery.** Start with policy, configuration, shared entry points, and representative modules. Expand only for consequential uncertainty. Keep project-specific rules and reusable surfaces; omit generic advice. A sampled pattern supports a scoped preference, not a universal prohibition. Explicit policy survives low adoption.

- **The majority is not the canonical variant.** When two variants of a convention coexist, the scan marks them scoped (each valid in its own area) or legacy (one replaces the other). Written policy, a correctness reason or the direction of recent commits decides; how often a variant appears never does. An unclear pair is asked once, and the answer stays beside its rule. A legacy rule names the old variant and where it still lives. Why: agents follow a rule that names the right variant, but copy the variant no rule names. After one repository's rule named `DateTime.Now` as legacy, later commits added 49 `UtcNow` to 1 `.Now`, while another repository's AI-assisted commit copied an unnamed legacy pattern.

- **Report traps in the code; don't hide them in rules.** When a rule only works around the code (a helper that misbehaves, a missing export, logic copied in several places), the review names the file whose fix would remove the rule. The fix stays the user's; the rule files don't mention it, so agents don't start refactors nobody asked for.

- **Rules point at checks; they never generate them.** A lint generator in the rules layer was considered and rejected on 2026-11-20 after counting two real repositories:
  - **It yields almost nothing.** About 50 rules in a Flutter app gave 0 checks that config alone could express, and about 45 in a .NET backend gave 1–2.
  - **Most rules aren't mechanical.** Catalogs, examples, write follow-ups and state ownership can't be linted, and they are the valuable part.
  - **Stacks don't support it.** Dart has no config-only API ban, the one proven .NET ban needed a new analyzer package, and the backend's JS had no linter at all.
  - **It runs at the wrong time.** The scan sees variants before anyone confirms which is canonical, so a generated check could enforce the legacy majority.
  - **The rules run may not prove anything.** A check must be seen to fail, which means running tools the scan must not run.
  - **More checks can add noise.** The Flutter app's analyzer already reported 2,146 issues, and an existing boundary lint had 5 violations nobody saw.

  Proven checks for confirmed rules stay possible, one at a time with their own approval, in later work. See [NEXT_PHASE.md](NEXT_PHASE.md) section 3.

- **Explicit invocation only.** Every command runs when typed — never model-auto-triggered. The host enforces it: Claude commands set `disable-model-invocation: true` and Codex skills set `allow_implicit_invocation: false`. This is the biggest lever against hallucinated mid-task regenerations. There is no exception: the rules block's reminder only suggests `/mhk:rules add`, which the user types. The generated testing skill is a project skill, not an mhk command: it loads by its description, and runs tests only when the user asks for them.

- **Approval-gated writes.** Every writing workflow proposes a diff and waits for approval; doctor is read-only. Native permission proposals receive separate approval because they affect enforced behavior. The one write without its own diff is the marks in `.mhk/local.json`: they are saved with the review's approval, and the report's last line states them.

- **Diagnose setup separately from content.** Both doctors provide a fast, read-only health report and route each issue to its owning workflow or a manual action. They inspect owned content, check references by existence, and report sharing gaps. A layer that isn't set up and the age of the rules are informational; how long ago the last update ran is never reported. They never run tests, repair files, or decide whether guidance is true; a clean doctor report does not replace rules verification.

- **Brief review of the complete draft.** Read root and topics together for supported wording, working pointers, important exceptions, obvious contradictions, and duplication. Check that ordinary tasks and new files can find relevant guidance. Keep implementation audits outside generation.

- **Keep discovery and output compact.** Prefer short search results, targeted reads, one report per finding, and pointers to live code. Routine usage counts, confidence scores, decision tables, and task-size reports are unnecessary. Measure context separately when evaluating the plugin; splitting files only helps when retrieval boundaries differ.

- **One home for detail.** Retain short root guardrails and topic pointers. Keep supporting observations temporary, while policy provenance, consequential exceptions, and settled choices remain with the relevant guidance. Omit empty sections and leave implementation details in source.

- **Stable audited reruns.** Preserve verified content by default. A concrete audit defect can justify an approved consolidation even when code has not changed: account for the original items, explain the reason, and show where retained meaning lives. Once fixed, unchanged evidence and no concrete defect mean no diff. Human content and settled policies are preserved.

- **Least privilege.** Claude's `repo-cartographer` and `testing-scout` are restricted to Read/Grep/Glob and configured with `omitClaudeMd: true`; the cartographer's discovery instructions exclude memory stores and conversations, and the scout never opens `.env` files or reports a value. Codex discovery is read-only by instruction, without the same tool-enforced isolation. Claude's doctor runs with Write, Edit, and NotebookEdit removed (`disallowed-tools`); Codex's doctor is read-only by instruction. The update reads only the developer's own conversations and native memory notes, read-only, and never Codex's own memories; anything secret or personal is dropped before it can reach a committed path.

- **Conversations are personal; only approved rules are shared.** Each developer's run reads only that developer's conversations on that machine and platform. Nothing raw is copied into the repository: a rule is restated, and the report names its source by date and kind. The committed rules, approved by the developer and then by the team's normal code review, are what teammates receive.

- **Capture the reuse surface, not just constraints.** A repo's shared widgets/hooks/helpers/base classes are captured as a compact `name | purpose | where` lookup (never code skeletons), so the LLM reuses them instead of reinventing them.

- **Point to every scoped rule from the root block — as briefly as the platform allows.** On Claude, a path-scoped `.claude/rules/` file loads only when a matching file is read — absent during planning and file creation — so each scoped file gets a one-line signpost in the always-loaded `CLAUDE.md`, and nothing more: Claude loads the detail itself. On Codex, `.mhk/rules/` files are never loaded automatically, so each gets a detailed index row in `AGENTS.md` (task trigger, paths, what it covers, link) — the row is the only route to the file.

- **Exemplars point to representative live code.** State the aspect to mirror and essential external wiring. Layout pointers do not endorse every implementation detail. Retain known consequential caveats and settled choices; do not select by version-name suffix or require a broad application audit.
