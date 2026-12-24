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
  { key: "email", brandColor: "#a03d24", tint: "#fdf1ec", picture: `<svg viewBox="0 0 320 240" aria-hidden="true"><path d="M62 74h200v136H62z" fill="#5e2417"/><path d="M50 60h200v136H50z" fill="#fff"/><path d="M50 60l100 78 100-78z" fill="#ffd9c9"/><path d="M50 60l100 78 100-78" fill="none" stroke="#a03d24" stroke-width="5"/><circle cx="250" cy="60" r="24" fill="#ffc23d"/><path d="M240 60l7 8 14-16" fill="none" stroke="#5e2417" stroke-width="5"/></svg>`, brand: "Larkpost Email", network: "larkpost_email", kind: "email", tagline: "Email delivery for business software: receipts, payslips and alerts that arrive." },
  { key: "backup", brandColor: "#4b3a86", tint: "#f2effa", picture: `<svg viewBox="0 0 320 240" aria-hidden="true"><path d="M70 170v28c0 14 40 24 90 24s90-10 90-24v-28z" fill="#cfc4ea"/><ellipse cx="160" cy="170" rx="90" ry="23" fill="#efeaff"/><path d="M70 112v28c0 14 40 24 90 24s90-10 90-24v-28z" fill="#cfc4ea"/><ellipse cx="160" cy="112" rx="90" ry="23" fill="#efeaff"/><path d="M70 54v28c0 14 40 24 90 24s90-10 90-24V54z" fill="#ffc23d"/><ellipse cx="160" cy="54" rx="90" ry="23" fill="#ffe3a0"/></svg>`, brand: "Cellarstone Backup", network: "cellarstone_backup", kind: "backup", tagline: "Backups for software companies, copied every hour." },
  { key: "hosting", brandColor: "#3d4854", tint: "#eff2f5", picture: `<svg viewBox="0 0 320 240" aria-hidden="true"><path d="M84 26h168v204H84z" fill="#22282f"/><path d="M70 14h168v204H70z" fill="#dfe5ea"/><g fill="#46515e"><path d="M82 28h144v38H82zM82 74h144v38H82zM82 120h144v38H82zM82 166h144v38H82z"/></g><g fill="#7fe0a3"><circle cx="100" cy="47" r="6"/><circle cx="100" cy="93" r="6"/><circle cx="100" cy="185" r="6"/></g><circle cx="100" cy="139" r="6" fill="#ffc23d"/><path d="M130 47h80M130 93h80M130 139h80M130 185h80" stroke="#aeb9c4" stroke-width="4" stroke-dasharray="6 5"/></svg>`, brand: "Ridgeline Hosting", network: "ridgeline_hosting", kind: "hosting", tagline: "Dedicated servers for software companies." },
];
const PROMISES = ["dataLocation", "retention", "aiTraining", "breachNotice"];

for (const { key, brandColor, tint, picture, brand, network, kind, tagline } of SUPPLIERS) {
  const out = path.join(root, "suppliers", key);
  const data = JSON.parse(readFileSync(path.join(root, "demo/companies", `${key}.json`), "utf8"));
  const edit = (from, to, change) => {
    let text = readFileSync(path.join(root, "site", from), "utf8");
    if (change) text = change(text);
    text = text
      .replaceAll("Pebble HR", brand)
      .replaceAll("#17604d", brandColor)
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
  edit("styles.css", "styles.css", (css) => {
    if (!css.includes("--brand: #17604d; --tint: #edf5f2;")) throw new Error("site/styles.css must set --brand and --tint.");
    return css.replace("--tint: #edf5f2;", `--tint: ${tint};`);
  });
  edit("pebble_hr.hocon", `${network}.hocon`);
  edit("index.html", "index.html", (page) => {
    const quotes = PROMISES.map((name) => data.promises[name].sourceQuote ?? "Not stated.");
    if (page.split("<dd>").length !== 5) throw new Error("site/index.html must show exactly four promises.");
    return page
      .replace(/<!-- picture -->.*<!-- \/picture -->/s, () => picture)
      .replace(/<dd>.*<\/dd>/g, () => `<dd>${quotes.shift()}</dd>`)
      .replace("HR software for small teams: staff records, payslips and time off in one place.", tagline);
  });
  execFileSync(process.execPath, [build, path.join(out, `${network}.hocon`), "--manifest", path.join(out, "agent-manifest.json")], { stdio: "pipe" });
  console.log(`Made suppliers/${key} (${network})`);
}
