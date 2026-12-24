import type { Result, Verdict } from "@flowdown/checker";
import type { AiTraining, BreachNotice, PromiseName } from "@flowdown/schema";

export const VERDICT_LABELS: Record<Verdict, string> = {
  broken: "Broken",
  not_stated: "Not stated",
  kept: "Kept",
  out_of_scope: "Out of scope",
};

const WORDS: Record<string, string> = {
  not_stated: "Not stated",
  never: "Never",
  opt_in: "Only after opt-in",
  opt_out: "Unless you opt out",
  yes: "Yes",
};

const regions = new Intl.DisplayNames("en", { type: "region" });

function regionName(code: string): string {
  try {
    return regions.of(code) ?? code;
  } catch {
    // Not a code the browser knows, such as part of a country.
    return code;
  }
}

/** A promise's value in as few plain words as possible. */
export function plainValue(value: Result["rootValue"]): string {
  if (typeof value === "number") return value === 1 ? "1 day" : `${value} days`;
  if (typeof value === "string") return WORDS[value] ?? value;
  if (Array.isArray(value)) return value.map(regionName).join(", ");
  return value.hours === 1 ? "1 hour" : `${value.hours} hours`;
}

/** A promise as a company could write it on its privacy page. */
export function sentenceFor(promise: PromiseName, value: Result["rootValue"]): string {
  if (value === "not_stated") return "";
  switch (promise) {
    case "dataLocation": return `We store and process customer data only in: ${plainValue(value)}.`;
    case "retention": return `We delete customer data within ${plainValue(value)} after your contract ends.`;
    case "aiTraining": return {
      never: "We never use customer data to train AI, and neither do our suppliers.",
      opt_in: "Customer data is used to train AI only if you agree first.",
      opt_out: "Customer data may be used to train AI unless you opt out.",
      yes: "Customer data may be used to train AI, by us or by our suppliers.",
    }[value as AiTraining];
    case "breachNotice": {
      const { hours, clockStart } = value as BreachNotice;
      const start = { own_awareness: " of finding out about it ourselves", supplier_awareness: " of our supplier finding out about it", not_stated: "" }[clockStart];
      return `We notify you of a data breach within ${hours === 1 ? "1 hour" : `${hours} hours`}${start}.`;
    }
  }
}

/** Where the page for making a promises.json leaves a draft for the checking page, in this tab only. */
export const DRAFT_KEY = "flowdown-draft";
