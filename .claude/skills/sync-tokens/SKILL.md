---
name: sync-tokens
description: Syncs variables between a Figma file and a CSS token file, in either direction, after showing the differences and getting approval.
argument-hint: "<figma-link> [css-file]"
disable-model-invocation: true
---

Sync tokens between Figma and CSS. Arguments: $ARGUMENTS

## Arguments

- A Figma link with a `node-id` (required). If it's missing, ask for it and stop.
- A CSS file (optional). Default: `tokens.css`.

## Steps

1. Call the Figma `get_variable_defs` tool once, using the file key and node id
   from the link. If it fails, say why and stop. Never guess values.
2. Read the CSS file. If it doesn't exist, treat every token as new.
3. Compare. `var(--color-primary)` from Figma is `--color-primary` in the CSS.
   - Add `px` to bare numbers.
   - The font family keeps its quotes and `, system-ui, sans-serif`.
   - Ignore upper/lower case in hex colours.
   - Ignore entries that aren't `var(--...)` names, such as text styles.
4. Report in a table: token, current value, Figma value. List new tokens too.
   If nothing differs, say so and stop.
5. Ask which side to update: **CSS** (Figma wins) or **Figma** (CSS wins).
   Do not edit anything before the user answers.
6. Updating CSS: change only the lines that differ, and add new tokens inside
   `:root`.
7. Updating Figma: load the `figma-use` skill, then change only the differing
   variables with `use_figma`, matching each by its web code syntax. Remove `px`
   and font fallbacks first. If a variable is an alias, change the raw variable
   it points to, so the alias stays; first say which other variables share it
   and confirm. Do not create new Figma variables unless the user asks.
8. Read the changed side again and confirm both match.

Never delete a token or variable that is missing on one side. Figma only returns
variables used in the linked frame, so list those as "not found in this frame".
