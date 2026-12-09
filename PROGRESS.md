# Progress

**Now on:** Outcome 1b (Git with GitHub), part F (conflicts) next. Part E done: push rejected, fetch showed diverged, `git pull` merged straight away on this git version (no reconcile prompt), merge `61d8d7c` pushed; `pull.rebase false` set repo-locally. Parts B, C, D done (fetch/pull, ahead/behind, branches + fast-forward vs merge commit `740ff01`; core.editor = notepad globally). Needed the clarifier for "a branch is a label, not a copy". Part A done: author is noreply; `.gitignore` committed (`7101133`); public repo github.com/TarunEswar2/mcp_test; remote `origin` (renamed from `test`); pushed with `-u`, main tracks origin/main. Explain-back: knew origin = remote, main = branch; needed the idea that origin/main is a local bookmark updated only by push/fetch/pull (part B demonstrates it). `CLAUDE.md` has an uncommitted edit. Outcome 2 paused at step 1 (read research-scout.md, frontmatter vs instructions); resume after 1b. Outcome 1 (Git basics) is complete, including the explain-back. Bottleneck to watch: local repo vs remote (push needs commits and a remote).

Outcome 1 record: (Done: first commit `b9c70e5`; parent shows `?? mcp_test/` as one item; saw git used the parent repo; ran `git init -b main`; `git status` shows main, no commits, 3 untracked items; git name set; this repo uses my GitHub noreply email.)

## How this plan works

This is a map, not a fixed line. Outcomes depend on each other, and I'll
jump between them, come back to earlier ones, and need different agents and
resources at different points. The "Needs first" column shows what must
already be done; anything whose needs are met can be picked up next. The
plan itself can change as I learn.

**Every outcome is taught in depth.** I learn each tool and setting in
full detail (what every option does, why, and the trade-offs) and show I
understand it before moving on. Depth comes before speed.

Two habits run through every outcome:
- **Under the hood**: one short step on how the tech actually works.
- **Creative?**: where my own choices matter (yes), and where it's
  follow-the-rules (no).

## Learning outcomes

| # | Area | By the end, I can | Needs first | Creative? |
| --- | --- | --- | --- | --- |
| 1 | Git basics | Make a folder its own git repo, commit changes, and explain why a repo inside another repo causes trouble | none | no |
| 1b | Git with GitHub | Connect my repo to GitHub, push, fetch and pull, use branches and merge, resolve a conflict, and explain local vs origin/main | 1 | no |
| 2 | Plugins, skills and agents (in depth) | Install a plugin (EGM, Ponytail), explain plugin vs skill vs agent, and say where each lives and when it's used. Configure agents in detail (every frontmatter field: model, tools, memory and so on, plus how each choice affects cost and behaviour) and skills in detail (structure, description and triggering, supporting files, options), before moving on | 1 (helpful) | partly: writing agent instructions |
| 3 | Planning with agents | Run a short plan with EGM and the agents, and see how a brief turns into steps | 2 | yes: the brief |
| 4 | Figma design system | Build a small design system in Figma: colour, type and spacing variables, plus a button and a card | none | yes |
| 5 | Figma MCP | Connect Claude to Figma and have it read my design (variables, components, screenshot) to build code from it | 4 | no |
| 6 | Design tokens in code | Map Figma variables to CSS variables with the same names, kept in one file | 5 | no |
| 7 | Code Connect | Link a Figma component to its code component, or know why my plan can't and what the fallback is | 4, 6 | no |
| 8 | Your own skill | Turn the token sync I did by hand into a project skill and use it | 2, 6 | yes |
| 9 | Design-to-code loop | Change something in Figma (a colour, a button style) and get that change into the site using my skill | 6 (8 for the skill) | partly: page layout |
| 10 | GitHub Pages | Turn on Pages for my pushed repo and open the live link | 1b, and a page to show (6) | no |
| 11 | The whole flow | Explain the full path from idea to Figma to code to live site, including what happens under the hood, and what I'd change for the real studio site | all | yes |

## How I'll know

- [x] `git status` inside `mcp_test` shows its own repo, not TestGameEngine
- [ ] `git status` says "up to date with 'origin/main'" and my commits show on GitHub
- [ ] I pulled a change made on GitHub, merged a branch, and resolved a conflict myself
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
- Research done: Cowork and agents; first git step (git init -b main inside mcp_test); skills, agents and plugins overview; remote and push; pull, merge and branches.
- Outcome 1b parts: A remote and push, B fetch vs pull, C ahead/behind, D branches and merge, E diverged pull, F conflicts, G pull requests.
- Guide's step plan for 1b (relay without re-calling the guide; before/after every fetch, pull or push, check `git rev-parse main origin/main`):
  - B: B1 rev-parse + status (equal); B2 create notes.txt on GitHub web; B3 status still "up to date" (stale); B4 `git fetch`, hashes differ; B5 status "behind 1", `git log main..origin/main`, `git diff --stat main origin/main`; B6 `git pull` fast-forward; B7 explain fetch vs pull.
  - C: C1 review, add, commit CLAUDE.md; C2 "ahead by 1", `git log origin/main..main`; C3 `git push`; C4 behind/ahead/diverged check.
  - D: D1 `git config --global core.editor notepad` + config scopes; D2 `git switch -c feature/hello`; D3 add hello.txt, commit, graph; D4 switch main, file vanishes; D5 merge = fast-forward; D6 feature/second + main-only.txt, merge commit (diamond); D7 `git branch -d`, push, check.
  - E: E1 web edit notes.txt; E2 local.txt commit; E3 push rejected (never force); E4 fetch, "diverged"; E5 pull shows reconcile message (paste it); E6 `git config pull.rebase false` (repo-local), pull = merge commit; E7 push, check.
  - F: F1 on main conflict-test.txt `colour: blue`, commit; conflict-a = red, conflict-b = green; F2 merge a (ff), merge b = CONFLICT; F3 status + markers; F4 `git merge --abort`; F5 redo, resolve, Select-String for markers; F6 add, `git commit --no-edit`; F7 cleanup, push, check.
  - G: G1 feature/pr-practice, `git push -u origin feature/pr-practice`; G2 open PR (don't merge); G3 merge options, pick merge commit; G4 switch main, pull; G5 delete branch remote + local, `git fetch --prune`, `git branch -a`; G6 explain-back for all of 1b, tick boxes.
- How I learn: every outcome in full detail; check understanding before moving on. Worked example to study in outcome 2: the cost changes on 2026-12-09 (teaching-guide moved to `model: sonnet`; CLAUDE.md now calls agents only at decision points).
- Never force-push. If the GitHub repo was created with a README, delete and recreate it empty.
