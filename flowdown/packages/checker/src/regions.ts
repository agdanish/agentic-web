const EU = [
  "AT", "BE", "BG", "HR", "CY", "CZ", "DK", "EE", "FI", "FR", "DE", "GR", "HU", "IE",
  "IT", "LV", "LT", "LU", "MT", "NL", "PL", "PT", "RO", "SK", "SI", "ES", "SE",
];

const GROUPS: Record<string, string[]> = {
  EU,
  EEA: [...EU, "IS", "LI", "NO"],
};

function countries(region: string): string[] {
  if (region === "UK") return ["GB"];
  return GROUPS[region] ?? [region];
}

/** The regions a supplier uses that the promised regions do not cover. Germany is covered by EU, but not the reverse. */
export function regionsNotCovered(promised: string[], used: string[]): string[] {
  const allowed = new Set(promised.flatMap(countries));
  return used.filter((region) => !countries(region).every((country) => allowed.has(country)));
}
