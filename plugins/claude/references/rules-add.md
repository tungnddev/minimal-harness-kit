<!-- Generated from adapters/claude/package/references/rules-add.md.tmpl; edit core/ or adapters/ and run npm run build:plugins. -->

# Route: add

Read this for `add`.

## Add one rule

Take the rule from the request, after `add` or from free text that states it, with an optional topic or path. If there is none, ask; you may suggest one from this conversation, never from history. Skip discovery, collect and the check, and leave `.mhk/local.json` unchanged.

### One rule in

Every new or changed rule goes through these steps, whether the developer just stated it or it came from a conversation or the check.

- Read the rules block and the topics it could belong to, and the other platform's rules read-only. If it already exists, point to it and change nothing. A narrower or older rule gets an edit; a contradiction is shown with both lines.
- Verify the paths, APIs and commands it names with targeted reads.
- A rule the developer states now is their policy: when the code differs, record it with that authority and show the conflict; never reject it because the code doesn't follow it yet. A rule from an older conversation is a proposal until the review approves it.
- Omit generic advice. Keep the developer's meaning and scope in a short instruction, with its reason when an agent would otherwise undo it.
- Place it in an owned topic whose `paths:` fit, the rules block for a cross-cutting rule, or a new focused topic. A rule about which shared code to use is a row, or an edited row, in that area's catalog. Insert it in the section it belongs to, and keep other wording and order unchanged.
- Topic files under `.claude/rules/` start with `paths:` and end with `<!-- mhk:generated -->`. Never overwrite an unmarked file.

For every `.claude/rules/` document, add a one-line signpost under `### Reuse before building new` in `CLAUDE.md`. Use the finding's `task` and `summary` to make its relevance clear during planning and file creation, before a matching read loads the scoped document. Keep the detail in that document.

For example:

```
- UI: reuse the shared widget/dialog catalog before building new ones — see .claude/rules/ui-catalog.md
```

Keep short, consequential guardrails discoverable in the root even when their details live in a scoped document. Where possible, combine the guardrail and signpost in one line instead of adding a duplicate rule above it. Preserve applicability; visibility must not turn a scoped requirement into a global one. Mention relevant exemplars in the topic's signpost when needed for planning.

A rule that forbids reading or editing certain files is a hard-constraint finding. For every hard-constraint finding, retain its instructional rule and separately propose `permissions.deny` additions in `.claude/settings.json`. Translate the reported operation into `Read(./<glob>)` and/or `Edit(./<glob>)` only where those tools match the intended restriction. Report unsupported operations rather than pretending a tool-specific entry enforces them. Only append entries and preserve other settings. Present this configuration diff separately for explicit approval.

Show the exact diff and a brief verification result or limitation; the stated text doesn't approve wording or placement. Before writing, re-read the affected sources and destinations; if they changed, revise and ask again. After writing, read back against the approved content: markers, `paths:`, the trailer, links, and human text.

### Decision records

Records live in the repository's decision folder: `docs/decisions/`, `docs/adr/` or `doc/adr/`. If it already has records, follow their naming and template. Otherwise name a record `<date of the choice>-<title-with-dashes>.md` and use MADR 4.0.0 minimal (`status`, `date`, Context and Problem Statement, Considered Options, Decision Outcome, More Information). Never number records or keep an index file.

- A rule that came from the developer picking one of at least two named options (a question, an approved plan's alternatives, the assistant message before a bare pick), where the reason compares them, gets a record. That includes a rule that already exists. When one clause gives the reason, the rule's reason is enough. A choice whose result isn't a rule gets no record.
- The record states the problem, each option with its main pro and con as stated then, and `Chosen option: "<option>", because <reason>`. The reason is the developer's words, else "recommended by the agent, accepted" with the agent's reason. `date` is the date of the choice. Omit `decision-makers`. More Information: "Recorded by `/mhk:rules` from <source>, <date>."
- The rule line ends `(why: <record path>)`. For an existing rule, that suffix is the only change.
- A choice from an older conversation whose option the code doesn't have yet: ask whether it's still the plan before recording.
- A record that replaces an older one sets the older one's status to `superseded by <file name>` in the same change. Change nothing else in an accepted record.
- Report under "Decision records": each record with its rule line, then "decisions found · records proposed · accepted".

Each record is its own review item. Rejecting one skips only that record; never save it as a setting or stop proposing later ones. With no decision folder, the first accepted record creates `docs/decisions/`. Record nothing when this platform's entry in `.mhk/local.json` has `"decisions": "off"`, which only the developer sets.

If this platform has no rules block, propose a minimal one that ends with this section, exactly:

```markdown
## Keeping rules current
- When the user corrects how code should be written here, and a new agent would make the same mistake, offer once after the task to record it: quote the rule and suggest running `/mhk:rules add` with it. Never add it yourself; if the user declines, don't ask again.
- When a rule here steered you wrong, name it and suggest running `/mhk:rules` to recheck it.
```

Never inspect memory stores or conversation history.
