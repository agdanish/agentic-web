import type { PromisesFile } from "@flowdown/schema";
import { afterEach, describe, expect, it, vi } from "vitest";
import hr from "../../demo/companies/hr.json" with { type: "json" };
import email from "../../demo/companies/email.json" with { type: "json" };
import backup from "../../demo/companies/backup.json" with { type: "json" };
import hosting from "../../demo/companies/hosting.json" with { type: "json" };
// @ts-expect-error The official runtime is plain JavaScript.
import { ActionRegistry } from "../runtime/actions.js";
import { checkDemo } from "../../demo/chain.ts";
import { checkFiles } from "../src/checker.ts";
import { followChain, LIMITS, readAddress, readFile } from "../src/follow.ts";
// @ts-expect-error Plain JavaScript too, since the browser loads it as it is.
import { registerActions } from "../bridge/bridge-actions.js";

const files = [hr, email, backup, hosting] as PromisesFile[];
const book = new Map([["https://hr.example", "http://localhost:8080/"]]);
const fromFiles = async (site: string) => {
  const found = files.find((file) => file.site === site);
  if (!found) throw new Error("no file");
  return found;
};
afterEach(() => vi.unstubAllGlobals());

describe("addresses", () => {
  it("accepts what people type, and knows the demo sites", () => {
    for (const typed of ["acme.com", " https://ACME.com/ ", "https://me:secret@acme.com/?token=1#x", "https://acme.com/promises.json"]) expect(readAddress(typed, book)).toBe("https://acme.com");
    expect(readAddress("http://localhost:8080", book)).toBe("https://hr.example");
    expect(readAddress("https://me.github.io/shop/", book)).toBe("https://me.github.io/shop");
  });

  it.each(["", "not a site", "http://acme.com", "ftp://acme.com", "localhost", "https://localhost:9999", "https://127.0.0.1", "https://2130706433",
    "https://[::1]", "192.168.1.1", "https://router.local", "https://db.internal"])("refuses %j", (typed) => {
    expect(() => readAddress(typed, book)).toThrow();
  });
});

describe("following a chain", () => {
  it("asks before each step, and reads only what was agreed to", async () => {
    const asked: string[][] = [];
    const read: string[] = [];
    const { files: found, notRead } = await followChain([files[0]!], async (hops) => {
      expect(read).not.toContain(hops[0]!.site);
      asked.push(hops.map((hop) => hop.site));
      return true;
    }, (site) => { read.push(site); return fromFiles(site); });
    expect(asked).toEqual([["https://email.example", "https://hosting.example"], ["https://backup.example"]]);
    expect(read).toEqual(asked.flat());
    expect(found).toHaveLength(4);
    expect(notRead).toEqual([]);
  });

  it("stops when the visitor says no, and names what was not read", async () => {
    const read = vi.fn(fromFiles);
    const { files: found, notRead } = await followChain([files[0]!], async (hops) => hops[0]!.site !== "https://backup.example", read);
    expect(found).toHaveLength(3);
    expect(notRead).toEqual([{ site: "https://backup.example", reason: "you chose not to read it" }]);
    expect(read).not.toHaveBeenCalledWith("https://backup.example");
  });

  it("goes on past a company that cannot be read", async () => {
    const { files: found, notRead } = await followChain([files[0]!], async () => true, async (site) => {
      if (site === "https://hosting.example") throw new Error("it did not answer in time");
      return fromFiles(site);
    });
    expect(found.map((file) => file.site)).toContain("https://backup.example");
    expect(notRead).toEqual([{ site: "https://hosting.example", reason: "it did not answer in time" }]);
  });

  it("ends on loops and on endless chains", async () => {
    const make = (site: string, next: string[]): PromisesFile => ({ ...files[0]!, site, suppliers: next.map((to) => ({ ...files[0]!.suppliers[0]!, site: to })) });
    const loop = await followChain([make("https://a.example", ["https://b.example"])], async () => true, async (site) => make(site, ["https://a.example"]));
    expect(loop.files).toHaveLength(2);
    let count = 0;
    const endless = await followChain([make("https://s0.example", ["https://s1.example"])], async () => true, async (site) => make(site, [`https://n${(count += 1)}.example`]));
    expect(endless.files.length).toBe(LIMITS.depth + 1);
    expect(endless.notRead[0]!.reason).toContain("too long");
    const wide = await followChain([make("https://w.example", Array.from({ length: 40 }, (_, i) => `https://w${i}.example`))], async () => true, fromFiles);
    expect(wide.files).toHaveLength(1);
  });
});

describe("reading one file", () => {
  const answer = (body: string, status = 200) => vi.stubGlobal("fetch", vi.fn(async () => new Response(body, { status })));

  it("reads the demo company from its real address, without cookies or a referrer", async () => {
    answer(JSON.stringify(hr));
    expect((await readFile("https://hr.example", book)).company).toBe(hr.company);
    const [url, options] = vi.mocked(fetch).mock.calls[0]!;
    expect(String(url)).toBe("http://localhost:8080/promises.json");
    expect(options).toMatchObject({ credentials: "omit", referrerPolicy: "no-referrer", redirect: "error" });
  });

  it("refuses another company's file, bad files and huge files", async () => {
    answer(JSON.stringify(hr));
    await expect(readFile("https://acme.com", book)).rejects.toThrow("is for https://hr.example");
    answer("<html>");
    await expect(readFile("https://acme.com", book)).rejects.toThrow("not JSON");
    answer("{}");
    await expect(readFile("https://acme.com", book)).rejects.toThrow("does not match the format");
    answer("", 404);
    await expect(readFile("https://acme.com", book)).rejects.toThrow("404");
    answer(" ".repeat(LIMITS.bytes + 1));
    await expect(readFile("https://acme.com", book)).rejects.toThrow("too large");
  });

  it("never contacts a private address that a file names as a supplier", async () => {
    answer(JSON.stringify(hr));
    await expect(readFile("https://192.168.0.1", book)).rejects.toThrow("private network");
    expect(fetch).not.toHaveBeenCalled();
  });
});

describe("the check other sites' agents can call", () => {
  const customer = { plan: "standard", dataTypes: ["name", "email", "salary"] };

  it("runs on the official runtime, for any site, and agrees with the page", async () => {
    const scope = { base: "https://flowdown.example", network: "flowdown" };
    const actions = new ActionRegistry();
    registerActions({ register: actions.register.bind(actions, scope) });
    const [shared] = actions.catalog(scope);
    expect(actions.entries.get(shared.ref)).toMatchObject({ name: "check_promises_files", effect: "read", availability: "bridge", callerOrigins: ["*"] });
    const [receipt] = await actions.execute(actions.prepare({ kind: "action", action: shared.ref, arguments: { files: files.map((file) => JSON.stringify(file)), ...customer } }), async () => true, "test");
    expect(receipt.result.results.map((result: any) => result.verdict)).toEqual(checkDemo().results.map((result) => result.verdict));
    expect(receipt.result.promisesTheCompanyCanKeep[1]).toMatchObject({ promise: "retention", today: 30, canKeep: 90 });
  });

  it("says why a first file cannot be used", () => {
    expect(checkFiles({ files: ["{"], ...customer })).toMatchObject({ ok: false, reason: expect.stringContaining("File 1 is not JSON") });
    expect(checkFiles({ files: ["{}"], ...customer })).toMatchObject({ ok: false, reason: expect.stringContaining("first file") });
  });
});
