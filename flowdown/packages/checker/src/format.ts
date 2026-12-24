import type { PromiseName } from "@flowdown/schema";
import type { Result } from "./types.ts";

export const PROMISE_LABELS: Record<PromiseName, string> = {
  dataLocation: "Data location",
  retention: "Retention",
  aiTraining: "AI training",
  breachNotice: "Breach notice",
};

/** A promise's value as short text, such as "30 days". */
export function formatValue(value: Result["rootValue"]): string {
  if (Array.isArray(value)) return value.join(", ");
  if (typeof value === "number") return `${value} days`;
  if (typeof value === "object") return `${value.hours}h, ${value.clockStart}`;
  return value;
}
