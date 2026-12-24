import { execFile } from "node:child_process";
import { readFileSync } from "node:fs";
import http from "node:http";
import type { AddressInfo } from "node:net";
import { buildSync } from "esbuild";
import { afterAll, beforeAll, expect, it } from "vitest";

const NAMES = ["hr", "email", "backup", "hosting"];
const read = (path: string) => readFileSync(new URL(`../../${path}`, import.meta.url), "utf8");
const cli = new URL("../flowdown.mjs", import.meta.url).pathname;
const hrFile = new URL("../../demo/companies/hr.json", import.meta.url).pathname;
const server = http.createServer((request, response) => {
  const name = NAMES.find((one) => request.url === `/${one}/promises.json`);
  response.writeHead(name ? 200 : 404).end(name ? read(`demo/companies/${name}.json`) : "");
});
let at: (names: string[]) => string[];
beforeAll(async () => {
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address() as AddressInfo;
  at = (names) => NAMES.flatMap((name) => ["--at", `https://${name}.example=http://127.0.0.1:${port}/${names.includes(name) ? name : "gone"}`]);
});
afterAll(() => server.close());

const run = (...args: string[]) => new Promise<{ code: number; out: string; err: string }>((resolve) => {
  execFile(process.execPath, [cli, ...args], (error, out, err) => resolve({ code: error ? Number(error.code) : 0, out, err }));
});

it("follows the demo chain, fails, and covers every plan", async () => {
  const { code, out } = await run("https://hr.example", ...at(NAMES));
  expect(code).toBe(1);
  expect(out).toContain("read 4 files");
  expect(out).toContain("Broken: AI training, Cellarstone Backup (fictional) (standard, enterprise)");
  expect(out).toContain("Broken: Data location, Tidewell Hosting (fictional) (enterprise)");
  expect(out).toContain("Retention: 90 days (now 30 days)");
  expect(out).toMatch(/FAIL: 3 broken, 1 not stated\.\n$/);
});

it("checks a file before it is published, and prints JSON", async () => {
  const { code, out } = await run("--file", hrFile, "--json", ...at(NAMES));
  expect(code).toBe(1);
  expect(JSON.parse(out)).toMatchObject({ passed: false, filesRead: { length: 4 }, findings: { length: 4 } });
});

it("passes when a supplier cannot be read, but not with --strict", async () => {
  const some = at(["hr", "email"]);
  const lenient = await run("https://hr.example", ...some);
  expect(lenient.out).toContain("Not read: https://backup.example (its promises.json answered 404)");
  expect([lenient.code, (await run("https://hr.example", "--strict", ...some)).code]).toEqual([0, 1]);
});

it("exits with 2, and says why, when it cannot run", async () => {
  const all = await Promise.all([run(), run("https://hr.example", ...at([])), run("http://127.0.0.1"), run("--nonsense"), run("--file", "/nowhere.json"), run("a.com", "b.com")]);
  expect(all.map((one) => one.code)).toEqual(Array(6).fill(2));
  for (const { err } of all) expect(err).not.toMatch(/\n\s+at /);
});

it("cli/flowdown.mjs is built from the current source (npm run build:cli)", () => {
  const built = buildSync({
    entryPoints: [new URL("../src/main.ts", import.meta.url).pathname],
    bundle: true, platform: "node", format: "esm", target: "node20", legalComments: "none", write: false,
    absWorkingDir: new URL("../..", import.meta.url).pathname,
  }).outputFiles[0]!.text;
  expect(built === read("cli/flowdown.mjs")).toBe(true);
});
