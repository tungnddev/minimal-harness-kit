# Design principles

Why `mhk` is built the way it is. The [README](../README.md) covers *what* it does; this covers *why* every choice was made.

## Two independent layers

`mhk` splits repository knowledge into two independent layers. The full rules workflow and its `rules-add` fast path manage rules; the memory workflow and its approved capture offer manage memory. See [RULES_AND_MEMORY.md](RULES_AND_MEMORY.md) for the complete lifecycle.

- **Rules — the *derived* layer.** Selected guidance supported by a read-only scan and current project policy: real commands, project-specific constraints and preferences, shared surfaces worth reusing, sound exemplars, and protected files. Confirmed policy survives incomplete code adoption. Rules also grow during normal work: a fixed section at the end of the rules block has the agent suggest `rules-add` when the user corrects a convention, and nothing is written until the user runs it. Owned by **`/mhk:rules`** on Claude and **`$mhk-rules`** on Codex.
- **Memory — the *accumulated* layer.** The knowledge a scan **can't** show: invariants, war-stories, business rules — the *why*. It surfaces during normal work, so it is captured there: at the end of a task, the agent offers to share a fact it just learned. Shared facts live in a committed `.mhk/memory/` store, so every checkout and teammate inherits them instead of one machine's local memory keeping them. Owned by **`/mhk:memory`** on Claude and **`$mhk-memory`** on Codex.

Each layer works without the other and owns its own marked block in `CLAUDE.md` or `AGENTS.md`: `<!-- mhk:rules:begin/end -->`, then `<!-- mhk:memory:begin/end -->`. A command writes only its own block and reads the others as context, so a new component adds a block instead of growing another command's output. Claude's memory block imports the index with `@.mhk/memory/MEMORY.md`, so it loads into every session the way native `MEMORY.md` does; Codex has no imports, so its memory block points to the index. The rules workflows never modify the memory store; Codex's may read committed facts as allowed evidence.

## The principles

- **Shared source, concrete installed instructions.** Discovery methodology and playbooks live in `core/`. Build-time templates substitute names and insert complete adapter paragraphs for loading and permissions. Each installed package contains resolved instructions for its own platform, with no runtime term map. The scanner reports facts and applicability; workflows choose output paths and native behavior. Generated plugin packages are committed and checked against source in CI. See [ARCHITECTURE.md](ARCHITECTURE.md).

- **Idempotent convergence.** The rules workflow proposes the harness on a fresh repo and justified corrections or consolidations on a tuned one. An unchanged, already-audited harness produces no diff. There is nothing to initialize; the first run is onboarding.

- **In-band ownership; versions in one small file.** mhk manages only what it can prove it created: its marked blocks in `CLAUDE.md` or `AGENTS.md` — one per layer — and rules files carrying an `<!-- mhk:generated -->` marker. The rules block's older markers (`<!-- mhk:managed:begin/end -->`, `<!-- BEGIN/END: ai-guide -->`) and the long `<!-- mhk:generated - managed by … -->` trailer are still recognized as owned, and only the migrate workflow converts them. Human content outside managed blocks and unmarked rule files is preserved. The dedicated `.mhk/memory/` store is maintained by the memory workflow, including approved corrections and removals. Claude `permissions.deny` entries are only ever appended. Ownership travels *with* the file, so nothing can fall out of sync the way a side manifest would. The one side file, `.mhk/version.json`, holds only the mhk version each platform's files were last migrated to: no ownership, decisions, inventory or hashes. Losing it is safe, because the next migration checks every note and notes match only the older shape.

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

- **Explicit invocation only.** Every command runs when typed — never model-auto-triggered. The host enforces it: Claude commands set `disable-model-invocation: true` and Codex skills set `allow_implicit_invocation: false`. This is the biggest lever against hallucinated mid-task regenerations. The one deliberate exception is the memory capture offer, switched on by running the memory command: at the end of a task the agent may *ask* to share a fact it learned, and it writes only memory, only after an explicit yes, and never commits. The rules block's reminder is not an exception: it only suggests `rules-add`, which the user types.

- **Approval-gated writes.** Every writing workflow proposes a diff and waits for approval; doctor is read-only. A capture offer quotes the exact fact before saving. Native permission proposals receive separate approval because they affect enforced behavior.

- **Diagnose setup separately from content.** Both doctors provide a fast, read-only health report and route each issue to its owning workflow or a manual action. They inspect owned content, check references by existence, and report sharing gaps. Optional layers and age alone are informational. They never run tests, repair files, or decide whether guidance is true; a clean doctor report does not replace rules or memory verification.

- **Brief review of the complete draft.** Read root and topics together for supported wording, working pointers, important exceptions, obvious contradictions, and duplication. Check that ordinary tasks and new files can find relevant guidance. Keep implementation audits outside generation.

- **Keep discovery and output compact.** Prefer short search results, targeted reads, one report per finding, and pointers to live code. Routine usage counts, confidence scores, decision tables, and task-size reports are unnecessary. Measure context separately when evaluating the plugin; splitting files only helps when retrieval boundaries differ.

- **One home for detail.** Retain short root guardrails and topic pointers. Keep supporting observations temporary, while policy provenance, consequential exceptions, and settled choices remain with the relevant guidance. Omit empty sections and leave implementation details in source.

- **Stable audited reruns.** Preserve verified content by default. A concrete audit defect can justify an approved consolidation even when code has not changed: account for the original items, explain the reason, and show where retained meaning lives. Once fixed, unchanged evidence and no concrete defect mean no diff. Human content and settled policies are preserved.

- **Least privilege.** Claude's `repo-cartographer` is restricted to Read/Grep/Glob and configured with `omitClaudeMd: true`; its discovery instructions exclude memory stores. Codex discovery is read-only by instruction, without the same tool-enforced isolation. Claude's doctor runs with Write, Edit, and NotebookEdit removed (`disallowed-tools`); Codex's doctor is read-only by instruction. `/mhk:memory` is read-only on native memory, `$mhk-memory` reads no personal memory at all, and both scrub anything sensitive before it can reach a committed path.

- **Capture the reuse surface, not just constraints.** A repo's shared widgets/hooks/helpers/base classes are captured as a compact `name | purpose | where` lookup (never code skeletons), so the LLM reuses them instead of reinventing them.

- **Point to every scoped rule from the root block — as briefly as the platform allows.** On Claude, a path-scoped `.claude/rules/` file loads only when a matching file is read — absent during planning and file creation — so each scoped file gets a one-line signpost in the always-loaded `CLAUDE.md`, and nothing more: Claude loads the detail itself. On Codex, `.mhk/rules/` files are never loaded automatically, so each gets a detailed index row in `AGENTS.md` (task trigger, paths, what it covers, link) — the row is the only route to the file.

- **Exemplars point to representative live code.** State the aspect to mirror and essential external wiring. Layout pointers do not endorse every implementation detail. Retain known consequential caveats and settled choices; do not select by version-name suffix or require a broad application audit.

- **Keep native memory's shape, not its bytes.** Fact files keep Claude's native auto-memory shape with no mhk-specific fields, so sharing a note is a plain copy and a change to that format shows up as a new or missing key instead of being silently absorbed. Per-machine stamps (`originSessionId`, `modified`) travel with a fact but never count as a change, and a missing native copy is never evidence against a fact — every other machine normally has none. The committed index is derived from the fact files, and regenerated on maintenance runs to repair drift or index merge conflicts. Conflicts in the facts themselves still require review.
