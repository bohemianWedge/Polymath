import { eq, count } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { contexts, goals, tasks } from "@/lib/db/schema";
import type { Context } from "@/lib/db/schema";

export type ContextRow = Context & {
  todoCount: number;
  goalActiveCount: number;
};

export type ContextsOverview = {
  active: ContextRow[];
  archived: ContextRow[];
};

export function loadContextsOverview(): ContextsOverview {
  const rows = db.select().from(contexts).all();

  const todoCounts = db
    .select({
      contextId: tasks.contextId,
      c: count(),
    })
    .from(tasks)
    .where(eq(tasks.status, "todo"))
    .groupBy(tasks.contextId)
    .all();

  const goalActiveCounts = db
    .select({
      contextId: goals.contextId,
      c: count(),
    })
    .from(goals)
    .where(eq(goals.status, "active"))
    .groupBy(goals.contextId)
    .all();

  const todoMap = new Map(todoCounts.map((r) => [r.contextId, r.c]));
  const goalMap = new Map(goalActiveCounts.map((r) => [r.contextId, r.c]));

  const enriched: ContextRow[] = rows.map((c) => ({
    ...c,
    todoCount: todoMap.get(c.id) ?? 0,
    goalActiveCount: goalMap.get(c.id) ?? 0,
  }));

  const active = enriched
    .filter((c) => !c.isArchived)
    .sort((a, b) => {
      if (a.isInbox && !b.isInbox) return -1;
      if (!a.isInbox && b.isInbox) return 1;
      return a.position - b.position;
    });

  const archived = enriched
    .filter((c) => c.isArchived)
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());

  return { active, archived };
}
