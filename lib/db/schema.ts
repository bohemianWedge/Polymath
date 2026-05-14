import { sql } from "drizzle-orm";
import {
  integer,
  sqliteTable,
  text,
  index,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";

export const contexts = sqliteTable(
  "contexts",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    color: text("color").notNull().default("#71717A"),
    imagePath: text("image_path"),
    position: integer("position").notNull().default(0),
    isArchived: integer("is_archived", { mode: "boolean" })
      .notNull()
      .default(false),
    isInbox: integer("is_inbox", { mode: "boolean" }).notNull().default(false),
    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
  },
  (t) => ({
    posIdx: index("contexts_position_idx").on(t.position),
    inboxUnique: uniqueIndex("contexts_inbox_unique").on(t.isInbox).where(
      sql`${t.isInbox} = 1`
    ),
  })
);

export const goals = sqliteTable(
  "goals",
  {
    id: text("id").primaryKey(),
    contextId: text("context_id")
      .notNull()
      .references(() => contexts.id, { onDelete: "restrict" }),
    title: text("title").notNull(),
    description: text("description"),
    type: text("type", { enum: ["binary", "quantitative"] })
      .notNull()
      .default("binary"),
    targetValue: integer("target_value"),
    currentValue: integer("current_value").notNull().default(0),
    deadline: integer("deadline", { mode: "timestamp" }),
    status: text("status", {
      enum: ["active", "achieved", "failed", "abandoned"],
    })
      .notNull()
      .default("active"),
    achievedAt: integer("achieved_at", { mode: "timestamp" }),
    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
  },
  (t) => ({
    ctxIdx: index("goals_context_idx").on(t.contextId),
    statusIdx: index("goals_status_idx").on(t.status),
  })
);

export const tasks = sqliteTable(
  "tasks",
  {
    id: text("id").primaryKey(),
    contextId: text("context_id")
      .notNull()
      .references(() => contexts.id, { onDelete: "restrict" }),
    goalId: text("goal_id").references(() => goals.id, {
      onDelete: "set null",
    }),
    title: text("title").notNull(),
    notes: text("notes"),
    status: text("status", { enum: ["todo", "done"] })
      .notNull()
      .default("todo"),
    position: integer("position").notNull().default(0),
    dueDate: integer("due_date", { mode: "timestamp" }),
    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
    completedAt: integer("completed_at", { mode: "timestamp" }),
  },
  (t) => ({
    ctxIdx: index("tasks_context_idx").on(t.contextId),
    goalIdx: index("tasks_goal_idx").on(t.goalId),
    statusIdx: index("tasks_status_idx").on(t.status),
  })
);

export const resources = sqliteTable(
  "resources",
  {
    id: text("id").primaryKey(),
    contextId: text("context_id")
      .notNull()
      .references(() => contexts.id, { onDelete: "cascade" }),
    type: text("type", {
      enum: ["folder", "obsidian", "url", "terminal", "app"],
    }).notNull(),
    label: text("label").notNull(),
    target: text("target").notNull(),
    position: integer("position").notNull().default(0),
    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
  },
  (t) => ({
    ctxIdx: index("resources_context_idx").on(t.contextId),
    posIdx: index("resources_position_idx").on(t.position),
  })
);

export const retroNotes = sqliteTable("retro_notes", {
  weekId: text("week_id").primaryKey(), // ISO week e.g. "2026-W20"
  body: text("body").notNull().default(""),
  updatedAt: integer("updated_at", { mode: "timestamp" })
    .notNull()
    .default(sql`(unixepoch())`),
});

export type Context = typeof contexts.$inferSelect;
export type NewContext = typeof contexts.$inferInsert;
export type Goal = typeof goals.$inferSelect;
export type NewGoal = typeof goals.$inferInsert;
export type Task = typeof tasks.$inferSelect;
export type NewTask = typeof tasks.$inferInsert;
export type Resource = typeof resources.$inferSelect;
export type NewResource = typeof resources.$inferInsert;
export type ResourceType = Resource["type"];
