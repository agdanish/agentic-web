import { checkChain, formatValue, PROMISE_LABELS, suggestRepair, type Customer, type Report, type Source, type Verdict } from "@flowdown/checker";
import hr from "../../demo/companies/hr.json" with { type: "json" };
import email from "../../demo/companies/email.json" with { type: "json" };
import backup from "../../demo/companies/backup.json" with { type: "json" };
import hosting from "../../demo/companies/hosting.json" with { type: "json" };
import { FIELDS, ROOT } from "./companies.ts";
import { element, short } from "./dom.ts";
import { LiveChain } from "./live.ts";
import { drawMap } from "./map.ts";
import { downloadReport } from "./report.ts";

const MOST_SERIOUS_FIRST: Verdict[] = ["broken", "not_stated", "kept", "out_of_scope"];

const byId = (id: string) => document.getElementById(id)!;

function quote(who: string, source: Source | null): HTMLElement {
  const line = element("p");
  if (!source) {
    line.textContent = `${who}: no source.`;
    return line;
  }
  const link = element("a", source.url) as HTMLAnchorElement;
  link.href = source.url;
  line.append(`${who}: “${source.quote}” `, link);
  return line;
}

/** The page. Its form and the assistant's action both end in show(). Company text is only ever added as text, never as HTML. */
class Page {
  readonly fields = FIELDS;
  private readonly live = new LiveChain();

  /** Check the copies of the demo files that came with this page. No agent is asked. */
  checkSaved(customer: Customer): void {
    this.show(checkChain({ root: ROOT.site, files: [hr, email, backup, hosting], customer }), customer, "Saved demo files. No agent was asked.");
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
    const { report, received, missing } = checked;
    this.show(report, customer, `Live: sent by the agents of ${received.join(", ")}.${missing.length ? ` Not received: ${missing.join(", ")}.` : ""}`);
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
      companyPages: this.companyPages(),
    };
  }

  private companyPages(): Record<string, string> {
    const links = document.querySelectorAll<HTMLAnchorElement>("#companies a");
    return Object.fromEntries([...links].map((link) => [link.textContent!, link.href]));
  }

  private show(report: Report, customer: Customer, origin: string): void {
    const sorted = [...report.results].sort((a, b) =>
      MOST_SERIOUS_FIRST.indexOf(a.verdict) - MOST_SERIOUS_FIRST.indexOf(b.verdict));
    const rows = sorted.map((result) => {
      const row = element("tr");
      const verdict = element("td");
      verdict.append(element("span", result.verdict, `verdict ${result.verdict}`));
      const why = element("td", short(result.reason));
      for (const note of result.notes) why.append(element("p", `Note: ${short(note)}`));
      const sources = element("details");
      sources.append(
        element("summary", "Sources and path"),
        quote("Company", result.rootSource),
        quote("Supplier", result.supplierSource),
        element("p", result.path.join(" → ")),
      );
      why.append(sources);
      row.append(
        element("td", short(result.supplier.name)),
        element("td", PROMISE_LABELS[result.promise]),
        verdict,
        element("td", formatValue(result.rootValue)),
        element("td", formatValue(result.supplierValue)),
        why,
      );
      return row;
    });
    byId("result-rows").replaceChildren(...rows);
    byId("result-map").replaceChildren(drawMap(report));
    const repairs = sorted.flatMap((result) => {
      const repair = suggestRepair(report, result);
      if (!repair) return [];
      const item = element("li");
      item.append(
        element("span", result.verdict, `verdict ${result.verdict}`),
        element("strong", ` ${PROMISE_LABELS[result.promise]}, ${short(result.supplier.name)}`),
        element("p", short([repair.askSupplier, repair.changePromise].filter(Boolean).join(" "))),
        element("p", `Question to send: “${short(repair.question)}”`),
      );
      return [item];
    });
    byId("result-repairs").replaceChildren(...(repairs.length ? repairs : [element("li", "Nothing to fix.")]));
    const broken = report.results.filter((result) => result.verdict === "broken").length;
    byId("result-summary").textContent =
      `${broken} broken ${broken === 1 ? "promise" : "promises"} for the ${customer.plan} plan with ${customer.dataTypes.join(", ")}. ${origin}`;
    byId("result-warnings").replaceChildren(...report.warnings.map((warning) => element("li", warning.message)));
    byId("results").hidden = false;
  }
}

export const page = new Page();

byId("download").addEventListener("click", () => downloadReport(byId("results"), new Date()));

const form = byId("check-form") as HTMLFormElement;
form.addEventListener("submit", (event) => {
  event.preventDefault();
  const data = new FormData(form);
  const dataTypes = data.getAll("dataType").map(String);
  byId("form-error").textContent = dataTypes.length ? "" : "Choose at least one type of data.";
  if (dataTypes.length) page.checkSaved({ plan: String(data.get("plan")), dataTypes });
});
