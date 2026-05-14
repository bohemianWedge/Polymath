import { asc, eq, ne, and } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { contexts, goals, tasks } from "@/lib/db/schema";
import type { Context, Goal, Resource, Task } from "@/lib/db/schema";
import { listAllResources } from "./resources";

export type HomeColumn = {
  context: Context;
  goals: Goal[];
  tasks: (Task & { goalTitle?: string | null })[];
  resources: Resource[];
  todoCount: number;
};

/**
 * Loads all non-archived contexts with their active goals and todo tasks,
 * ordered for the home kanban (Inbox first, then by position).
 */
export function loadHomeColumns(): HomeColumn[] {
  const cols = db
    .select()
    .from(contexts)
    .where(eq(contexts.isArchived, false))
    .orderBy(asc(contexts.position), asc(contexts.createdAt))
    .all();

  // Inbox always first
  cols.sort((a, b) => {
    if (a.isInbox && !b.isInbox) return -1;
    if (!a.isInbox && b.isInbox) return 1;
    return a.position - b.position;
  });

  const result: HomeColumn[] = [];
  const resourcesByCtx = listAllResources();

  for (const ctx of cols) {
    const ctxGoals = db
      .select()
      .from(goals)
      .where(
        and(
          eq(goals.contextId, ctx.id),
          // show active + recently achieved (last 7 days) inline
          ne(goals.status, "abandoned")
        )
      )
      .orderBy(asc(goals.createdAt))
      .all()
      .filter((g) => {
        if (g.status === "active") return true;
        if (g.status === "achieved" && g.achievedAt) {
          const sevenDays = 7 * 24 * 60 * 60 * 1000;
          return Date.now() - g.achievedAt.getTime() < sevenDays;
        }
        if (g.status === "failed") {
          // keep visible 3 days after deadline
          if (!g.deadline) return false;
          const threeDays = 3 * 24 * 60 * 60 * 1000;
          return Date.now() - g.deadline.getTime() < threeDays;
        }
        return false;
      });

    const ctxTasks = db
      .select()
      .from(tasks)
      .where(and(eq(tasks.contextId, ctx.id), eq(tasks.status, "todo")))
      .orderBy(asc(tasks.position), asc(tasks.createdAt))
      .all();

    const goalById = new Map(ctxGoals.map((g) => [g.id, g]));
    const tasksWithGoal = ctxTasks.map((t) => ({
      ...t,
      goalTitle: t.goalId ? goalById.get(t.goalId)?.title ?? null : null,
    }));

    result.push({
      context: ctx,
      goals: ctxGoals,
      tasks: tasksWithGoal,
      resources: resourcesByCtx.get(ctx.id) ?? [],
      todoCount: ctxTasks.length,
    });
  }

  return result;
}
