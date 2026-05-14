import {
  and,
  asc,
  eq,
  inArray,
  isNotNull,
  isNull,
  like,
  or,
  sql,
  count,
} from "drizzle-orm";
import { db } from "@/lib/db/client";
import { goals, contexts, tasks } from "@/lib/db/schema";

export type GoalsOverviewFilters = {
  q?: string;
  contextIds?: string[];
  type?: "binary" | "quantitative";
  hasDeadline?: "yes" | "no";
};

export type OverviewGoal = {
  id: string;
  title: string;
  description: string | null;
  type: "binary" | "quantitative";
  targetValue: number | null;
  currentValue: number;
  deadline: Date | null;
  createdAt: Date;
  contextId: string;
  contextName: string;
  contextColor: string;
  taskTodo: number;
  taskDone: number;
};

export function loadGoalsOverview(
  filters: GoalsOverviewFilters
): OverviewGoal[] {
  const conds = [eq(goals.status, "active")];

  if (filters.q && filters.q.trim()) {
    const pattern = `%${filters.q.trim().toLowerCase()}%`;
    conds.push(
      or(
        like(sql`lower(${goals.title})`, pattern),
        like(sql`lower(${goals.description})`, pattern)
      )!
    );
  }

  if (filters.contextIds && filters.contextIds.length > 0) {
    conds.push(inArray(goals.contextId, filters.contextIds));
  }

  if (filters.type) {
    conds.push(eq(goals.type, filters.type));
  }

  if (filters.hasDeadline === "yes") {
    conds.push(isNotNull(goals.deadline));
  } else if (filters.hasDeadline === "no") {
    conds.push(isNull(goals.deadline));
  }

  // Sort: deadline ASC nulls last, then by creation date
  const rows = db
    .select({
      id: goals.id,
      title: goals.title,
      description: goals.description,
      type: goals.type,
      targetValue: goals.targetValue,
      currentValue: goals.currentValue,
      deadline: goals.deadline,
      createdAt: goals.createdAt,
      contextId: goals.contextId,
      contextName: contexts.name,
      contextColor: contexts.color,
    })
    .from(goals)
    .innerJoin(contexts, eq(contexts.id, goals.contextId))
    .where(and(...conds))
    .orderBy(
      sql`CASE WHEN ${goals.deadline} IS NULL THEN 1 ELSE 0 END`,
      asc(goals.deadline),
      asc(goals.createdAt)
    )
    .all();

  if (rows.length === 0) return [];

  // Task counts in bulk
  const ids = rows.map((r) => r.id);
  const todoRows = db
    .select({ gid: tasks.goalId, c: count() })
    .from(tasks)
    .where(and(inArray(tasks.goalId, ids), eq(tasks.status, "todo")))
    .groupBy(tasks.goalId)
    .all();
  const doneRows = db
    .select({ gid: tasks.goalId, c: count() })
    .from(tasks)
    .where(and(inArray(tasks.goalId, ids), eq(tasks.status, "done")))
    .groupBy(tasks.goalId)
    .all();
  const todoMap = new Map(
    todoRows.filter((r) => r.gid !== null).map((r) => [r.gid as string, r.c])
  );
  const doneMap = new Map(
    doneRows.filter((r) => r.gid !== null).map((r) => [r.gid as string, r.c])
  );

  return rows.map((r) => ({
    id: r.id,
    title: r.title,
    description: r.description,
    type: r.type as "binary" | "quantitative",
    targetValue: r.targetValue,
    currentValue: r.currentValue,
    deadline: r.deadline,
    createdAt: r.createdAt,
    contextId: r.contextId,
    contextName: r.contextName,
    contextColor: r.contextColor,
    taskTodo: todoMap.get(r.id) ?? 0,
    taskDone: doneMap.get(r.id) ?? 0,
  }));
}
