#!/usr/bin/env node

// Placeholder CLI for the Minimal Harness Kit.
// Real commands (multi-repo launcher, global CLAUDE.md sync, non-plugin renderers)
// are planned — for now the work happens in the plugins (/mhk:rules, /mhk:doctor, /mhk:migrate).

const banner = [
  "minimal-harness-kit (mhk) v0.1.0",
  "  placeholder CLI — commands coming soon.",
  "  Today the plugins do the work: /mhk:rules  /mhk:doctor  /mhk:migrate",
].join("\n");

console.log(banner);
