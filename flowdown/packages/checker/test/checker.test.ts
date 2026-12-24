import type { BreachNotice, PromiseName, PromisesFile, Supplier } from "@flowdown/schema";
import { describe, expect, it } from "vitest";
import { checkChain, type CheckInput, type Report } from "../src/index.ts";

type Values = Partial<Record<PromiseName, unknown>>;

const url = (name: string) => `https://${name}.example`;

/** A company called "a" lives at https://a.example. Promises left out are not_stated. */
function company(name: string, values: Values = {}, suppliers: Array<string | Partial<Supplier>> = []): PromisesFile {
  const promise = (key: PromiseName) => values[key] === undefined || values[key] === "not_stated"
    ? { value: "not_stated" }
    : { value: values[key], sourceUrl: `${url(name)}/${key}`, sourceQuote: `${name} on ${key}` };
  return {
    schemaVersion: "0.1",
    company: name,
    site: url(name),
    lastUpdated: "2026-12-24",
    promises: {
      dataLocation: promise("dataLocation"),
      retention: promise("retention"),
      aiTraining: promise("aiTraining"),
      breachNotice: promise("breachNotice"),
    } as PromisesFile["promises"],
    suppliers: suppliers.map((supplier) => ({
      purpose: "Testing",
      dataTypes: ["email"],
      plans: ["standard"],
      ...(typeof supplier === "string" ? { site: url(supplier) } : supplier),
    }) as Supplier),
  };
}

const customer = { plan: "standard", dataTypes: ["email"] };

function check(files: unknown[], overrides: Partial<CheckInput> = {}): Report {
  return checkChain({ root: url("root"), files, customer, ...overrides });
}

function find(report: Report, supplier: string, promise: PromiseName) {
  const found = report.results.filter((result) => result.supplier.site === url(supplier) && result.promise === promise);
  expect(found, `results for ${supplier} ${promise}`).toHaveLength(1);
  return found[0]!;
}

/** Check one promise between the root and one direct supplier. */
function direct(promise: PromiseName, rootValue: unknown, supplierValue: unknown) {
  return find(check([
    company("root", { [promise]: rootValue }, ["a"]),
    company("a", { [promise]: supplierValue }),
  ]), "a", promise);
}

const own = (hours: number): BreachNotice => ({ hours, clockStart: "own_awareness" });
const fromSupplier = (hours: number): BreachNotice => ({ hours, clockStart: "supplier_awareness" });
const noClock = (hours: number): BreachNotice => ({ hours, clockStart: "not_stated" });

describe("data location", () => {
  it.each<[string[], string[], string]>([
    [["EU"], ["EU"], "kept"],
    [["EU", "US"], ["US"], "kept"],
    [["EU"], ["US"], "broken"],
    [["EU"], ["EU", "US"], "broken"],
    [["EU"], ["DE"], "kept"],
    [["DE"], ["EU"], "broken"],
    [["EEA"], ["EU", "NO"], "kept"],
    [["EU"], ["NO"], "broken"],
    [["GB"], ["UK"], "kept"],
  ])("promised %j, supplier uses %j: %s", (promised, used, verdict) => {
    expect(direct("dataLocation", promised, used).verdict).toBe(verdict);
  });

  it("names only the regions that were not promised", () => {
    expect(direct("dataLocation", ["EU"], ["DE", "US"]).reason).toBe("a uses US. root promises only EU.");
  });
});

describe("retention", () => {
  it.each([
    [30, 90, "broken"],
    [30, 31, "broken"],
    [30, 30, "kept"],
    [30, 7, "kept"],
    [0, 1, "broken"],
    [0, 0, "kept"],
  ])("promised %i days, supplier keeps %i: %s", (promised, kept, verdict) => {
    expect(direct("retention", promised, kept).verdict).toBe(verdict);
  });
});

describe("AI training", () => {
  it.each([
    ["never", "never", "kept"],
    ["never", "opt_in", "kept"],
    ["never", "opt_out", "broken"],
    ["never", "yes", "broken"],
    ["opt_in", "never", "kept"],
    ["opt_in", "opt_in", "kept"],
    ["opt_in", "opt_out", "broken"],
    ["opt_in", "yes", "broken"],
    ["opt_out", "never", "kept"],
    ["opt_out", "opt_in", "kept"],
    ["opt_out", "opt_out", "kept"],
    ["opt_out", "yes", "broken"],
    ["yes", "yes", "kept"],
  ])("root says %s, supplier says %s: %s", (promised, practice, verdict) => {
    expect(direct("aiTraining", promised, practice).verdict).toBe(verdict);
  });

  it("adds a note only for never and opt_in", () => {
    expect(direct("aiTraining", "never", "opt_in").notes).toHaveLength(1);
    expect(direct("aiTraining", "never", "never").notes).toEqual([]);
    expect(direct("aiTraining", "opt_in", "opt_in").notes).toEqual([]);
  });
});

describe("breach notice", () => {
  it("48h vs 72h on the company's own clock is kept, with a 120 hour total", () => {
    const result = direct("breachNotice", own(48), own(72));
    expect(result.verdict).toBe("kept");
    expect(result.breachDelay).toEqual({ supplierHours: 72, worstCaseTotalHours: 120 });
    expect(result.reason).toContain("up to 120 hours");
  });

  it("48h vs 72h on the supplier's clock is broken", () => {
    const result = direct("breachNotice", fromSupplier(48), own(72));
    expect(result.verdict).toBe("broken");
    expect(result.breachDelay).toEqual({ supplierHours: 72, worstCaseTotalHours: null });
  });

  it("on the supplier's clock, exactly the promised hours is kept", () => {
    expect(direct("breachNotice", fromSupplier(72), own(72)).verdict).toBe("kept");
  });

  it.each([own, fromSupplier])("adds up the delays along the path", (clock) => {
    const report = check([
      company("root", { breachNotice: clock(48) }, ["a"]),
      company("a", { breachNotice: own(24) }, ["b"]),
      company("b", { breachNotice: own(30) }),
    ]);
    // Alone, a (24) and b (30) both fit in 48. Together (54) they do not.
    expect(find(report, "a", "breachNotice").verdict).toBe("kept");
    const deep = find(report, "b", "breachNotice");
    expect(deep.breachDelay?.supplierHours).toBe(54);
    expect(deep.verdict).toBe(clock === own ? "kept" : "broken");
    expect(deep.breachDelay?.worstCaseTotalHours).toBe(clock === own ? 102 : null);
  });

  it("an unknown clock is not_stated, on either side", () => {
    expect(direct("breachNotice", noClock(48), own(72)).verdict).toBe("not_stated");
    expect(direct("breachNotice", own(48), noClock(72)).verdict).toBe("not_stated");
    expect(direct("breachNotice", fromSupplier(48), noClock(72)).verdict).toBe("not_stated");
  });

  it("a gap in the middle of the path is not_stated, even when the known part is too slow", () => {
    const result = find(check([
      company("root", { breachNotice: fromSupplier(48) }, ["a"]),
      company("a", {}, ["b"]),
      company("b", { breachNotice: own(72) }),
    ]), "b", "breachNotice");
    expect(result.verdict).toBe("not_stated");
    expect(result.reason).toContain("a does not state its breach notice time");
  });

  it("says when hours may overlap", () => {
    const result = find(check([
      company("root", { breachNotice: own(48) }, ["a"]),
      company("a", { breachNotice: fromSupplier(24) }, ["b"]),
      company("b", { breachNotice: own(12) }),
    ]), "b", "breachNotice");
    expect(result.notes.join()).toContain("may be lower");
  });
});

describe("missing data is never broken", () => {
  const worst: Record<PromiseName, unknown> = {
    dataLocation: ["US"], retention: 9999, aiTraining: "yes", breachNotice: own(9999),
  };
  const strict: Record<PromiseName, unknown> = {
    dataLocation: ["EU"], retention: 0, aiTraining: "never", breachNotice: fromSupplier(1),
  };

  it.each(["dataLocation", "retention", "aiTraining", "breachNotice"] as const)("%s", (promise) => {
    expect(direct(promise, strict[promise], worst[promise]).verdict).toBe("broken");
    expect(direct(promise, "not_stated", worst[promise]).verdict).toBe("not_stated");
    expect(direct(promise, strict[promise], "not_stated").verdict).toBe("not_stated");
  });

  it("a missing supplier file gives not_stated for all four promises and a warning", () => {
    const report = check([company("root", strict, ["a"])]);
    expect(report.results.map((result) => result.verdict)).toEqual(Array(4).fill("not_stated"));
    expect(report.warnings.map((warning) => warning.code)).toEqual(["file_missing"]);
  });
});

describe("scope", () => {
  const bad: Values = { aiTraining: "yes", retention: 90 };
  const promises: Values = { aiTraining: "never", retention: 30 };

  it("another plan is out_of_scope for all four promises", () => {
    const report = check([company("root", promises, [{ site: url("a"), plans: ["enterprise"] }]), company("a", bad)]);
    expect(report.results.map((result) => result.verdict)).toEqual(Array(4).fill("out_of_scope"));
    expect(report.results[0]!.reason).toContain("enterprise");
  });

  it("other data types are out_of_scope", () => {
    const report = check([company("root", promises, [{ site: url("a"), dataTypes: ["salary"] }]), company("a", bad)]);
    expect(find(report, "a", "aiTraining").verdict).toBe("out_of_scope");
  });

  it("one shared data type is enough, whatever its case", () => {
    const report = check([company("root", promises, [{ site: url("a"), dataTypes: ["salary", "Email "], plans: ["Standard"] }]), company("a", bad)]);
    expect(find(report, "a", "aiTraining").verdict).toBe("broken");
  });

  describe("plans further down the chain", () => {
    const chain = (supplierPlan: string | undefined, plans: string[]) => find(check([
      company("root", promises, [{ site: url("a"), ...(supplierPlan && { supplierPlan }) }]),
      company("a", promises, [{ site: url("b"), plans }]),
      company("b", bad),
    ]), "b", "aiTraining");

    it("uses the plan the company in between buys, not the customer's plan name", () => {
      expect(chain("business", ["business"]).verdict).toBe("broken");
      const other = chain("business", ["standard"]);
      expect(other.verdict).toBe("out_of_scope");
      expect(other.reason).toContain("The plan root buys is business");
    });

    it("counts a match with the customer's plan name when no plan is stated", () => {
      expect(chain(undefined, ["standard"]).verdict).toBe("broken");
    });

    it("says not_stated, not out_of_scope, when no plan is stated and the names differ", () => {
      const result = chain(undefined, ["business"]);
      expect(result.verdict).toBe("not_stated");
      expect(result.reason).toContain("root does not state which plan it buys from a");
    });

    it("keeps an unclear path unclear further down", () => {
      const report = check([
        company("root", promises, ["a"]),
        company("a", promises, [{ site: url("b"), plans: ["business"], supplierPlan: "x" }]),
        company("b", promises, [{ site: url("c"), plans: ["x"] }]),
        company("c", bad),
      ]);
      expect(find(report, "c", "aiTraining").verdict).toBe("not_stated");
    });
  });

  it("covers a supplier with no file too", () => {
    const report = check([company("root", promises, [{ site: url("a"), plans: ["enterprise"] }])]);
    expect(find(report, "a", "aiTraining").verdict).toBe("out_of_scope");
  });

  it("everything behind an out_of_scope supplier is out_of_scope", () => {
    const report = check([
      company("root", promises, [{ site: url("a"), plans: ["enterprise"] }]),
      company("a", bad, ["b"]),
      company("b", bad),
    ]);
    expect(find(report, "b", "aiTraining").verdict).toBe("out_of_scope");
  });

  it("data that never reached the supplier in between is out_of_scope further down", () => {
    const report = check([
      company("root", promises, [{ site: url("a"), dataTypes: ["email"] }]),
      company("a", promises, [{ site: url("b"), dataTypes: ["salary"] }]),
      company("b", bad),
    ], { customer: { plan: "standard", dataTypes: ["email", "salary"] } });
    expect(find(report, "a", "aiTraining").verdict).toBe("kept");
    expect(find(report, "b", "aiTraining").verdict).toBe("out_of_scope");
  });

  it("refuses a customer with no plan or no data types", () => {
    expect(() => check([], { customer: { plan: " ", dataTypes: ["email"] } })).toThrow(TypeError);
    expect(() => check([], { customer: { plan: "standard", dataTypes: [] } })).toThrow(TypeError);
  });
});

describe("chains", () => {
  it("finds a conflict at a supplier's supplier, with both values, both sources and the path", () => {
    const report = check([
      company("root", { aiTraining: "never" }, ["a"]),
      company("a", { aiTraining: "never" }, ["b"]),
      company("b", { aiTraining: "yes" }),
    ]);
    expect(find(report, "a", "aiTraining").verdict).toBe("kept");
    expect(find(report, "b", "aiTraining")).toEqual({
      promise: "aiTraining",
      supplier: { site: url("b"), name: "b" },
      verdict: "broken",
      reason: "b trains AI on customer data. root says it never trains AI on customer data.",
      notes: [],
      rootValue: "never",
      supplierValue: "yes",
      rootSource: { url: "https://root.example/aiTraining", quote: "root on aiTraining" },
      supplierSource: { url: "https://b.example/aiTraining", quote: "b on aiTraining" },
      path: [url("root"), url("a"), url("b")],
      breachDelay: null,
    });
  });

  it("handles loops, a loop back to the root and a company that lists itself", () => {
    const report = check([
      company("root", { aiTraining: "never" }, ["a", "root"]),
      company("a", { aiTraining: "never" }, ["b"]),
      company("b", { aiTraining: "yes" }, ["a", "root"]),
    ]);
    expect(report.results).toHaveLength(8);
    expect(find(report, "b", "aiTraining").verdict).toBe("broken");
    const loops = report.warnings.filter((warning) => warning.code === "loop").map((warning) => warning.message);
    expect(loops).toHaveLength(3);
  });

  it("gives one result per promise when a supplier is listed twice or reached two ways, and keeps the most serious", () => {
    const report = check([
      company("root", { aiTraining: "never", breachNotice: own(48) }, [
        { site: url("shared"), plans: ["enterprise"] },
        "shared",
        { site: "https://SHARED.example/" },
        "a",
      ]),
      company("a", { breachNotice: own(24) }, ["shared"]),
      company("shared", { aiTraining: "yes", breachNotice: own(72) }),
    ]);
    expect(report.results).toHaveLength(8);
    expect(find(report, "shared", "aiTraining").verdict).toBe("broken");
    // The slowest path gives the worst case: 48 + 24 + 72.
    const breach = find(report, "shared", "breachNotice");
    expect(breach.breachDelay?.worstCaseTotalHours).toBe(144);
    expect(breach.path).toEqual([url("root"), url("a"), url("shared")]);
    expect(breach.notes.join()).toContain("3 ways");
  });

  it("reports a missing root file instead of crashing", () => {
    const report = check([company("a")]);
    expect(report.results).toEqual([]);
    expect(report.warnings.map((warning) => warning.code)).toEqual(["root_missing"]);
  });

  it("skips invalid files and treats them as missing", () => {
    const report = check([company("root", { aiTraining: "never" }, ["a"]), { ...company("a"), promises: {} }, null]);
    expect(find(report, "a", "aiTraining").verdict).toBe("not_stated");
    expect(report.warnings.map((warning) => warning.code)).toEqual(["file_invalid", "file_invalid", "file_missing"]);
  });

  it("uses the newest of two files for one company, in either order", () => {
    const old = { ...company("a", { aiTraining: "yes" }), lastUpdated: "2025-01-01" };
    const files = [company("root", { aiTraining: "never" }, ["a"]), old, company("a", { aiTraining: "never" })];
    for (const order of [files, [...files].reverse()]) {
      const report = check(order);
      expect(find(report, "a", "aiTraining").verdict).toBe("kept");
      expect(report.warnings.map((warning) => warning.code)).toEqual(["file_duplicate"]);
    }
  });

  it("stops on a chain with too many paths, and then never says kept", () => {
    // Each layer has two companies that both use both companies of the next, so paths double.
    const layers = 20;
    const files = [company("root", { aiTraining: "never" }, ["x0", "y0"])];
    for (let layer = 0; layer < layers; layer += 1) {
      const next = layer + 1 < layers ? [`x${layer + 1}`, `y${layer + 1}`] : [];
      files.push(company(`x${layer}`, { aiTraining: "never" }, next), company(`y${layer}`, { aiTraining: layer === 0 ? "yes" : "never" }, next));
    }
    const report = check(files);
    expect(report.results).toHaveLength(layers * 2 * 4);
    expect(report.warnings.map((warning) => warning.code)).toEqual(["too_many_paths"]);
    expect(find(report, "y0", "aiTraining").verdict).toBe("broken");
    expect(report.results.filter((result) => result.verdict === "kept")).toEqual([]);
  });

  it("gives the same report every time and leaves its input alone", () => {
    const files = [company("root", { aiTraining: "never" }, ["a"]), company("a", { aiTraining: "yes" })];
    const before = structuredClone(files);
    expect(check(files)).toEqual(check(files));
    expect(files).toEqual(before);
  });
});
