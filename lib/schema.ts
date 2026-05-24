import { sql } from "drizzle-orm";
import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const sessions = sqliteTable("sessions", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  category: text("category").notNull(),
  description: text("description").notNull().default(""),
  plannedMinutes: integer("planned_minutes").notNull().default(25),
  actualMinutes: integer("actual_minutes").notNull(),
  focusScore: integer("focus_score").notNull().default(0),
  startedAt: integer("started_at").notNull(),
  createdAt: integer("created_at").notNull().default(sql`(unixepoch())`),
});

export type Session = typeof sessions.$inferSelect;
export type NewSession = typeof sessions.$inferInsert;
