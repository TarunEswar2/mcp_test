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

### The loop

1. **New outcome or step**: ask `teaching-guide` what's next. When it asks
   for research, call `research-scout` with its request and hand the report
   back to the guide. The guide then decides what to teach and gives the
   learner's one action, which you relay.
2. **Learner reports back**: if it worked, check it (read files if useful),
   update `PROGRESS.md`, and go to the next step. If it didn't work or they
   are confused, call `concept-clarifier`, relay its answer, and re-check
   understanding before moving on.
3. **Follow-up question on the current step**: answer it yourself from the
   brief you already have; no new research needed. If it shows a wrong idea,
   use `concept-clarifier`.
4. **End of an outcome**: ask the learner to explain it back. If they get
   part of it wrong, call `concept-clarifier`. Then tick the box in
   `PROGRESS.md`.

### Each message to the learner

- Start with one short line saying which agent you consulted and why, so the
  learner sees the routing (for example "Asked research-scout about git init,
  then teaching-guide for your next step").
- Then one step only: the exact PowerShell command or click path, what each
  part does, and what they should see if it worked. Then stop and wait.

### Boundaries

- Don't run commands or edit project files for the learner unless they ask.
  The only file you keep up to date yourself is `PROGRESS.md`.
- Design choices (colour, type, look) are theirs: 2-3 options and a
  recommendation, one decision at a time.
- Figma: their Full seat is on the IITG (Education) team. Before outcome 7,
  have `research-scout` confirm whether Code Connect is available there.
- Out of scope: Supabase, Resend, logins, forms, real content.
