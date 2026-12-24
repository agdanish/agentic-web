import type { PromiseName, PromisesFile } from "@flowdown/schema";
import { describe, expect, it } from "vitest";
import { checkChain, suggestRepair, type Report } from "../src/index.ts";

const customer = { plan: "standard", dataTypes: ["email"] };
const NAMES: PromiseName[] = ["dataLocation", "retention", "aiTraining", "breachNotice"];

function company(name: string, promise: PromiseName, value: unknown, supplier?: string): PromisesFile {
  const site = `https://${name}.example`;
  const promises = Object.fromEntries(NAMES.map((key) => [key, key === promise && value !== undefined
    ? { value, sourceUrl: site, sourceQuote: "Quote." }
    : { value: "not_stated" }]));
  return {
    schemaVersion: "0.1", company: name, site, lastUpdated: "2026-12-24",
    promises: promises as unknown as PromisesFile["promises"],
    suppliers: supplier ? [{ site: `https://${supplier}.example`, purpose: "Testing", dataTypes: ["email"], plans: ["standard"] }] : [],
  };
}

/** Check root -> middle -> last, and return the last supplier's result. */
function chain(promise: PromiseName, root: unknown, middle: unknown, last: unknown) {
  const report: Report = checkChain({
    root: "https://root.example", customer,
    files: [company("root", promise, root, "middle"), company("middle", promise, middle, "last"), company("last", promise, last)],
  });
  const result = report.results.find((other) => other.promise === promise && other.supplier.name === "last")!;
  return { result, repair: suggestRepair(report, result) };
}

const clock = (hours: number, clockStart = "own_awareness") => ({ hours, clockStart });

describe("repairs for broken promises", () => {
  const cases: Array<[PromiseName, unknown, unknown, unknown]> = [
    ["dataLocation", ["EU"], ["EU"], ["US", "DE"]],
    ["retention", 30, 10, 90],
    ["retention", 0, 0, 1],
    ["aiTraining", "never", "never", "yes"],
    ["aiTraining", "never", "never", "opt_out"],
    ["aiTraining", "opt_in", "never", "opt_out"],
    ["aiTraining", "opt_out", "never", "yes"],
    ["breachNotice", clock(48, "supplier_awareness"), clock(24), clock(72)],
  ];

  it.each(cases)("%s %j > %j > %j: either change settles it", (promise, root, middle, last) => {
    const { result, repair } = chain(promise, root, middle, last);
    expect(result.verdict).toBe("broken");
    expect(chain(promise, root, middle, repair!.supplierValue).result.verdict).toBe("kept");
    expect(chain(promise, repair!.rootValue, middle, last).result.verdict).toBe("kept");
    expect(repair!.askSupplier).toContain("the request goes through middle");
  });

  it("writes a question a person could send", () => {
    expect(chain("aiTraining", "never", "never", "yes").repair!.question).toBe(
      "You promise this on AI training: no training on customer data. last, in your supply chain, publishes this: training on customer data. How do you keep your promise for our data?");
  });

  it("asks for exactly the hours that are left on the path", () => {
    const { repair } = chain("breachNotice", clock(48, "supplier_awareness"), clock(24), clock(72));
    expect(repair!.askSupplier).toContain("within 24 hours instead of 72");
    expect(repair!.changePromise).toContain("96 hours, from when its supplier finds out");
  });

  it("says when one supplier cannot save enough time alone", () => {
    const { repair } = chain("breachNotice", clock(10, "supplier_awareness"), clock(24), clock(5));
    expect(repair!.supplierValue).toBeNull();
    expect(repair!.askSupplier).toContain("save 19 hours together");
  });
});

describe("other verdicts", () => {
  it("asks whoever is silent for a not_stated result, and suggests no value", () => {
    const supplierSilent = chain("retention", 30, 10, undefined).repair!;
    expect(supplierSilent).toMatchObject({ supplierValue: null, rootValue: null, changePromise: null });
    expect(supplierSilent.askSupplier).toBe("Ask last to publish its retention terms.");
    expect(chain("retention", undefined, 10, 90).repair!.askSupplier).toBe("Ask root to publish its retention terms.");
  });

  it("explains missing facts when both values are stated", () => {
    expect(chain("breachNotice", clock(48), clock(24), clock(72, "not_stated")).repair!.askSupplier).toContain("does not say when its clock starts");
  });

  it("suggests nothing for a kept promise", () => {
    expect(chain("retention", 30, 10, 10).repair).toBeNull();
  });
});

it("lists each link of the chain once, and whether the customer's data uses it", () => {
  const root = company("root", "retention", 30, "a");
  root.suppliers.push({ ...root.suppliers[0]!, plans: ["enterprise"] }, { ...root.suppliers[0]!, site: "https://b.example", plans: ["enterprise"] });
  const { links, rootName } = checkChain({ root: root.site, customer, files: [root, company("a", "retention", 1, "b"), company("b", "retention", 1, "a")] });
  expect(rootName).toBe("root");
  const [r, a, b] = ["root", "a", "b"].map((name) => `https://${name}.example`);
  expect(links).toHaveLength(4);
  expect(links).toEqual(expect.arrayContaining([
    { from: r, to: a, inScope: true },
    { from: a, to: b, inScope: true },
    { from: r, to: b, inScope: false },
    { from: b, to: a, inScope: false },
  ]));
});
