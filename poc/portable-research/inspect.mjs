import { readFile } from "node:fs/promises";
import request from "./request.json" with { type: "json" };
import { inspect } from "./exchange.mjs";

const file = process.argv[2];
if (!file) throw Error("Supply the path to a saved trial receipt");
const receipt = JSON.parse(await readFile(file, "utf8"));
const report = inspect(request, receipt);
console.log(JSON.stringify(report, null, 2));
if (!report.result) process.exitCode = 1;
