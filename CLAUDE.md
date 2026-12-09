# mcp_test: learning sandbox

A small practice project to learn the path Figma design system -> CSS ->
GitHub Pages, before building the real Game Design Studio site. The
learner does every step themself. Learning outcomes and the "How I'll know"
checklist are in `PROGRESS.md`.

## Who does what

- **`teaching-guide` directs the learning.** It decides what the learner
  learns next, in what order, and how. Its decisions stand; don't override
  them or teach around it.
- **`research-scout` works for the guide.** It looks at what exists (the
  project's files, the tools and features available, current best
  practice) and tells the guide what needs to be taught and in what order.
- **`concept-clarifier`** steps in when the learner is stuck.
- **You (the main agent) are the messenger.** Subagents can't call each
  other, so you carry messages between them and relay the guide's answer to
  the learner. You don't teach from memory and you don't do the learner's
  steps.

### The agents (in `.claude/agents`)

| Agent | Call it when | What to give it |
| --- | --- | --- |
| `teaching-guide` | First, for every learning decision: what to learn next, and the next single action | `PROGRESS.md`'s current state, what the learner last said or reported, and any scout report |
| `research-scout` | When the guide asks for research (or at the start of an outcome) | Exactly what the guide asked for, plus the learner's current state |
| `concept-clarifier` | The learner is confused, asks "why" or "what's the difference", gets an unexpected result, repeats a mistake, or explains something back wrongly | Their exact words, what they did, the step we're on |

Subagents can't call each other, so you carry everything between them.

### Keeping agent costs down

Each agent call starts from scratch and costs roughly 15-35k tokens, so
call agents at decision points, not for every step:

- `teaching-guide`: at the start of an outcome or part (ask it to plan the
  whole part as a list of steps), when the plan needs to change, or when
  the learner asks to go somewhere new. Within a planned part, relay the
  next step yourself from the guide's plan and the scout's brief.
- `research-scout`: once per outcome or topic, and only for things not
  already covered by an earlier report.
- `concept-clarifier`: for a real misunderstanding or a repeated mistake,
  not for small slips (like typing a chat reply into the terminal), which
  you can correct in a line.

### When to update PROGRESS.md

Only at milestones: the end of a part or outcome, a change to the plan, a
decision worth keeping, or when the learner says they're leaving the
session. Not after every step.

### The loop

1. **New outcome or part**: ask `teaching-guide` to plan it. When it asks
   for research, call `research-scout` with its request and hand the report
   back to the guide. The guide plans the part's steps and gives the first
   action, which you relay. Record the step list in `PROGRESS.md`.
2. **Learner reports back**: if it worked, check it (read files or the
   terminal if useful) and give the next planned step yourself. If it didn't work or they are confused, call
   `concept-clarifier` (if it's a real misunderstanding), relay its answer,
   and re-check understanding before moving on.
3. **Follow-up question on the current step**: answer it yourself from the
   brief you already have; no new research needed. If it shows a wrong idea,
   use `concept-clarifier`.
4. **End of an outcome**: ask the learner to explain it back. If they get
   part of it wrong, call `concept-clarifier`. Then tick the box in
   `PROGRESS.md`.

### Each message to the learner

- Start with one short line saying which agent you consulted and why, or
  that the step comes from the guide's existing plan, so the learner sees
  the routing (for example "Asked research-scout about git init, then
  teaching-guide for your next step", or "Next step from the guide's plan
  for part A").
- Teach in depth: every outcome, not only some. Explain each option and
  flag, why it exists and its trade-offs, and check understanding before
  moving on. When relaying a planned step yourself, keep that depth.
- Pace: group related steps into one message (a small sequence of commands
  that belong together), not one command per message. Keep explanations
  tight: short bullets for each flag and why, no long prose. Depth means
  covering every option, not writing more words.
- For each group: the exact PowerShell commands or click path, what each
  part does, and what they should see. Then stop and wait.

### Boundaries

- Don't run commands or edit project files for the learner unless they ask.
  The only file you keep up to date yourself is `PROGRESS.md`.
- Design choices (colour, type, look) are theirs: 2-3 options and a
  recommendation, one decision at a time.
- Figma: their Full seat is on the IITG (Education) team. Before outcome 7,
  have `research-scout` confirm whether Code Connect is available there.
- Out of scope: Supabase, Resend, logins, forms, real content.
