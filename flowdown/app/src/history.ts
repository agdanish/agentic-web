import { compareChains, type ChainChanges } from "@flowdown/checker";

const PREFIX = "flowdown-check:";

interface Past {
  on: string;
  files: unknown[];
}

/** Remembers the last files of each chain, in this browser only, so the next check can say what changed. */
export class History {
  /** Storage is undefined where the browser blocks it. The page then works without a memory. */
  constructor(private readonly storage: Storage | undefined) {}

  /** Compare with the last check of this company, then keep these files for the next one. */
  record(root: string, files: readonly unknown[], now: Date): { since: Date; changes: ChainChanges | null } | null {
    const past = this.read(root);
    this.write(root, { on: now.toISOString(), files: this.withUnread(past, files) });
    return past && { since: new Date(past.on), changes: compareChains(root, past.files, files) };
  }

  forget(): void {
    for (const key of this.keys()) this.storage?.removeItem(key);
  }

  get isEmpty(): boolean {
    return this.keys().length === 0;
  }

  private keys(): string[] {
    return this.storage ? Object.keys(this.storage).filter((key) => key.startsWith(PREFIX)) : [];
  }

  /** Keep the older copy of a file that could not be read this time, so a later change to it still shows. */
  private withUnread(past: Past | null, files: readonly unknown[]): unknown[] {
    const siteOf = (file: unknown) => (file as { site?: string }).site;
    const read = new Set(files.map(siteOf));
    return [...files, ...(past?.files.filter((file) => !read.has(siteOf(file))) ?? [])].slice(0, 50);
  }

  private read(root: string): Past | null {
    try {
      const past = JSON.parse(this.storage?.getItem(PREFIX + root) ?? "null");
      return past && Array.isArray(past.files) && !Number.isNaN(Date.parse(past.on)) ? past : null;
    } catch {
      return null;
    }
  }

  private write(root: string, past: Past): void {
    try {
      this.storage?.setItem(PREFIX + root, JSON.stringify(past));
    } catch {
      // Full storage only costs the comparison next time.
    }
  }
}

/** The browser's storage, or undefined where reading it throws. */
export function browserStorage(): Storage | undefined {
  try {
    return localStorage;
  } catch {
    return undefined;
  }
}
