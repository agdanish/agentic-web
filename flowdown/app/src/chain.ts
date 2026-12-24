import { PROMISE_LABELS, type Report, type Result } from "@flowdown/checker";
import { nameIn } from "./companies.ts";
import { element, verdictTag } from "./dom.ts";
import { columnsOf, worst } from "./layout.ts";
import { plainValue } from "./words.ts";

const LINE = "http://www.w3.org/2000/svg";

function promiseRow(tag: "button" | "div", result: Result, value: Result["rootValue"]): HTMLElement {
  const row = element(tag, "", "promise");
  const text = element("span");
  text.append(element("small", PROMISE_LABELS[result.promise]), plainValue(value));
  row.append(text);
  return row;
}

/** The chain as cards with lines between them. Choosing a supplier's promise calls onChoose and lights up its path. */
export class ChainView {
  private readonly cards = new Map<string, HTMLElement>();
  private readonly buttons = new Map<Result, HTMLElement>();
  private readonly lines = document.createElementNS(LINE, "svg");
  private report: Report | null = null;
  private chosen: Result | null = null;

  constructor(private readonly place: HTMLElement, private readonly onChoose: (result: Result) => void) {
    this.lines.setAttribute("aria-hidden", "true");
    new ResizeObserver(() => this.drawLines()).observe(place);
  }

  /** Draw the report. roles says what each supplier does, by site. */
  show(report: Report, roles: ReadonlyMap<string, string>): void {
    this.report = report;
    this.chosen = null;
    this.cards.clear();
    this.buttons.clear();
    const columns = columnsOf(report).map((sites) => {
      const column = element("div", "", "column");
      column.append(...sites.map((site) => this.card(report, site, roles.get(site) ?? "")));
      return column;
    });
    this.place.replaceChildren(this.lines, ...columns);
    this.drawLines();
  }

  choose(result: Result): void {
    this.chosen = result;
    for (const [other, button] of this.buttons) button.setAttribute("aria-pressed", String(other === result));
    this.drawLines();
    this.onChoose(result);
  }

  private card(report: Report, site: string, role: string): HTMLElement {
    const results = report.results.filter((result) => result.supplier.site === site);
    const links = report.links.filter((link) => link.to === site);
    const card = element("article", "", "company");
    const header = element("header");
    header.append(element("h3", nameIn(report, site)), element("p", site === report.root ? "The company being checked" : role));
    card.append(header);

    if (site === report.root) {
      card.classList.add("root");
      const promises = new Set(report.results.map((result) => result.promise));
      for (const promise of promises) {
        const same = report.results.filter((result) => result.promise === promise);
        const row = promiseRow("div", same[0]!, same[0]!.rootValue);
        // The root company's own card only says which promises something further down breaks.
        if (worst(same) === "broken") row.append(verdictTag("broken"));
        card.append(row);
      }
    } else {
      header.append(element("p", `Used by ${links.map((link) => nameIn(report, link.from)).join(" and ")}`, "used-by"));
      card.classList.toggle("has-broken", worst(results) === "broken");
      card.classList.toggle("unused", !links.some((link) => link.inScope));
      for (const result of results) {
        const row = promiseRow("button", result, result.supplierValue);
        row.setAttribute("type", "button");
        row.append(verdictTag(result.verdict));
        row.addEventListener("click", () => this.choose(result));
        this.buttons.set(result, row);
        card.append(row);
      }
    }
    this.cards.set(site, card);
    return card;
  }

  private drawLines(): void {
    const box = this.place.getBoundingClientRect();
    const paths = (this.report?.links ?? []).map((link) => {
      const from = this.cards.get(link.from)!.getBoundingClientRect();
      const to = this.cards.get(link.to)!.getBoundingClientRect();
      const [x1, y1] = [from.right - box.left, from.top + from.height / 2 - box.top];
      const [x2, y2] = [to.left - box.left, to.top + to.height / 2 - box.top];
      const bend = (x2 - x1) / 2;
      const path = document.createElementNS(LINE, "path");
      path.setAttribute("d", `M${x1} ${y1} C${x1 + bend} ${y1} ${x2 - bend} ${y2} ${x2} ${y2}`);
      if (!link.inScope) path.classList.add("unused");
      const step = this.chosen?.path.indexOf(link.from) ?? -1;
      if (step >= 0 && this.chosen!.path[step + 1] === link.to) path.classList.add("on-path", this.chosen!.verdict);
      return path;
    });
    this.lines.replaceChildren(...paths);
  }
}
