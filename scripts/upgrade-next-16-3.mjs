import { execFileSync } from 'node:child_process';

const args = ["install", "next@16.3.8", "--save-exact", "--include=optional"];
console.log("Upgrading Next.js to 16.3.8 and regenerating package-lock.json...");
execFileSync("npm", args, { stdio: "inherit" });
console.log("Next.js upgrade complete. Run: npm run typecheck && npm run check:env && npm run build");
