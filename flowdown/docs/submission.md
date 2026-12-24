# Submission draft

A draft to edit before submitting. Due 11 January 2027, 9:30 pm IST. Replace the `<...>` parts once the sites are public.

## Tagline

Find the broken privacy promise in a software supply chain.

## Description

**The problem.** An HR company promises never to train AI on your data. Its email supplier promises the same. The email supplier's backup company trains AI on everything it stores. Each company looks fine alone, so the conflict only shows when you compare the whole chain.

**What Flowdown does.** Each company publishes a small `promises.json` file on its own site and has its own agent. Flowdown's agent asks each company's agent for that file, after the visitor agrees. The page then shows every kept, broken and missing promise, with both companies' words side by side, and a question ready to send.

**Why the agentic web.** The facts belong to the companies, so each company's own agent answers for it. There is no central database, and no backend.

**No AI in the verdicts.** Agents fetch and explain. Plain code decides. The files travel as private context between agents, so no model retypes a value, and the same files always give the same verdicts. Missing information is never called broken.

**Built with.** Neuro SAN networks in the browser on the challenge's official runtime, TypeScript, Ajv and Vitest.

**Limits.** The four companies are fictional. Flowdown compares what companies say, not what they do. It is not legal advice.

## Video, about two minutes

1. Open the page. Read the two quotes on AI training side by side. (20 s)
2. Follow the red line on the map: HR, email, backup. (15 s)
3. Press **Write the question for me** and send it. Agree to each company, and show that nothing is contacted before that. (45 s)
4. Show the live results on the map, then switch to **Enterprise**: the hosting company comes into scope. (20 s)
5. Copy a question, then download the report. (20 s)

## Row for the official directory

In `docs/agentic_websites.md` of `cognizant-ai-labs/agentic-web`:

```text
| <app address> | Flowdown | Checks whether a software company's privacy promises hold up against its suppliers' terms, and their suppliers'. Asks each company's own agent, then plain code decides the verdicts. | <Devpost team> | [Link](<app address>/flowdown.network.json) |
```

## Before submitting

- [ ] A live check with a real model works
- [ ] The five sites are public on https
- [ ] `check_site.mjs` ends with `Result: PASS` on the public app address
- [ ] The sites stay up until judging ends
