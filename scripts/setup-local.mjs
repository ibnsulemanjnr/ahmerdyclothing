// One-command local setup: writes .env (if missing), creates the tables and seeds demo data.
// Needs a PostgreSQL server on localhost. Safe to run again.
import { execFileSync } from "node:child_process";
import { existsSync, lstatSync, symlinkSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const envFile = path.join(root, ".env");
const webEnv = path.join(root, "apps", "web", ".env.local");

if (!existsSync(envFile)) {
  const user = encodeURIComponent(process.env.PGUSER || os.userInfo().username);
  writeFileSync(
    envFile,
    [
      "# Local demo settings. Never use DEMO_MODE on a hosted site.",
      `DATABASE_URL="postgresql://${user}@localhost:5432/ahmerdy"`,
      'NEXT_PUBLIC_SITE_URL="http://localhost:3001"',
      'DEMO_MODE="true"',
      'SEED_ADMIN_EMAIL="admin@ahmerdyclothing.com"',
      "",
    ].join("\n"),
  );
  console.log("Created .env for the local demo");
}

// Next.js reads env files from apps/web, so point it at the single root .env.
let linked = true;
try {
  lstatSync(webEnv);
} catch {
  linked = false;
}
if (!linked) symlinkSync("../../.env", webEnv);

const run = (...args) => execFileSync("npx", args, { cwd: root, stdio: "inherit" });
run("prisma", "generate", "--schema=prisma/schema.prisma");
run("prisma", "migrate", "deploy", "--schema=prisma/schema.prisma");
run("prisma", "db", "seed", "--schema=prisma/schema.prisma");

console.log("\nReady. Start the store with:  npm run demo   then open http://localhost:3001");
