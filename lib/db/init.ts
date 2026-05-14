import fs from "node:fs";
import path from "node:path";
import { sqlite, db, paths } from "./client";
import { contexts } from "./schema";
import { eq } from "drizzle-orm";
import { cuid } from "@/lib/utils";

const MIGRATIONS_DIR = path.join(process.cwd(), "drizzle", "migrations");

declare global {
  // eslint-disable-next-line no-var
  var __polymathInitialized: boolean | undefined;
}

function ensureMigrationsTable() {
  sqlite.exec(
    `CREATE TABLE IF NOT EXISTS _migrations (
       name TEXT PRIMARY KEY,
       applied_at INTEGER NOT NULL DEFAULT (unixepoch())
     );`
  );
}

function applyPendingMigrations() {
  if (!fs.existsSync(MIGRATIONS_DIR)) return;
  const files = fs
    .readdirSync(MIGRATIONS_DIR)
    .filter((f) => f.endsWith(".sql"))
    .sort();

  const applied = new Set(
    sqlite
      .prepare("SELECT name FROM _migrations")
      .all()
      .map((r: unknown) => (r as { name: string }).name)
  );

  for (const file of files) {
    if (applied.has(file)) continue;
    const sql = fs.readFileSync(path.join(MIGRATIONS_DIR, file), "utf8");
    // Drizzle-style breakpoint marker
    const statements = sql
      .split(/-->\s*statement-breakpoint/g)
      .map((s) => s.trim())
      .filter(Boolean);

    sqlite.transaction(() => {
      for (const stmt of statements) sqlite.exec(stmt);
      sqlite.prepare("INSERT INTO _migrations (name) VALUES (?)").run(file);
    })();

    // eslint-disable-next-line no-console
    console.log(`[polymath] applied migration ${file}`);
  }
}

function ensureInbox() {
  const existing = db
    .select()
    .from(contexts)
    .where(eq(contexts.isInbox, true))
    .all();

  if (existing.length > 0) return;

  db.insert(contexts)
    .values({
      id: cuid(),
      name: "Inbox",
      color: "#71717A",
      position: 0,
      isInbox: true,
    })
    .run();
}

export function initDb() {
  if (globalThis.__polymathInitialized) return;
  ensureMigrationsTable();
  applyPendingMigrations();
  ensureInbox();
  globalThis.__polymathInitialized = true;
  // eslint-disable-next-line no-console
  console.log(`[polymath] db ready at ${paths.db}`);
}
