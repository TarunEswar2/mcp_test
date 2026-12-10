# Dot matrix visuals

A full-screen dot matrix with water ripples, flowing waves, an ASCII look and
"corrupt code" patches. Drawn on the graphics card with WebGL2. Nothing to install.

## Run it

```powershell
npm start
```

Then open http://127.0.0.1:8770. Click or drag to make ripples; press **Debug** to
change things.

## Files

| File | What's in it |
| --- | --- |
| `index.html`, `style.css` | The page and the debug panel |
| `src/renderer.js` | The shader: how every pixel is drawn |
| `src/patterns.js` | Ripples and corrupt-code patches over time |
| `src/main.js` | Panel, mouse and the frame loop |
| `serve.js` | Local web server |
| `test.js` | Tests (`npm test`) |
