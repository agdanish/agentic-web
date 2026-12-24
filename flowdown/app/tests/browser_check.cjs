// Opens the five served sites in Chrome and runs live checks. The runtime, the consent
// cards, the bridges and the page are real. Only the model's replies are scripted, so it
// needs no key. It needs Playwright, which this project does not install.
//   node app/tests/browser_check.cjs [folder for screenshots]
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const http = require("node:http");
const { chromium } = require("playwright");

const APP = "http://127.0.0.1:8090/";
const PARTNERS = ["pebble_hr", "larkpost_email", "cellarstone_backup", "tidewell_hosting"];
const CUSTOMER = { plan: "standard", dataTypes: ["name", "email", "salary"] };

/** Answer one model request the way a well-behaved model would. */
function reply(body) {
  const names = (body.tools || []).map((tool) => tool.function.name);
  const lastUser = body.messages.map((message) => message.role).lastIndexOf("user");
  const results = body.messages.slice(lastUser).filter((message) => message.role === "tool");
  const call = (name, args) => ({ name, args });
  if (names.includes("website_get_fixes")) {
    if (results.length === 0) return { calls: [call("website_get_fixes", {})] };
    return { text: `WRITTEN ${results.at(-1).content}` };
  }
  if (names.includes("website_check_privacy_chain")) {
    if (body.messages[lastUser].content.includes("Write the message")) {
      return results.length === 0 ? { calls: [call("message_writer", { request: "A message to Cellarstone Backup about AI training." })] } : { text: results.at(-1).content };
    }
    if (results.length === 0) return { calls: PARTNERS.map((name) => call(name, { request: "What are your published privacy promises?" })) };
    if (results.length === PARTNERS.length) return { calls: [call("website_check_privacy_chain", CUSTOMER)] };
    return { text: `CHECKED ${results.at(-1).content}` };
  }
  if (!names.includes("website_get_privacy_promises")) return { text: "NO TOOL SHARED" };
  return results.length === 0 ? { calls: [call("website_get_privacy_promises", {})] } : { text: "Here are our promises." };
}

function stream({ text, calls }) {
  const delta = calls
    ? { role: "assistant", tool_calls: calls.map(({ name, args }, index) => ({ index, id: `c${index}-${name}`, type: "function", function: { name, arguments: JSON.stringify(args) } })) }
    : { role: "assistant", content: text };
  const chunk = (choice) => `data: ${JSON.stringify({ id: "x", object: "chat.completion.chunk", created: 1, model: "scripted", choices: [{ index: 0, ...choice }] })}\n\n`;
  return `${chunk({ delta, finish_reason: null })}${chunk({ delta: {}, finish_reason: calls ? "tool_calls" : "stop" })}data: [DONE]\n\n`;
}

/** Serve the scripted model on this computer, as a local model server would. */
async function startModel() {
  const server = http.createServer(async (request, response) => {
    const cors = { "access-control-allow-origin": "*", "access-control-allow-headers": "*, authorization, content-type", "access-control-allow-methods": "*" };
    if (request.method !== "POST" || !request.url.endsWith("/chat/completions")) return response.writeHead(request.method === "OPTIONS" ? 204 : 404, cors).end();
    let body = "";
    for await (const part of request) body += part;
    response.writeHead(200, { ...cors, "content-type": "text/event-stream" }).end(stream(reply(JSON.parse(body))));
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  return server;
}

const summaryOf = async (page) => `${await page.locator("#result-summary").textContent()}. ${await page.locator("#result-origin").textContent()}`;

async function liveCheck(browser, model, declined) {
  const page = await (await browser.newContext({ viewport: { width: 1200, height: 900 } })).newPage();
  const contacted = new Set();
  page.on("request", (request) => { const { port, hostname } = new URL(request.url()); if (hostname === "localhost") contacted.add(port); });
  await page.goto(APP);
  await page.locator('#agent-app input[type="password"]').first().fill("scripted-key-not-real");
  await page.locator("#ns-router").evaluate((input) => { input.closest("details").open = true; });
  await page.locator("#ns-router").fill(model);
  await page.locator("#ns-model").fill("scripted");
  // Saving reloads the page.
  await Promise.all([page.waitForEvent("load"), page.getByRole("button", { name: "Save and start" }).click()]);
  await page.locator("#ns-input").waitFor();
  await page.getByRole("button", { name: "Write the question for me" }).click();
  assert.equal(await page.locator("#ns-input").inputValue(), "Check Pebble HR for a customer on the standard plan, with this data: name, email, salary.");
  await page.getByRole("button", { name: "Send" }).click();
  for (let index = 0; index < PARTNERS.length; index += 1) {
    const card = page.locator(".ns-consent:has(.ns-consent-actions)").last();
    await card.waitFor({ timeout: 15000 });
    if (index === 0) assert.equal(contacted.size, 0, "a company was contacted before the visitor agreed");
    const decline = declined && (await card.textContent()).includes(declined);
    await card.getByRole("button", { name: decline ? "Decline" : "Allow", exact: !decline }).click();
    await page.waitForTimeout(100);
  }
  await page.locator("#live-done").waitFor({ timeout: 30000 });
  const rows = await page.locator("#result-rows tr").evaluateAll((all) => all.map((row) => [...row.cells].slice(0, 3).map((cell) => cell.textContent).join(" | ")));
  return { page, rows, summary: await summaryOf(page) };
}

/** Read the demo sites live, without a key. Agrees to each step until the one that names "refuse". */
async function followDemo(browser, refuse) {
  const page = await (await browser.newContext({ viewport: { width: 1280, height: 900 }, acceptDownloads: true })).newPage();
  const read = [];
  page.on("request", (request) => { if (new URL(request.url()).hostname === "localhost") read.push(request.url()); });
  await page.goto(APP);
  assert.deepEqual(read, [], "a company was contacted before the visitor asked");
  await page.getByRole("button", { name: "Read the demo sites live" }).click();
  const dialog = page.locator("#agree");
  const steps = [];
  for (let step = 0; step < 2; step += 1) {
    await dialog.waitFor();
    const named = await dialog.locator("#agree-list strong").allTextContents();
    steps.push(named);
    for (const site of named) assert.ok(!read.some((url) => url.startsWith(site)), `${site} was read before the visitor agreed`);
    const last = refuse && (await dialog.textContent()).includes(refuse);
    await dialog.getByRole("button", { name: last ? "Stop here" : "Read them" }).click();
    if (last) break;
    // Either the next step asks about other sites, or the results are in.
    await page.waitForFunction((before) => (document.querySelector("#agree").open && !document.querySelector("#agree-list").textContent.includes(before))
      || document.querySelector("#result-origin").textContent.includes("Read live"), named[0]);
  }
  await page.waitForFunction(() => document.querySelector("#result-origin").textContent.includes("Read live"));
  assert.ok(read.every((url) => url.endsWith("/promises.json")), "more than the public file was read");
  return { page, steps, read };
}

async function newIdeas(browser, folder) {
  const { page, steps, read } = await followDemo(browser);
  assert.deepEqual(steps, [["http://localhost:8081/", "http://localhost:8083/"], ["http://localhost:8082/"]]);
  assert.equal(read.length, 4);
  assert.match(await summaryOf(page), /^2 broken promises .*Read live from 4 files, without AI\.$/);

  const refused = await followDemo(browser, "Backup");
  assert.equal(refused.read.length, 3);
  assert.match(await summaryOf(refused.page), /^No broken promises .*Not read: Cellarstone Backup \(you chose not to read it\)\.$/);

  // What if: one supplier's change, then the whole company's promises.
  await page.locator("#result-repairs li", { hasText: "AI training" }).getByRole("button", { name: "What if Cellarstone Backup changes?" }).click();
  assert.match(await summaryOf(page), /^1 broken promise /);
  assert.match(await page.locator("#what-if").textContent(), /Cellarstone Backup, AI training: Never/);
  await page.locator("#what-if-undo").click();
  assert.match(await summaryOf(page), /^2 broken promises /);
  assert.match(await page.locator("#keep-list").textContent(), /Retention90 days.*AI trainingYes/);
  if (folder) await page.screenshot({ path: `${folder}/top.png`, fullPage: true });
  await page.locator("#keep-try").click();
  for (const plan of ["Standard", "Enterprise"]) {
    await page.getByText(plan, { exact: true }).click();
    assert.match(await summaryOf(page), /^No broken promises /);
  }
  if (folder) await page.screenshot({ path: `${folder}/what-if.png` });
  const [draft] = await Promise.all([page.waitForEvent("download"), page.locator("#keep-save").click()]);
  assert.equal(JSON.parse(readFileSync(await draft.path(), "utf8")).promises.retention.value, 30);

  // A supplier changes its terms between two checks: put a softer copy in the past.
  await page.evaluate(() => {
    const key = "flowdown-check:https://hr.example";
    const past = JSON.parse(localStorage.getItem(key));
    past.files.find((file) => file.site === "https://backup.example").promises.aiTraining.value = "never";
    localStorage.setItem(key, JSON.stringify(past));
  });
  await page.getByRole("button", { name: "Read the demo sites live" }).click();
  for (const port of ["8081", "8082"]) {
    await page.waitForFunction((text) => document.querySelector("#agree").open && document.querySelector("#agree-list").textContent.includes(text), port);
    await page.locator("#agree").getByRole("button", { name: "Read them" }).click();
  }
  await page.locator("#changes").waitFor();
  assert.match(await page.locator("#changes-list").textContent(), /AI training is now broken by Cellarstone Backup\..*changed AI training from “Never” to “Yes”/);
  if (folder) await page.locator("#results").screenshot({ path: `${folder}/changes.png` });
  await page.getByRole("button", { name: "Forget my past checks" }).click();
  assert.equal(await page.evaluate(() => Object.keys(localStorage).some((key) => key.startsWith("flowdown-check:"))), false);

  await page.locator("#company-address").fill("https://192.168.0.1");
  await page.getByRole("button", { name: "Check its chain" }).click();
  assert.match(await page.locator("#find-status").textContent(), /public website/);
}

/** Make a file for a new company that buys from the demo's email company, and check it. */
async function makeFile(browser, folder) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  await page.goto(`${APP}publish.html`);
  assert.equal(await page.locator("#save").isDisabled(), true);
  const sent = await page.evaluate((url) => fetch(url).then(() => "sent", () => "refused"), `${APP}links.json`);
  assert.equal(sent, "refused", "the file page could send what is typed");
  await page.locator('[name="company"]').fill("Acme <b>Notes</b>");
  await page.locator('[name="site"]').fill("https://acme.example");
  await page.locator('[name="aiTraining"]').selectOption("never");
  await page.locator('[name="aiTraining-quote"]').fill("We never train AI on your notes.");
  assert.match(await page.locator("#problems").textContent(), /AI training: check the page that says it/);
  await page.locator('[name="aiTraining-url"]').fill("https://acme.example/privacy");
  for (const [name, value] of [["site", "https://email.example"], ["purpose", "Sending email"], ["data", "email"], ["plans", "team"], ["plan", "business"]]) await page.locator(`[name="supplier-${name}"]`).fill(value);
  assert.equal(await page.locator("#state").textContent(), "Ready to publish.");
  if (folder) await page.screenshot({ path: `${folder}/publish.png`, fullPage: true });
  await page.locator("#check").click();
  for (let step = 0; step < 2; step += 1) {
    await page.waitForFunction((n) => document.querySelector("#agree")?.open && document.querySelector("#agree-list").textContent.includes(n), ["8081", "8082"][step]);
    await page.locator("#agree").getByRole("button", { name: "Read them" }).click();
  }
  await page.waitForFunction(() => document.querySelector("#result-origin").textContent.includes("Read live"));
  assert.match(await summaryOf(page), /^1 broken promise on the team plan. Acme <b>Notes<\/b>\. Your data: email\. /);
  assert.equal(await page.locator("#results b").count(), 0, "a company's text became HTML");
  const phone = await browser.newPage({ viewport: { width: 390, height: 800 } });
  await phone.goto(`${APP}publish.html`);
  assert.equal(await phone.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, "the file page scrolls sideways on a phone");
}

(async () => {
  const folder = process.argv[2];
  const server = await startModel();
  const model = `http://127.0.0.1:${server.address().port}/v1`;
  const browser = await chromium.launch();
  try {
    const [all, partial, saved] = await Promise.all([
      liveCheck(browser, model),
      liveCheck(browser, model, "Cellarstone"),
      browser.newPage({ viewport: { width: 390, height: 800 } }),
      newIdeas(browser, folder),
      makeFile(browser, folder),
    ]);
    console.log(`All four agree:\n  ${all.summary}\n  ${all.rows.join("\n  ")}`);
    assert.equal(all.rows.length, 12);
    assert.deepEqual(all.rows.slice(0, 2), [
      "Cellarstone Backup | Retention | Broken",
      "Cellarstone Backup | AI training | Broken",
    ]);
    assert.match(all.summary, /^2 broken promises .*Live: sent by the agents of Pebble HR, Larkpost Email, Cellarstone Backup, Tidewell Hosting\. Each file matches the one on the company's own site\.$/);

    console.log(`Backup company declined:\n  ${partial.summary}`);
    assert.match(partial.summary, /^No broken promises .*Not received: Cellarstone Backup\.$/);
    assert.equal(partial.rows.filter((row) => row.endsWith("Not stated")).length, 5);

    await saved.goto(APP);
    assert.match(await summaryOf(saved), /^2 broken promises on the standard plan.*No company was contacted\.$/);
    assert.match(await saved.locator("#evidence").textContent(), /We never use customer data to train AI.*We use stored content to train/);
    await saved.locator("#chain button.promise").first().click();
    assert.match(await saved.locator("#evidence").textContent(), /Larkpost Email does not state this/);
    await saved.getByText("Enterprise", { exact: true }).click();
    assert.match(await summaryOf(saved), /on the enterprise plan/);
    await saved.getByText("Standard", { exact: true }).click();
    assert.equal(await saved.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, "the page scrolls sideways on a phone");
    assert.equal(await all.page.locator("#chain .company").count(), 4);
    assert.equal(await all.page.locator("#result-repairs li").count(), 3);

    const [download] = await Promise.all([all.page.waitForEvent("download"), all.page.locator("#download").click()]);
    const file = await download.path();
    const report = await browser.newPage();
    await report.setContent(readFileSync(file, "utf8"));
    assert.equal(await report.locator("#result-rows tr").count(), 12);
    assert.equal(await report.locator("svg rect").count(), 4);
    assert.equal(await report.locator("script, button, #what-if, details:not([open])").count(), 0);
    assert.match(await report.locator("body").textContent(), /not legal advice/);
    // The second agent writes from the page's own facts.
    await all.page.locator("#ns-input").fill("Write the message to the supplier about AI training.");
    await all.page.getByRole("button", { name: "Send" }).click();
    const written = all.page.locator("#ns-msgs .ns-msg", { hasText: "WRITTEN" }).last();
    await written.waitFor({ timeout: 15000 });
    assert.match(await written.textContent(), /askThrough.{1,12}Larkpost Email.*We use stored content to train/s);

    // Changing the form after a live check uses the agents' files again.
    await all.page.getByText("Enterprise", { exact: true }).click();
    assert.match(await summaryOf(all.page), /enterprise plan.*Live: sent by/);
    await all.page.getByText("Standard", { exact: true }).click();
    if (folder) {
      await report.screenshot({ path: `${folder}/report.png`, fullPage: true });
      await saved.screenshot({ path: `${folder}/phone-full.png`, fullPage: true });
      await all.page.screenshot({ path: `${folder}/live.png`, fullPage: true });
      await saved.screenshot({ path: `${folder}/phone.png` });
    }
    console.log("OK");
  } finally {
    await browser.close();
    server.close();
  }
})().catch((error) => { console.error(error); process.exitCode = 1; });
