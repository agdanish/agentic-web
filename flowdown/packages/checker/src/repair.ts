import type { AiTraining, BreachNotice, PromiseName, PromiseValues } from "@flowdown/schema";
import { formatValue, PROMISE_LABELS } from "./format.ts";
import { regionsNotCovered } from "./regions.ts";
import type { Report, Result } from "./types.ts";

export interface Repair {
  /** What the supplier would have to change. */
  askSupplier: string;
  /** The supplier value that settles a broken promise, or null when the supplier cannot settle it alone or facts are missing. */
  supplierValue: PromiseValues[PromiseName] | null;
  /** The other way out: what the root company would have to promise instead. Null when facts are missing. */
  changePromise: string | null;
  rootValue: PromiseValues[PromiseName] | null;
  /** A question the customer can send to the root company as it is. */
  question: string;
}

/**
 * Suggest how to settle a broken or not_stated result. Returns null for the other verdicts.
 *
 * Like the checker, this is pure code. Each suggested value settles this result alone, so
 * another supplier can still break the same promise.
 */
export function suggestRepair(report: Report, result: Result): Repair | null {
  const label = PROMISE_LABELS[result.promise].replace(/^[A-Z](?=[a-z])/, (letter) => letter.toLowerCase());
  const root = report.rootName;
  const supplier = result.supplier.name;

  if (result.verdict === "not_stated") {
    const silent = result.rootValue === "not_stated" ? root : supplier;
    return {
      askSupplier: result.rootValue !== "not_stated" && result.supplierValue !== "not_stated"
        ? `Get the missing facts. ${result.reason}`
        : `Ask ${silent} to publish its ${label} terms.`,
      supplierValue: null,
      changePromise: null,
      rootValue: null,
      question: `We could not confirm your ${label} promise for the data ${supplier} handles. ${result.reason} Can you tell us, with a link to the published terms?`,
    };
  }
  if (result.verdict !== "broken") return null;

  const { ask, supplierValue, rootValue } = settle(result);
  const buyer = result.path.at(-2);
  const buyerName = report.results.find((other) => other.supplier.site === buyer)?.supplier.name;
  return {
    askSupplier: `${ask}${buyerName ? ` ${buyerName} buys from ${supplier}, so the request goes through ${buyerName}.` : ""}`,
    supplierValue,
    changePromise: `Or ${root} changes its ${label} promise to: ${inWords(rootValue)}.`,
    rootValue,
    question: `You promise this on ${label}: ${inWords(result.rootValue)}. ${supplier}, in your supply chain, publishes this: ${inWords(result.supplierValue)}. How do you keep your promise for our data?`,
  };
}

const IN_WORDS: Record<string, string> = {
  never: "no training on customer data",
  opt_in: "training only after opt-in",
  opt_out: "training unless someone opts out",
  yes: "training on customer data",
  own_awareness: "from when the company itself finds out",
  supplier_awareness: "from when its supplier finds out",
};

/** A value as a person would write it in an email. */
function inWords(value: Result["rootValue"]): string {
  if (typeof value === "string") return IN_WORDS[value] ?? value;
  if (typeof value === "object" && !Array.isArray(value)) return `${value.hours} hours, ${IN_WORDS[value.clockStart] ?? value.clockStart}`;
  return formatValue(value);
}

function settle(result: Result): { ask: string; supplierValue: PromiseValues[PromiseName] | null; rootValue: PromiseValues[PromiseName] } {
  const supplier = result.supplier.name;
  // A broken result always has both values, so these casts only pick the promise's type.
  switch (result.promise) {
    case "dataLocation": {
      const promised = result.rootValue as string[];
      const extra = regionsNotCovered(promised, result.supplierValue as string[]);
      return {
        ask: `Ask ${supplier} to keep this data only in ${promised.join(", ")}.`,
        supplierValue: promised,
        rootValue: [...promised, ...extra],
      };
    }
    case "retention":
      return {
        ask: `Ask ${supplier} to delete this data within ${result.rootValue as number} days.`,
        supplierValue: result.rootValue as number,
        rootValue: result.supplierValue as number,
      };
    case "aiTraining": {
      const practice = result.supplierValue as AiTraining;
      return {
        ask: practice === "opt_out"
          ? `Opt out of AI training at ${supplier} and get it in writing, or ask it to train only after opt-in.`
          : `Ask ${supplier} to exclude this data from AI training, in writing.`,
        supplierValue: "never",
        rootValue: practice,
      };
    }
    case "breachNotice": {
      const promised = result.rootValue as BreachNotice;
      const notice = result.supplierValue as BreachNotice;
      const total = result.breachDelay!.supplierHours;
      const over = total - promised.hours;
      const needed = notice.hours - over;
      return {
        ask: needed >= 0
          ? `Ask ${supplier} to give notice within ${needed} hours instead of ${notice.hours}.`
          : `The suppliers on this path have to save ${over} hours together. ${supplier} cannot do it alone.`,
        supplierValue: needed >= 0 ? { ...notice, hours: needed } : null,
        rootValue: { ...promised, hours: total },
      };
    }
  }
}
