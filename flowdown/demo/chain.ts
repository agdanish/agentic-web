import { readFileSync } from "node:fs";
import { checkChain, type CheckInput, type Report } from "@flowdown/checker";

const load = (name: string): unknown =>
  JSON.parse(readFileSync(new URL(`./companies/${name}.json`, import.meta.url), "utf8"));

/** The four fictional companies, and a customer on the HR company's standard plan. */
export const demoInput: CheckInput = {
  root: "https://hr.example",
  files: ["hr", "email", "backup", "hosting"].map(load),
  customer: { plan: "standard", dataTypes: ["name", "email", "salary"] },
};

export const checkDemo = (): Report => checkChain(demoInput);
