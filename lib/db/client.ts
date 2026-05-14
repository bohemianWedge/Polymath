import os from "node:os";
import path from "node:path";
import fs from "node:fs";
import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import * as schema from "./schema";

function resolveDbPath(): string {
  const env = process.env.POLYMATH_DB_PATH;
  if (env && env.trim() !== "") return env;
  return path.join(os.homedir(), ".local", "share", "polymath", "data.db");
}

function resolveImagesDir(): string {
  return path.join(os.homedir(), ".local", "share", "polymath", "images");
}

function ensureDirs(dbPath: string) {
  fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  fs.mkdirSync(resolveImagesDir(), { recursive: true });
}

// Hot-reload-safe singleton.
declare global {
  // eslint-disable-next-line no-var
  var __polymathDb: ReturnType<typeof drizzle> | undefined;
  // eslint-disable-next-line no-var
  var __polymathSqlite: Database.Database | undefined;
}

function build() {
  const dbPath = resolveDbPath();
  ensureDirs(dbPath);
  const sqlite = new Database(dbPath);
  sqlite.pragma("journal_mode = WAL");
  sqlite.pragma("foreign_keys = ON");
  const drizzleDb = drizzle(sqlite, { schema });
  return { sqlite, drizzleDb };
}

if (!globalThis.__polymathDb) {
  const { sqlite, drizzleDb } = build();
  globalThis.__polymathSqlite = sqlite;
  globalThis.__polymathDb = drizzleDb;
}

export const db = globalThis.__polymathDb!;
export const sqlite = globalThis.__polymathSqlite!;
export { schema };
export const paths = {
  db: resolveDbPath(),
  images: resolveImagesDir(),
};
