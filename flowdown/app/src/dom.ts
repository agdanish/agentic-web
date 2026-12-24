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

export function copyButton(label: string, text: () => string): HTMLElement {
  const button = element("button", label, "quiet");
  button.setAttribute("type", "button");
  button.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(text());
      button.textContent = "Copied";
    } catch {
      button.textContent = "Could not copy. Select the text instead.";
    }
    setTimeout(() => { button.textContent = label; }, 2500);
  });
  return button;
}

/** Give the visitor a file. */
export function save(name: string, type: string, text: string): void {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([text], { type }));
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
}
