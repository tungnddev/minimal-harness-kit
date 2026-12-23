# Install

`mhk` has separate Claude Code and Codex plugin packages. Install the package for each agent you use; its workflows then propose files in a target repository for review and commit.

| Layer | Claude Code output | Codex output |
| --- | --- | --- |
| Rules | Rules block in `CLAUDE.md`; `.claude/rules/*.md` | Rules block in `AGENTS.md`; `.mhk/rules/*.md` |
| Optional native restrictions | Append-only `permissions.deny` proposals in `.claude/settings.json` | Separately validated proposals in `.codex/config.toml` |
| Decision records, from the first one you accept | `docs/decisions/` (or the repository's existing `docs/adr/`, `doc/adr/`) | The same folder |
| Testing | `.claude/skills/testing-<project>/` (`SKILL.md`, `data.md`) | `.agents/skills/testing-<project>/` (the same files) |
| Testing, project files | `<tests>/.env.example`, `.gitignore` lines, a test setup only when missing, and development-only test support in the app (a capture, fakes) only when you approve it on its own | The same files |
| Version (committed) | `claude` entry in `.mhk/version.json` | `codex` entry in the same file |
| This machine's last run (gitignored) | `rules.claude` in `.mhk/local.json` | `rules.codex` in the same file |

`mhk` keeps two bookkeeping files. The committed `.mhk/version.json` holds one version per platform and nothing else. The gitignored `.mhk/local.json` holds this machine's marks: when you last ran the update and the commit the rules were last checked at; the first run adds it to `.gitignore`. Root blocks and generated-rule markers identify managed guidance. The testing skill's two files carry the same `<!-- mhk:generated -->` marker; the testing layer's project files carry none: once approved, they belong to the project. Human content outside managed blocks and unmarked rule files is preserved. See [DESIGN.md](DESIGN.md).

## Claude Code

### Per user (interactive)

```sh
claude plugin marketplace add tungnddev/minimal-harness-kit
claude plugin install mhk@minimal-harness-kit
/reload-plugins
```

### Per repo (committed for the whole team)

Add to the target repo's `.claude/settings.json`. This commits only a small pointer — no plugin resources land in the repo:

```json
{
  "extraKnownMarketplaces": {
    "minimal-harness-kit": {
      "source": { "source": "github", "repo": "tungnddev/minimal-harness-kit" },
      "autoUpdate": true
    }
  },
  "enabledPlugins": { "mhk@minimal-harness-kit": true }
}
```

> Third-party marketplaces have auto-update **off** by default. `"autoUpdate": true` above (or the `/plugin` → Marketplaces toggle) turns it on, so each new release downloads in the background, followed by a `/reload-plugins` prompt. See [Updating](#updating).

## Codex

Codex supports the same workflows as Claude Code. Its rules are retrieved through instructions in `AGENTS.md`: Codex does not natively load `.mhk/rules/` by `paths:`. The plugin supplies the routing instructions.

The Codex pack is an independent plugin (`plugins/codex/`) with four explicitly invoked skills: `mhk-rules`, `mhk-testing`, `mhk-migrate`, and `mhk-doctor`. It has its own catalog, `.agents/plugins/marketplace.json`, separate from the Claude catalog `.claude-plugin/marketplace.json`.

### Per user

```sh
codex plugin marketplace add tungnddev/minimal-harness-kit
codex plugin add mhk@minimal-harness-kit-codex
```

Then start a new Codex session in the target repository. You can also install `mhk` from the **Minimal Harness Kit (Codex)** marketplace in Codex's plugin browser.

To clone only the Codex catalog and package, add `--sparse .agents/plugins --sparse plugins/codex` to the marketplace command. Both paths are required because the catalog points to the package directory.

For a local checkout during development, edit `core/` or `adapters/` and run `npm run build:plugins` first, then add the checkout: `codex plugin marketplace add /path/to/minimal-harness-kit`. The committed `plugins/` packages are complete; normal installs require no build step. See [the maintainer workflow](ARCHITECTURE.md#maintainer-workflow).

**Check you got the Codex package.** The plugin id is `mhk@minimal-harness-kit-codex`. This repository also contains a Claude catalog, which Codex can read, but Codex prefers `.agents/plugins/marketplace.json` when both are present. If the id shows as `mhk@minimal-harness-kit`, Codex did not find the Codex catalog (for example, it was added from an older revision): run `codex plugin marketplace remove minimal-harness-kit` and add it again.

### Use

Inside any target repository:

```sh
codex
> $mhk-rules
> $mhk-testing
> $mhk-doctor
```

`mhk-rules` never runs implicitly. On a repository without Codex rules it sets them up; when an mhk Claude harness exists and no Codex output does, it asks first: **Import and verify** (recommended) or **Fresh scan**; say which in the invocation to skip the question. Afterwards, a plain `$mhk-rules` is an update: it reads your Codex sessions since your last run and checks the rules that the committed changes since then could affect. `$mhk-rules rescan` runs the full discovery again. Each run presents the complete rule diff, and any native-permission diff separately, before writing anything. It never commits.

For the reverse direction in Claude, `/mhk:rules` offers **Import and verify** when only Codex MHK output is present: it verifies `AGENTS.md` and `.mhk/rules/` and imports them into Claude guidance without modifying Codex files. Existing Claude output means an ordinary Claude rerun, unless you ask to import again.

To add one rule in Codex, use `$mhk-rules add <rule text>` with an optional topic/path. It checks relevant sources and existing guidance, proposes the exact change and any index row, then waits for approval. An existing duplicate produces no change. A rule that forbids reading or editing files also gets a native restriction proposal, approved separately. It leaves Claude files untouched. `/mhk:rules add` provides the same route in Claude. See [RULES.md](RULES.md) for the update, decision records, import and migration behavior.

**How often.** Each developer runs a plain update on their own machine about once a week, and at least every three weeks: Claude deletes transcripts after 30 days by default (`cleanupPeriodDays`), and the update reads only what is still there. The first update on a machine asks how far back to read (14 days by default) and checks every rule once.

To set up testing, invoke `$mhk-testing`. It scans how the app starts, how each role logs in, and which test data is safe to use, asks once for what the code can't show, and proposes a project skill in `.agents/skills/testing-<project>/`. You fill the values (accounts, codes) yourself in a gitignored `.env`, one per target when the app calls services that live in other repositories; the agent never asks for them in chat. From then on, Codex picks that skill whenever you ask it to write, run or plan tests, and each run leaves screenshots and a `REPORT.md` in `.evidence/`. Tests run only when you ask. It covers API tests (Hurl) and web tests (Playwright) against your local app, and mobile tests (Maestro) against a local or development backend; the mobile playbook has been run on an Android emulator only. `/mhk:testing` does the same in `.claude/skills/`; if one platform's skill exists, the other platform offers to copy and verify it.

Placing the skill in a repository's `.agents/skills/` is fine for iterating on the skill itself, but it is not the supported install and does not validate the plugin.

### What it produces

- A `<!-- mhk:rules:begin -->` … `<!-- mhk:rules:end -->` rules block in root `AGENTS.md` (roughly 80 lines is a warning threshold, not a required size), containing an index of detailed documents.
- `.mhk/rules/*.md` documents. Their `paths:` frontmatter is mhk metadata. Codex opens a document because the index tells it to (model-directed retrieval), not through automatic glob loading.
- When a rule comes from choosing between options, a decision record in the repository's decision folder, with the rule pointing to it.
- With `$mhk-testing`, a testing skill in `.agents/skills/testing-<project>/`, plus `.env.example`, `.gitignore` lines and, only when missing, a test setup. When tests would set off what can't be undone (messages, payments, legal records) or calls paid per use, it can also propose a development-only capture in the app, approved on its own; the skill proposes a fake for a paid call when a test first needs one.
- Optionally, an mhk-owned permission profile in `.codex/config.toml`. This is proposed only when its behavior has been validated against disposable fixtures. Project config requires a trusted project and may need a new session to take effect.

Permission caveats: legacy `sandbox_mode` and newer `default_permissions` profiles do not compose, and a native filesystem `deny` blocks both reads and writes. Scattered generated-file edit restrictions (e.g. `**/*.g.dart`) can therefore remain reported gaps instead of becoming a broad deny that would also break code generators. See the [official permissions reference](https://learn.chatgpt.com/docs/permissions).

`$mhk-rules` never modifies `CLAUDE.md` or `.claude/`. `$mhk-testing` writes only its skill folder and, with approval, the project files above; it never edits `AGENTS.md`. `$mhk-doctor` writes nothing: it checks setup, routing, stale references, the testing skill's values and ignore lines, and Git sharing, then reports which skill or manual action comes next. It does not run tests, verify the truth of guidance, or evaluate native enforcement. A layer that is not set up is informational, not an error. `/mhk:doctor` provides the same health check for Claude.

A selected root `AGENTS.override.md` prevents the root `AGENTS.md` rules block from loading. `$mhk-rules` reports this conflict without deleting the override.

## Updating

Each release raises the plugin version ([changelog](../CHANGELOG.md)). Claude Code and Codex download a new copy only when that version changes. `/reload-plugins` and new sessions load only what is already downloaded; they don't fetch.

| | Claude Code | Codex |
| --- | --- | --- |
| Download the latest release | `claude plugin marketplace update minimal-harness-kit`, then `claude plugin update mhk@minimal-harness-kit` | `codex plugin marketplace upgrade minimal-harness-kit-codex` |
| Start using it | `/reload-plugins`, or a new session | A new session |
| Automatic updates | Turn on auto-update for the marketplace (above). The new release downloads in the background after your first message, then asks for `/reload-plugins` | Not documented; run the upgrade command |
| Check the installed version | `claude plugin list` | `ls ~/.codex/plugins/cache/minimal-harness-kit-codex/mhk/` |
| Bring each repository's mhk files up to it | `/mhk:migrate` | `$mhk-migrate` |

After an update, run the migrate workflow once in each repository that has mhk files, on each platform it uses. It applies the migration notes released since the version in `.mhk/version.json`, shows the diff, and writes after approval; it never scans the code. Until it runs, the other writing workflows stop and point to it when a note is pending for their layer. `/mhk:doctor` and `$mhk-doctor` show whether a migration is pending.

From 0.4.0, migrate is committed once per repository by whoever runs it, and then each developer runs a plain `/mhk:rules` (`$mhk-rules`) on their own machine: that first update asks how far back to read their conversations and checks every rule once.

## CLI (placeholder)

The `mhk` CLI is scaffolded but does nothing yet:

```sh
npm i -g minimal-harness-kit   # installs the `mhk` binary
mhk                            # prints a placeholder banner
```

Planned: multi-repo `mhk add-dir`, global `CLAUDE.md` pull/sync, and rendering for non-plugin agents.
