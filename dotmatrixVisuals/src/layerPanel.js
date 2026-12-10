// Builds the controls for the stack of patterns (bottom right).
import { TYPES, MOST_LAYERS, newLayer, maskOf } from "./layers.js";
import { loadMedia } from "./picture.js";

const capital = (text) => text[0].toUpperCase() + text.slice(1);

// hooks.add(layer): a new layer. hooks.select(layer): the user picked one.
// hooks.change(): layers were moved or removed.
export function layerPanel(list, addMenu, hooks) {
  let layers = []; // bottom first; always starts blank
  for (const [key, type] of Object.entries(TYPES)) addMenu.add(new Option(type.name, key));

  function control(layer, p) {
    const label = document.createElement("label");
    label.append(p.label + " ");
    const input = document.createElement(p.options ? "select" : "input");
    input.dataset.key = p.key;
    if (p.options) for (const option of p.options) input.add(new Option(capital(option), option));
    else Object.assign(input, { type: "range", min: p.min, max: p.max, step: p.step });
    input.value = layer[p.key];
    label.append(input);
    const output = document.createElement("output");
    if (!p.options) label.append(output);
    const show = () => (output.textContent = input.value + p.unit);
    show();
    input.addEventListener("input", () => {
      layer[p.key] = p.options ? input.value : Number(input.value);
      show();
    });
    return label;
  }

  async function load(layer, file) {
    if (!file) return;
    layer.note = "Loading…";
    render();
    try {
      const media = await loadMedia(file);
      if (!layers.includes(layer)) return media.close(); // removed while loading
      layer.media?.close();
      layer.media = media;
      layer.note = `Showing ${file.name}`;
    } catch {
      layer.note = "Couldn't read that file. Try a GIF, MP4, WebM, PNG or JPEG.";
    }
    render();
  }

  function filePicker(layer) {
    const label = document.createElement("label");
    label.append("File ");
    const input = Object.assign(document.createElement("input"), { type: "file", accept: "image/*,video/*" });
    input.addEventListener("change", () => load(layer, input.files[0]));
    label.append(input);
    const note = document.createElement("span");
    note.setAttribute("role", "status");
    note.textContent = layer.note ?? "Choose a file, or drag one onto the screen.";
    return [label, note];
  }

  function button(text, onClick, disabled = false) {
    const b = Object.assign(document.createElement("button"), { type: "button", textContent: text, disabled });
    b.addEventListener("click", onClick);
    return b;
  }
  function redraw() {
    render();
    hooks.change();
  }
  function move(layer, by) {
    const i = layers.indexOf(layer);
    [layers[i], layers[i + by]] = [layers[i + by], layers[i]];
    redraw();
  }

  // Putting layers in order, and clipping one inside the layer above it.
  function arranging(layer, index) {
    const order = document.createElement("div");
    order.className = "order";
    order.append(
      button("Move up", () => move(layer, 1), index === layers.length - 1),
      button("Move down", () => move(layer, -1), index === 0),
    );
    if (index === layers.length - 1) return [order]; // nothing above to clip into
    const label = document.createElement("label");
    label.className = "check";
    const box = Object.assign(document.createElement("input"), { type: "checkbox", checked: layer.clip });
    box.dataset.key = "clip";
    box.addEventListener("change", () => {
      layer.clip = box.checked;
      redraw();
    });
    label.append(box, "Clip inside the layer above");
    return [order, label];
  }

  function section(layer, index) {
    const { name, params, file } = TYPES[layer.type];
    const isMask = index > 0 && maskOf(layers, index - 1) === index;
    const box = document.createElement("details");
    box.className = maskOf(layers, index) >= 0 ? "group clipped" : "group";
    box.open = layer.open;
    const title = document.createElement("summary");
    if (layer.hidden) box.classList.add("off");
    const text = document.createElement("span");
    text.textContent = `${index + 1}. ${name}${isMask ? " (mask)" : ""}`;
    const eye = button(layer.hidden ? "Show" : "Hide", (event) => {
      event.preventDefault(); // don't also open or close the section
      event.stopPropagation();
      layer.hidden = !layer.hidden;
      redraw();
      list.querySelectorAll(".eye")[layers.length - 1 - index].focus(); // the list was rebuilt
    });
    eye.className = "eye";
    eye.setAttribute("aria-label", `${eye.textContent} layer ${index + 1}, ${name}`);
    title.append(text, eye);
    title.addEventListener("click", () => {
      layer.open = !box.open;
      if (layer.open) hooks.select(layer);
    });
    const rows = document.createElement("div");
    rows.className = "rows";
    rows.append(...arranging(layer, index));
    if (isMask) {
      const note = document.createElement("span");
      note.textContent = "Mask: the clipped layers under it show only inside this shape.";
      rows.append(note);
    }
    if (file) rows.append(...filePicker(layer));
    rows.append(...params.map((p) => control(layer, p)));
    rows.append(button("Remove layer", () => {
      layer.media?.close();
      layers.splice(layers.indexOf(layer), 1);
      redraw();
    }));
    box.append(title, rows);
    return box;
  }

  function render() {
    list.replaceChildren(...layers.map(section).reverse()); // the front layer is listed first
    for (const option of addMenu.options)
      option.disabled = Boolean(option.value) && (layers.length >= MOST_LAYERS || (TYPES[option.value].once && layers.some((l) => l.type === option.value)));
  }

  function add(type) {
    const layer = newLayer(type);
    for (const other of layers) other.open = false;
    layer.open = true;
    layers.push(layer);
    hooks.add(layer);
    render();
    hooks.select(layer);
    return layer;
  }

  addMenu.addEventListener("change", () => {
    const type = addMenu.value;
    addMenu.value = "";
    if (!type) return;
    add(type);
    list.firstElementChild.scrollIntoView({ block: "nearest" });
  });

  render();
  return {
    get layers() { return layers; },
    // A dropped file goes to the GIF-or-video pattern, adding it if needed.
    addMedia(file) {
      let layer = layers.find((l) => l.type === "media");
      if (!layer) {
        if (layers.length >= MOST_LAYERS) return;
        layer = add("media");
      }
      return load(layer, file);
    },
    reset() {
      for (const layer of layers) layer.media?.close();
      layers = [];
      redraw();
    },
  };
}
