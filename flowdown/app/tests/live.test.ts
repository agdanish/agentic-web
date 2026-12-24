import { readdirSync, readFileSync } from "node:fs";
import { buildSync } from "esbuild";
import { describe, expect, it } from "vitest";
import { checkDemo } from "../../demo/chain.ts";
import { COMPANIES } from "../src/companies.ts";
import { LiveChain } from "../src/live.ts";

const read = (path: string) => readFileSync(new URL(`../../${path}`, import.meta.url), "utf8");
const json = (path: string) => JSON.parse(read(path));
const customer = { plan: "standard", dataTypes: ["name", "email", "salary"] };
const sent = {
  promises_hr: json("demo/companies/hr.json"),
  promises_email: json("demo/companies/email.json"),
  promises_backup: json("demo/companies/backup.json"),
  promises_hosting: json("demo/companies/hosting.json"),
};

describe("live chain", () => {
  it("gives the same report as the demo when all four agents answer", () => {
    const chain = new LiveChain();
    expect(chain.receive(sent)).toEqual([]);
    expect(chain.check(customer)).toMatchObject({ report: checkDemo(), missing: [] });
  });

  it("has nothing to check without the HR file", () => {
    const chain = new LiveChain();
    chain.receive({ promises_email: sent.promises_email });
    expect(chain.check(customer)).toBeNull();
  });

  it("names a company that did not answer, and never calls its promises broken", () => {
    const chain = new LiveChain();
    chain.receive({ ...sent, promises_backup: undefined });
    const { report, missing } = chain.check(customer)!;
    expect(missing).toEqual(["Cellarstone Backup"]);
    const backup = report.results.filter((result) => result.supplier.site === "https://backup.example");
    expect(backup.map((result) => result.verdict)).toEqual(Array(4).fill("not_stated"));
  });

  it("keeps files for the next check", () => {
    const chain = new LiveChain();
    chain.receive(sent);
    chain.receive({});
    const { report } = chain.check({ ...customer, plan: "enterprise" })!;
    expect(report.results.find((r) => r.supplier.site === "https://hosting.example" && r.promise === "dataLocation")?.verdict).toBe("broken");
  });

  it("uses the company's own site when an agent sends another file for it, and says so", async () => {
    const chain = new LiveChain();
    const forged = structuredClone(sent);
    forged.promises_backup.promises.aiTraining.value = "never";
    chain.receive(forged);
    expect(chain.check(customer)!.report.results.filter((result) => result.verdict === "broken")).toHaveLength(1);
    const byField = Object.values(sent);
    const { problems, unconfirmed } = await chain.confirm(forged, async (site) => {
      if (site === "https://hosting.example") throw new Error("down");
      // Another key order is the same file.
      return Object.fromEntries(Object.entries(byField.find((file) => file.site === site)).reverse()) as any;
    });
    expect(problems).toEqual([expect.stringContaining("Cellarstone Backup differs")]);
    expect(unconfirmed).toEqual(["Tidewell Hosting"]);
    expect(chain.check(customer)!.report.results.filter((result) => result.verdict === "broken")).toHaveLength(2);
  });

  it("reads only the sites of companies whose agent answered in this turn", async () => {
    const chain = new LiveChain();
    const context = { promises_hr: sent.promises_hr };
    chain.receive(context);
    const read: string[] = [];
    await chain.confirm(context, async (site) => { read.push(site); return sent.promises_hr; });
    await chain.confirm({}, async (site) => { read.push(site); return sent.promises_hr; });
    expect(read).toEqual(["https://hr.example"]);
  });

  it("refuses invalid files, files in another company's field and unknown fields", () => {
    const chain = new LiveChain();
    expect(chain.receive({ promises_hr: sent.promises_backup, promises_email: { company: "x" }, other: sent.promises_hr })).toHaveLength(2);
    expect(chain.check(customer)).toBeNull();
  });
});

describe("published sites", () => {
  const SITES = [
    { folder: "site", key: "hr", network: "pebble_hr" },
    { folder: "suppliers/email", key: "email", network: "larkpost_email" },
    { folder: "suppliers/backup", key: "backup", network: "cellarstone_backup" },
    { folder: "suppliers/hosting", key: "hosting", network: "tidewell_hosting" },
  ];
  const front = json("app/flowdown.network.json").tools[0];

  it.each(SITES)("$folder publishes the demo's file, quotes it, and sends it in its own field", ({ folder, key, network }) => {
    const promises = json(`${folder}/promises.json`);
    expect(promises).toEqual(json(`demo/companies/${key}.json`));
    const html = read(`${folder}/index.html`);
    for (const promise of Object.values<any>(promises.promises)) expect(html).toContain(`<dd>${promise.sourceQuote ?? "Not stated."}</dd>`);
    const field = `promises_${key}`;
    expect(COMPANIES.find((company) => company.field === field)?.site).toBe(promises.site);
    expect(json(`${folder}/${network}.network.json`).tools[0].allow.to_upstream.sly_data).toEqual([field]);
    expect(read(`${folder}/bridge/bridge-actions.js`)).toContain(`"${field}"`);
    expect(front.allow.from_downstream.sly_data).toContain(field);
  });

  it("names every partner in the manifest and on the consent card", () => {
    const { allowed_peers } = json("app/agent-manifest.json");
    const labels = json("app/flowdown.network.json").link_labels;
    const partners = front.tools.filter((tool: string) => tool.startsWith("http"));
    expect(partners.map((url: string) => new URL(url).origin)).toEqual(allowed_peers);
    expect(Object.keys(labels)).toEqual(partners);
  });

  it("every site has the same runtime files", () => {
    const list = (folder: string) => readdirSync(new URL(`../../${folder}/runtime`, import.meta.url), { recursive: true }).map(String).sort();
    for (const folder of ["app", ...SITES.map((site) => site.folder)]) expect(list(folder)).toEqual(list("site"));
  });

  it("the built scripts are up to date (npm run build:app)", () => {
    const entries = { "flowdown.js": "main", "publish.js": "publish", "bridge/checker.js": "checker" };
    for (const [file, source] of Object.entries(entries)) {
      const built = buildSync({
        entryPoints: [new URL(`../src/${source}.ts`, import.meta.url).pathname],
        bundle: true, format: "esm", target: "es2022", minify: true, legalComments: "none", write: false,
      }).outputFiles[0]!.text;
      expect(built === read(`app/${file}`), file).toBe(true);
    }
  });
});
