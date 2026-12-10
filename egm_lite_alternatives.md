# Card picker: how to build the sphere and the d20

> **BLUF:** Fake the sphere with a tilted ring, where cards at the back are
> smaller and dimmer, and make the d20 a flat drawing that spins. It looks
> three-dimensional, stays plain CSS and JavaScript, and keeps every card easy
> to tap. The trade-off is that it is not true 3D.

---

## Alternatives Considered

### The card spread

| Option | What it is | Good | Bad |
| --- | --- | --- | --- |
| **A. Tilted ring (recommended)** | Cards on an oval; size and fade suggest depth | Readable, easy to tap, simple to tune with sliders | Not a full sphere |
| B. True CSS sphere | Cards placed in 3D across a ball and rotated | Closest to your description | Back cards are hidden or mirrored and hard to tap; much more maths; crowded on a phone |
| C. 3D library (three.js) | A real 3D scene | Best looking sphere | Adds a dependency; cards stop being ordinary HTML, so your design system components don't carry over simply |

### The d20

| Option | What it is | Good | Bad |
| --- | --- | --- | --- |
| **A. Flat drawing that spins (recommended)** | One SVG of a d20, spun and bounced with CSS | Small, quick, uses your colours | Doesn't tumble in 3D |
| B. CSS 3D die | 20 triangles positioned in 3D | Really tumbles, no library | Fiddly geometry, a project of its own |
| C. 3D library (three.js) | A modelled die | Realistic roll | Same dependency cost as above |
