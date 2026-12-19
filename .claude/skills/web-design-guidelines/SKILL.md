---
name: web-design-guidelines
description: Vercel Web Interface Guidelines for building, editing, and reviewing UI. Use when creating or changing React components, pages, layouts, forms, styling, or accessibility, and when asked to review UI, check accessibility, or audit UX/design.
allowed-tools: Read, Grep, Glob
---

# Web Interface Guidelines

Apply Vercel's Web Interface Guidelines to UI work in this project.

The full rule set is bundled at [references/command.md](references/command.md). Read it before building or reviewing UI, then apply the rules. Do not fetch rules from the network.

## When building or editing UI

Follow the guidelines as you write components — accessibility (labels, `aria-*`, semantic elements), visible `focus-visible` states, correct form `type`/`autocomplete`, `prefers-reduced-motion`, typography (`…`, curly quotes, `tabular-nums`), `min-w-0` for truncation, explicit image dimensions, and the anti-patterns list.

## When reviewing UI

Read the target files, check them against every rule in `references/command.md`, and output terse findings in the `file:line` format shown there. Group by file; mark clean files `✓ pass`. High signal-to-noise, no preamble.

If no files are specified for a review, ask which files or glob to check.

> Snapshot of https://github.com/vercel-labs/web-interface-guidelines (MIT). Update by replacing `references/command.md` with a newer upstream `command.md`.
