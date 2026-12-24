import type { Report } from "@flowdown/checker";
import { element, save, short } from "./dom.ts";
import { drawMap } from "./map.ts";

const STYLE = `
body { max-width: 960px; margin: 32px auto; padding: 0 20px; color: #22302c; font: 15px/1.5 system-ui, sans-serif; }
table { border-collapse: collapse; }
th, td { text-align: left; vertical-align: top; padding: 6px 8px; border-bottom: 1px solid #ccc; }
td:last-child { overflow-wrap: anywhere; }
svg { max-width: 100%; height: auto; }
li { margin: 10px 0; }
h4 { margin: 8px 0 0; }
#all-results > summary { font-weight: 700; margin: 20px 0 10px; }
a { color: #0b4f8a; }
tr, li { break-inside: avoid; }
.verdict { font-weight: 700; white-space: nowrap; }
.verdict.broken { color: #a32020; }
`;

/** Build a page that works on its own, from the results on screen. The browser escapes the text when it writes the HTML. */
export function buildReport(report: Report, results: HTMLElement, made: Date): string {
  const doc = document.implementation.createHTMLDocument("Flowdown report");
  const charset = doc.createElement("meta");
  charset.setAttribute("charset", "utf-8");
  const style = doc.createElement("style");
  style.textContent = STYLE;
  doc.head.prepend(charset);
  doc.head.append(style);

  const copy = results.cloneNode(true) as HTMLElement;
  // The chain on the page needs its own styles and buttons. A drawing works anywhere.
  copy.querySelector("#chain")!.replaceWith(drawMap(report));
  // It shows one chosen result, and the table has them all.
  copy.querySelector("#evidence")!.remove();
  if (copy.querySelector<HTMLElement>("#what-if")!.hidden) copy.querySelector("#what-if")!.remove();
  copy.querySelectorAll("p:empty, #changes[hidden]").forEach((empty) => empty.remove());
  copy.querySelectorAll("button").forEach((button) => button.remove());
  copy.querySelectorAll("details").forEach((details) => { details.open = true; });
  const names = new Set([report.rootName, ...report.results.map((result) => result.supplier.name)]);
  const fictional = [...names].filter((name) => name.includes("(fictional)"));
  doc.body.append(
    element("h1", "Flowdown report"),
    element("p", `Made on ${made.toISOString().slice(0, 10)}.${fictional.length ? ` These companies are fictional: ${fictional.map(short).join(", ")}.` : ""}`),
    element("p", "This compares what companies say, not what they do. It is not legal advice. Use it as questions to ask a vendor."),
    copy,
  );
  return `<!DOCTYPE html>\n${doc.documentElement.outerHTML}`;
}

export function downloadReport(report: Report, results: HTMLElement, made: Date): void {
  save(`flowdown-report-${made.toISOString().slice(0, 10)}.html`, "text/html", buildReport(report, results, made));
}
