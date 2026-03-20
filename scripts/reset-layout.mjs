import { promises as fs } from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const PROJECT_DIR = path.join(ROOT, "project");
const TARGET_FILE = path.join(PROJECT_DIR, "layout.json");

const PRESETS = {
  blank: path.join(PROJECT_DIR, "layout.blank.json"),
  demo: path.join(PROJECT_DIR, "layout.demo.json")
};

async function main() {
  const preset = process.argv[2];

  if (!preset || !(preset in PRESETS)) {
    console.error("Usage: node scripts/reset-layout.mjs <blank|demo>");
    process.exitCode = 1;
    return;
  }

  const sourceFile = PRESETS[preset];
  const raw = await fs.readFile(sourceFile, "utf8");
  await fs.writeFile(TARGET_FILE, raw, "utf8");
  console.log(`Layout reset to preset: ${preset}`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
