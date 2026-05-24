import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import path from "path";
import * as schema from "./schema";

let db: ReturnType<typeof drizzle> | null = null;

export function getDb() {
  if (db) return db;
  const DB_PATH = process.env.DB_PATH ?? path.join(process.cwd(), "focustrack.db");
  const sqlite = new Database(DB_PATH);
  sqlite.pragma("busy_timeout = 10000");
  sqlite.pragma("journal_mode = WAL");
  sqlite.exec(`
    CREATE TABLE IF NOT EXISTS sessions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      category TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      planned_minutes INTEGER NOT NULL DEFAULT 25,
      actual_minutes INTEGER NOT NULL,
      focus_score INTEGER NOT NULL DEFAULT 0,
      started_at INTEGER NOT NULL,
      created_at INTEGER NOT NULL DEFAULT (unixepoch())
    );
  `);
  db = drizzle(sqlite, { schema });
  return db;
}
