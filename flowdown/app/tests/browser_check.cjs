// Opens the five served sites in Chrome and runs live checks. The runtime, the consent
// cards, the bridges and the page are real. Only the model's replies are scripted, so it
// needs no key. It needs Playwright, which this project does not install.
//   node app/tests/browser_check.cjs [folder for screenshots]
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const http = require("node:http");
const { chromium } = require("playwright");

const APP = "http://127.0.0.1:8090/";
const PARTNERS = ["pebble_hr", "larkpost_email", "cellarstone_backup", "ridgeline_hosting"];
const CUSTOMER = { plan: "standard", dataTypes: ["name", "email", "salary"] };

/** Answer one model request the way a well-behaved model would. */
function reply(body) {
  const names = (body.tools || []).map((tool) => tool.function.name);
  const lastUser = body.messages.map((message) => message.role).lastIndexOf("user");
  const results = body.messages.slice(lastUser).filter((message) => message.role === "tool");
  const call = (name, args) => ({ name, args });
  if (names.includes("website_check_privacy_chain")) {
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
  await page.getByRole("button", { name: "Save and start" }).click();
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
    ]);
    console.log(`All four agree:\n  ${all.summary}\n  ${all.rows.join("\n  ")}`);
    assert.equal(all.rows.length, 12);
    assert.deepEqual(all.rows.slice(0, 2), [
      "Cellarstone Backup | Retention | Broken",
      "Cellarstone Backup | AI training | Broken",
    ]);
    assert.match(all.summary, /^2 broken promises .*Live: sent by the agents of Pebble HR, Larkpost Email, Cellarstone Backup, Ridgeline Hosting\.$/);

    console.log(`Backup company declined:\n  ${partial.summary}`);
    assert.match(partial.summary, /^No broken promises .*Not received: Cellarstone Backup\.$/);
    assert.equal(partial.rows.filter((row) => row.endsWith("Not stated")).length, 5);

    await saved.goto(APP);
    assert.match(await summaryOf(saved), /^2 broken promises on the standard plan.*No agent was asked\.$/);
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
    assert.equal(await report.locator("script, button, details:not([open])").count(), 0);
    assert.match(await report.locator("body").textContent(), /not legal advice/);
    // Changing the form after a live check uses the agents' files again.
    await all.page.getByText("Enterprise", { exact: true }).click();
    assert.match(await summaryOf(all.page), /enterprise plan.*Live: sent by/);
    await all.page.getByText("Standard", { exact: true }).click();
    if (folder) {
      const top = await browser.newPage({ viewport: { width: 1280, height: 900 } });
      await top.goto(APP);
      await top.screenshot({ path: `${folder}/top.png`, fullPage: true });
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
