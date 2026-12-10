// A tiny local web server for this folder. Nothing to install.
import http from "node:http";
import fs from "node:fs";
import path from "node:path";

const root = import.meta.dirname;
const TYPES = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript" };

http.createServer((request, response) => {
  const asked = new URL(request.url, "http://x").pathname;
  const file = path.join(root, asked === "/" ? "index.html" : asked);
  const type = TYPES[path.extname(file)];
  if (!file.startsWith(root + path.sep) || !type || !fs.existsSync(file)) return response.writeHead(404).end();
  response.writeHead(200, { "Content-Type": type, "Cache-Control": "no-store" });
  fs.createReadStream(file).pipe(response);
}).listen(8770, "127.0.0.1", () => console.log("Open http://127.0.0.1:8770"));
