// Runs the published network and the site's action on the real runtime, with a scripted
// model in place of an LLM provider and promises.json read from disk.
import { readFileSync } from "node:fs";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { ActionRegistry } from "../runtime/actions.js";
import { AgentNetwork, validateNetwork } from "../runtime/kernel.js";
import { runAgent } from "../runtime/runner.js";
import { TraceBus } from "../runtime/trace.js";
import { registerActions } from "../site-actions.js";
import { registerActions as registerBridgeActions } from "../bridge/bridge-actions.js";
import { ScriptedModel } from "./scripted_model.mjs";

const read = (file) => readFileSync(new URL(`../${file}`, import.meta.url), "utf8");
const BASE = "http://localhost:8080";
const NETWORK = "pebble_hr";
const TOOL = "website_get_privacy_promises";
const promises = JSON.parse(read("promises.json"));
const manifest = JSON.parse(read("agent-manifest.json"));

beforeEach(() => {
  vi.stubGlobal("fetch", async (url) => {
    expect(url).toBe(new URL("../promises.json", import.meta.url).href);
    return new Response(read("promises.json"));
  });
});
afterEach(() => vi.unstubAllGlobals());

async function ask(model, question) {
  const network = new AgentNetwork(JSON.parse(read(`${NETWORK}.network.json`)), NETWORK);
  const actions = new ActionRegistry();
  await registerActions({ register: actions.register.bind(actions, { base: BASE, network: NETWORK }) });
  return runAgent({
    network, manifest, actions, baseOrigin: BASE, displayOrigin: "localhost:8080", trace: new TraceBus(),
    isTop: true, frontMan: network.findFrontMan(), history: [], llm: model,
  }, network.findFrontMan(), question, null, []);
}

it("publishes a network the runtime accepts, with the manifest's front agent", () => {
  const network = new AgentNetwork(JSON.parse(read(`${NETWORK}.network.json`)), NETWORK);
  expect(() => validateNetwork(network)).not.toThrow();
  expect(network.findFrontMan()).toBe(manifest.networks[0].front_man);
  expect(manifest.actions.agentTools).toEqual(["get_privacy_promises"]);
});

it("gives the agent the whole promises.json", async () => {
  const model = new ScriptedModel([{ tool: TOOL }, { text: "We never use customer data to train AI." }]);
  const answer = await ask(model, "Do you train AI on our data?");
  expect(model.toolNames(0)).toContain(TOOL);
  expect(model.toolResults(1)[0]).toMatchObject({ status: "succeeded", result: { ok: true, promises } });
  expect(answer.text).toContain("never");
});

it("tells the agent when promises.json cannot be read", async () => {
  vi.stubGlobal("fetch", async () => new Response("", { status: 404 }));
  const model = new ScriptedModel([{ tool: TOOL }, { text: "I could not read the promises." }]);
  await ask(model, "Do you train AI on our data?");
  expect(model.toolResults(1)[0].result).toEqual({
    ok: false, reason: "promises.json answered 404, so the promises are not available now.",
  });
});

it("shares the exact file with other sites as private context the agent may send up", async () => {
  const actions = new ActionRegistry();
  registerBridgeActions({ register: actions.register.bind(actions, { base: BASE, network: NETWORK }) });
  const [shared] = actions.catalog({ base: BASE, network: NETWORK });
  expect(actions.entries.get(shared.ref)).toMatchObject({ name: "get_privacy_promises", effect: "read", availability: "bridge", callerOrigins: ["*"] });
  const [receipt] = await actions.execute(actions.prepare({ kind: "action", action: shared.ref, arguments: {} }), async () => true, "test");
  expect(receipt.slyData).toEqual({ promises_hr: promises });
  const front = JSON.parse(read(`${NETWORK}.network.json`)).tools[0];
  expect(front.allow.to_upstream.sly_data).toEqual(["promises_hr"]);
});

it("publishes the file the demo checks, and quotes it word for word on the page", () => {
  expect(promises).toEqual(JSON.parse(read("../demo/companies/hr.json")));
  expect(JSON.parse(read("../site-plain/promises.json"))).toEqual(promises);
  for (const page of [read("index.html"), read("../site-plain/index.html")]) {
    for (const { sourceQuote } of Object.values(promises.promises)) expect(page).toContain(`<dd>${sourceQuote}</dd>`);
  }
});
