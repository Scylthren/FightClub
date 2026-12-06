// Fails the build if the public chronicle data looks like it still contains
// Discord identifiers. The site is public, so this is the last line of defence
// after Production/prepare_data.py's own anonymization.
import { readdirSync, readFileSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const dataDir = join(dirname(fileURLToPath(import.meta.url)), "..", "public", "data");
const patterns = [
  [/#\d{4}\b/g, "Discord tag"],
  [/\b\d{17,20}\b/g, "Discord snowflake ID"],
];

if (!existsSync(dataDir)) {
  console.log("check-data: no public/data yet (the app will use sample data).");
  process.exit(0);
}

const problems = [];
for (const file of readdirSync(dataDir).filter((f) => f.endsWith(".json"))) {
  const text = readFileSync(join(dataDir, file), "utf8");
  for (const [rx, label] of patterns) {
    for (const m of text.matchAll(rx)) problems.push(`${file}: ${label} ${JSON.stringify(m[0])}`);
  }
}

if (problems.length) {
  console.error("check-data: possible Discord identifiers in public/data:\n  " + problems.slice(0, 50).join("\n  "));
  process.exit(1);
}
console.log("check-data: public/data looks anonymized.");
