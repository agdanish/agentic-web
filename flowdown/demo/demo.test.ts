import { validatePromises } from "@flowdown/schema";
import { expect, it } from "vitest";
import { checkDemo, demoInput } from "./chain.ts";
import { renderReport } from "./table.ts";

it("uses four valid files, each labelled as fictional", () => {
  expect(demoInput.files).toHaveLength(4);
  for (const data of demoInput.files) {
    const result = validatePromises(data);
    expect(result).toMatchObject({ ok: true });
    expect(result.ok && result.file.company).toContain("(fictional)");
  }
});

it("shows the planned conflicts and nothing else", () => {
  const report = checkDemo();
  const verdicts = Object.fromEntries(report.results.map((result) =>
    [`${result.supplier.site.slice("https://".length)} ${result.promise}`, result.verdict]));
  expect(verdicts).toEqual({
    "email.example dataLocation": "not_stated",
    "email.example retention": "kept",
    "email.example aiTraining": "kept",
    "email.example breachNotice": "kept",
    "backup.example dataLocation": "kept",
    "backup.example retention": "broken",
    "backup.example aiTraining": "broken",
    "backup.example breachNotice": "kept",
    "hosting.example dataLocation": "out_of_scope",
    "hosting.example retention": "out_of_scope",
    "hosting.example aiTraining": "out_of_scope",
    "hosting.example breachNotice": "out_of_scope",
  });
  expect(report.warnings).toEqual([]);
});

it("prints one table row per result", () => {
  const table = renderReport(checkDemo()).split("\n\n")[0]!.split("\n");
  expect(table).toHaveLength(2 + 12);
});
