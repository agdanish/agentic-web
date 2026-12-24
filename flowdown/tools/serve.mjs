// Serves the five sites on this computer, with the headers from each site's _headers file:
//   npm run sites
// For local use only. It needs nothing installed besides Node.js.
import { createReadStream, readFileSync, statSync } from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
// The app has another host name, which keeps the cookie with the visitor's key away from
// the company sites.
const SITES = [
  ["app", "127.0.0.1", 8090], ["site", "localhost", 8080], ["suppliers/email", "localhost", 8081],
  ["suppliers/backup", "localhost", 8082], ["suppliers/hosting", "localhost", 8083],
];
const TYPES = {
  ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8", ".woff2": "font/woff2", ".wasm": "application/wasm", ".svg": "image/svg+xml",
};

/** Read a _headers file: a path on its own line, then its headers, indented. */
function headersOf(folder) {
  const rules = new Map();
  let current;
  for (const line of readFileSync(path.join(folder, "_headers"), "utf8").split("\n")) {
    if (/^\S/.test(line)) rules.set(line.trim(), (current = {}));
    else if (line.trim()) {
      const [name, ...value] = line.split(":");
      current[name.trim()] = value.join(":").trim();
    }
  }
  return rules;
}

for (const [name, host, port] of SITES) {
  const folder = path.join(root, name);
  const rules = headersOf(folder);
  http.createServer((request, response) => {
    let file;
    try {
      let asked = decodeURIComponent(new URL(request.url, "http://x").pathname);
      if (asked.endsWith("/")) asked += "index.html";
      file = path.join(folder, asked);
      if (!file.startsWith(folder + path.sep) || !statSync(file).isFile() || !["GET", "HEAD"].includes(request.method)) throw new Error();
      response.writeHead(200, { "Content-Type": TYPES[path.extname(file)] ?? "application/octet-stream", "Cache-Control": "no-store", ...rules.get(asked) });
    } catch {
      return response.writeHead(404, { "Content-Type": "text/plain" }).end("Not found");
    }
    if (request.method === "HEAD") return response.end();
    createReadStream(file).pipe(response);
  }).listen(port, host, () => console.log(`${name.padEnd(18)} http://${host}:${port}/`));
}
