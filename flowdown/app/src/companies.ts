/** The companies Flowdown can ask. "field" is the private-context field each one's agent sends its file in. */
export const COMPANIES = [
  { field: "promises_hr", site: "https://hr.example", name: "Pebble HR" },
  { field: "promises_email", site: "https://email.example", name: "Larkpost Email" },
  { field: "promises_backup", site: "https://backup.example", name: "Cellarstone Backup" },
  { field: "promises_hosting", site: "https://hosting.example", name: "Ridgeline Hosting" },
] as const;

/** The company whose promises are checked. */
export const ROOT = COMPANIES[0];
export const FIELDS: string[] = COMPANIES.map((company) => company.field);
