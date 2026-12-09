# Progress

**Now on:** Outcome 1 (Git basics), step 6 of 6: first commit. (Done: parent shows `?? mcp_test/` as one item; saw git used the parent repo; ran `git init -b main`; `git status` shows main, no commits, 3 untracked items; git name and email are set. To decide before the first commit: keep my real email in commits, or use GitHub's noreply address.)

## How this plan works

This is a map, not a fixed line. Outcomes depend on each other, and I'll
jump between them, come back to earlier ones, and need different agents and
resources at different points. The "Needs first" column shows what must
already be done; anything whose needs are met can be picked up next. The
plan itself can change as I learn.

Two habits run through every outcome:
- **Under the hood**: one short step on how the tech actually works.
- **Creative?**: where my own choices matter (yes), and where it's
  follow-the-rules (no).

## Learning outcomes

| # | Area | By the end, I can | Needs first | Creative? |
| --- | --- | --- | --- | --- |
| 1 | Git basics | Make a folder its own git repo, commit changes, and explain why a repo inside another repo causes trouble | none | no |
| 2 | Plugins, skills and agents | Install a plugin (EGM, Ponytail), explain plugin vs skill vs agent, and say where each lives and when it's used | 1 (helpful) | partly: writing agent instructions |
| 3 | Planning with agents | Run a short plan with EGM and the agents, and see how a brief turns into steps | 2 | yes: the brief |
| 4 | Figma design system | Build a small design system in Figma: colour, type and spacing variables, plus a button and a card | none | yes |
| 5 | Figma MCP | Connect Claude to Figma and have it read my design (variables, components, screenshot) to build code from it | 4 | no |
| 6 | Design tokens in code | Map Figma variables to CSS variables with the same names, kept in one file | 5 | no |
| 7 | Code Connect | Link a Figma component to its code component, or know why my plan can't and what the fallback is | 4, 6 | no |
| 8 | Your own skill | Turn the token sync I did by hand into a project skill and use it | 2, 6 | yes |
| 9 | Design-to-code loop | Change something in Figma (a colour, a button style) and get that change into the site using my skill | 6 (8 for the skill) | partly: page layout |
| 10 | GitHub Pages | Create a GitHub repo, push the site, turn on Pages, and open the live link | 1 | no |
| 11 | The whole flow | Explain the full path from idea to Figma to code to live site, including what happens under the hood, and what I'd change for the real studio site | all | yes |

## How I'll know

- [x] `git status` inside `mcp_test` shows its own repo, not TestGameEngine
- [ ] EGM and Ponytail show up in my installed plugins
- [ ] I can name each agent and skill in `.claude/`, open its file, and say when Claude uses it
- [ ] My Figma file in the IITG team has colour, type and spacing variables and at least one component
- [ ] Claude reads my Figma file and tells me the variable names it found
- [ ] The site's CSS uses variables with the same names as in Figma
- [ ] Code Connect shows my code inside Figma's Dev Mode, or I know why it can't
- [ ] My own skill updates the CSS tokens from Figma
- [ ] A colour I change in Figma reaches the site using my skill
- [ ] The site opens at a `github.io` link from my phone
- [ ] I can draw the whole flow from memory

## Notes

- Three project agents in `.claude/agents`: teaching-guide (directs learning), research-scout (finds what exists and what to teach), concept-clarifier (fixes misunderstandings).
- The `/agents` wizard was removed from Claude Code, so check agents by their files or by asking Claude.
- Plugins can be installed in the desktop app: **+** > Plugins > Browse plugins. Read what a plugin ships before installing it.
- The parent `Projects` repo has uncommitted changes. Never run `git add` or `git commit` from the `Projects` folder.
- Later (my choice, fits outcome 2): package the three agents as a plugin and upload it to Cowork (Customize > Plugins > Add > Upload plugin). Cowork reads plugins, not `.claude/agents`.
- Research done: Cowork and agents; first git step (git init -b main inside mcp_test); skills, agents and plugins overview.
