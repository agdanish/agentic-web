import type { Result, Verdict } from "@flowdown/checker";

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
