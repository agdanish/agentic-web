import type { Report } from "@flowdown/checker";
import { expect, it } from "vitest";
import { checkDemo } from "../../demo/chain.ts";
import { layOut } from "../src/layout.ts";

it("puts each company one column after the one that uses it, with its most serious verdict", () => {
  const { boxes } = layOut(checkDemo());
  const [hr, email, backup, hosting] = ["hr", "email", "backup", "hosting"].map((name) => boxes.get(`https://${name}.example`)!);
  expect(boxes.size).toBe(4);
  expect(hr!.x).toBeLessThan(email!.x);
  expect(email!.x).toBe(hosting!.x);
  expect(email!.y).not.toBe(hosting!.y);
  expect(email!.x).toBeLessThan(backup!.x);
  expect([hr, email, backup, hosting].map((box) => box!.status)).toEqual(["makes the promises", "1 not stated", "2 broken", "4 out of scope"]);
});

it("places every company once in a loop", () => {
  const link = (from: string, to: string) => ({ from, to, inScope: true });
  const report: Report = { root: "r", rootName: "r", results: [], warnings: [], links: [link("r", "a"), link("a", "b"), link("b", "a"), link("r", "b")] };
  expect([...layOut(report).boxes.keys()]).toEqual(["r", "a", "b"]);
});
