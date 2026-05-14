import { and, asc, eq, gte, lte } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { tasks, goals, contexts, retroNotes } from "@/lib/db/schema";
import { prevWeekId, weekRange } from "@/lib/iso-week";

export type ContextLine = {
  contextId: string;
  contextName: string;
  contextColor: string;
  isInbox: boolean;
  count: number;
  prev: number;
};

export type RetroAchievedGoal = {
  id: string;
  title: string;
  contextId: string;
  contextName: string;
  contextColor: string;
};

export type RetroClosedGoal = RetroAchievedGoal & {
  status: "failed" | "abandoned";
  deadline: Date | null;
};

export type RetroData = {
  weekId: string;
  range: { from: Date; to: Date };
  totals: {
    tasksDone: number;
    tasksDonePrev: number;
    tasksWithGoal: number;
    tasksOrphan: number;
    goalsAchieved: number;
    goalsClosed: number;
  };
  perContext: ContextLine[];
  achieved: RetroAchievedGoal[];
  closed: RetroClosedGoal[];
  notes: string;
};

export function loadRetroData(weekId: string): RetroData | null {
  const range = weekRange(weekId);
  if (!range) return null;
  const prevId = prevWeekId(weekId);
  const prevRange = weekRange(prevId)!;

  // Done tasks this week (enriched)
  const doneTasks = db
    .select({
      id: tasks.id,
      goalId: tasks.goalId,
      contextId: tasks.contextId,
      contextName: contexts.name,
      contextColor: contexts.color,
      isInbox: contexts.isInbox,
    })
    .from(tasks)
    .innerJoin(contexts, eq(contexts.id, tasks.contextId))
    .where(
      and(
        eq(tasks.status, "done"),
        gte(tasks.completedAt, range.from),
        lte(tasks.completedAt, range.to)
      )
    )
    .all();

  // Done tasks previous week (for per-context delta)
  const doneTasksPrev = db
    .select({
      contextId: tasks.contextId,
    })
    .from(tasks)
    .where(
      and(
        eq(tasks.status, "done"),
        gte(tasks.completedAt, prevRange.from),
        lte(tasks.completedAt, prevRange.to)
      )
    )
    .all();

  const prevByCtx = new Map<string, number>();
  for (const r of doneTasksPrev) {
    prevByCtx.set(r.contextId, (prevByCtx.get(r.contextId) ?? 0) + 1);
  }

  const ctxAgg = new Map<string, ContextLine>();
  for (const t of doneTasks) {
    const existing = ctxAgg.get(t.contextId);
    if (existing) {
      existing.count++;
    } else {
      ctxAgg.set(t.contextId, {
        contextId: t.contextId,
        contextName: t.contextName,
        contextColor: t.contextColor,
        isInbox: t.isInbox,
        count: 1,
        prev: prevByCtx.get(t.contextId) ?? 0,
      });
    }
  }
  // Include contexts that had prev-week activity but none this week
  for (const [ctxId, prev] of prevByCtx) {
    if (ctxAgg.has(ctxId)) continue;
    const ctx = db
      .select({
        id: contexts.id,
        name: contexts.name,
        color: contexts.color,
        isInbox: contexts.isInbox,
      })
      .from(contexts)
      .where(eq(contexts.id, ctxId))
      .get();
    if (!ctx) continue;
    ctxAgg.set(ctxId, {
      contextId: ctxId,
      contextName: ctx.name,
      contextColor: ctx.color,
      isInbox: ctx.isInbox,
      count: 0,
      prev,
    });
  }

  const perContext = Array.from(ctxAgg.values()).sort(
    (a, b) => b.count - a.count || b.prev - a.prev
  );

  // Goals achieved this week
  const achievedRows = db
    .select({
      id: goals.id,
      title: goals.title,
      contextId: goals.contextId,
      contextName: contexts.name,
      contextColor: contexts.color,
    })
    .from(goals)
    .innerJoin(contexts, eq(contexts.id, goals.contextId))
    .where(
      and(
        eq(goals.status, "achieved"),
        gte(goals.achievedAt, range.from),
        lte(goals.achievedAt, range.to)
      )
    )
    .orderBy(asc(goals.achievedAt))
    .all();

  // Goals "closed" (failed) — uses deadline as the closure proxy.
  // We can't track `abandoned` without a timestamp; skipped for now.
  const failedRows = db
    .select({
      id: goals.id,
      title: goals.title,
      contextId: goals.contextId,
      contextName: contexts.name,
      contextColor: contexts.color,
      deadline: goals.deadline,
    })
    .from(goals)
    .innerJoin(contexts, eq(contexts.id, goals.contextId))
    .where(
      and(
        eq(goals.status, "failed"),
        gte(goals.deadline, range.from),
        lte(goals.deadline, range.to)
      )
    )
    .all();

  const closed: RetroClosedGoal[] = failedRows.map((r) => ({
    id: r.id,
    title: r.title,
    contextId: r.contextId,
    contextName: r.contextName,
    contextColor: r.contextColor,
    status: "failed",
    deadline: r.deadline,
  }));

  const tasksWithGoal = doneTasks.filter((t) => t.goalId).length;
  const tasksOrphan = doneTasks.length - tasksWithGoal;

  // Notes
  const noteRow = db
    .select()
    .from(retroNotes)
    .where(eq(retroNotes.weekId, weekId))
    .get();

  return {
    weekId,
    range,
    totals: {
      tasksDone: doneTasks.length,
      tasksDonePrev: doneTasksPrev.length,
      tasksWithGoal,
      tasksOrphan,
      goalsAchieved: achievedRows.length,
      goalsClosed: closed.length,
    },
    perContext,
    achieved: achievedRows,
    closed,
    notes: noteRow?.body ?? "",
  };
}
