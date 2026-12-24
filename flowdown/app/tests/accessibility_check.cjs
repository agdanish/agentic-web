// Checks the served pages with axe-core, against WCAG 2.2 AA and its best practices.
// Run "npm run sites" first. It needs Playwright, which this project does not install.
//   node app/tests/accessibility_check.cjs
const { chromium } = require("playwright");

const APP = "http://127.0.0.1:8090/";
const PAGES = [[APP, 1280], [APP, 390], [`${APP}publish.html`, 1280], [`${APP}publish.html`, 390], ["http://localhost:8080/", 1280], ["http://localhost:8081/", 390]];

(async () => {
  const browser = await chromium.launch();
  try {
    // The file page forbids other scripts, so the audit has to be let in.
    const context = await browser.newContext({ bypassCSP: true });
    const found = await Promise.all(PAGES.map(async ([url, width]) => {
      const page = await context.newPage();
      await page.setViewportSize({ width, height: 900 });
      await page.goto(url);
      if (url === APP) {
        await page.locator("#ns-input").waitFor();
        await page.locator("#all-results").evaluate((details) => { details.open = true; });
      }
      await page.addScriptTag({ path: require.resolve("axe-core") });
      const { violations } = await page.evaluate(() => window.axe.run(document, { runOnly: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"] }));
      return violations.map(({ id, impact, nodes }) => `${url} at ${width}: ${impact}, ${id}: ${nodes.map((node) => node.target.join(" ")).join("; ")}`);
    }));
    const all = found.flat();
    console.log(all.length ? all.join("\n") : `OK: axe found nothing on ${PAGES.length} pages`);
    process.exitCode = all.length ? 1 : 0;
  } finally {
    await browser.close();
  }
})().catch((error) => { console.error(error); process.exitCode = 1; });
