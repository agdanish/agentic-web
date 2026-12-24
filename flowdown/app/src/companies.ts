import type { Report } from "@flowdown/checker";
import { short } from "./dom.ts";

/** The demo companies, whose agents Flowdown can ask. "field" is the private-context field each one's agent sends its file in. */
export const COMPANIES = [
  { field: "promises_hr", site: "https://hr.example", name: "Pebble HR" },
  { field: "promises_email", site: "https://email.example", name: "Larkpost Email" },
  { field: "promises_backup", site: "https://backup.example", name: "Cellarstone Backup" },
  { field: "promises_hosting", site: "https://hosting.example", name: "Tidewell Hosting" },
] as const;

/** The company whose promises the demo checks. */
export const ROOT = COMPANIES[0];
export const FIELDS: string[] = COMPANIES.map((company) => company.field);

/** A company's name in a report. One whose file is missing has only its address there. */
export function nameIn(report: Report, site: string): string {
  const name = site === report.root ? report.rootName : report.results.find((result) => result.supplier.site === site)?.supplier.name;
  if (name && name !== site) return short(name);
  return COMPANIES.find((company) => company.site === site)?.name ?? site.replace("https://", "");
}
