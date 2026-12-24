# Submission draft

A draft to edit before submitting. Due 11 January 2027, 9:30 pm IST. Replace the `<...>` parts once the sites are public.

## Tagline

Find the broken privacy promise in a software supply chain.

## Description

**The problem.** An HR company promises never to train AI on your data. Its email supplier promises the same. The email supplier's backup company trains AI on everything it stores. Each company looks fine alone, so the conflict only shows when you compare the whole chain.

**What Flowdown does.** Each company publishes a small `promises.json` file on its own site and has its own agent. Flowdown follows the chain from one company to the next, asking the visitor before each step. The page then shows every kept, broken and missing promise, with both companies' words side by side.

**What is new.**

- **Try the fix first.** "What if the backup company stops training AI?" One click checks the whole chain again.
- **The promise you can keep.** Flowdown works out the closest promise that every supplier supports on every plan, with wording ready to publish.
- **It works for any company** that publishes the file, without an AI key. A form makes the file in a few minutes.
- **Other teams' agents can use it.** Any agentic site can call Flowdown's checker.
- **It keeps watching.** Flowdown shows what a supplier changed since the last check and which promise that broke. A command-line version can stop a company's build.
- **Agents are not taken at their word.** Each file an agent sends is compared with the one on that company's own site.

**Who it is for.** Small software companies that answer customers' privacy questions, and the customers who ask them. Under GDPR Article 28(4), a processor has to pass its data protection duties on to its own suppliers, so a gap in the chain is its problem too.

**Why the agentic web.** The facts belong to the companies, so each company's own agent answers for it. There is no central database, and no backend.

**No AI in the verdicts.** Agents fetch and explain. Plain code decides. The files travel as private context between agents, so no model retypes a value, and the same files always give the same verdicts. Missing information is never called broken.

**Built with.** Neuro SAN networks in the browser on the challenge's official runtime, TypeScript, Ajv and Vitest.

**Limits.** The four companies are fictional. Flowdown compares what companies say, not what they do. It is not legal advice.

## Video, under two minutes

The rules ask for a public YouTube video under two minutes that shows the project in a browser and has you explaining it. This plan is 1:45.

1. The problem: read the two AI training quotes side by side, and follow the red line on the map. (20 s)
2. **Read the demo sites live**, agree to each step, no key needed. (20 s)
3. **What if Cellarstone Backup changes?** One broken promise disappears. (15 s)
4. **What Pebble HR can honestly promise**, then **Try these on the map**. (20 s)
5. Ask the agents: agree to each company, then have it write the message to the supplier. (25 s)
6. Close: make your own file. (5 s)

## Row for the official directory

In `docs/agentic_websites.md` of `cognizant-ai-labs/agentic-web`:

```text
| <app address> | Flowdown | Checks whether a software company's privacy promises hold up against its suppliers' terms, and their suppliers'. Follows the chain live without a key or through each company's own agent, tries out fixes, and finds the promises a company can really keep. Callable by peers: its bridge shares the checker. | <Devpost team> | [Link](<app address>/flowdown.network.json) |
```

## Before submitting

- [ ] A live check with a real model works
- [ ] The five sites are public on https
- [ ] `check_site.mjs` ends with `Result: PASS` on the public app address
- [ ] The sites stay up until judging ends
