import { asc, eq } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { contexts, goals } from "@/lib/db/schema";

export type PickerContext = {
  id: string;
  name: string;
  color: string;
  isInbox: boolean;
};

export type PickerGoal = {
  id: string;
  contextId: string;
  title: string;
};

export function listContextsForPicker(): PickerContext[] {
  const rows = db
    .select()
    .from(contexts)
    .where(eq(contexts.isArchived, false))
    .orderBy(asc(contexts.position), asc(contexts.createdAt))
    .all();

  rows.sort((a, b) => {
    if (a.isInbox && !b.isInbox) return -1;
    if (!a.isInbox && b.isInbox) return 1;
    return a.position - b.position;
  });

  return rows.map((c) => ({
    id: c.id,
    name: c.name,
    color: c.color,
    isInbox: c.isInbox,
  }));
}

export function listActiveGoalsForPicker(): PickerGoal[] {
  const rows = db
    .select()
    .from(goals)
    .where(eq(goals.status, "active"))
    .orderBy(asc(goals.createdAt))
    .all();

  return rows.map((g) => ({
    id: g.id,
    contextId: g.contextId,
    title: g.title,
  }));
}
