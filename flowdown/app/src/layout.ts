import type { Report, Result, Verdict } from "@flowdown/checker";
import { companyAt } from "./companies.ts";
import { VERDICT_LABELS } from "./words.ts";

export interface Box {
  site: string;
  name: string;
  /** Null for the root company. */
  verdict: Verdict | null;
  status: string;
  x: number;
  y: number;
}

export const BOX = { width: 200, height: 64, gapX: 90, gapY: 24, margin: 10 };

export const MOST_SERIOUS_FIRST: Verdict[] = ["broken", "not_stated", "kept", "out_of_scope"];

/** Sites by their distance from the root company: each one comes a column after the nearest company that uses it. */
export function columnsOf(report: Report): string[][] {
  const columns: string[][] = [[report.root]];
  const placed = new Set([report.root]);
  for (const column of columns) {
    const next = [...new Set(report.links.filter((link) => column.includes(link.from) && !placed.has(link.to)).map((link) => link.to))];
    next.forEach((site) => placed.add(site));
    if (next.length > 0) columns.push(next);
  }
  return columns;
}

/** The most serious verdict of the results, or null when there are none. */
export function worst(results: Result[]): Verdict | null {
  return MOST_SERIOUS_FIRST.find((wanted) => results.some((result) => result.verdict === wanted)) ?? null;
}

/** Place the companies for the map in the downloaded report. */
export function layOut(report: Report): { boxes: Map<string, Box>; width: number; height: number } {
  const columns = columnsOf(report);
  const { width, height, gapX, gapY, margin } = BOX;
  const tallest = Math.max(...columns.map((column) => column.length));
  const boxes = new Map<string, Box>();
  columns.forEach((column, x) => column.forEach((site, y) => {
    const results = report.results.filter((result) => result.supplier.site === site);
    const verdict = worst(results);
    const count = results.filter((result) => result.verdict === verdict).length;
    boxes.set(site, {
      site,
      name: companyAt(site).name,
      verdict,
      status: verdict ? `${count} ${VERDICT_LABELS[verdict].toLowerCase()}` : "makes the promises",
      x: margin + x * (width + gapX),
      y: margin + (y + (tallest - column.length) / 2) * (height + gapY),
    });
  }));
  return {
    boxes,
    width: columns.length * (width + gapX) - gapX + 2 * margin,
    height: tallest * (height + gapY) - gapY + 2 * margin,
  };
}
