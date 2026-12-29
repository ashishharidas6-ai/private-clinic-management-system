// Syntax check for every backend .js file.
// Run with: npm run check
const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");

const root = path.join(__dirname, "..");
const skip = new Set(["node_modules", ".git"]);

function collect(dir, files = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (skip.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) collect(full, files);
    else if (entry.name.endsWith(".js")) files.push(full);
  }
  return files;
}

const files = collect(root);
let failed = 0;

for (const file of files) {
  try {
    execFileSync(process.execPath, ["--check", file], { stdio: "pipe" });
  } catch (err) {
    failed++;
    console.error(`Syntax error: ${path.relative(root, file)}`);
    console.error(err.stderr?.toString() || err.message);
  }
}

if (failed) {
  console.error(`${failed} file(s) failed the syntax check.`);
  process.exit(1);
}
console.log(`Syntax check passed for ${files.length} file(s).`);
