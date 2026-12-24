// The check that both this page's agent and other sites' agents can call. Each side adds
// its own availability and execute.
export const checkFilesDefinition = {
  name: "check_promises_files",
  description: "Check promises.json files that the caller already has: do the first company's privacy promises hold up against its suppliers', and theirs? Pass each file exactly as published. Returns a verdict per promise per supplier (kept, broken, not_stated or out_of_scope) with a reason, path and repair, and the closest promises the company can keep. Plain code decides. It reads no site and keeps nothing.",
  effect: "read",
  inputSchema: {
    type: "object",
    additionalProperties: false,
    required: ["files", "plan", "dataTypes"],
    properties: {
      files: {
        type: "array",
        minItems: 1,
        maxItems: 20,
        items: { type: "string", maxLength: 40000 },
        description: "The text of each promises.json file, unchanged. The first is the company to check, the rest are its suppliers and theirs.",
      },
      plan: {
        type: "string",
        minLength: 1,
        maxLength: 80,
        description: "The customer's plan, as the first company names it in its suppliers list.",
      },
      dataTypes: {
        type: "array",
        minItems: 1,
        maxItems: 20,
        items: { type: "string", minLength: 1, maxLength: 80 },
        description: "The customer's data types, as the first company names them.",
      },
    },
  },
};
