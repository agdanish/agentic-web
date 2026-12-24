# Flowdown: setup, rules and limits

What Flowdown is for is in the [project README](../README.md). This page covers how to run it and exactly how it decides.

## Setup

Node.js 20 or later runs the packages, the tests and the demo. The official site tools need Node.js 22.

```bash
cd flowdown
npm install
npm test            # all tests
npm run typecheck
npm run demo        # the fictional chain as a table
```

## What is here

| Path | What it is |
| --- | --- |
| `packages/schema` | `promises.schema.json` (JSON Schema), the TypeScript types and `validatePromises()` |
| `packages/checker` | `checkChain()`, which returns one result per promise per supplier |
| `demo` | Four fictional companies and the table command |
| `site-plain` | The HR company's page before the starter process |
| `site` | The same page with its agent. `site/runtime` is the official runtime, copied unchanged |
| `suppliers` | The three suppliers' agentic sites, made from `site` by `tools/make-supplier-sites.mjs` |
| `app` | The Flowdown site: asks all four agents live, then checks the chain |

## Using the checker

```ts
import { checkChain } from "@flowdown/checker";

const report = checkChain({
  root: "https://hr.example",
  files,                       // parsed promises.json files, in any order
  customer: { plan: "standard", dataTypes: ["name", "email"] },
});
```

`report.results` holds the verdicts. `report.warnings` lists missing, invalid and duplicate files, and supplier loops.

## The rules

Scope is decided first, then missing data, then the comparison.

**Scope.** A supplier is `out_of_scope` when its entry does not list the plan in force or any of the customer's data types. For a direct supplier, the plan is the customer's. Further down, it is the `supplierPlan` that the company in between buys. If no `supplierPlan` is stated, a match with the customer's plan name counts, and anything else is `not_stated`. Data types are followed down the chain: a company can only pass on data that reached it. Everything reached only through an out-of-scope supplier is out of scope too. Names are compared as text, ignoring case.

**Missing data.** If the company, the supplier or the supplier's file does not state a promise, the result is `not_stated`, never `broken`.

**Data location.** `broken` if the supplier uses a region the company did not promise. Regions are ISO country codes, `EU` or `EEA`. A country fits inside a promised `EU` or `EEA`, but `EU` does not fit inside one promised country.

**Retention.** `broken` if the supplier keeps data for more days than promised. The same number is `kept`.

**AI training.**

| The company says | Supplier: never | opt_in | opt_out | yes |
| --- | --- | --- | --- | --- |
| never | kept | kept, with a note | broken | broken |
| opt_in | kept | kept | broken | broken |
| opt_out | kept | kept | kept | broken |
| yes | kept | kept | kept | kept |

**Breach notice.** The hours of every supplier on the path are added up.

- The company's clock is `own_awareness`: `kept`, with the worst-case total, which is the suppliers' hours plus the company's own.
- The company's clock is `supplier_awareness`: `broken` if the suppliers' total is more than the promised hours.
- Any clock or time on the path is unknown: `not_stated`.

**Several routes to one supplier.** Each supplier still gets one result per promise: the most serious one, in the order `broken`, `not_stated`, `kept`, `out_of_scope`. Loops are followed once and reported. After 10,000 routes the search stops with a warning, and nothing is then called `kept` or `out_of_scope`.

## Repair suggestions

`suggestRepair(report, result)` is pure code too. For a `broken` result it gives two ways out: what to ask the supplier for, and what the company would have to promise instead. Tests apply each suggested value and check that the result becomes `kept`. For a `not_stated` result it says who has to publish what. Both come with a question the customer can send.

Each suggestion settles its own row. Another supplier can still break the same promise.

## Check any company, without a key

The page can follow a chain that nobody prepared. It reads the company's `promises.json`, then its suppliers', then theirs, straight from their sites.

- The visitor agrees before each step, and sees which addresses will be read, who named them and why.
- It reads only public https addresses, never one on a private network, even when a file names one. It sends no cookies and no referrer.
- It stops after 5 steps or 25 companies. A file that is missing, invalid or for another company is named, and its promises are `not_stated`.

A site has to allow this with `Access-Control-Allow-Origin: *` on its `promises.json`. `publish.html` helps a company make the file, and says how to publish it.

## What if, and what a company can honestly promise

- `withChanges(files, changes)` puts changed values into copies of the files. The page uses it to try a repair on the whole chain. Changed values are marked as unpublished.
- `keepablePromises(root, files)` finds, for each promise, the closest one that no supplier breaks on any plan. A test applies the result to 300 made-up chains, with loops and missing values, and finds nothing broken in any of them.

This only follows from the published files. It does not know what the company itself does.

## What changed since last time

`compareChains(root, before, after)` says which published values and suppliers changed, and which promises that broke or settled on any plan. The page remembers the last files it read for each company, in this browser only, and shows the changes on the next check. **Forget my past checks** deletes them.

A file that could not be read is never treated as a change.

## On the command line

`cli/flowdown.mjs` is one file that needs only Node.js 20 or later:

```sh
node cli/flowdown.mjs https://your-company.com
node cli/flowdown.mjs --file promises.json   # before you publish it
```

It follows the chain, checks every plan, and exits with 1 when a promise is broken, so a build can stop on it. `--strict` also fails on promises it cannot confirm. `--json` prints data for other tools. Run it on a schedule to hear when a supplier's terms change.

## For other sites' agents

Any agentic site can call Flowdown's network and use `check_promises_files`: pass the text of each `promises.json`, the first company first, with a plan and data types. It returns the verdicts, repairs and the promises the company can keep. It reads no site and keeps nothing.

## Live checks between agents

Several companies' agents answer in one turn, and any of them could send a file for another one. So the page compares each file with the one on that company's own site, and only for companies the visitor agreed to ask. If they differ, it uses the published file and says so. If the site cannot be read, it keeps the agent's file and names it as not confirmed.

The Flowdown site in `app` works like this:

1. The visitor asks its assistant to check the chain, for a plan and data types.
2. The assistant asks each company's own agent for its promises. The visitor agrees to each one on a card first.
3. Each company's agent reads its `promises.json`. The exact file goes to this page's code as private context (`sly_data`), so no model retypes it.
4. The page's own code runs the checker and shows the results. The assistant only explains them, and a second agent writes the message to a supplier.

The page then shows a map of the chain, what to do next and every verdict. **Download this report** saves all of it as one HTML file that works offline and prints.

A company that is declined or does not answer is reported as missing, and its promises are `not_stated`. Without a key, the page can still check the saved copies of the demo files.

Try it on one computer. The quickest way is Docker, from `flowdown`:

```bash
docker compose up --build
```

Docker is optional, and only for local use. It serves all five sites on ports open to this computer alone. Run the command again after a change.

Without Docker, run `npm run sites`. It serves the five sites with the headers from their `_headers` files.

Open `http://127.0.0.1:8090/`, not `localhost`: a different host name keeps your key's cookie away from the company sites. With the five sites running and Playwright installed, `node app/tests/browser_check.cjs` tests the whole flow in Chrome with a scripted model, so it needs no key. `node app/tests/accessibility_check.cjs` runs axe on the pages (WCAG 2.2 AA). GitHub runs all of these, and the official check without a real model, on every push that changes Flowdown.

`node $UPSTREAM/conformance/check_site.mjs http://127.0.0.1:8090/ --local-site` runs the official check on a running site.

After changing `app/src`, `packages` or `demo/companies`, run `npm run build`. The format's validator is compiled from `promises.schema.json`, so the pages load no schema library and need no `eval`. After changing `site` or `demo/companies`, run `UPSTREAM=<clone> node tools/make-supplier-sites.mjs`. Tests fail when the results are out of date.

The font in `app/fonts` is Literata, under the SIL Open Font License in the same folder. It is served by the page itself, so no font service sees a visitor.

## Host it

The five sites are static files, and each needs its own https address. For Netlify:

1. Make five sites, for example with `npx netlify-cli sites:create --name <name>`, and note their addresses.
2. Copy `hosts.example.json` to `hosts.json` and put the five addresses in it.
3. Run `UPSTREAM=<clone> node tools/prepare-hosting.mjs`. It writes `dist/`, with your addresses in place of localhost and the `.example` names, and builds the network again.
4. Upload each folder to its own site: `npx netlify-cli deploy --prod --dir dist/app --site <site id>`, then the same for `hr`, `email`, `backup` and `hosting`.
5. Check the public sites, as the judges will: `node $UPSTREAM/conformance/check_site.mjs https://<your app address>/`

The submission text and video plan are in [docs/submission.md](docs/submission.md). Netlify reads the `_headers` files. On another host, set the same headers yourself.

## Limits

- A live check can ask at most 4 companies per message, once each. That is the official runtime's limit, and the demo uses all 4.
- The assistant can ask only the four demo companies' agents. For other companies, the page reads their files without an agent.
- Each company's file is matched to its site address, but nothing proves who sent it. A dishonest partner could send a false file.

- It checks what companies **say**, not what they **do**.
- It is **not legal advice**. Use the results as questions to ask a vendor.
- It trusts the files. It does not check that a quote is really at its source URL.
- If a supplier in the middle of a path counts its hours from when its own supplier finds out, the added total can be higher than the real one. The result has a note when this applies.

## The site

`site` was made from `site-plain` with the official [agentify-website skill](https://github.com/cognizant-ai-labs/agentic-web/blob/main/skills/agentify-website/SKILL.md) (upstream commit `287d599`). It has one agent, `pebble_hr_assistant`, with one read-only action, `get_privacy_promises`, which returns `site/promises.json`. The agent cannot change anything, give legal advice or say what suppliers promise.

The visitor's messages and the promises file go to the model provider the visitor picks, on the visitor's own key. Other agent sites can call the network at `<site folder>/pebble_hr`. They get the same read through `site/bridge/bridge-actions.js`, and the exact file as private context (`sly_data`) in the field `promises_hr`. The file is public, so any site may ask.

`site/promises.json`, `site-plain/promises.json` and `demo/companies/hr.json` must stay the same. A test checks this.

### Run and check it

The official tools are not in this repository. Get them once, outside it:

```bash
git clone https://github.com/cognizant-ai-labs/agentic-web ../../agentic-web-upstream
UPSTREAM=../../agentic-web-upstream
```

Then, from `flowdown`:

```bash
# After changing site/pebble_hr.hocon or site/agent-manifest.json (add --check to only check)
node $UPSTREAM/skills/agentify-website/scripts/build_network.mjs site/pebble_hr.hocon --manifest site/agent-manifest.json

node $UPSTREAM/skills/agentify-website/scripts/serve_site.mjs site --port 8080

# In a second terminal
node $UPSTREAM/conformance/check_site.mjs http://localhost:8080/ --local-site
```

The check needs Chrome or Chromium, run as a normal user rather than root. Without a key it skips one real model request and can still pass. To include that request, set `CONFORMANCE_OTARI_API_KEY` in your shell. Never commit a key.

To try the chat, open the site and add a key with a low spending limit under **⚙ AI model settings**. Afterwards delete the saved setup and close the tab, because on localhost the key is also kept in a cookie.

`site/_headers` sets the headers the site needs on Netlify and compatible hosts.
