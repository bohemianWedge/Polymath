import type { Config } from "drizzle-kit";
import os from "node:os";
import path from "node:path";

const dbPath =
  process.env.POLYMATH_DB_PATH ||
  path.join(os.homedir(), ".local", "share", "polymath", "data.db");

export default {
  schema: "./lib/db/schema.ts",
  out: "./drizzle/migrations",
  dialect: "sqlite",
  dbCredentials: { url: dbPath },
} satisfies Config;
