import { readFile } from "node:fs/promises";

const root = new URL("../", import.meta.url);
const requiredFiles = [
  "package.json",
  "README.md",
  "PRIVACY.md",
  "data/tools-and-assets.csv",
  "data/outreach-targets.csv",
  "data/replacement-tools.csv",
  "data/benchmark-assets.csv",
  "data/pitch-log.csv",
  "data/live-links.csv"
];
const expectedHeaders = new Map([
  ["data/tools-and-assets.csv", "Asset ID,Asset Type,Name,URL,Primary Audience,Use Case,Status,Owner,Notes"],
  ["data/outreach-targets.csv", "Target ID,Target Type,Target Page,Domain,Contact,Contact Source,Fit Score,Recommended Asset,Pitch Angle,Status,Next Follow-Up,Notes"],
  ["data/replacement-tools.csv", "Dead Tool,Old URL,Replacement Asset,Backlink Target Page,Why Replacement Is Better,Outreach Status,Owner,Notes"],
  ["data/benchmark-assets.csv", "Report ID,Report Name,Dataset,Metric,Chart Asset,Publish URL,Outreach Audience,Status,Notes"],
  ["data/pitch-log.csv", "Date,Target ID,Asset ID,Contact,Channel,Pitch Summary,Status,Follow-Up Date,Response,Notes"],
  ["data/live-links.csv", "Live URL,Target ID,Asset ID,Link Type,Anchor Text,Date Live,Quality Notes,Referral Notes,Next Action"]
]);
const bannedPattern = /fetch\s*\(|XMLHttpRequest|sendBeacon|WebSocket|EventSource|api[_-]?key\s*[=:]|secret\s*[=:]|token\s*[=:]|scrape|automated unsolicited/i;

const contents = new Map();
const errors = [];

for (const file of requiredFiles) {
  const content = await readFile(new URL(file, root), "utf8");
  contents.set(file, content);
  if (!content.trim()) errors.push(`${file} must not be empty`);
}

const packageJson = JSON.parse(contents.get("package.json"));
if (packageJson.private !== true) errors.push("package.json must stay private until publishing path is final");
if (!packageJson.scripts?.check) errors.push("package.json must include check script");

for (const [file, header] of expectedHeaders) {
  const firstLine = contents.get(file).split(/\r?\n/)[0];
  if (firstLine !== header) errors.push(`${file} header mismatch`);
}

const readme = contents.get("README.md");
for (const token of ["replacement", "resource", "benchmark", "Publish Blockers"]) {
  if (!readme.toLowerCase().includes(token.toLowerCase())) errors.push(`README missing ${token}`);
}

const privacy = contents.get("PRIVACY.md");
for (const token of ["does not make network calls", "does not send emails", "does not scrape websites"]) {
  if (!privacy.includes(token)) errors.push(`PRIVACY missing ${token}`);
}

for (const [file, content] of contents) {
  if (file === "README.md" || file === "PRIVACY.md") continue;
  if (bannedPattern.test(content)) errors.push(`${file} contains banned pattern`);
}

if (errors.length) {
  console.error(errors.join("\n"));
  process.exit(1);
}

console.log(`link outreach tracker check ok${process.argv.includes("--smoke") ? " smoke" : ""}`);
