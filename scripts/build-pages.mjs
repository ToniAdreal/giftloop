// Static export for GitHub Pages: API routes cannot be exported, so the
// Nebius route handler is moved aside for the export build and restored after.
// The exported demo uses the curated suggestion library; self-hosted builds
// (npm run build) keep the live Nebius route.
import { execSync } from "node:child_process";
import { existsSync, renameSync } from "node:fs";

const apiDir = "src/app/api";
const aside = "src/app/_api-aside";
let moved = false;
try {
  if (existsSync(apiDir)) { renameSync(apiDir, aside); moved = true; }
  execSync("npx next build", { stdio: "inherit", env: { ...process.env, PAGES_EXPORT: "1" } });
} finally {
  if (moved) renameSync(aside, apiDir);
}
