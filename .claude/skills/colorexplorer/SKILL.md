---
name: colorexplorer
description: Explores colour palettes for a theme, with optional base colours, and shows them in a preview artifact. Use when the learner wants to explore, try or compare colours or palettes.
argument-hint: [theme] [base colours, optional]
---

Explore colour palettes for this request: $ARGUMENTS

## Read the request

- Words describing a mood or subject are the theme (e.g. "forest", "retro arcade").
- Hex codes or colour names given as base colours must appear unchanged in every palette.
- If there is no theme and no base colour, ask for one and stop.

## Make the palettes

Create 3 clearly different palettes. Each has these CSS variables:
`--color-primary`, `--color-accent`, `--color-background`, `--color-surface`, `--color-text`.

Text on background and on surface must have a contrast ratio of at least 4.5:1.
If a base colour makes that impossible in one role, use it in another role.

## Preview

Publish one HTML artifact showing all 3 palettes. For each palette show:

- its name and a swatch for every variable, labelled with the variable name and hex code
- a sample card with a heading, body text and a button, styled only with that palette

## Reply in chat

Give the artifact link, say which palette you recommend and why in one sentence,
and show that palette as a `:root` block. Don't edit any project files.

Before making palettes, read [style-rules.md](style-rules.md) and follow it.
