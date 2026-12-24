import { checkChain, PROMISE_LABELS, suggestRepair, type Customer, type Report, type Result, type Source } from "@flowdown/checker";
import hr from "../../demo/companies/hr.json" with { type: "json" };
import email from "../../demo/companies/email.json" with { type: "json" };
import backup from "../../demo/companies/backup.json" with { type: "json" };
import hosting from "../../demo/companies/hosting.json" with { type: "json" };
import { ChainView } from "./chain.ts";
import { companyAt, FIELDS, ROOT } from "./companies.ts";
import { element, short, verdictTag } from "./dom.ts";
import { MOST_SERIOUS_FIRST } from "./layout.ts";
import { LiveChain, type LiveCheck } from "./live.ts";
import { downloadReport } from "./report.ts";
import { plainValue } from "./words.ts";

const byId = (id: string) => document.getElementById(id)!;
const form = byId("check-form") as HTMLFormElement;

const pathInWords = (result: Result) => result.path.map((site) => companyAt(site).name).join(" → ");

/** The companies' own pages, by name. The addresses are in index.html, so hosting changes them in one place. */
function companyPages(): Record<string, string> {
  const links = document.querySelectorAll<HTMLAnchorElement>("#companies a");
  return Object.fromEntries([...links].map((link) => [link.textContent!, link.href]));
}

/** Where a quote comes from. The cited .example address is fictional, so the link goes to the page that shows the quote. */
function citation(site: string, source: Source): HTMLElement {
  const { name } = companyAt(site);
  const line = element("span", `${name}, `);
  const page = companyPages()[name];
  if (page) {
    const link = element("a", "on its privacy page") as HTMLAnchorElement;
    link.href = new URL("#privacy", page).href;
    line.append(link, ". ");
  }
  line.append(`Cited as ${source.url}`);
  return line;
}

function sourceLine(site: string, source: Source | null): HTMLElement {
  const line = element("p");
  if (source) line.append(`“${source.quote}” `, citation(site, source));
  else line.textContent = `${companyAt(site).name}: no source.`;
  return line;
}

/** The page. Its form and the assistant's action both end in show(). Company text is only ever added as text, never as HTML. */
class Page {
  readonly fields = FIELDS;
  private readonly live = new LiveChain();
  private readonly chain = new ChainView(byId("chain"), (result) => this.showEvidence(result));
  private report: Report | null = null;

  /** Check again for the customer in the form: with the files the agents sent if there are any, or else the saved copies. */
  check(customer: Customer): void {
    const live = this.live.check(customer);
    if (live) this.showLive(live, customer);
    else this.show(checkChain({ root: ROOT.site, files: [hr, email, backup, hosting], customer }), customer, "From saved copies of the demo files. No agent was asked.");
  }

  /** Check the files the companies' agents sent, show the result and return what the assistant needs to explain it. */
  checkLive(customer: Customer, context: Record<string, unknown>) {
    const problems = this.live.receive(context);
    const checked = this.live.check(customer, problems);
    if (!checked) {
      return {
        ok: false,
        reason: `${ROOT.name}'s agent has not sent its promises yet, so there is nothing to compare. Ask the companies' agents, wait for their replies, then try again.`,
        problems,
      };
    }
    this.fillForm(customer);
    this.showLive(checked, customer);
    byId("live-done").hidden = false;
    const { report, received, missing } = checked;
    return {
      ok: true,
      customer,
      received,
      missing,
      problems,
      results: report.results.map((result) => {
        const { supplier, promise, verdict, reason, notes, path } = result;
        const repair = suggestRepair(report, result);
        return {
          supplier: supplier.name, promise: PROMISE_LABELS[promise], verdict, reason, notes, path,
          ...(repair && { repair: [repair.askSupplier, repair.changePromise].filter(Boolean).join(" "), question: repair.question }),
        };
      }),
      warnings: report.warnings.map((warning) => warning.message),
      companyPages: companyPages(),
    };
  }

  download(): void {
    if (this.report) downloadReport(this.report, byId("results"), new Date());
  }

  /** Keep the form in step with what the assistant checked. */
  private fillForm(customer: Customer): void {
    for (const input of form.querySelectorAll("input")) {
      input.checked = input.name === "plan" ? input.value === customer.plan : customer.dataTypes.includes(input.value);
    }
  }

  private showLive({ report, received, missing }: LiveCheck, customer: Customer): void {
    this.show(report, customer, `Live: sent by the agents of ${received.join(", ")}.${missing.length ? ` Not received: ${missing.join(", ")}.` : ""}`);
  }

  private show(report: Report, customer: Customer, origin: string): void {
    this.report = report;
    const sorted = [...report.results].sort((a, b) =>
      MOST_SERIOUS_FIRST.indexOf(a.verdict) - MOST_SERIOUS_FIRST.indexOf(b.verdict));
    const broken = sorted.filter((result) => result.verdict === "broken").length;
    byId("result-summary").textContent = `${broken || "No"} broken ${broken === 1 ? "promise" : "promises"} on the ${customer.plan} plan`;
    byId("result-origin").textContent = `Your data: ${customer.dataTypes.join(", ")}. ${origin}`;
    byId("result-warnings").replaceChildren(...report.warnings.map((warning) => element("li", warning.message)));
    byId("result-rows").replaceChildren(...sorted.map((result) => this.tableRow(result)));
    const repairs = sorted.flatMap((result) => this.repairItem(report, result) ?? []);
    byId("result-repairs").replaceChildren(...(repairs.length ? repairs : [element("li", "Nothing to fix.")]));

    this.chain.show(report);
    // AI training is the conflict the page opens with, so show that one first when it is there.
    const first = sorted.find((result) => result.verdict === "broken" && result.promise === "aiTraining") ?? sorted[0];
    if (first) this.chain.choose(first);
    else byId("evidence").replaceChildren();
  }

  /** Put both companies' words for one result side by side. */
  private showEvidence(result: Result): void {
    const side = (site: string, source: Source | null) => {
      const figure = element("figure");
      const caption = element("figcaption");
      if (source) caption.append(citation(site, source));
      else caption.textContent = companyAt(site).name;
      figure.append(element("blockquote", source ? `“${source.quote}”` : "Says nothing about this."), caption);
      return figure;
    };
    const versus = element("div", "", "versus");
    versus.append(side(ROOT.site, result.rootSource), side(result.supplier.site, result.supplierSource));
    const box = byId("evidence");
    box.className = result.verdict;
    box.replaceChildren(
      verdictTag(result.verdict),
      element("h3", short(result.reason)),
      ...result.notes.map((note) => element("p", `Note: ${short(note)}`)),
      versus,
      element("p", `${PROMISE_LABELS[result.promise]}: ${pathInWords(result)}`, "path"),
    );
  }

  private repairItem(report: Report, result: Result): HTMLElement | null {
    const repair = suggestRepair(report, result);
    if (!repair) return null;
    const item = element("li");
    const advice = element("div");
    advice.append(
      verdictTag(result.verdict),
      element("h4", `${PROMISE_LABELS[result.promise]}, ${companyAt(result.supplier.site).name}`),
      element("p", short(repair.askSupplier)),
    );
    if (repair.changePromise) advice.append(element("p", short(repair.changePromise)));
    const question = element("div", "", "question");
    const text = short(repair.question);
    const copy = element("button", "Copy this question", "copy");
    copy.setAttribute("type", "button");
    copy.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(text);
        copy.textContent = "Copied";
      } catch {
        copy.textContent = "Could not copy. Select the text instead.";
      }
      setTimeout(() => { copy.textContent = "Copy this question"; }, 2500);
    });
    question.append(element("strong", "Ask Pebble HR"), element("p", text), copy);
    item.append(advice, question);
    return item;
  }

  private tableRow(result: Result): HTMLElement {
    const row = element("tr");
    const verdict = element("td");
    verdict.append(verdictTag(result.verdict));
    const why = element("td");
    why.append(element("span", short(result.reason)));
    for (const note of result.notes) why.append(element("p", `Note: ${short(note)}`));
    const sources = element("details");
    sources.append(
      element("summary", "Sources and path"),
      sourceLine(ROOT.site, result.rootSource),
      sourceLine(result.supplier.site, result.supplierSource),
      element("p", pathInWords(result)),
    );
    why.append(sources);
    const cells = {
      Supplier: element("td", companyAt(result.supplier.site).name),
      Promise: element("td", PROMISE_LABELS[result.promise]),
      Verdict: verdict,
      "Pebble HR": element("td", plainValue(result.rootValue)),
      "Supplier says": element("td", plainValue(result.supplierValue)),
      Why: why,
    };
    // The phone layout has no header row, so each cell carries its label.
    for (const [label, cell] of Object.entries(cells)) cell.dataset.label = label;
    row.append(...Object.values(cells));
    return row;
  }
}

export const page = new Page();

function customerInForm(): Customer {
  const data = new FormData(form);
  return { plan: String(data.get("plan")), dataTypes: data.getAll("dataType").map(String) };
}

form.addEventListener("submit", (event) => event.preventDefault());
form.addEventListener("change", () => {
  const customer = customerInForm();
  byId("form-error").textContent = customer.dataTypes.length ? "" : "Choose at least one type of data. The results below are for your last choice.";
  if (customer.dataTypes.length) page.check(customer);
});
byId("download").addEventListener("click", () => page.download());

byId("ask-live").addEventListener("click", () => {
  const { plan, dataTypes } = customerInForm();
  const input = document.querySelector<HTMLInputElement>("#ns-input");
  if (!input) return;
  input.value = `Check Pebble HR for a customer on the ${plan} plan${dataTypes.length ? `, with this data: ${dataTypes.join(", ")}` : ""}.`;
  input.dispatchEvent(new Event("input", { bubbles: true }));
  input.focus();
});

// A browser can keep a visitor's earlier choices after a reload, so check what the form shows.
const start = customerInForm();
page.check(start.dataTypes.length ? start : { ...start, dataTypes: ["name", "email", "salary"] });
