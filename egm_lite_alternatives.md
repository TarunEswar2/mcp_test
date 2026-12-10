# Todo page: how to build it

> **BLUF:** Build one `index.html` with a little plain JavaScript, saved in the
> browser's own storage, plus an Export button for backups. It is the smallest
> thing that works by double-clicking; the trade-off is that clearing browser
> data erases your tasks unless you exported them.

---

## Alternatives Considered

| Option | What it is | Good | Bad |
| --- | --- | --- | --- |
| **A. One file (recommended)** | `index.html` with CSS and JavaScript inside, saving to `localStorage`, calendar drawn by hand | Double-click to open, nothing to install, works offline | One longer file; data lives in one browser only |
| B. Three files | Same, split into `.html`, `.css`, `.js` | Easier to read; colours sit in their own file for the later design-token work | Three files to keep together |
| C. Calendar library | A ready-made calendar such as FullCalendar | Drag and drop, many views | Adds a dependency, much bigger than the need, busier look |
| D. Save to a real file | Browser writes tasks to a file on disk | Survives clearing browser data | Not supported in every browser, asks for permission |
| E. Electron desktop app | The same page wrapped in its own app window | Own icon and window; can save to a real file | Needs Node.js and a large download, more setup, can't go on GitHub Pages |
