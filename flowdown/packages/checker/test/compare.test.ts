import type { PromisesFile } from "@flowdown/schema";
import { expect, it } from "vitest";
import { demoInput } from "../../../demo/chain.ts";
import { compareChains } from "../src/index.ts";

const now = demoInput.files as PromisesFile[];
const root = demoInput.root;
/** The demo files with one company's file changed. */
const edit = (site: string, change: (file: PromisesFile) => void) => now.map((file) => {
  if (file.site !== `https://${site}.example`) return file;
  const copy = structuredClone(file);
  change(copy);
  return copy;
});
const never = { value: "never", sourceUrl: "https://backup.example", sourceQuote: "Never." } as const;

it("says which supplier changed, and which promise that broke", () => {
  const before = edit("backup", (file) => { file.promises.aiTraining = never; });
  const conflict = { promise: "aiTraining", site: "https://backup.example", supplier: "Cellarstone Backup (fictional)" };
  expect(compareChains(root, before, now)).toEqual({
    values: [{ site: "https://backup.example", company: "Cellarstone Backup (fictional)", promise: "aiTraining", before: "never", after: "yes" }],
    added: [], removed: [], newlyBroken: [conflict], settled: [],
  });
  expect(compareChains(root, now, before)).toMatchObject({ newlyBroken: [], settled: [conflict] });
});

it("ignores new wording, dates and the order of regions", () => {
  const before = edit("backup", (file) => {
    file.lastUpdated = "2020-01-01";
    file.promises.dataLocation = { value: ["IE", "DE"], sourceUrl: "https://backup.example", sourceQuote: "Elsewhere." };
  });
  expect(compareChains(root, before, now)).toBeNull();
  expect(compareChains(root, now, now)).toBeNull();
});

it("reports a new supplier, and one that is gone with its conflicts", () => {
  const without = edit("email", (file) => { file.suppliers = []; }).filter((file) => file.site !== "https://backup.example");
  const added = compareChains(root, without, now)!;
  expect(added.added).toEqual([{ site: "https://backup.example", usedBy: "Larkpost Email (fictional)" }]);
  expect(added.newlyBroken).toHaveLength(2);
  const removed = compareChains(root, now, without)!;
  expect(removed.removed).toEqual(added.added);
  expect(removed.settled).toHaveLength(2);
});

it("never calls a conflict settled or new because a file could not be read", () => {
  const unread = now.filter((file) => file.site !== "https://backup.example");
  expect(compareChains(root, now, unread)).toBeNull();
  expect(compareChains(root, unread, now)).toBeNull();
  expect(compareChains(root, unread.slice(1), now)).toBeNull();
});
