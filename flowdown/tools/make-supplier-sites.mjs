// Makes the three supplier sites from the HR company's site, so all four agents work the
// same way and only the data differs. Run it again after changing site/ or demo/companies/:
//   UPSTREAM=<agentic-web clone> node tools/make-supplier-sites.mjs
import { execFileSync } from "node:child_process";
import { cpSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const upstream = process.env.UPSTREAM;
if (!upstream) throw new Error("Set UPSTREAM to a clone of cognizant-ai-labs/agentic-web.");
const build = path.resolve(upstream, "skills/agentify-website/scripts/build_network.mjs");

const SUPPLIERS = [
  { key: "email", brand: "Larkpost Email", network: "larkpost_email", kind: "email", tagline: "Email delivery for business software: receipts, payslips and alerts that arrive." },
  { key: "backup", brand: "Cellarstone Backup", network: "cellarstone_backup", kind: "backup", tagline: "Backups for software companies, copied every hour." },
  { key: "hosting", brand: "Ridgeline Hosting", network: "ridgeline_hosting", kind: "hosting", tagline: "Dedicated servers for software companies." },
];
const PROMISES = ["dataLocation", "retention", "aiTraining", "breachNotice"];

for (const { key, brand, network, kind, tagline } of SUPPLIERS) {
  const out = path.join(root, "suppliers", key);
  const data = JSON.parse(readFileSync(path.join(root, "demo/companies", `${key}.json`), "utf8"));
  const edit = (from, to, change) => {
    let text = readFileSync(path.join(root, "site", from), "utf8");
    if (change) text = change(text);
    text = text
      .replaceAll("Pebble HR", brand)
      .replaceAll("pebble_hr", network)
      .replaceAll("promises_hr", `promises_${key}`)
      .replaceAll("fictional HR software company", `fictional ${kind} company`)
      .replaceAll("When does your 48-hour breach notice clock start?", `When does your ${data.promises.breachNotice.value.hours}-hour breach notice clock start?`);
    writeFileSync(path.join(out, to), text);
  };

  rmSync(out, { recursive: true, force: true });
  cpSync(path.join(root, "site"), out, {
    recursive: true,
    filter: (source) => !["tests", "pebble_hr.hocon", "pebble_hr.network.json"].includes(path.relative(path.join(root, "site"), source)),
  });
  cpSync(path.join(root, "demo/companies", `${key}.json`), path.join(out, "promises.json"));
  for (const file of ["_headers", "agent-manifest.json", "links.json", "site.js", "site-actions.js", "bridge/bridge-actions.js"]) edit(file, file);
  edit("pebble_hr.hocon", `${network}.hocon`);
  edit("index.html", "index.html", (page) => {
    const quotes = PROMISES.map((name) => data.promises[name].sourceQuote ?? "Not stated.");
    if (page.split("<dd>").length !== 5) throw new Error("site/index.html must show exactly four promises.");
    return page
      .replace(/<dd>.*<\/dd>/g, () => `<dd>${quotes.shift()}</dd>`)
      .replace("HR software for small teams: staff records, payslips and time off in one place.", tagline);
  });
  execFileSync(process.execPath, [build, path.join(out, `${network}.hocon`), "--manifest", path.join(out, "agent-manifest.json")], { stdio: "pipe" });
  console.log(`Made suppliers/${key} (${network})`);
}
