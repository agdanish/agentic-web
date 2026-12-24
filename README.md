# Flowdown

**Find the broken privacy promise in a software supply chain.**

A company can promise its customers more than its suppliers have agreed to deliver. Each company looks fine alone. The conflict only shows when you compare the whole chain.

Flowdown compares a company's published promises with those of its suppliers, and their suppliers.

> Example: an HR company promises never to train AI on your data. Its supplier's supplier does.

Built for the Cognizant Open Agentic Web Challenge.

## Status

Phase 1, done:

- `promises.json`: an open format for publishing privacy promises
- A checker that finds conflicts across a supplier chain
- Four fictional demo companies
- One minimal agentic website

Phase 2, done:

- Live agent-to-agent checks: all four companies have their own agent, and Flowdown asks each one
- A supplier map, repair suggestions and a downloadable report
- Check any company by its web address, without an AI key, one agreed step at a time
- "What if": try a repair on the whole chain before asking for it
- The closest promises a company can honestly make, given what its suppliers publish
- A page that makes a `promises.json`, and a check that other sites' agents can call
- What a supplier changed since your last check, and which promise that broke
- Agents' files confirmed against each company's own site
- A command-line checker that can fail a build on a broken promise

Next: public hosting, and tests with a real model.

## What it checks

| Promise | Broken when |
|---|---|
| Data location | A supplier uses a region the company did not promise |
| Retention | A supplier keeps data longer than the company promised |
| AI training | The company says "never", but a supplier trains by default |
| Breach notice | Supplier delays exceed the promised time, if the clock starts when the supplier finds out |

Every result includes a reason, both values, both sources and the path through the chain.

## Verdicts

- **kept**: the supplier's terms fit the promise
- **broken**: the published terms conflict
- **not_stated**: there is not enough information to decide
- **out_of_scope**: the supplier does not handle this customer's data or plan

Missing information is never counted as broken.

## Why the breach clock matters

A company promises notice within 48 hours. Its supplier takes 72.

- **Clock starts when the company finds out:** no conflict. The company can still meet its 48 hours, but the customer may wait up to 120 hours in total.
- **Clock starts when the supplier finds out:** broken, because 72 is more than 48.

Flowdown records which clock applies instead of only comparing the numbers.

## Quick start

Requires Node.js 20 or later.

```bash
cd flowdown
npm install
npm test
npm run demo
```

`npm run demo` prints the results for the fictional supplier chain.

## Example promises.json

```json
{
  "schemaVersion": "0.1",
  "company": "Example HR (fictional)",
  "site": "https://hr.example",
  "lastUpdated": "2026-12-24",
  "promises": {
    "aiTraining": {
      "value": "never",
      "sourceUrl": "https://hr.example/privacy",
      "sourceQuote": "We never use customer data to train AI."
    },
    "breachNotice": {
      "value": { "hours": 48, "clockStart": "own_awareness" },
      "sourceUrl": "https://hr.example/security",
      "sourceQuote": "We notify you within 48 hours of becoming aware."
    },
    "dataLocation": { "value": "not_stated" },
    "retention": { "value": "not_stated" }
  },
  "suppliers": [
    {
      "site": "https://email.example",
      "purpose": "Sending email",
      "dataTypes": ["name", "email"],
      "plans": ["standard"]
    }
  ]
}
```

## Try the website

With Docker, from `flowdown`:

```bash
docker compose up --build
```

Then open `http://127.0.0.1:8090/`. The chain is already checked when the page opens. **Read the demo sites live** follows the real files without a key. To ask the four companies' agents, add a key from an AI provider in the page's settings. See [flowdown/README.md](flowdown/README.md) for running it without Docker, and for hosting.

## Project structure

```text
flowdown/
├─ packages/
│  ├─ schema/     promises.json format and types
│  └─ checker/    conflict rules and tests
├─ demo/          four fictional companies
├─ site/          minimal agentic website
├─ suppliers/     the three suppliers' agentic websites
└─ app/           the Flowdown website, which asks all four agents
```

## No AI in the verdicts

Plain code decides every verdict, with no AI and no network calls. The same input always gives the same result.

## Limits

- Flowdown checks what companies **say**, not what they **do**.
- Results depend on the published files being accurate and current.
- All demo companies are fictional.
- This is not legal advice. Use the results as questions to ask a vendor.

## License

[Apache License 2.0](LICENSE). The font and the official runtime copies keep their own license files.
