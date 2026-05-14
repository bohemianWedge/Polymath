import {
  and,
  desc,
  eq,
  gte,
  inArray,
  like,
  lte,
  ne,
  or,
  sql,
  count,
} from "drizzle-orm";
import { db } from "@/lib/db/client";
import { goals, contexts, tasks } from "@/lib/db/schema";

export type GoalStatus = "achieved" | "failed" | "abandoned";

export type ArchiveFilters = {
  q?: string;
  contextIds?: string[];
  statuses?: GoalStatus[];
  from?: Date;
  to?: Date;
};

export type ArchivedGoal = {
  id: string;
  title: string;
  description: string | null;
  status: GoalStatus;
  type: "binary" | "quantitative";
  targetValue: number | null;
  currentValue: number;
  contextId: string;
  contextName: string;
  contextColor: string;
  createdAt: Date;
  achievedAt: Date | null;
  deadline: Date | null;
  /** Best-effort closure date: achievedAt → deadline (failed) → null (abandoned) */
  closedAt: Date | null;
  taskTotal: number;
  taskDone: number;
};

export type ArchiveResult = {
  items: ArchivedGoal[];
  truncated: boolean;
};

const CAP = 500;

export function loadArchive(filters: ArchiveFilters): ArchiveResult {
  const conds = [ne(goals.status, "active")];

  if (filters.statuses && filters.statuses.length > 0) {
    conds.push(inArray(goals.status, filters.statuses));
  }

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

  // For period filter, compare against the best closure date we have.
  // SQLite COALESCE works on the integer timestamps stored by Drizzle.
  const closureExpr = sql<number>`COALESCE(${goals.achievedAt}, ${goals.deadline})`;
  if (filters.from) {
    conds.push(gte(closureExpr, Math.floor(filters.from.getTime() / 1000)));
  }
  if (filters.to) {
    conds.push(lte(closureExpr, Math.floor(filters.to.getTime() / 1000)));
  }

  const rows = db
    .select({
      id: goals.id,
      title: goals.title,
      description: goals.description,
      status: goals.status,
      type: goals.type,
      targetValue: goals.targetValue,
      currentValue: goals.currentValue,
      contextId: goals.contextId,
      contextName: contexts.name,
      contextColor: contexts.color,
      createdAt: goals.createdAt,
      achievedAt: goals.achievedAt,
      deadline: goals.deadline,
    })
    .from(goals)
    .innerJoin(contexts, eq(contexts.id, goals.contextId))
    .where(and(...conds))
    .orderBy(desc(closureExpr), desc(goals.createdAt))
    .limit(CAP + 1)
    .all();

  // Task counts per archived goal (in bulk)
  const ids = rows.slice(0, CAP).map((r) => r.id);
  let totals = new Map<string, number>();
  let dones = new Map<string, number>();
  if (ids.length > 0) {
    const totalRows = db
      .select({ gid: tasks.goalId, c: count() })
      .from(tasks)
      .where(inArray(tasks.goalId, ids))
      .groupBy(tasks.goalId)
      .all();
    totals = new Map(
      totalRows
        .filter((r) => r.gid !== null)
        .map((r) => [r.gid as string, r.c])
    );

    const doneRows = db
      .select({ gid: tasks.goalId, c: count() })
      .from(tasks)
      .where(and(inArray(tasks.goalId, ids), eq(tasks.status, "done")))
      .groupBy(tasks.goalId)
      .all();
    dones = new Map(
      doneRows
        .filter((r) => r.gid !== null)
        .map((r) => [r.gid as string, r.c])
    );
  }

  const items: ArchivedGoal[] = rows.slice(0, CAP).map((r) => {
    const status = r.status as GoalStatus;
    const closedAt =
      r.achievedAt ?? (status === "failed" ? r.deadline ?? null : null);
    return {
      id: r.id,
      title: r.title,
      description: r.description,
      status,
      type: r.type as "binary" | "quantitative",
      targetValue: r.targetValue,
      currentValue: r.currentValue,
      contextId: r.contextId,
      contextName: r.contextName,
      contextColor: r.contextColor,
      createdAt: r.createdAt,
      achievedAt: r.achievedAt,
      deadline: r.deadline,
      closedAt,
      taskTotal: totals.get(r.id) ?? 0,
      taskDone: dones.get(r.id) ?? 0,
    };
  });

  return { items, truncated: rows.length > CAP };
}
