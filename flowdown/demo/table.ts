import { formatValue, PROMISE_LABELS, suggestRepair, type Report } from "@flowdown/checker";

/** The header already says that every company is fictional. */
const shortName = (text: string) => text.replaceAll(" (fictional)", "");
const host = (site: string) => site.replace("https://", "");

/** Lay the report out as a text table, then explain each row that needs a look. */
export function renderReport(report: Report): string {
  const rows = [
    ["Supplier", "Promise", "Verdict", "Company says", "Supplier says", "Path"],
    ...report.results.map((result) => [
      shortName(result.supplier.name),
      PROMISE_LABELS[result.promise],
      result.verdict,
      formatValue(result.rootValue),
      formatValue(result.supplierValue),
      result.path.map(host).join(" > "),
    ]),
  ];
  const widths = rows[0]!.map((_, column) => Math.max(...rows.map((row) => row[column]!.length)));
  const lines = rows.map((row) => row.map((cell, column) => cell.padEnd(widths[column]!)).join("  ").trimEnd());
  lines.splice(1, 0, widths.map((width) => "-".repeat(width)).join("  "));

  for (const result of report.results) {
    const slowBreach = result.breachDelay?.worstCaseTotalHours != null;
    if (result.verdict !== "broken" && result.verdict !== "not_stated" && !slowBreach) continue;
    lines.push("", `${result.verdict}: ${PROMISE_LABELS[result.promise]}, ${shortName(result.supplier.name)}`, `  ${shortName(result.reason)}`);
    for (const note of result.notes) lines.push(`  Note: ${note}`);
    const repair = suggestRepair(report, result);
    if (repair) lines.push(`  Fix: ${shortName([repair.askSupplier, repair.changePromise].filter(Boolean).join(" "))}`);
    for (const source of [result.rootSource, result.supplierSource]) {
      if (source) lines.push(`  "${source.quote}" ${source.url}`);
    }
  }
  for (const warning of report.warnings) lines.push("", `Warning: ${warning.message}`);
  return lines.join("\n");
}
