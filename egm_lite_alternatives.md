# LED matrix tool: how to make patterns and draw the lights

> **BLUF:** Draw the lights on a canvas in one self-contained page, and make
> patterns two ways: paint frames by hand, or pick a built-in moving pattern.
> You get your own shapes and instant eye candy. The trade-off is that painting
> long animations frame by frame is slow.

---

## Alternatives Considered

### How you make a pattern

| Option | What it is | Good | Bad |
| --- | --- | --- | --- |
| A. Paint frames | Click lights on and off, one frame at a time, then play them | Full control, any shape | Slow for long animations |
| B. Built-in patterns | Wave, ripple, rain, sparkle, scrolling text, tuned with sliders | Looks great at once | You can't draw your own shapes |
| **C. Both (recommended)** | A and B on the same grid; any pattern moment can be captured as a frame and edited | Flexible | More to build, so add it in two stages |

### How the lights are drawn

| Option | What it is | Good | Bad |
| --- | --- | --- | --- |
| **A. Canvas (recommended)** | One drawing surface, repainted each frame | Fast even with thousands of lights; glow and pixel edges are easy | Click positions need a little maths |
| B. One HTML element per light | A grid of small boxes | Easy to click and style | Gets slow with large grids and glow |
| C. WebGL shader | Drawn by the graphics card | Fanciest glow | Much harder to read and change |

### Where the patterns go

| Option | What it is | Good | Bad |
| --- | --- | --- | --- |
| **A. Screen only, with save and load (recommended)** | Patterns saved in the browser and as a small file | Simple, nothing else needed | Can't drive real lights |
| B. Also export for real LEDs | Code or data for an Arduino and an LED panel | Your patterns light up a physical object | Depends on your exact hardware, wiring order and colour limits |
