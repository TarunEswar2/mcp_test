# Checklist: LED matrix debug tool

## Task

A screen-only tool for making a grid of small square "LED" lights show shapes,
moving patterns and blinking sequences, with a debug panel to tune the look.
Approach chosen from [egm_lite_alternatives.md](egm_lite_alternatives.md):
canvas drawing; hand-painted frames plus built-in patterns; screen only.

## Review baseline

Starting commit `a201958`. Already modified before this task and not part of it:
`PROGRESS.md`, `preview/sphere.html`. The only code target, `preview/led.html`,
did not exist.

## Constraints

- One new self-contained file, `preview/led.html`: plain HTML, CSS and
  JavaScript, no libraries, no linked files.
- No other page is changed.

## Data model

- Visible grid: `cols` x `rows`, default 32 x 16, each 8 to 64.
- Frames are always stored at 64 x 64; `cols` and `rows` are a window onto the
  top left. Resizing never erases anything.
- Each light is an integer 0 (off) to 6 (palette colour).
- A sequence is 1 to 100 frames.
- Exported file:
  `{"version":1,"cols":32,"rows":16,"fps":8,"frames":[[0,1,...]]}`, each frame
  cropped to `cols * rows`. Look settings (size, gap, glow) are not exported.

## Stage 1: lights you can paint and play

- [x] **Draw the panel** on a canvas: dark background, square lights with a
  gap, unlit lights faintly visible, lit lights with a glow. Sharp on
  high-resolution screens; lights shrink to fit the window, down to a 375 px
  phone.
- [x] **Paint** by click or drag. The first light touched decides whether the
  stroke paints or erases. Fast drags leave no gaps. `touch-action: none`,
  pointer capture, stroke ends on `pointercancel`. Buttons: colour, eraser,
  clear frame.
- [x] **Frames**: add (copies the current frame, inserted after it), delete
  (never below 1), previous, next, "frame 3 / 8". Add disabled at 100.
- [x] **Play and pause** frames in a loop at 1 to 30 frames per second.
  Painting while playing pauses first.
- [x] **Flash limit**: a step is flashy if more than a quarter of the visible
  lights change value (including colour to colour). If any adjacent pair of
  frames is flashy, including last to first, cap at 3 fps and say why.

## Stage 2: patterns, tuning and saving

- [x] **Built-in patterns**: wave, ripple, rain, advancing one step per tick at
  the chosen speed. A flashy step waits at least 1/3 s. While a pattern shows,
  painting, frame buttons and Play are disabled. "Capture as frame" inserts
  after the current frame (disabled at 100). "Back to frames" returns.
- [x] **Debug panel** (collapsible), each value shown as current / max:
  columns 8-64 (default 32), rows 8-64 (16), light size 4-32 px (18, a maximum
  that shrinks to fit), gap 0-8 px (2), glow 0-100% (60), speed 1-30 fps (8).
  "Reset to default" restores these and never deletes frames.
- [x] **Save and load**: autosave to `localStorage` in `try/catch`, with a
  "not saved" notice when storage is blocked. "Export" downloads JSON;
  "Import" reads it back.
- [x] **Validation**: import and autosave restore use the same validator. It
  rejects non-JSON, wrong version, sizes or fps out of range or not integers,
  0 or more than 100 frames, wrong frame length, values outside 0-6. A bad
  import changes nothing. A bad autosave starts blank, shows a notice, and is
  not overwritten until the user edits.
- [x] **Self-check**: `led.html?test` (saving and restoring switched off) runs
  asserts and reports pass or fail: shrink and grow keeps lights; export then
  import gives the same lights; each invalid case is rejected; delete never
  leaves 0 frames; flash limit triggers on all-on / all-off, on colour A /
  colour B, and on the last-to-first pair, and not on a one-light change.

## Tests to run

Local server: `node serve.js <project>` (session script, 127.0.0.1:8765).

- [x] `?test` passes with no console errors.
- [x] Paint with a fast drag (no gaps), erase stroke, add frames, play, pause.
- [x] Flash message appears for a blinking pair.
- [x] Each pattern runs; capture adds a frame; controls disabled meanwhile.
- [x] Reload keeps the sequence; a corrupted autosave shows the notice.
- [x] Export and Import through the buttons' own code paths.
- [x] Screenshots at desktop and 375 px wide.
- [x] Time 60 draws at 64 x 64, all lit, glow on: under 16 ms each.
  Measured 10.4 ms per draw on this PC; lights are stamped from one
  pre-drawn image per colour.

## Round 2: diff review fixes

All in [preview/led.html](preview/led.html).

- [x] **Flash limit across several steps**: a step is flashy if the next
  frame changes more than a quarter of the lights, or if the number of lit
  lights swings by more than a quarter within `ceil(fps / 3)` steps, wrapping
  around. Counting lit lights (changed during build from comparing each light)
  catches gradual flashes without slowing moving shapes. Same rule for
  patterns, except Shimmer. Known gap: light moving gradually from one large
  area to another is not caught.
- [x] **Honest wrap-around test** ([L483](preview/led.html:483)): a sequence
  where only last-to-first is flashy; exactly a quarter is not flashy; a slow
  ramp (0, 25, 50, 75, 100% and back) at 30 fps is flashy.
- [x] **One finger at a time** ([L321-347](preview/led.html:321)): the stroke
  remembers its pointer, other pointers are ignored, and nothing is painted
  while playing or showing a pattern.
- [x] **Keep a damaged autosave** ([L435](preview/led.html:435)): after a
  failed restore, sliders and Reset don't save; drawing, frame buttons, capture
  and import do.
- [x] **No key-repeat strobing** ([L380](preview/led.html:380)): ignore held
  Enter on Previous and Next.
- [x] **Separate flash warning** ([L246](preview/led.html:246),
  [L402](preview/led.html:402)): its own line, so it never hides "Not saved",
  import errors or "Captured".
- [x] **Unreadable file** ([L429](preview/led.html:429)): show a message and
  allow choosing the same file again.
- [x] **Wider self-check** ([L451](preview/led.html:451)): crop positions on a
  non-square grid; non-integer and out-of-range values; wrong frame length in an
  autosave; a bad import changes nothing.
- [x] **Clear the whole canvas** when zoomed out ([L197](preview/led.html:197)).
- [x] **Delete the redundant `clearTimeout`** ([L390](preview/led.html:390)).

## Round 2: dotted look

From the user's reference, a Pinterest video titled "Randomly glowing dots":
white dots on black, glowing in soft drifting patches. Only partly visible
behind a login popup.

- [x] **Dot shape** in the Debug panel: Square (default) or Round. Applies to
  frames and patterns, is saved with the look settings, is not exported, and
  Reset restores Square.
- [x] **Shimmer pattern**: soft patches that drift; each light has a brightness
  from 0 to 1 that sets both its size and opacity, in the current colour. A
  light takes at least 1 second to go from dim to bright and back, even at 30
  fps, so it cannot flash. "Capture as frame" keeps lights above half
  brightness as on, since frames only store on or off.
- [x] **Self-check**: shimmer brightness stays within 0 to 1 and changes by only
  a small amount between steps.

## Round 2: tests to run

- [x] `?test` passes with no console errors.
- [x] The slow-ramp sequence plays capped and shows the warning.
- [x] A second simulated pointer changes nothing; a corrupted autosave survives
  moving a slider.
- [x] Screenshots of Round dots with Shimmer, at desktop and 375 px.
- [x] Time Shimmer at 64 x 64: under 16 ms per draw.

## Round 3: second diff review fixes

- [x] The flash limit counts each colour separately, so a gradual colour swap is
  caught (this replaces "number of lit lights" above).
- [x] Held Enter is ignored on Delete too.
- [x] Grid-size self-checks resize the frame, so only the size rule rejects them.
- [x] A paint stroke ends when playback or a frame button stops it.
- [x] A pattern's flash warning stays until the pattern stops.
- [x] Tested: `?test` passes; each fix reproduced in the browser; no console
  errors.

## Not in this version

Real LED hardware, sound reaction, image or video import, GIF or video export,
layers, undo, custom colour picker, design-token or Figma integration.

## Accepted contests

- "Storage blocked in the app's file preview" needs no unverified tag: the
  `SecurityError` was observed this session. Export is only expected to work in
  a normal browser over the local server.

---

### 🔍 Assumption Lifecycle Legend:

- `[⚠️ UNVERIFIED]`: Siloed external contract. Requires indisputable evidence to
  verify.
- `[⏳ ACK]`: Acknowledged assumption. Factual evidence unavailable; risk
  accepted and opaque-box empirical test strictly scheduled.
