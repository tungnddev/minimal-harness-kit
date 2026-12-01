- `~/.claude/history.jsonl`: prompts in the window whose `project` is this repository, a folder inside it, or one of its worktrees (`git worktree list`). Skip slash commands and `!` shell lines.
- This repository's transcripts in `~/.claude/projects/` (the folders for those `project` paths): only question-and-answer pairs (AskUserQuestion) and approved plans (ExitPlanMode); for a bare pick such as "apply 2", the assistant message just before it.
- Native memory notes in `~/.claude/projects/<project>/memory/` changed in the window.

The other platform's rules, read-only: the rules block in `AGENTS.md` and the topics in `.mhk/rules/`.
