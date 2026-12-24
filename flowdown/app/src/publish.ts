import { PROMISE_LABELS } from "@flowdown/checker";
import { PROMISE_NAMES, validatePromises, type AiTraining, type ClockStart, type PromiseName, type PromisesFile } from "@flowdown/schema";
import { element, save } from "./dom.ts";
import { DRAFT_KEY, sentenceFor } from "./words.ts";

const byId = (id: string) => document.getElementById(id)!;
const form = byId("maker") as HTMLFormElement;

const HELP: Record<PromiseName, string> = {
  dataLocation: "Two-letter country codes, or EU or EEA, with commas between them. Example: EU, US",
  retention: "Days until customer data is deleted after the contract ends",
  aiTraining: "Is customer data used to train AI, by you or for you?",
  breachNotice: "Hours until you tell customers about a breach",
};
const TRAINING: Record<AiTraining, string> = { never: "Never", opt_in: "Only if the customer agrees", opt_out: "Unless the customer opts out", yes: "Yes" };
const CLOCK: Record<ClockStart, string> = { own_awareness: "When we find out", supplier_awareness: "When our supplier finds out", not_stated: "We do not say" };

function field(label: string, control: HTMLElement, help = "", wide = false): HTMLElement {
  const box = element("label", label, wide ? "wide" : "");
  if (help) box.append(element("small", help));
  box.append(control);
  return box;
}

function input(name: string, type = "text", placeholder = ""): HTMLInputElement {
  const made = element("input") as HTMLInputElement;
  Object.assign(made, { type, name, placeholder });
  if (type === "number") made.min = "0";
  return made;
}

function select(name: string, options: Record<string, string>): HTMLSelectElement {
  const made = element("select") as HTMLSelectElement;
  made.name = name;
  for (const [value, label] of Object.entries(options)) {
    const option = element("option", label) as HTMLOptionElement;
    option.value = value;
    made.append(option);
  }
  return made;
}

function group(title: string, ...fields: HTMLElement[]): HTMLElement {
  const made = element("fieldset");
  made.append(element("legend", title), ...fields);
  return made;
}

function promiseFields(name: PromiseName): HTMLElement {
  const value = name === "aiTraining" ? select(name, { "": "We do not say", ...TRAINING })
    : name === "dataLocation" ? input(name) : input(name, "number");
  const fields = [field("What you promise", value, HELP[name], name !== "breachNotice")];
  if (name === "breachNotice") fields.push(field("When the clock starts", select("clockStart", CLOCK), "From when you count those hours"));
  return group(PROMISE_LABELS[name], ...fields,
    field("Your exact words", input(`${name}-quote`), "Copy the sentence from your privacy page", true),
    field("The page that says it", input(`${name}-url`, "text", "https://your-company.com/privacy"), "", true));
}

function supplierFields(): HTMLElement {
  const made = group("Supplier",
    field("Web address", input("supplier-site", "text", "https://supplier.com")),
    field("What it does for you", input("supplier-purpose", "text", "Sending email")),
    field("Customer data it gets", input("supplier-data", "text", "name, email"), "With commas between them"),
    field("Your plans that use it", input("supplier-plans", "text", "standard, enterprise"), "With commas between them"),
    field("The plan you buy from it", input("supplier-plan"), "Optional. Use the supplier's own name for it.", true));
  made.className = "supplier";
  const remove = element("button", "Remove this supplier", "quiet");
  remove.setAttribute("type", "button");
  remove.addEventListener("click", () => {
    made.remove();
    update();
    byId("add-supplier").focus();
  });
  made.append(remove);
  return made;
}

const list = (text: string) => [...new Set(text.split(",").map((item) => item.trim()).filter(Boolean))];

/** The file as the form describes it now. It can be incomplete, and validatePromises() says how. */
function draft(): unknown {
  const text = (name: string, from: ParentNode = form) => (from.querySelector(`[name="${name}"]`) as HTMLInputElement).value.trim();
  const values: Record<PromiseName, unknown> = {
    dataLocation: list(text("dataLocation").toUpperCase()),
    retention: Number(text("retention")),
    aiTraining: text("aiTraining"),
    breachNotice: { hours: Number(text("breachNotice")), clockStart: text("clockStart") },
  };
  const today = new Date();
  return {
    schemaVersion: "0.1",
    company: text("company"),
    site: text("site"),
    lastUpdated: [today.getFullYear(), today.getMonth() + 1, today.getDate()].map((part) => String(part).padStart(2, "0")).join("-"),
    promises: Object.fromEntries(PROMISE_NAMES.map((name) => [name, text(name) === "" ? { value: "not_stated" }
      : { value: values[name], sourceUrl: text(`${name}-url`), sourceQuote: text(`${name}-quote`) }])),
    suppliers: [...form.querySelectorAll(".supplier")].map((box) => ({
      site: text("supplier-site", box), purpose: text("supplier-purpose", box),
      dataTypes: list(text("supplier-data", box)), plans: list(text("supplier-plans", box)),
      ...(text("supplier-plan", box) && { supplierPlan: text("supplier-plan", box) }),
    })),
  };
}

const FIELD_NAMES: Record<string, string> = {
  company: "the name", site: "the web address, starting with https://", sourceUrl: "the page that says it, starting with https://", sourceQuote: "your exact words",
  purpose: "what it does for you", dataTypes: "the customer data it gets", plans: "your plans that use it", value: "what you promise",
};

/** The format's errors as things to fill in, one per field. */
function problemsIn(errors: string[]): string[] {
  return [...new Set(errors.map((error) => {
    const path = error.split(" ")[0]!.split("/").slice(1);
    const fieldName = [...path].reverse().find((part) => part in FIELD_NAMES);
    const where = path[0] === "promises" ? PROMISE_LABELS[path[1] as PromiseName] : path[0] === "suppliers" ? `Supplier ${Number(path[1]) + 1}` : "Your company";
    return fieldName ? `${where}: check ${FIELD_NAMES[fieldName]}.` : `${where}: ${error}`;
  }))];
}

let valid = false;

function update(): void {
  const file = draft();
  const checked = validatePromises(file);
  valid = checked.ok;
  byId("preview").textContent = JSON.stringify(file, null, 2);
  byId("state").textContent = checked.ok ? "Ready to publish." : "Not complete yet:";
  byId("problems").replaceChildren(...(checked.ok ? [] : problemsIn(checked.errors).slice(0, 6).map((problem) => element("li", problem))));
  for (const id of ["check", "save"]) (byId(id) as HTMLButtonElement).disabled = !checked.ok;
  // Suggest words for a promise that has a value and no quote yet.
  for (const name of PROMISE_NAMES) {
    const { value } = (file as PromisesFile).promises[name];
    const quote = form.querySelector<HTMLInputElement>(`[name="${name}-quote"]`)!;
    quote.placeholder = value === "not_stated" ? "" : `For example: ${sentenceFor(name, value)}`;
  }
}

byId("promises").append(...PROMISE_NAMES.map(promiseFields));
byId("suppliers").append(supplierFields());
byId("add-supplier").addEventListener("click", () => {
  const made = supplierFields();
  byId("suppliers").append(made);
  update();
  made.querySelector("input")!.focus();
});
form.addEventListener("input", update);
form.addEventListener("submit", (event) => event.preventDefault());
byId("save").addEventListener("click", () => {
  if (valid) save("promises.json", "application/json", `${JSON.stringify(draft(), null, 2)}\n`);
});
byId("check").addEventListener("click", () => {
  if (!valid) return;
  sessionStorage.setItem(DRAFT_KEY, JSON.stringify(draft(), null, 2));
  location.href = "index.html#draft";
});
update();
