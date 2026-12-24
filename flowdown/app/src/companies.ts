/** The companies Flowdown can ask. "field" is the private-context field each one's agent sends its file in. */
export const COMPANIES = [
  { field: "promises_hr", site: "https://hr.example", name: "Pebble HR", role: "Your HR software" },
  { field: "promises_email", site: "https://email.example", name: "Larkpost Email", role: "Sends the email" },
  { field: "promises_backup", site: "https://backup.example", name: "Cellarstone Backup", role: "Keeps the backups" },
  { field: "promises_hosting", site: "https://hosting.example", name: "Ridgeline Hosting", role: "Hosts enterprise customers" },
] as const;

/** The company whose promises are checked. */
export const ROOT = COMPANIES[0];
export const FIELDS: string[] = COMPANIES.map((company) => company.field);

/** A company as the page names it. A company that did not answer has only its address in a report. */
export function companyAt(site: string): { name: string; role: string } {
  return COMPANIES.find((company) => company.site === site) ?? { name: site, role: "" };
}
