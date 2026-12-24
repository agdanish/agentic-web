import { PROMISE_NAMES, type PromisesFile } from "@flowdown/schema";
import { describe, expect, it } from "vitest";
import { demoInput } from "../../../demo/chain.ts";
import { checkChain, keepablePromises, plansAndData, withChanges, type Change } from "../src/index.ts";

/** A small repeatable random source, so a failure can be run again. */
function random(seed: number) {
  return () => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return seed / 2147483648;
  };
}

/** A made-up chain of five companies, with loops, several plans and missing values. */
function chain(seed: number): PromisesFile[] {
  const next = random(seed);
  const pick = <T>(items: T[]): T => items[Math.floor(next() * items.length)]!;
  const some = <T>(items: T[]): T[] => { const kept = items.filter(() => next() > 0.4); return kept.length ? kept : [pick(items)]; };
  const sites = ["a", "b", "c", "d", "e"].map((name) => `https://${name}.example`);
  const stated = (value: unknown, site: string) => (next() < 0.15 ? { value: "not_stated" } : { value, sourceUrl: site, sourceQuote: "Quote." });
  return sites.map((site) => ({
    schemaVersion: "0.1", company: site.slice(8, 9), site, lastUpdated: "2026-12-24",
    promises: {
      dataLocation: stated(some(["EU", "US", "DE", "IN"]), site),
      retention: stated(Math.floor(next() * 100), site),
      aiTraining: stated(pick(["never", "opt_in", "opt_out", "yes"]), site),
      breachNotice: stated({ hours: Math.floor(next() * 90), clockStart: pick(["own_awareness", "supplier_awareness", "not_stated"]) }, site),
    } as PromisesFile["promises"],
    suppliers: some(sites.filter((other) => other !== site)).slice(0, 3).map((other) => ({
      site: other, purpose: "Testing", dataTypes: some(["name", "email"]), plans: some(["free", "pro"]), ...(next() > 0.5 && { supplierPlan: pick(["free", "pro"]) }),
    })),
  }));
}

const asChanges = (root: string, files: readonly unknown[]): Change[] =>
  keepablePromises(root, files).flatMap(({ promise, value }) => (value === "not_stated" ? [] : [{ site: root, promise, value, quote: "New." }]));

describe("the promises a company can keep", () => {
  it("are never broken by any supplier, on any plan, in 300 made-up chains", () => {
    let changed = 0;
    for (let seed = 1; seed <= 300; seed += 1) {
      const files = chain(seed);
      const root = files[0]!.site;
      const keepable = keepablePromises(root, files);
      changed += keepable.filter((one) => one.brokenBy.length > 0).length;
      const fixed = withChanges(files, asChanges(root, files));
      const { plans, dataTypes } = plansAndData(files[0]!);
      for (const plan of plans) {
        const broken = checkChain({ root, files: fixed, customer: { plan, dataTypes } }).results.filter((result) => result.verdict === "broken");
        expect(broken, `seed ${seed}, plan ${plan}`).toEqual([]);
      }
      for (const one of keepable) if (one.brokenBy.length === 0) expect(one.value, `seed ${seed}`).toEqual(one.current);
    }
    expect(changed).toBeGreaterThan(200);
  });

  it("covers every plan of the demo company, not one customer's", () => {
    const found = Object.fromEntries(keepablePromises(demoInput.root, demoInput.files).map((one) => [one.promise, one]));
    // Only enterprise customers' data goes to the US, but the published promise covers them too.
    expect(found.dataLocation).toMatchObject({ value: ["EU", "US"], brokenBy: ["Tidewell Hosting (fictional)"], unknown: ["Larkpost Email (fictional)"] });
    expect(found.retention).toMatchObject({ current: 30, value: 90 });
    expect(found.aiTraining).toMatchObject({ current: "never", value: "yes" });
    expect(found.breachNotice).toMatchObject({ brokenBy: [], unknown: [] });
  });

  it("keeps the promises of a company without suppliers, and says nothing for one without a file", () => {
    const alone = { ...chain(1)[0]!, suppliers: [] };
    expect(keepablePromises(alone.site, [alone]).map((one) => one.value)).toEqual(PROMISE_NAMES.map((name) => alone.promises[name].value));
    expect(keepablePromises("https://nobody.example", [alone])).toEqual([]);
  });
});

it("tries a change on copies, and leaves the published files alone", () => {
  const before = JSON.stringify(demoInput.files);
  const files = withChanges(demoInput.files, [{ site: "https://backup.example/", promise: "aiTraining", value: "never", quote: "What if." }]);
  const verdict = (input: readonly unknown[]) => checkChain({ ...demoInput, files: input }).results.find((r) => r.supplier.site === "https://backup.example" && r.promise === "aiTraining")!.verdict;
  expect([verdict(demoInput.files), verdict(files)]).toEqual(["broken", "kept"]);
  expect(JSON.stringify(demoInput.files)).toBe(before);
  expect(withChanges([{ nonsense: 1 }], [])).toEqual([{ nonsense: 1 }]);
});
