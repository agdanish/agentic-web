import { checkDemo, demoInput } from "./chain.ts";
import { renderReport } from "./table.ts";

const { plan, dataTypes } = demoInput.customer;
console.log("Flowdown demo. All companies are fictional.");
console.log(`Customer: ${plan} plan, data types: ${dataTypes.join(", ")}\n`);
console.log(renderReport(checkDemo()));
console.log("\nThis compares what companies say, not what they do. It is not legal advice.");
