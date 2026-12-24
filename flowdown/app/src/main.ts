import {
  checkChain, keepablePromises, plansAndData, PROMISE_LABELS, siteKey, suggestRepair, withChanges,
  type Change, type Customer, type Report, type Result, type Source,
} from "@flowdown/checker";
import { validatePromises, type PromisesFile } from "@flowdown/schema";
import hr from "../../demo/companies/hr.json" with { type: "json" };
import email from "../../demo/companies/email.json" with { type: "json" };
import backup from "../../demo/companies/backup.json" with { type: "json" };
import hosting from "../../demo/companies/hosting.json" with { type: "json" };
export { checkFiles } from "./checker.ts";
import { ChainView } from "./chain.ts";
import { COMPANIES, FIELDS, nameIn, ROOT } from "./companies.ts";
import { copyButton, element, save, short, verdictTag } from "./dom.ts";
import { followChain, readAddress, readFile, type AddressBook, type Hop } from "./follow.ts";
import { MOST_SERIOUS_FIRST } from "./layout.ts";
import { browserStorage, History } from "./history.ts";
import { LiveChain } from "./live.ts";
import { downloadReport } from "./report.ts";
import { DRAFT_KEY, plainValue, sentenceFor } from "./words.ts";

const byId = (id: string) => document.getElementById(id)!;
const form = byId("check-form") as HTMLFormElement;

/** The demo companies' own pages, by name. The addresses are in index.html, so hosting changes them in one place. */
function companyPages(): Record<string, string> {
  const links = document.querySelectorAll<HTMLAnchorElement>("#companies a");
  return Object.fromEntries([...links].map((link) => [link.textContent!, link.href]));
}

const pages = companyPages();
const BOOK: AddressBook = new Map(COMPANIES.map(({ site, name }) => [site, pages[name] ?? site]));

/** A cited address, or the page that really shows it for a demo company. */
function openable(url: string): string {
  const cited = new URL(url);
  const page = BOOK.get(cited.origin);
  return page ? new URL(cited.pathname.slice(1) + cited.search + cited.hash, page).href : url;
}

/** The files being checked and where they came from. */
interface Chain {
  root: string;
  files: readonly unknown[];
  origin: string;
  /** Read or sent just now, so it can be compared with the last check. */
  fresh?: boolean;
}

const SAVED: Chain = { root: ROOT.site, files: [hr, email, backup, hosting], origin: "From saved copies of the demo files. No company was contacted." };

/** The page. Its forms and the assistant's actions all end in show(). Company text is only ever added as text, never as HTML. */
class Page {
  readonly fields = FIELDS;
  private readonly live = new LiveChain();
  private readonly history = new History(browserStorage());
  private readonly view = new ChainView(byId("chain"), (result) => this.showEvidence(result));
  private chain: Chain = SAVED;
  private customer: Customer = { plan: "standard", dataTypes: ["name", "email", "salary"] };
  /** Changes the visitor is trying out. They are never sent anywhere. */
  private changes: Change[] = [];
  private report!: Report;

  /** Check the same files for another customer. */
  check(customer: Customer): void {
    this.customer = customer;
    this.show();
  }

  /** Start on another chain. The customer has every data type, and the company's first plan unless one is given. */
  open(chain: Chain, customer?: Customer): void {
    this.chain = chain;
    this.changes = [];
    const { plans, dataTypes } = this.choices();
    this.customer = customer ?? { plan: plans[0]!, dataTypes };
    this.drawForm(plans, dataTypes);
    this.show();
    this.showChanges();
  }

  /** Follow the chain below these files, asking before each step, then check it. */
  async follow(start: PromisesFile[], say: (text: string) => void): Promise<void> {
    const { files, notRead } = await followChain(start, askToRead, (site) => {
      say("Reading the suppliers' files…");
      return readFile(site, BOOK);
    });
    const missed = notRead.map(({ site, reason }) => `${COMPANIES.find((company) => company.site === site)?.name ?? site} (${reason})`);
    this.open({
      root: siteKey(start[0]!.site),
      files,
      fresh: true,
      origin: `Read live from ${files.length} ${files.length === 1 ? "file" : "files"}, without AI.${missed.length ? ` Not read: ${missed.join(", ")}.` : ""}`,
    });
    say(missed.length ? "Checked, with some files missing. The results below say which." : "Checked. The results are below.");
    byId("results").scrollIntoView();
  }

  /** Check the files the companies' agents sent, show the result and return what the assistant needs to explain it. */
  async checkLive(customer: Customer, context: Record<string, unknown>) {
    const refused = this.live.receive(context);
    const { problems: differing, unconfirmed } = await this.live.confirm(context, (site) => readFile(site, BOOK));
    const problems = [...refused, ...differing];
    const checked = this.live.check(customer, problems);
    if (!checked) {
      return {
        ok: false,
        reason: `${ROOT.name}'s agent has not sent its promises yet, so there is nothing to compare. Ask the companies' agents, wait for their replies, then try again.`,
        problems,
      };
    }
    const { received, missing } = checked;
    const origin = [
      `Live: sent by the agents of ${received.join(", ")}.`,
      ...problems,
      problems.length || unconfirmed.length ? "" : "Each file matches the one on the company's own site.",
      unconfirmed.length ? `Not confirmed on the company's own site: ${unconfirmed.join(", ")}.` : "",
      missing.length ? `Not received: ${missing.join(", ")}.` : "",
    ].filter(Boolean).join(" ");
    this.open({
      root: ROOT.site,
      files: this.live.received()!,
      fresh: true,
      origin,
    }, customer);
    byId("live-done").hidden = false;
    return {
      ok: true,
      customer,
      received,
      missing,
      problems,
      unconfirmed,
      results: this.report.results.map((result) => {
        const { supplier, promise, verdict, reason, notes, path } = result;
        const repair = suggestRepair(this.report, result);
        return {
          supplier: supplier.name, promise: PROMISE_LABELS[promise], verdict, reason, notes, path,
          ...(repair && { repair: [repair.askSupplier, repair.changePromise].filter(Boolean).join(" "), question: repair.question }),
        };
      }),
      warnings: this.report.warnings.map((warning) => warning.message),
      companyPages: pages,
    };
  }

  /** What to write to whom, for the results on the page now. */
  fixes() {
    const problems = this.report.results.flatMap((result) => {
      const repair = suggestRepair(this.report, result);
      if (!repair) return [];
      const theirs = result.supplierSource;
      return [{
        supplier: nameIn(this.report, result.supplier.site),
        askThrough: result.path.length > 2 ? nameIn(this.report, result.path.at(-2)!) : null,
        promise: PROMISE_LABELS[result.promise],
        verdict: result.verdict,
        companySays: result.rootSource?.quote ?? "not stated",
        supplierSays: theirs?.quote ?? "not stated",
        supplierSource: theirs ? openable(theirs.url) : null,
        request: short(repair.askSupplier),
      }];
    });
    return {
      ok: true,
      company: nameIn(this.report, this.report.root),
      customer: this.customer,
      onlyTryingOut: this.changes.length > 0,
      problems,
      promisesTheCompanyCanKeep: this.keepable().map(({ promise, current, value, brokenBy, unknown }) => ({
        promise: PROMISE_LABELS[promise], today: plainValue(current), canKeep: plainValue(value), wording: sentenceFor(promise, value),
        brokenBy: brokenBy.map(short), notConfirmedBecauseOf: unknown.map(short),
      })),
    };
  }

  /** Put an address in the box for the visitor. Reading sites needs their own click. */
  prepareAddress(address: string) {
    try {
      readAddress(address, BOOK);
    } catch (error) {
      return { ok: false, reason: (error as Error).message };
    }
    (byId("company-address") as HTMLInputElement).value = address;
    return { ok: true, next: "The address is in the box at the top of the page. The visitor has to press \"Check its chain\" and agree before any site is read." };
  }

  download(): void {
    downloadReport(this.report, byId("results"), new Date());
  }

  private files(): unknown[] {
    return withChanges(this.chain.files, this.changes);
  }

  private keepable() {
    return keepablePromises(this.chain.root, this.files());
  }

  private choices(): { plans: string[]; dataTypes: string[] } {
    const root = this.chain.files.map(validatePromises).find((checked) => checked.ok && siteKey(checked.file.site) === this.chain.root);
    const { plans, dataTypes } = root?.ok ? plansAndData(root.file) : { plans: [], dataTypes: [] };
    // A company without suppliers names neither, and the checker needs both.
    return { plans: plans.length ? plans : ["any"], dataTypes: dataTypes.length ? dataTypes : ["any"] };
  }

  private drawForm(plans: string[], dataTypes: string[]): void {
    const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
    const option = (type: string, name: string, value: string, checked: boolean) => {
      const label = element("label");
      const input = element("input") as HTMLInputElement;
      Object.assign(input, { type, name, value, checked, defaultChecked: checked });
      label.append(input, element("span", capital(value)));
      return label;
    };
    byId("plans").replaceChildren(...plans.map((plan) => option("radio", "plan", plan, plan === this.customer.plan)));
    byId("data-types").replaceChildren(...dataTypes.map((type) => option("checkbox", "dataType", type, this.customer.dataTypes.includes(type))));
    byId("form-error").textContent = "";
  }

  private tryOut(change: Change): void {
    this.changes = [...this.changes.filter((other) => other.site !== change.site || other.promise !== change.promise), change];
    this.show();
    byId("results").scrollIntoView();
  }

  private show(): void {
    const files = this.files();
    const report = checkChain({ root: this.chain.root, files, customer: this.customer });
    this.report = report;
    const { plan, dataTypes } = this.customer;
    const company = nameIn(report, report.root);
    const sorted = [...report.results].sort((a, b) =>
      MOST_SERIOUS_FIRST.indexOf(a.verdict) - MOST_SERIOUS_FIRST.indexOf(b.verdict));
    const broken = sorted.filter((result) => result.verdict === "broken").length;
    byId("result-summary").textContent = `${broken || "No"} broken ${broken === 1 ? "promise" : "promises"} on the ${plan} plan`;
    byId("result-origin").textContent = `${company}. Your data: ${dataTypes.join(", ")}. ${this.chain.origin}`;
    byId("plan-legend").textContent = `Your ${company} plan`;
    byId("root-column").textContent = `${company} says`;
    byId("result-warnings").replaceChildren(...report.warnings.filter((warning) => warning.code !== "file_missing").map((warning) => element("li", short(warning.message))));

    byId("what-if").hidden = this.changes.length === 0;
    byId("what-if-list").replaceChildren(...this.changes.map(({ site, promise, value }) =>
      element("li", `${nameIn(report, site)}, ${PROMISE_LABELS[promise]}: ${plainValue(value)}`)));

    byId("result-rows").replaceChildren(...sorted.map((result) => this.tableRow(result)));
    const repairs = sorted.flatMap((result) => this.repairItem(result) ?? []);
    byId("result-repairs").replaceChildren(...(repairs.length ? repairs : [element("li", "Nothing to fix.")]));
    this.showKeepable(company);

    const roles = new Map(files.map(validatePromises).flatMap((checked) => (checked.ok ? checked.file.suppliers.map((supplier) => [siteKey(supplier.site), supplier.purpose] as const) : [])));
    this.view.show(report, roles);
    // AI training is the conflict the page opens with, so show that one first when it is there.
    const first = sorted.find((result) => result.verdict === "broken" && result.promise === "aiTraining") ?? sorted[0];
    if (first) this.view.choose(first);
    else byId("evidence").replaceChildren(element("p", "This company lists no suppliers, so there is nothing to compare."));
  }

  /** Say what the companies changed since this browser last checked them, and what that broke. */
  private showChanges(): void {
    const box = byId("changes");
    const past = this.chain.fresh ? this.history.record(this.chain.root, this.chain.files, new Date()) : null;
    byId("forget").hidden = this.history.isEmpty;
    box.hidden = !past?.changes;
    if (!past?.changes) {
      byId("changes-none").textContent = past ? `Nothing has changed since your last check on ${past.since.toLocaleString()}.` : "";
      return;
    }
    byId("changes-none").textContent = "";
    const { values, added, removed, newlyBroken, settled } = past.changes;
    const name = (site: string) => nameIn(this.report, site);
    byId("changes-title").textContent = `Changed since your last check on ${past.since.toLocaleString()}`;
    byId("changes-list").replaceChildren(
      ...newlyBroken.map(({ promise, site }) => element("li", `${PROMISE_LABELS[promise]} is now broken by ${name(site)}.`, "worse")),
      ...settled.map(({ promise, supplier }) => element("li", `${PROMISE_LABELS[promise]} is no longer broken by ${short(supplier)}.`)),
      ...values.map(({ company, promise, before, after }) => element("li", `${short(company)} changed ${PROMISE_LABELS[promise]} from “${plainValue(before)}” to “${plainValue(after)}”.`)),
      ...added.map(({ site, usedBy }) => element("li", `${short(usedBy)} now uses ${name(site)}.`)),
      ...removed.map(({ site, usedBy }) => element("li", `${short(usedBy)} no longer lists ${name(site)}.`)),
    );
  }

  forget(): void {
    this.history.forget();
    byId("changes").hidden = true;
    byId("changes-none").textContent = "";
    byId("forget").hidden = true;
  }

  private showKeepable(company: string): void {
    const keepable = this.keepable();
    byId("keep-title").textContent = `What ${company} can honestly promise`;
    const unsaid = "Not stated today, so there is nothing to compare.";
    byId("keep-list").replaceChildren(...keepable.map(({ promise, current, value, brokenBy, unknown }) => {
      const item = element("li");
      const change = brokenBy.length > 0;
      const why = [
        change ? `Today's promise, ${plainValue(current)}, is broken by ${brokenBy.map(short).join(" and ")}.` : current === "not_stated" ? unsaid : "No supplier breaks today's promise.",
        unknown.length ? `Not confirmed until these say more: ${unknown.map((name) => short(name).replace("https://", "")).join(", ")}.` : "",
      ].filter(Boolean).join(" ");
      item.append(element("h4", PROMISE_LABELS[promise]), element("p", plainValue(value), change ? "value changed" : "value"));
      if (change) item.append(element("p", `“${sentenceFor(promise, value)}”`));
      item.append(element("p", why, "why"));
      return item;
    }));
    const changed = keepable.filter((one) => one.brokenBy.length > 0);
    (byId("keep-try") as HTMLButtonElement).disabled = changed.length === 0;
  }

  /** Try all the promises the company can keep at once. */
  tryKeepable(): void {
    for (const { promise, value, brokenBy } of this.keepable()) {
      if (brokenBy.length && value !== "not_stated") {
        this.changes = [...this.changes.filter((other) => other.site !== this.chain.root || other.promise !== promise), { site: this.chain.root, promise, value, quote: sentenceFor(promise, value) }];
      }
    }
    this.show();
    byId("results").scrollIntoView();
  }

  undoChanges(): void {
    this.changes = [];
    this.show();
  }

  /** The company's file with the promises it can keep, to edit and publish. */
  saveDraft(): void {
    const changes = this.keepable().flatMap(({ promise, value, brokenBy }) =>
      (brokenBy.length && value !== "not_stated" ? [{ site: this.chain.root, promise, value, quote: sentenceFor(promise, value) }] : []));
    const file = withChanges(this.chain.files, changes).map(validatePromises).find((checked) => checked.ok && siteKey(checked.file.site) === this.chain.root);
    if (file?.ok) save("promises.json", "application/json", `${JSON.stringify(file.file, null, 2)}\n`);
  }

  /** Where a quote comes from, with a link to the page that shows it. */
  private citation(site: string, source: Source): HTMLElement {
    const line = element("span", `${nameIn(this.report, site)}, `);
    const link = element("a", "read it on its site") as HTMLAnchorElement;
    link.href = openable(source.url);
    line.append(link);
    return line;
  }

  private sourceLine(site: string, source: Source | null): HTMLElement {
    const line = element("p");
    if (source) line.append(`“${source.quote}” `, this.citation(site, source));
    else line.textContent = `${nameIn(this.report, site)}: no source.`;
    return line;
  }

  private pathInWords(result: Result): string {
    return result.path.map((site) => nameIn(this.report, site)).join(" → ");
  }

  /** Put both companies' words for one result side by side. */
  private showEvidence(result: Result): void {
    const side = (site: string, source: Source | null) => {
      const figure = element("figure");
      const caption = element("figcaption");
      const trying = this.changes.some((change) => change.site === site && change.promise === result.promise);
      if (trying) caption.textContent = `${nameIn(this.report, site)}, what if. Nobody has published this.`;
      else if (source) caption.append(this.citation(site, source));
      else caption.textContent = nameIn(this.report, site);
      figure.append(element("blockquote", source ? `“${source.quote}”` : "Says nothing about this."), caption);
      return figure;
    };
    const versus = element("div", "", "versus");
    versus.append(side(this.report.root, result.rootSource), side(result.supplier.site, result.supplierSource));
    const box = byId("evidence");
    box.className = result.verdict;
    box.replaceChildren(
      verdictTag(result.verdict),
      element("h3", short(result.reason)),
      ...result.notes.map((note) => element("p", `Note: ${short(note)}`)),
      versus,
      element("p", `${PROMISE_LABELS[result.promise]}: ${this.pathInWords(result)}`, "path"),
    );
  }

  private repairItem(result: Result): HTMLElement | null {
    const repair = suggestRepair(this.report, result);
    if (!repair) return null;
    const { promise } = result;
    const company = nameIn(this.report, this.report.root);
    const supplier = nameIn(this.report, result.supplier.site);
    const item = element("li");
    const advice = element("div");
    advice.append(
      verdictTag(result.verdict),
      element("h4", `${PROMISE_LABELS[promise]}, ${supplier}`),
      element("p", short(repair.askSupplier)),
    );
    if (repair.changePromise) advice.append(element("p", short(repair.changePromise)));
    const tries = element("div", "", "tries");
    const offer = (who: string, site: string, value: Change["value"] | null) => {
      if (value === null) return;
      const button = element("button", `What if ${who} changes?`, "quiet");
      button.setAttribute("type", "button");
      button.addEventListener("click", () => this.tryOut({ site, promise, value, quote: sentenceFor(promise, value) }));
      tries.append(button);
    };
    offer(supplier, result.supplier.site, repair.supplierValue);
    offer(company, this.report.root, repair.rootValue);
    if (tries.childElementCount) advice.append(tries);

    const question = element("div", "", "question");
    const text = short(repair.question);
    question.append(element("strong", `Ask ${company}`), element("p", text), copyButton("Copy this question", () => text));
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
      this.sourceLine(this.report.root, result.rootSource),
      this.sourceLine(result.supplier.site, result.supplierSource),
      element("p", this.pathInWords(result)),
    );
    why.append(sources);
    const cells = {
      Supplier: element("td", nameIn(this.report, result.supplier.site)),
      Promise: element("td", PROMISE_LABELS[result.promise]),
      Verdict: verdict,
      Promised: element("td", plainValue(result.rootValue)),
      "Supplier says": element("td", plainValue(result.supplierValue)),
      Why: why,
    };
    // The phone layout has no header row, so each cell carries its label.
    for (const [label, cell] of Object.entries(cells)) cell.dataset.label = label;
    row.append(...Object.values(cells));
    return row;
  }
}

/** Ask the visitor before reading any file in this step of the chain. */
function askToRead(hops: Hop[]): Promise<boolean> {
  const dialog = byId("agree") as HTMLDialogElement;
  byId("agree-list").replaceChildren(...hops.map(({ site, usedBy, purpose }) => {
    const item = element("li");
    item.append(element("strong", BOOK.get(site) ?? site), element("span", `Used by ${short(usedBy)}: ${purpose}`));
    return item;
  }));
  dialog.returnValue = "";
  dialog.showModal();
  return new Promise((resolve) => dialog.addEventListener("close", () => resolve(dialog.returnValue === "yes"), { once: true }));
}

export const page = new Page();

// Checking the customer's choices.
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

// Checking another company.
const say = (text: string) => { byId("find-status").textContent = text; };
let busy = false;
/** Run one check at a time, and tell the visitor what went wrong if it fails. */
async function run(work: () => Promise<void>): Promise<void> {
  if (busy) return;
  busy = true;
  try {
    await work();
  } catch (error) {
    say(`Nothing was checked: ${(error as Error).message}`);
  } finally {
    busy = false;
  }
}
const address = byId("company-address") as HTMLInputElement;
const checkAddress = () => run(async () => {
  const site = readAddress(address.value, BOOK);
  say("Reading its promises.json…");
  await page.follow([await readFile(site, BOOK)], say);
});
byId("find-form").addEventListener("submit", (event) => {
  event.preventDefault();
  void checkAddress();
});
byId("find-demo").addEventListener("click", () => {
  address.value = pages[ROOT.name]!;
  void checkAddress();
});
const paste = byId("paste") as HTMLTextAreaElement;
const checkPasted = () => run(async () => {
  let data: unknown;
  try {
    data = JSON.parse(paste.value);
  } catch {
    throw new Error("the pasted text is not JSON.");
  }
  const files = (Array.isArray(data) ? data : [data]).map((one, index) => {
    const checked = validatePromises(one);
    if (!checked.ok) throw new Error(`file ${index + 1} does not match the format: ${checked.errors.join("; ")}`);
    return checked.file;
  });
  if (files.length === 0) throw new Error("the list is empty.");
  await page.follow(files, say);
});
byId("paste-check").addEventListener("click", () => void checkPasted());

byId("forget").addEventListener("click", () => page.forget());
byId("what-if-undo").addEventListener("click", () => page.undoChanges());
byId("keep-try").addEventListener("click", () => page.tryKeepable());
byId("keep-save").addEventListener("click", () => page.saveDraft());
byId("download").addEventListener("click", () => page.download());

byId("ask-live").addEventListener("click", () => {
  const { plan, dataTypes } = customerInForm();
  const input = document.querySelector<HTMLInputElement>("#ns-input");
  if (!input) return;
  input.value = `Check Pebble HR for a customer on the ${plan} plan${dataTypes.length ? `, with this data: ${dataTypes.join(", ")}` : ""}.`;
  input.dispatchEvent(new Event("input", { bubbles: true }));
  input.focus();
});

page.open(SAVED, { plan: "standard", dataTypes: ["name", "email", "salary"] });

// The page for making a promises.json hands its draft over here.
const draft = sessionStorage.getItem(DRAFT_KEY);
if (draft && location.hash === "#draft") {
  sessionStorage.removeItem(DRAFT_KEY);
  paste.value = draft;
  paste.closest("details")!.open = true;
  void checkPasted();
}
