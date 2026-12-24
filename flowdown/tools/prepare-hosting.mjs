// Makes dist/, the five folders to upload, with public addresses in place of localhost.
// Copy hosts.example.json to hosts.json, put your five https addresses in it, then run:
//   UPSTREAM=<agentic-web clone> node tools/prepare-hosting.mjs
// The files in app/ keep their localhost addresses, for local use.
import { execFileSync } from "node:child_process";
import { cpSync, existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const upstream = process.env.UPSTREAM;
if (!upstream) throw new Error("Set UPSTREAM to a clone of cognizant-ai-labs/agentic-web.");
const hostsFile = path.join(root, process.argv[2] ?? "hosts.json");
if (!existsSync(hostsFile)) throw new Error(`${hostsFile} is missing. Copy hosts.example.json to hosts.json and put your addresses in it.`);

const FOLDERS = { app: "app", hr: "site", email: "suppliers/email", backup: "suppliers/backup", hosting: "suppliers/hosting" };
const LOCAL = { hr: "http://localhost:8080", email: "http://localhost:8081", backup: "http://localhost:8082", hosting: "http://localhost:8083" };

const hosts = JSON.parse(readFileSync(hostsFile, "utf8"));
const origins = Object.keys(FOLDERS).map((key) => {
  const url = URL.canParse(hosts[key]) ? new URL(hosts[key]) : null;
  if (url?.protocol !== "https:" || url.pathname !== "/" || url.search || url.hash || url.username) {
    throw new Error(`"${key}" in ${path.basename(hostsFile)} must be an https address without a path, such as https://flowdown-${key}.netlify.app.`);
  }
  return (hosts[key] = url.origin);
});
if (new Set(origins).size !== origins.length) throw new Error("The five addresses must differ, so that no site can read another's cookies.");

const dist = path.join(root, "dist");
rmSync(dist, { recursive: true, force: true });
for (const [key, folder] of Object.entries(FOLDERS)) {
  const source = path.join(root, folder);
  // Tests and TypeScript sources are for the repository only.
  cpSync(source, path.join(dist, key), { recursive: true, filter: (file) => !["tests", "src"].includes(path.relative(source, file)) });
}
for (const file of ["index.html", "flowdown.hocon", "agent-manifest.json"]) {
  const target = path.join(dist, "app", file);
  let text = readFileSync(target, "utf8");
  for (const [key, local] of Object.entries(LOCAL)) text = text.replaceAll(local, hosts[key]);
  writeFileSync(target, text);
}
// The demo companies call themselves hr.example and so on. In public they need their real
// addresses, so that anyone's tool can follow the chain from one file to the next.
const texts = (folder) => readdirSync(folder, { recursive: true }).filter((file) => /\.(js|json|html)$/.test(file)).map((file) => path.join(folder, file));
for (const file of texts(dist).filter((name) => !name.includes(`${path.sep}runtime${path.sep}`))) {
  let text = readFileSync(file, "utf8");
  for (const key of Object.keys(LOCAL)) text = text.replaceAll(`https://${key}.example`, hosts[key]);
  writeFileSync(file, text);
}
const build = path.resolve(upstream, "skills/agentify-website/scripts/build_network.mjs");
execFileSync(process.execPath, [build, path.join(dist, "app/flowdown.hocon"), "--manifest", path.join(dist, "app/agent-manifest.json")], { stdio: ["ignore", "ignore", "inherit"] });
for (const file of ["index.html", "flowdown.hocon", "agent-manifest.json", "flowdown.network.json"]) {
  if (readFileSync(path.join(dist, "app", file), "utf8").includes("localhost:")) throw new Error(`dist/app/${file} still has a localhost address.`);
}
for (const key of Object.keys(FOLDERS)) console.log(`dist/${key}  ->  ${hosts[key]}`);
