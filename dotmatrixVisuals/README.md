# Dot matrix visuals

A full-screen dot matrix that shows a stack of patterns: spheres, 3D shapes, graphs,
curves, bars, plasma, tunnels, rain, waves, ripples, or your own GIF or video. Pick dots, ASCII or flickering code as the main
texture and mix in the other two, in colour or white. Drawn on the graphics card with WebGL2. Nothing to install.

## Run it

```powershell
npm start
```

Then open http://127.0.0.1:8770. It starts blank: add something under **Patterns**,
or drag a GIF or video onto the screen. **Matrix** and **Colour** change how it looks.
Click or drag to make ripples, once **Ripples** is added.

## Files

| File | What's in it |
| --- | --- |
| `index.html`, `style.css` | The page and its three panels |
| `src/renderer.js` | The shader: how every pixel is drawn |
| `src/patterns.js` | Character sets, palettes and ripples |
| `src/layers.js` | The patterns you can stack |
| `src/layerPanel.js` | The controls for that stack |
| `src/picture.js` | Reads a GIF, picture or video |
| `src/main.js` | Panel, mouse and the frame loop |
| `serve.js` | Local web server |
| `test.js` | Tests (`npm test`) |
