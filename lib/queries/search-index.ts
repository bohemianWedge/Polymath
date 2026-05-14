import { asc, desc } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { contexts, goals, tasks } from "@/lib/db/schema";

export type SearchTask = {
  id: string;
  title: string;
  notes: string | null;
  status: "todo" | "done";
  contextId: string;
};

export type SearchGoal = {
  id: string;
  title: string;
  contextId: string;
  status: "active" | "achieved" | "failed" | "abandoned";
};

export type SearchContext = {
  id: string;
  name: string;
  color: string;
  isInbox: boolean;
  isArchived: boolean;
};

export type SearchIndex = {
  contexts: SearchContext[];
  tasks: SearchTask[];
  goals: SearchGoal[];
};

export function loadSearchIndex(): SearchIndex {
  const ctxRows = db
    .select({
      id: contexts.id,
      name: contexts.name,
      color: contexts.color,
      isInbox: contexts.isInbox,
      isArchived: contexts.isArchived,
    })
    .from(contexts)
    .orderBy(asc(contexts.position))
    .all();

  const taskRows = db
    .select({
      id: tasks.id,
      title: tasks.title,
      notes: tasks.notes,
      status: tasks.status,
      contextId: tasks.contextId,
    })
    .from(tasks)
    .orderBy(desc(tasks.createdAt))
    .all();

  const goalRows = db
    .select({
      id: goals.id,
      title: goals.title,
      contextId: goals.contextId,
      status: goals.status,
    })
    .from(goals)
    .orderBy(desc(goals.createdAt))
    .all();

  return {
    contexts: ctxRows,
    tasks: taskRows,
    goals: goalRows,
  };
}
