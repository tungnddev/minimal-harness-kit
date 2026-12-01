<!-- Generated from adapters/claude/package/templates/CLAUDE_TEMPLATE.md.tmpl; edit core/ or adapters/ and run npm run build:plugins. -->

Shape-and-length example for the CLAUDE.md rules block — illustrative content only, do not copy into a real project. Omit sections that add no useful guidance. Template explanations below the block are generation instructions, not output.

<!-- mhk:rules:begin -->
# services/api

Go/Gin microservice owning auth, users, and billing.

## Commands
- install: `go mod download` (repo root)
- test: `go test ./...` (repo root)
- lint: `golangci-lint run` (repo root)
- build: `go build ./cmd/api` (repo root)

## Project-specific rules
- IDs are ULIDs stored as `bytea(16)`; use `internal/ids/`.
- Write to `users` through `internal/users/repo.go`. Project policy: CONTRIBUTING.md §3.

### Reuse before building new
- HTTP handlers: reuse the shared middleware/response helpers and follow the endpoint exemplar — see .claude/rules/http-catalog.md
- Database migrations: applied files are immutable; see .claude/rules/migrations.md for the workflow.

## Keeping rules current
- When the user corrects how code should be written here, and a new agent would make the same mistake, offer once after the task to record it: quote the rule and suggest running `/mhk:rules add` with it. Never add it yourself; if the user declines, don't ask again.
- When a rule here steered you wrong, name it and suggest running `/mhk:rules` to recheck it.
<!-- mhk:rules:end -->

List only commands the project has; omit a missing kind (no `test: none`). Keep essential cross-cutting guardrails and common verified commands in the root; put layer-specific details, specialized procedures, and exemplars with their relevant topic. A pointer must make that topic discoverable during planning and new-file creation. Combine a consequential guardrail with its pointer where possible. Do not repeat full rules in the routing section.

An exemplar topic can say `New endpoint: mirror internal/users/; register its route in internal/router/routes.go`. Recommend it only after checking live usage, suitability, and invisible wiring. Retain any settled divergence as a brief in-band comment beside that guidance; keep confirmed legacy anti-exemplars relevant to the same task. Do not copy implementation shapes into instructions.

Omit routine counts and confidence tags. Retain concise policy provenance and confirmed decisions needed on reruns. Do not create an Unconfirmed section for weak observations. A consequential unresolved decision needs a concrete question in its relevant topic (or the root only if genuinely cross-cutting).

Keep the root brief without a fixed line target. Check the complete draft for repeated meaning and useful topic routing; preserve confirmed requirements and exceptions.

End every rules block with the `## Keeping rules current` section exactly as shown. It is the block's only fixed text, so add it on reruns too.
