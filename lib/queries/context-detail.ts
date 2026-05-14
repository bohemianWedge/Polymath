import { asc, eq, and } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { contexts, goals, tasks } from "@/lib/db/schema";
import type { Context, Goal, Resource, Task } from "@/lib/db/schema";
import { listResourcesForContext } from "./resources";

export type ContextDetail = {
  context: Context;
  goalsActive: Goal[];
  goalsAchievedRecent: Goal[]; // achieved within last 7 days
  tasksByGoal: Map<string, Task[]>; // keyed by goal.id
  orphanTasks: Task[]; // tasks with no goal
  resources: Resource[];
};

const SEVEN_DAYS = 7 * 24 * 60 * 60 * 1000;

export function loadContextDetail(contextId: string): ContextDetail | null {
  const ctx = db
    .select()
    .from(contexts)
    .where(eq(contexts.id, contextId))
    .get();
  if (!ctx) return null;

  const allGoals = db
    .select()
    .from(goals)
    .where(eq(goals.contextId, contextId))
    .orderBy(asc(goals.createdAt))
    .all();

  const goalsActive = allGoals.filter((g) => g.status === "active");
  const goalsAchievedRecent = allGoals.filter(
    (g) =>
      g.status === "achieved" &&
      g.achievedAt &&
      Date.now() - g.achievedAt.getTime() < SEVEN_DAYS
  );

  const todoTasks = db
    .select()
    .from(tasks)
    .where(and(eq(tasks.contextId, contextId), eq(tasks.status, "todo")))
    .orderBy(asc(tasks.position), asc(tasks.createdAt))
    .all();

  const tasksByGoal = new Map<string, Task[]>();
  const orphanTasks: Task[] = [];
  for (const t of todoTasks) {
    if (t.goalId) {
      const arr = tasksByGoal.get(t.goalId) ?? [];
      arr.push(t);
      tasksByGoal.set(t.goalId, arr);
    } else {
      orphanTasks.push(t);
    }
  }

  return {
    context: ctx,
    goalsActive,
    goalsAchievedRecent,
    tasksByGoal,
    orphanTasks,
    resources: listResourcesForContext(contextId),
  };
}
