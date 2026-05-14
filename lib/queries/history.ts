import { and, desc, eq, gte, inArray, like, lte, or, sql } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { tasks, contexts, goals } from "@/lib/db/schema";

export type HistoryFilters = {
  q?: string;
  contextIds?: string[];
  goalId?: string;
  from?: Date;
  to?: Date;
};

export type HistoryTask = {
  id: string;
  title: string;
  notes: string | null;
  contextId: string;
  contextName: string;
  contextColor: string;
  goalId: string | null;
  goalTitle: string | null;
  completedAt: Date;
  createdAt: Date;
};

export type HistoryResult = {
  items: HistoryTask[];
  truncated: boolean;
};

const CAP = 500;

export function loadHistory(filters: HistoryFilters): HistoryResult {
  const conds = [eq(tasks.status, "done")];

  if (filters.q && filters.q.trim()) {
    const pattern = `%${filters.q.trim().toLowerCase()}%`;
    conds.push(
      or(
        like(sql`lower(${tasks.title})`, pattern),
        like(sql`lower(${tasks.notes})`, pattern)
      )!
    );
  }

  if (filters.contextIds && filters.contextIds.length > 0) {
    conds.push(inArray(tasks.contextId, filters.contextIds));
  }

  if (filters.goalId) {
    conds.push(eq(tasks.goalId, filters.goalId));
  }

  if (filters.from) {
    conds.push(gte(tasks.completedAt, filters.from));
  }
  if (filters.to) {
    conds.push(lte(tasks.completedAt, filters.to));
  }

  const rows = db
    .select({
      id: tasks.id,
      title: tasks.title,
      notes: tasks.notes,
      contextId: tasks.contextId,
      contextName: contexts.name,
      contextColor: contexts.color,
      goalId: tasks.goalId,
      goalTitle: goals.title,
      completedAt: tasks.completedAt,
      createdAt: tasks.createdAt,
    })
    .from(tasks)
    .innerJoin(contexts, eq(contexts.id, tasks.contextId))
    .leftJoin(goals, eq(goals.id, tasks.goalId))
    .where(and(...conds))
    .orderBy(desc(tasks.completedAt))
    .limit(CAP + 1)
    .all();

  // completedAt is non-null because of the status='done' filter, but TS doesn't know
  const items: HistoryTask[] = rows
    .filter((r) => r.completedAt !== null)
    .slice(0, CAP)
    .map((r) => ({
      id: r.id,
      title: r.title,
      notes: r.notes,
      contextId: r.contextId,
      contextName: r.contextName,
      contextColor: r.contextColor,
      goalId: r.goalId,
      goalTitle: r.goalTitle,
      completedAt: r.completedAt as Date,
      createdAt: r.createdAt,
    }));

  return {
    items,
    truncated: rows.length > CAP,
  };
}
