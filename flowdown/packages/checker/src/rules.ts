import type { AiTraining, BreachNotice, PromisesFile } from "@flowdown/schema";
import { regionsNotCovered } from "./regions.ts";
import type { BreachDelay, Verdict } from "./types.ts";

export interface Outcome {
  verdict: Verdict;
  reason: string;
  notes: string[];
  breachDelay: BreachDelay | null;
}

export function outcome(verdict: Verdict, reason: string, notes: string[] = [], breachDelay: BreachDelay | null = null): Outcome {
  return { verdict, reason, notes, breachDelay };
}

/** The names the reasons use. */
export interface Names {
  root: string;
  supplier: string;
}

export function checkDataLocation(promised: string[], used: string[], names: Names): Outcome {
  const extra = regionsNotCovered(promised, used);
  return extra.length > 0
    ? outcome("broken", `${names.supplier} uses ${extra.join(", ")}. ${names.root} promises only ${promised.join(", ")}.`)
    : outcome("kept", `${names.supplier} stays within the promised regions.`);
}

export function checkRetention(promised: number, kept: number, names: Names): Outcome {
  return kept > promised
    ? outcome("broken", `${names.supplier} keeps data for ${kept} days. ${names.root} promises deletion within ${promised}.`)
    : outcome("kept", `${names.supplier} deletes data within ${kept} days, inside the promised ${promised}.`);
}

/** From the most protective to the least. */
const AI_ORDER: AiTraining[] = ["never", "opt_in", "opt_out", "yes"];

const AI_TEXT: Record<AiTraining, string> = {
  never: "never trains AI on customer data",
  opt_in: "trains AI on customer data only after opt-in",
  opt_out: "trains AI on customer data unless someone opts out",
  yes: "trains AI on customer data",
};

export function checkAiTraining(promised: AiTraining, practice: AiTraining, names: Names): Outcome {
  // Opt-in is off until someone agrees, so it fits every promise, "never" included.
  const fits = practice === "opt_in" || AI_ORDER.indexOf(practice) <= AI_ORDER.indexOf(promised);
  const reason = `${names.supplier} ${AI_TEXT[practice]}. ${names.root} says it ${AI_TEXT[promised]}.`;
  if (!fits) return outcome("broken", reason);
  const notes = promised === "never" && practice === "opt_in"
    ? [`This holds only while nobody in the chain opts in at ${names.supplier}. Ask for confirmation.`]
    : [];
  return outcome("kept", reason, notes);
}

/** One supplier on the path. file is null when its promises.json is missing. */
export interface PathStop {
  name: string;
  file: PromisesFile | null;
}

/**
 * Check a breach at the last supplier on the path. The news goes up the path one company
 * at a time, so the suppliers' hours add up.
 */
export function checkBreachNotice(promised: BreachNotice, stops: PathStop[], names: Names): Outcome {
  if (promised.clockStart === "not_stated") {
    return outcome("not_stated", `${names.root} promises notice within ${promised.hours} hours, but does not say when the clock starts.`);
  }

  let supplierHours = 0;
  const unknown: string[] = [];
  const overlapping: string[] = [];
  stops.forEach((stop, index) => {
    const notice = stop.file?.promises.breachNotice.value ?? "not_stated";
    if (notice === "not_stated") {
      unknown.push(`${stop.name} does not state its breach notice time`);
      return;
    }
    if (notice.clockStart === "not_stated") {
      unknown.push(`${stop.name} does not say when its clock starts`);
      return;
    }
    supplierHours += notice.hours;
    if (notice.clockStart === "supplier_awareness" && index < stops.length - 1) overlapping.push(stop.name);
  });
  if (unknown.length > 0) {
    return outcome("not_stated", `The total delay is unknown: ${unknown.join(", and ")}.`);
  }

  const notes = overlapping.map((name) =>
    `${name} counts its hours from when its own supplier finds out, so the real total may be lower than this sum.`);

  if (promised.clockStart === "own_awareness") {
    const total = supplierHours + promised.hours;
    return outcome(
      "kept",
      `${names.root}'s ${promised.hours} hours start when it finds out itself, so supplier delays do not break the promise. The customer may wait up to ${total} hours in total.`,
      notes,
      { supplierHours, worstCaseTotalHours: total },
    );
  }
  const delay = { supplierHours, worstCaseTotalHours: null };
  const facts = `${names.root}'s ${promised.hours} hours start when its supplier finds out, and the suppliers on this path can take ${supplierHours} hours.`;
  return supplierHours > promised.hours
    ? outcome("broken", facts, notes, delay)
    : outcome("kept", facts, notes, delay);
}
