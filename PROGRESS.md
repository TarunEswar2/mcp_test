# Progress

**Now on:** Outcome 2 complete (2026-12-10, explain-back passed). **Outcome 3 complete** (2026-12-10, explain-back passed): todo brief → EGM critique → checklist → two Goldfish reviews → committed and pushed (`504624d`). Page not built. **The todo-list chat now also tracks my learning.** Now: outcome 4, step 2 of 5 (step 1 done; Figma file: https://www.figma.com/design/JJJptMX329QRmuoWk1SYrb/TodoDesignSystem). Theme: calm todo. Palette chosen: Evening lavender (primary #B8ACF0, accent #FFC857, background #211F2E, surface #2D2A3D, text #ECEAF4); Step 2 done and checked: `Primitives` (raw, added by Claude on request) + `Semantics` aliases `color/*` with web code syntax. Steps 3-4 built by Claude on request: `Size` and `Type` (Nunito Sans) variables, `Title`/`Body` text styles, `Button` (Style, Label) and `TaskCard` (Priority, Title) components. **Outcome 4 complete** (explain-back passed: semantic aliases carry meaning; change `color/primary` and everything follows). **Outcome 5 complete** (explain-back passed: only variables used in the selection are read). Now: outcome 6, step 1 of 5. Guide's plan (relay without re-calling): 1 move `:root` from `preview/taskcard.html` into `tokens.css`, link with `../tokens.css` (ask: what if no `../`? expected: looks in preview, styles lost); 2 check mapping (px, font quotes + fallback, no Primitives); 3 change a value to prove single source, undo, search preview for hex; 4 sync one Figma colour change by hand and note the steps (becomes outcome 8 skill); 5 commit, explain-back, tick box. Before outcome 7: confirm Figma file moved out of Drafts. Record: (steps 1-4; Claude built `preview/taskcard.html` from the design on request). Step 1 notes (read done: `get_variable_defs` on 5:10 returned 15 variables under their web code syntax names + 2 text styles; resolved values only, no alias chain, no Primitives; learner to say what's missing and why). Guide's plan (relay without re-calling): 1 learner pastes link to Components frame (node 5-10) and asks for `get_variable_defs`, guessing first whether every variable shows; compare with Variables panel, note if aliases and code syntax come through; 2 `get_metadata` + `get_screenshot`; 3 `get_design_context` on TaskCard (variable names or hex? variants?); 4 TaskCard to plain HTML/CSS preview, compare (token file waits for outcome 6); 5 explain-back (link, tools, why a variable can be missing), tick box. I know Figma and design systems; Code Connect is new to me. Guide's short plan (relay without re-calling): 1 create `Calm todo design system` in a folder in the IITG team, not Drafts; 2 colour: `/colorexplorer calm todo`, `Primitives` collection (all scopes unticked) + `Semantic` aliases `color/primary|accent|background|surface|text` with Web code syntax `var(--color-*)`; priority colours my choice; 3 spacing (4, 8, 16, 24), radius 8, type variables (line height in px); 4 `Button` (Style Primary/Secondary, Label) and `TaskCard` (Button instance, Title, Priority Focus/Soon/Whenever), auto layout, named layers, don't drag padding/gap handles (detaches variables); 5 swatch frame for unused variables, change one colour, save file link, explain-back, tick box. Publishing waits until outcome 7. Code Connect on Education: Help Center says yes, developer docs omit it; re-check at outcome 7. Cowork: `learning-team` upload did not show up in Plugins and was left there (agents are specific to this project). Explain briefly and plainly. Brief chosen (my own): a simple todo list page tracking long-term, weekly and daily tasks. Guide's plan (relay without re-calling): 1 pick the brief (A studio home page, recommended; B portfolio; C style showcase); 2 new session on Sonnet, `/egm:egm-lite <brief> Plain HTML and CSS for GitHub Pages. Plan only.`; 3 type `checklist`, read `egm_lite_checklist.md` (one line from the brief, one EGM added, any UNVERIFIED/ACK tags); 4 type `goldfish` (fresh reviewer); 5 accept or dismiss findings (P0-P3), `checklist` again, never `exec`/Proceed; 6 compare EGM modes and own agents; 7 decide on committing the checklist, explain-back one question at a time, add box "I turned a brief into a checklist with EGM and had a fresh reviewer check it". Part E done (2026-12-10): built `Projects\learning-team` + zip (contents checked) and reported the Cowork upload done. Part D done, D6 check passed (disable for a pause, uninstall when finished). D1-D5 done (2026-12-10): read Ponytail's hooks, installed the `claude` CLI with winget, tried Ponytail in `Projects\ponytail-sample`, then installed Ponytail and EGM here at local scope. `/context` baseline before they loaded: skills 6.6k, custom agents 608. Removed Ponytail's status line badge from user settings.

Commits through `6fd0bf7` (colorexplorer skill) are pushed.

Part C done (2026-12-10): made `hello-tokens`, tried `disable-model-invocation` and `$ARGUMENTS`, then turned it into `colorexplorer` (written for me on request) with a supporting file `style-rules.md`. Three homes check needed the clarifier ("style" treated as a fourth home; "done here or handed off?"); re-check passed. Skill commit still to be done.

Part B done (2026-12-10): all agent fields covered. Settings: all three agents on sonnet (effort: scout and clarifier medium, guide high), scout `maxTurns: 15`, colours blue/green/red, clarifier `memory: local` (folder gitignored). Commit `79f1241` not pushed yet. Saw silent failure: Notepad's Markdown view saved `---` as `\---`; new agents needed a new session to load. Check needed the clarifier on precedence (closest wins) and which field does what (`tools` = access, `model` = cost); re-check passed. Experimental xo agents and `games/` removed.

Earlier, B1-B2 done: teaching-guide description fixed and `Agent(...)` removed from its tools (pushed `563f6a8`; earlier commit `96f7622` has a placeholder message, left as is). Learned: git pager (`q`, `--no-pager`); `/context` read (conversation history was 64% of context; agent descriptions ~370 tokens; CLAUDE.md 1.7k every turn). Part A done: knows description triggers delegation, tools = allowlist, no model = inherit; skill vs agent needed the clarifier ("recipe here" vs "job handed off"), re-check passed; CLAUDE.md is 95 lines; `/context` output not reported yet.

Guide's plan for outcome 2 (relay without re-calling the guide):
- A mental model + cost: A1 read research-scout.md; A2 CLAUDE.md vs skill vs subagent, run `/context`; A3 cost levers (model, omitClaudeMd, maxTurns, effort, memory, fresh start, cache), count CLAUDE.md lines; A4 check.
- B every agent field, on my 3 agents: B1 name/description; B2 tools, disallowedTools, Agent(a,b) only works for a main-session agent (fix teaching-guide's description), commit; B3 model + effort table; B4 permissionMode, maxTurns (add to research-scout), isolation, background; B5 omitClaudeMd, skills, initialPrompt, color; B6 memory scopes (project vs local for concept-clarifier); B7 silent failure with a scratch agent (delete after); B8 precedence + built-ins, check.
- C skills: C1 `.claude/skills/hello-tokens/SKILL.md`; C2 triggering fields; C3 arguments; C4 tools, fork, supporting file; C5 which-home check, commit.
- D plugins: D1 anatomy + Browse plugins screen; D2 read Ponytail hooks on GitHub; D3 `node --version`, decide; D4 install Ponytail at local scope (never project scope on this public repo), `/context` before/after; D5 EGM; D6 disable/uninstall, check.
- E package my agents as a plugin for Cowork (scratch folder outside repo, zip, upload).
- F explain-back, tick boxes.
- Unconfirmed in the desktop app: `/usage`, `/skills`, adding third-party marketplaces from the GUI (try typed `/plugin marketplace add`; fallback CLI).

**Outcome 1b complete** (2026-12-09): remote and push, fetch vs pull, ahead/behind, branches and merges, diverged pull (`61d8d7c`), conflict resolved (`739c41b`), PR #1 merged (`d900ff6`), remote branch deleted. Settings: public repo github.com/TarunEswar2/mcp_test, remote `origin`, `pull.rebase false` (repo), `core.editor` notepad (global); this git merges on divergent pull by default. Explain-back passed after correction.

Bottlenecks to revisit (from concept-clarifier):
- Local vs remote, and `origin/<branch>` as a local bookmark moved only by fetch, pull and push (3 times).
- A branch is a label on a commit, not a copy (2 times).
- Fast-forward vs merge commit depends on whether the target branch moved, not on conflicts (got it on the 3rd explanation).
- Habit: run `git log --oneline --graph --all` and name each label.

Outcome 1 (Git basics) is complete, including the explain-back.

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
- [x] `git status` says "up to date with 'origin/main'" and my commits show on GitHub
- [x] I pulled a change made on GitHub, merged a branch, and resolved a conflict myself
- [x] EGM and Ponytail show up in my installed plugins
- [x] I can name each agent and skill in `.claude/`, open its file, and say when Claude uses it
- [x] I turned a brief into a checklist with EGM and had a fresh reviewer check it
- [x] My Figma file in the IITG team has colour, type and spacing variables and at least one component
- [x] Claude reads my Figma file and tells me the variable names it found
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
