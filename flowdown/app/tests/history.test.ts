import { expect, it } from "vitest";
import { demoInput } from "../../demo/chain.ts";
import { History } from "../src/history.ts";

/** Storage as browsers have it: its keys are own properties. */
function storage(): Storage {
  const made = Object.create({
    getItem(key: string) { return Object.hasOwn(this, key) ? (this as any)[key] : null; },
    setItem(key: string, value: string) { (this as any)[key] = value; },
    removeItem(key: string) { delete (this as any)[key]; },
  });
  return made;
}
const { root, files } = demoInput;
const softer = structuredClone(files) as any[];
softer[2].promises.aiTraining.value = "never";
const day = (date: number) => new Date(Date.UTC(2026, 11, date));

it("says what changed since the last check, and only then", () => {
  const history = new History(storage());
  expect(history.record(root, softer, day(1))).toBeNull();
  expect(history.record(root, files, day(2))).toMatchObject({ since: day(1), changes: { newlyBroken: [{ promise: "aiTraining" }] } });
  expect(history.record(root, files, day(3))).toEqual({ since: day(2), changes: null });
});

it("remembers a file that could not be read for the check after that", () => {
  const history = new History(storage());
  history.record(root, softer, day(1));
  expect(history.record(root, files.filter((_, index) => index !== 2), day(2))!.changes).toBeNull();
  expect(history.record(root, files, day(3))!.changes!.values).toHaveLength(1);
});

it("forgets on request, and works with broken, full or blocked storage", () => {
  const kept = storage();
  kept.setItem("other", "stays");
  const history = new History(kept);
  history.record(root, files, day(1));
  expect(history.isEmpty).toBe(false);
  history.forget();
  expect(history.isEmpty).toBe(true);
  expect(kept.getItem("other")).toBe("stays");

  kept.setItem(`flowdown-check:${root}`, "{broken");
  expect(history.record(root, files, day(2))).toBeNull();
  const full = storage();
  full.setItem = () => { throw new Error("full"); };
  expect(new History(full).record(root, files, day(2))).toBeNull();
  expect(new History(undefined).record(root, files, day(2))).toBeNull();
});
