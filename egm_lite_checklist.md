# Checklist: GameCard and card picker

## Task

A `GameCard` component (cover, title, genre chip, "View details") added to the
existing todo design system, and an animated card picker that uses it. Plain
HTML, CSS and JavaScript, no libraries, for GitHub Pages. Reuse
[tokens.css](tokens.css). Sliders tune duration, easing, stagger and number of
cards.

Decided: a tilted ring (not a true sphere) and a flat spinning d20 (not 3D)
([options compared](egm_lite_alternatives.md)). The d20 is decoration only.

## Review baseline

Starting commit `fae982f`. Already changed before the build, and not part of it:
`PROGRESS.md`, `egm_lite_alternatives.md`, `egm_lite_checklist.md`,
`.claude/skills/sync-tokens/`.

## Flow

| State | Action | Next state | Esc / tap outside |
| --- | --- | --- | --- |
| `start`: one card in front, the rest behind it | tap it | `ring` | nothing |
| `ring`: cards on a tilted oval, d20 rolls in the middle | tap a card | `details` | `start` |
| `details`: card on the right, bigger details panel on its left | tap the card | `grid` (card passes through the centre, then all line up) | `ring` |
| `grid`: all cards in neat rows | tap a card | `game` | `start` |
| `game`: placeholder screen with cover, title, Close | Close | `start` | Esc: `start` |

- **Inside** (not "outside"): the controls always; the cards in `ring` and
  `grid`; the selected card and the details panel in `details`. The d20 and
  empty space are outside. In `details`, unselected cards are hidden and not
  focusable.
- The front card in `start` is the last one chosen (the first game on page load).

## Changes

Build in this order; each stage should work before the next starts.

### Shared styles

- [x] **Create `components.css`:** move the component rules (card, `.chip`,
  `h2`, `button`, focus outline) from
  [taskcard.html](preview/taskcard.html:20) so both pages share them. The `body`
  rule stays in the page.
- [x] **Edit [taskcard.html](preview/taskcard.html:9):** link
  `../components.css` and remove the moved rules. It must look the same.
- [x] **Edit [tokens.css](tokens.css):** add `--motion-duration: 500ms`,
  `--motion-stagger: 60ms`, `--motion-easing: cubic-bezier(.2,.8,.2,1)`.

### Figma

- [ ] **Add `GameCard` to the
  [existing Figma file](https://www.figma.com/design/JJJptMX329QRmuoWk1SYrb/TodoDesignSystem):**
  cover (placeholder fill), title (text property), genre chip (variant: Puzzle,
  Action, Strategy), "View details" using the existing `Button`. Existing
  variables only. Publish the library. *(Component built, node 11:26; publishing is still to do by hand.)*

### GameCard in code

- [x] **Add `.game-card` to `components.css`:** same parts and genre variants as
  Figma, token values only. Chip colours in both: Puzzle `--color-primary`,
  Action `--color-accent`, Strategy `--color-background` with `--color-text`.
  Card 160px wide, 110px below 700px.

### Picker (new file `preview/animate.html`)

- [x] **Game data:** an array in the page of 12 made-up games: title, genre, age
  recommendation, designer, number of players, subject. Covers are CSS colour
  fills, no image files.
- [x] **States:** one `state` variable, driven by a table of
  `{state: {tap, back}}` matching the flow table, with a `console.assert` on load
  that every non-null target is a state in the table. Positions come from CSS
  variables set per card; `transition` uses the motion tokens, with stagger as
  `card index × --motion-stagger`.
- [x] **Ring:** cards on an oval whose radii are half the stage size minus half a
  card, so nothing leaves the screen. Cards further back are smaller (scale down
  to 0.7), dimmer and lower in stacking order. Every card keeps at least
  44 × 44px uncovered.
- [x] **Centre, then line up:** `state` becomes `grid` at once, the chosen card
  moves to the centre, and a timer of one duration starts the line-up. Any later
  state change cancels the timer. A tap during it acts as a `grid` tap.
- [x] **d20:** inline SVG in the theme colours, spinning while in `ring`.
  Hidden from screen readers, and does not block taps.
- [x] **Details:** panel with all six fields, left of the card; below the card
  on screens narrower than 700px.
- [x] **Grid and game view:** rows that wrap and scroll; placeholder game view.
- [x] **Sliders:** duration 100 to 1500ms, stagger 0 to 200ms, cards 3 to 12
  (default 6), and an easing menu: smooth `cubic-bezier(.2,.8,.2,1)` (default),
  `linear`, `ease-in-out`, bouncy `cubic-bezier(.34,1.56,.64,1)`. Each shows its
  value. Changing the card count returns to `start`.
- [x] **Keyboard:** each card's button is reachable by Tab and does what a tap
  does; cards hidden behind the front one are not focusable. After a card tap,
  Esc, outside tap or Close, focus moves to the new view. Changes made with the
  controls leave focus on the control.
- [x] **Reduced motion:** under `prefers-reduced-motion: reduce`, no d20 spin,
  no stagger, near-instant moves, whatever the sliders say: override on the
  cards' `transition` rule inside the media query, not by redefining the
  variables.
- [x] **Fast taps:** input during an animation applies to the new state, with no
  stuck or half-placed cards. Do not rely on `transitionend` to change state.

## How to test

Open the pages by double-clicking them.

1. `taskcard.html` looks the same as before the style move.
2. Walk every row of the flow table, including each Esc and outside tap.
3. Do the same using only the keyboard, including moving the card-count slider
   several steps with the arrow keys.
4. At 3, 6 and 12 cards, on desktop and at 360px wide, every card in the ring
   can be tapped.
5. In DevTools device mode at 360px wide: no sideways scroll, details sit below.
6. Tap rapidly through several states: nothing gets stuck. Press Esc during the
   centre step: no card moves afterwards.
7. Turn on reduced motion (DevTools > Rendering), then move the sliders: still
   no spin or stagger.
8. On page load the console shows no errors or failed asserts.

## Risks and assumptions

- [⚠️ UNVERIFIED] Whether Figma variables can hold duration and easing, and
  whether the Figma MCP returns them. Until checked, motion tokens live only in
  `tokens.css`.
- [⏳ ACK] A 12-card ring animates smoothly on a phone. Test: after publishing,
  or with DevTools CPU throttling, run `start` to `ring` at 12 cards.
- The existing Code Connect link to `taskcard.html` will show HTML whose styles
  now live in `components.css`.

## Left out on purpose

- True 3D sphere, 3D die, any library.
- The d20 choosing a game.
- A real game view, real game data or artwork.
- Saving slider values, copying CSS out, swipe or drag.
- Code Connect for `GameCard` (a later step).

## Dismissed review findings

- "Publishing the Figma library may fail and block the code": this library, with
  its `Button` and variables, has already been published
  ([PROGRESS.md](PROGRESS.md), outcome 7).
- "The Figma item is incomplete": the component is built; publishing is a manual
  step for the user.
- "Assumption tags are still open": motion tokens live only in CSS, and the phone
  test is scheduled for after the page is online.

## Code review fixes

- [x] Phones (below 700px) allow at most 8 cards, so the back card keeps a
  44 × 44px uncovered area (replaces "12" for phones above).
- [x] On phones, redraw on resize only when the width changes, so the grid does
  not jump while scrolling.
- [x] Stage height follows the screen height (480 to 640px); scroll to the stage
  after each step, and to the selected card after the grid lines up.
- [x] Game card button: reduce side padding only, matching Figma; card heights
  adjusted to fit.
- [x] New cards are placed without animating.
- [x] Delete the unused `.game .cover` gradient.

---

### 🔍 Assumption Lifecycle Legend:

- `[⚠️ UNVERIFIED]`: Siloed external contract. Requires indisputable evidence to
  verify.
- `[⏳ ACK]`: Acknowledged assumption. Factual evidence unavailable; risk
  accepted and opaque-box empirical test strictly scheduled.
