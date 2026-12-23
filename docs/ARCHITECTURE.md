# Architecture

## Source and installable packages

```text
minimal-harness-kit/
├── core/                            # shared, editable source; one folder per layer
│   ├── shared/
│   │   ├── root-blocks.md.tmpl      # the rules block in CLAUDE.md / AGENTS.md; the retired memory block
│   │   ├── fingerprint.md           # stack and commands step, used by rules and testing discovery
│   │   ├── version-file.md.tmpl     # .mhk/version.json and the pending-note table
│   │   ├── version-check.md.tmpl    # the check every writing workflow runs first
│   │   └── local-state.md.tmpl      # .mhk/local.json: this machine's marks
│   ├── rules/
│   │   ├── cartographer.md.tmpl     # neutral discovery method + report contract
│   │   ├── playbooks/               # backend, frontend, mobile
│   │   ├── migrations/              # one note per release that changed what the layer writes
│   │   ├── workflow.md.tmpl         # discovery: verification, rendering, complete-draft audit
│   │   ├── collect.md.tmpl          # what this developer said: window, sources, the six checks
│   │   ├── update-workflow.md.tmpl  # the update: order of work, check, report, marks
│   │   ├── one-rule.md.tmpl         # one new or changed rule: verify, place, write
│   │   ├── decisions.md.tmpl        # decision records for rules that came from a choice
│   │   ├── add-workflow.md.tmpl     # the add route
│   │   └── templates/rules.md.tmpl  # rule, catalog, discipline examples
│   ├── memory/
│   │   └── migrations/              # the retired layer ships only the note that removes its block
│   ├── migrate/
│   │   └── workflow.md.tmpl         # apply pending notes to owned files, then move the version entry
│   ├── doctor/
│   │   └── workflow.md.tmpl         # read-only checklist and report format for both doctors
│   └── testing/
│       ├── workflow.md.tmpl         # inventory, ask, draft, audit, cross-check, review, write, first run
│       ├── discovery.md.tmpl        # what the test scout finds + report contract
│       ├── playbooks/               # backend (Hurl), frontend (Playwright), mobile (Maestro)
│       ├── migrations/              # notes that bring existing testing skills up to date
│       └── templates/               # skill.md.tmpl, data.md.tmpl, env.example.md
├── adapters/
│   ├── claude/
│   │   ├── package/                # manifest, commands, route references, agent wrappers, root and testing templates
│   │   └── fragments/              # loading, signposts, permission behavior, conversation sources, testing subagent
│   └── codex/
│       ├── package/                # manifest, skills, route references, import, permissions, root and testing templates
│       └── fragments/              # loading, index rows, permission behavior, conversation sources, inline testing scan
├── scripts/
│   ├── build-plugins.mjs            # deterministic assembly and package validation
│   └── build-plugins.test.mjs
├── plugins/                        # generated, committed, independently installable
│   ├── claude/                     # .claude-plugin/, commands/, references/, agents/, playbooks/{rules,testing}/, migrations/{rules,memory,testing}/, templates/
│   └── codex/                      # .codex-plugin/, skills/mhk-rules/, skills/mhk-migrate/, skills/mhk-doctor/, skills/mhk-testing/
├── .claude-plugin/marketplace.json  # catalog → ./plugins/claude
├── .agents/plugins/marketplace.json # catalog → ./plugins/codex
└── cli/                            # consumer CLI placeholder
```

This repository develops the plugins; neither package is automatically loaded while working here. Install a package to use it in a target repository. See [INSTALL.md](INSTALL.md).

## Build-time composition

Edit `core/` for shared behavior and `adapters/<platform>/` for platform behavior. `adapters/<platform>/package/` mirrors the installed package layout. Plain files are copied; `.tmpl` files are expanded and lose that suffix. Each layer's `playbooks/` and `migrations/` folders are shipped into each package, to the destination the build declares for that layer; a folder without a destination, or a destination without a folder, fails the build. Migration notes are rendered like templates, so they name each platform's own files. Generated Markdown includes a source notice after any leading YAML frontmatter.

`core/` has one folder per layer, including single-file layers. Text used by several layers lives in `core/shared/`. When a layer's text becomes shared, extract that part into `shared/` and include it; don't move the layer's file. Commands that span layers, such as doctor, get their own folder beside the layers. File names inside a folder are short (`rules/workflow.md.tmpl`), and the build's fragment names keep the layer prefix (`rules_workflow`), so templates don't depend on source paths. Layers that generate project files use the same inner layout: `workflow.md.tmpl`, discovery, `templates/`, `playbooks/`. Adapters keep the installed package layout, grouped by file type, with layer prefixes in file names.

Templates support only two constructs:

- `{{root_file}}`, `{{rules_dir}}`, and other explicitly declared scalars substitute concrete names and paths.
- `{{> rule_discovery }}` and other named fragments insert complete paragraphs. Fragments can include shared content, but cycles are rejected.

Variables, fragment mappings, and playbook and migration destinations are declared in `scripts/build-plugins.mjs`. The build also generates `{{migration_notes}}`, a table of each versioned layer's note versions, so every workflow knows what is pending without opening the notes. There are no template conditionals or expressions. Platform behavior is authored in adapter fragments, so installed instructions contain concrete paths and only the relevant loading/enforcement behavior. The model never interprets a term map or template variables. Host-provided syntax such as `${CLAUDE_PLUGIN_ROOT}` and `$ARGUMENTS` remains intact.

The two root templates remain separately authored because their layouts differ. Manifests, invocation metadata, import handling, native permissions, and scan execution also belong to adapters.

**The rules command is a router.** `/mhk:rules` (`commands/rules.md`) and `$mhk-rules` (`skills/mhk-rules/SKILL.md`) hold the shared contract, the inventory and the route table, and each route reads exactly one reference, so a route loads only its own steps:

| Route | Claude | Codex | Built from |
| --- | --- | --- | --- |
| setup, rescan | `references/rules-scan.md` | `references/scan.md` | the discovery steps, `rules_workflow`, `rules_collect` |
| update, scoped update | `references/rules-update.md` | `references/update.md` | `rules_update_workflow`, `rules_collect`, `rules_one_rule` |
| add | `references/rules-add.md` | `references/add.md` | `rules_add_workflow` (→ `rules_one_rule`, `rules_decisions`, `rules_reminder`) |

`core/rules/one-rule.md.tmpl` is the one path for every new or changed rule, from `add` or from the update; setup drafts the whole layer, so its history candidates go through `rules_workflow` instead. `core/rules/decisions.md.tmpl` is included only by `collect` and `add-workflow`, so it reaches the three route references once each and nothing else; removing the feature is one file and two include lines. `core/shared/root-blocks.md.tmpl` gives every workflow the same block-ownership rules for `CLAUDE.md` and `AGENTS.md`, and `core/shared/local-state.md.tmpl` the `.mhk/local.json` contract. `core/doctor/workflow.md.tmpl` gives `/mhk:doctor` and `$mhk-doctor` one read-only checklist and report format, checked against the same block, version and run-state contracts; each adapter adds only its routing and loading specifics. `core/migrate/workflow.md.tmpl` gives `/mhk:migrate` and `$mhk-migrate` one flow that applies pending notes to owned text without a scan; `core/shared/version-file.md.tmpl` and `version-check.md.tmpl` give every writer the same version contract. Import references are loaded only when the user chooses to import: Codex imports Claude guidance, and Claude imports Codex guidance. Each preserves source files and translates retrieval and permission intent for its own host.

## Discovery and rendering

The cartographer returns a compact repository overview: commands, useful rules, shared entry points, constraints, and representative exemplars. Findings carry scope, task relevance, a short meaning, inspected source locations, and important exceptions. Existing items retain their source identity for convergence. The report contains no output destinations, root-pointer formatting, or native permission syntax.

The common workflow selects supported findings, drafts concise guidance, and checks the rendered set before user approval. It preserves confirmed policy, checks pointers and obvious contradictions, and keeps detail in one home. Discovery uses representative code and targeted follow-ups rather than exhaustive counts, per-claim evidence tables, or routine task-size reports. Concrete audit improvements may justify approved consolidation on a rerun; otherwise verified content stays stable. Adapter fragments supply discovery, task-loading audit, and permission instructions:

| Concern | Claude | Codex |
| --- | --- | --- |
| Scan execution | Read/Grep/Glob subagent | Skill reference; read-only is an instruction |
| Root output | `CLAUDE.md` rules block | `AGENTS.md` rules block |
| Detailed output | `.claude/rules/<topic>.md` | `.mhk/rules/<topic>.md` |
| Retrieval | Path-scoped loading plus brief planning/creation signposts | Detailed task/coverage/link index; model-directed reads |
| Task audit | Root + all matching/unscoped rule documents; inspect overlap | Selected instruction files + documents selected from task/index rows |
| Native restrictions | Separately reviewed tool-specific deny proposals | Separately evaluated and validated native configuration |

The memory layer was retired in 0.4.0. It stays a versioned layer only to ship `core/memory/migrations/0.4.0.md.tmpl`, which removes its root block; the version check and doctor report a leftover block as that pending note. Each platform's conversation sources for the update are an adapter fragment (`collect-sources.md`). The full lifecycle is documented in [RULES.md](RULES.md).

Plugin assembly happens in this repository. Discovery, review, and harness generation happen later in a consumer repository when the user invokes a command or skill. This build does not synchronize a consumer's Claude and Codex harnesses; their current ownership and migration boundaries remain in their workflows.

## Testing

`/mhk:testing` and `$mhk-testing` share `core/testing/workflow.md.tmpl`. The result is one project skill in the host's native skill folder: `.claude/skills/testing-<project>/` on Claude, `.agents/skills/testing-<project>/` on Codex. Both hosts load it by its description when someone asks for tests, so it needs no root-file block and works without mhk installed. Only `SKILL.md` and `data.md` carry `<!-- mhk:generated -->`, and reruns find the skill by that marker. `.env.example`, `.gitignore` lines, a missing test setup and its shared helpers are written once with approval and then belong to the project. A test request has one home per tool: a helper where the tool can share code, with `data.md` naming the helper, and `data.md` itself for Hurl. Values files are filled by the user from `.env.example`; neither workflow asks for a value. The testing layer is versioned like rules: both entry points run the shared version check, the skill counts as one of a platform's mhk files, and a release that changes the skill's shape ships a note in `core/testing/migrations/`, with a destination per platform in the build.

Discovery follows `core/testing/discovery.md.tmpl`, which starts with the same fingerprint step as the rules cartographer (`core/shared/fingerprint.md`). On Claude it runs in the read-only `testing-scout` subagent; on Codex it runs inline from a reference. The adapters differ only in that step, the skill folder, Claude's ban on a skill named `verify` (it would replace the bundled `/verify`), and the offer to copy the other platform's skill instead of rescanning.

Playbooks are one file per platform with the same sections (Applies when, Ask, Start/stop, Design, Run, Evidence, Tool notes, Setup if missing); each carries its default tool's notes. The method shared by every kind lives in the skill template. Package files can't contain double braces, so playbooks name tool variables such as Hurl's `run` in words.

A target is the environment where the services a repository calls but doesn't contain run: another repository's backend, an auth or notification service, a managed service. A repository that calls none has one target, local; an app whose state lives only on the device or in the browser has none. One that calls any, whether a mobile app, a frontend or a backend, is a client repository: one target per environment its build or config can select, each with its own `<tests>/.env.<target>`; production is never one, and cases that need a service with no other environment are not covered. Its skill starts only its own app, never a service on a target, and what it can't do itself (another role's action, a login another service issues) goes through that service's API. The workflow's one exception to working in a single repository is a read-only read of each repository the user names, for those requests; the generated files name no path to it.

## Doctor

Both platforms use `core/doctor/workflow.md.tmpl` to inspect setup health without writes or discovery. The shared checks cover the rules block and owned topics (including conflict markers), routing, scope and pointer existence, named scripts, a leftover `.mhk/memory/`, the testing skill (pointers, value names, ignore lines), and Git sharing, including a tracked `.mhk/local.json`. Pointer targets are checked for existence rather than opened for content verification; commands are never executed.

The report orders Version, Rules, Testing, Sharing, then the other platform when detected. Testing checks never open a values file: they compare its variable names with `.env.example` and check that values and evidence are ignored by Git. It distinguishes errors, warnings, and information, and routes repairs to the owning workflow or a manual action. A missing layer and rule age are informational; the age of the last update is never reported. Adapters add platform-specific loading and configuration checks: Claude checks signposts and settings and flags a project skill named `verify`, while Codex checks overrides and the testing skill's implicit loading, and never reads personal memory. Neither doctor validates native enforcement or the truth of guidance.

## Maintainer workflow

With Node.js 22 or newer, no dependency installation is needed for these commands:

```sh
npm run build:plugins
npm test
npm run check:plugins
```

Run `npm install` once to enable the Husky pre-commit hook: every commit then rebuilds `plugins/` and stages it (skip with `HUSKY=0` or `--no-verify`). Commit source changes and regenerated `plugins/` files together. Installers, including sparse checkouts, receive complete packages and need no build step or access to `core/` and `adapters/`. Do not hand-edit generated packages: the next build replaces their contents from source.

`check:plugins` is read-only and fails when outputs are missing or stale. Both modes reject unknown variables/fragments, unsupported or unresolved syntax, fragment cycles, duplicate destinations, missing packaged Markdown references, broken Claude plugin-root references, and missing entry points. Example links to consumer `.mhk/` or `.claude/` documents are not package dependencies. The build validates both packages before writing either one. Unexpected output files are reported for explicit review/removal rather than silently deleted.

CI runs the build tests and the drift check. Tests cover concrete platform output, frontmatter placement, independent package references, repeated builds, read-only drift detection, and failure before writes. Static assembly checks do not cover installed-agent behavior or fresh-session retrieval. Use [GENERATION_EVAL.md](GENERATION_EVAL.md) for manual regression checks when changing either plugin or its host integration.

### Releases

The release version is written only in the root `package.json`. The build fills `{{version}}` in both plugin manifests from it, and a test checks that they match. Claude Code and Codex download a new copy only when the version changes, so pushing commits without a version change reaches no installed user. To release:

1. `npm version <x.y.z> --no-git-tag-version`, then `npm run build:plugins`.
2. If the release changes what a layer writes, add `core/<layer>/migrations/<x.y.z>.md.tmpl`: one `## ` item per change, each with `Kind:` (`edit`, `restructure`, `remove`, `flag` or `rerun`), `Where:`, `Find:` (the older shape), `Change:` or `Report:`, and `Why:`. Write Find so files already in the new shape match nothing. The build rejects a note newer than the package version, an item without a known kind, and a `rerun` item without `Rerun: optional` or `Rerun: required`. Changes that only alter how a workflow works, not what it writes, need no note.

   Upgrading must stay cheap: a migrate costs about 0.3–0.6M tokens, while a rules rerun costs 1.8–15M (measured on 0.3.x). So for each change, use the cheapest kind that works:
   - text only: `edit`, `restructure` or `remove`;
   - a targeted read of a file or pattern the existing output already names, such as a rule naming a helper or both variants: `edit` or `flag`;
   - new evidence from the code: `rerun`. Use `Rerun: required` only when existing output is wrong without it; new discovery is `Rerun: optional`.

   A discovery change needs no note, but add a targeted item when existing output already names what the change needs, so existing repositories get it without a rescan. Before releasing, run the migrate workflow on one real repository: it must start no scanner subagent, and its cost should stay near a text-only migrate.
3. Add the release to [CHANGELOG.md](../CHANGELOG.md). When a note shipped, tell users to run the migrate workflow, what an existing repository gets from it alone, and what an optional rerun adds.
4. Commit, tag `v<x.y.z>`, and push the commit and the tag.

## Scope

Each invocation covers exactly one repository, including its packages or modules. There is no fan-out across repositories or per-module harness generation. See [DESIGN.md](DESIGN.md) for the content and ownership principles.
