// Bounty Rush — Free Bounty Hunter (make.fun entry program).
// Copies POST.json from the repository root to /output, nothing else.
// Node 22, standard library only, no network, no wall clock, no files
// outside the repository. The two runs of an entry must write the same bytes.
import { copyFileSync, existsSync, mkdirSync } from "node:fs";
import { join } from "node:path";

const botDir = process.env.MAKEFUN_BOT_DIR ?? ".";
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

const src = join(botDir, "POST.json");
if (!existsSync(src)) {
  throw new Error(`POST.json not found at ${src}`);
}
mkdirSync(outDir, { recursive: true });
copyFileSync(src, join(outDir, "POST.json"));
