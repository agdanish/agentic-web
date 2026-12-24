import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { validatePromises } from "../src/index.ts";

/** The example from the project README. */
function example(): any {
  return {
    schemaVersion: "0.1",
    company: "Example HR (fictional)",
    site: "https://hr.example",
    lastUpdated: "2026-12-24",
    promises: {
      aiTraining: {
        value: "never",
        sourceUrl: "https://hr.example/privacy",
        sourceQuote: "We never use customer data to train AI.",
      },
      breachNotice: {
        value: { hours: 48, clockStart: "own_awareness" },
        sourceUrl: "https://hr.example/security",
        sourceQuote: "We notify you within 48 hours of becoming aware.",
      },
      dataLocation: { value: "not_stated" },
      retention: { value: "not_stated" },
    },
    suppliers: [
      { site: "https://email.example", purpose: "Sending email", dataTypes: ["name", "email"], plans: ["standard"] },
    ],
  };
}

const source = { sourceUrl: "https://hr.example/privacy", sourceQuote: "Quote." };

describe("promises.json format", () => {
  it("accepts the README example", () => {
    expect(validatePromises(example())).toMatchObject({ ok: true });
  });

  it.each<[string, unknown]>([
    ["dataLocation", ["EU", "US"]],
    ["dataLocation", ["EEA"]],
    ["retention", 0],
    ["retention", 30],
    ["aiTraining", "never"],
    ["aiTraining", "opt_in"],
    ["aiTraining", "opt_out"],
    ["aiTraining", "yes"],
    ["breachNotice", { hours: 72, clockStart: "own_awareness" }],
    ["breachNotice", { hours: 72, clockStart: "supplier_awareness" }],
    ["breachNotice", { hours: 72, clockStart: "not_stated" }],
  ])("accepts %s = %j with a source", (name, value) => {
    const file = example();
    file.promises[name] = { value, ...source };
    expect(validatePromises(file)).toMatchObject({ ok: true });
  });

  it.each<[string, unknown]>([
    ["dataLocation", []],
    ["dataLocation", ["Europe"]],
    ["dataLocation", ["EU", "EU"]],
    ["dataLocation", "EU"],
    ["retention", -1],
    ["retention", 1.5],
    ["retention", "30 days"],
    ["aiTraining", "maybe"],
    ["aiTraining", null],
    ["breachNotice", 48],
    ["breachNotice", { hours: 48 }],
    ["breachNotice", { hours: -1, clockStart: "own_awareness" }],
    ["breachNotice", { hours: 48, clockStart: "later" }],
  ])("rejects %s = %j", (name, value) => {
    const file = example();
    file.promises[name] = { value, ...source };
    expect(validatePromises(file)).toMatchObject({ ok: false });
  });

  it.each(["sourceUrl", "sourceQuote"])("needs %s for a stated value, and says where it is missing", (key) => {
    const file = example();
    delete file.promises.aiTraining[key];
    const result = validatePromises(file);
    expect(result).toEqual({
      ok: false,
      errors: [`/promises/aiTraining must have required property '${key}'`],
    });
  });

  it.each(["schemaVersion", "company", "site", "lastUpdated", "promises", "suppliers"])("needs %s", (key) => {
    const file = example();
    delete file[key];
    expect(validatePromises(file)).toMatchObject({ ok: false });
  });

  it.each(["dataLocation", "retention", "aiTraining", "breachNotice"])("needs the %s promise", (key) => {
    const file = example();
    delete file.promises[key];
    expect(validatePromises(file)).toMatchObject({ ok: false });
  });

  it.each(["site", "purpose", "dataTypes", "plans"])("needs %s for each supplier", (key) => {
    const file = example();
    delete file.suppliers[0][key];
    expect(validatePromises(file)).toMatchObject({ ok: false });
  });

  it("takes an optional supplierPlan, but not an empty one", () => {
    const file = example();
    file.suppliers[0].supplierPlan = "business";
    expect(validatePromises(file)).toMatchObject({ ok: true });
    file.suppliers[0].supplierPlan = " ";
    expect(validatePromises(file)).toMatchObject({ ok: false });
  });

  it.each<[string, unknown]>([
    ["site", "http://hr.example"],
    ["site", "hr.example"],
    ["lastUpdated", "2026-02-31"],
    ["schemaVersion", "9.9"],
    ["company", "  "],
    ["extra", true],
  ])("rejects %s = %j", (key, value) => {
    expect(validatePromises({ ...example(), [key]: value })).toMatchObject({ ok: false });
  });

  it.each([null, undefined, 1, "text", []])("rejects %j without throwing", (data) => {
    expect(validatePromises(data)).toMatchObject({ ok: false });
  });
});

it("src/validator.js is made from the current schema (npm run build:validator)", async () => {
  // @ts-expect-error A build script in plain JavaScript.
  const { buildValidator } = await import("../../../tools/build-validator.mjs");
  expect(readFileSync(new URL("../src/validator.js", import.meta.url), "utf8") === buildValidator()).toBe(true);
});
