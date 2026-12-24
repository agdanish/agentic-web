import type { Verdict } from "@flowdown/checker";
import { VERDICT_LABELS } from "./words.ts";

/** Make an element. Text is only ever added as text, never as HTML. */
export function element(tag: string, text = "", className = ""): HTMLElement {
  const made = document.createElement(tag);
  made.textContent = text;
  if (className) made.className = className;
  return made;
}

/** The page's banner already says that every company is fictional. */
export const short = (text: string) => text.replaceAll(" (fictional)", "");

export function verdictTag(verdict: Verdict): HTMLElement {
  return element("span", VERDICT_LABELS[verdict], `verdict ${verdict}`);
}
