"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { eq, max } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { tasks, contexts } from "@/lib/db/schema";
import { cuid } from "@/lib/utils";

const createSchema = z.object({
  title: z.string().min(1).max(500),
  contextId: z.string().min(1).optional(),
  goalId: z.string().min(1).nullable().optional(),
  notes: z.string().nullable().optional(),
});

export async function createTask(input: z.infer<typeof createSchema>) {
  const data = createSchema.parse(input);

  // Default to Inbox when no context provided
  let contextId = data.contextId;
  if (!contextId) {
    const inbox = db
      .select()
      .from(contexts)
      .where(eq(contexts.isInbox, true))
      .get();
    if (!inbox) throw new Error("Inbox context missing");
    contextId = inbox.id;
  }

  // append to bottom
  const last = db
    .select({ p: max(tasks.position) })
    .from(tasks)
    .where(eq(tasks.contextId, contextId))
    .get();
  const position = (last?.p ?? -1) + 1;

  const id = cuid();
  db.insert(tasks)
    .values({
      id,
      title: data.title,
      contextId,
      goalId: data.goalId ?? null,
      notes: data.notes ?? null,
      position,
      status: "todo",
    })
    .run();

  revalidatePath("/");
  return { id };
}

const toggleSchema = z.object({
  id: z.string().min(1),
  done: z.boolean(),
});

export async function toggleTaskDone(input: z.infer<typeof toggleSchema>) {
  const { id, done } = toggleSchema.parse(input);
  db.update(tasks)
    .set({
      status: done ? "done" : "todo",
      completedAt: done ? new Date() : null,
    })
    .where(eq(tasks.id, id))
    .run();

  revalidatePath("/");
}

const deleteSchema = z.object({ id: z.string().min(1) });
export async function deleteTask(input: z.infer<typeof deleteSchema>) {
  const { id } = deleteSchema.parse(input);
  db.delete(tasks).where(eq(tasks.id, id)).run();
  revalidatePath("/");
  revalidatePath("/history");
}

const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "expected YYYY-MM-DD");

const updateSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1).max(500).optional(),
  notes: z.string().nullable().optional(),
  contextId: z.string().min(1).optional(),
  goalId: z.string().min(1).nullable().optional(),
  dueDate: isoDate.nullable().optional(),
});

export async function updateTask(input: z.infer<typeof updateSchema>) {
  const { id, dueDate, ...rest } = updateSchema.parse(input);
  const patch: Record<string, unknown> = { ...rest };
  if (dueDate !== undefined) {
    patch.dueDate = dueDate ? new Date(dueDate + "T00:00:00") : null;
  }
  if (Object.keys(patch).length === 0) return;
  db.update(tasks).set(patch).where(eq(tasks.id, id)).run();
  revalidatePath("/");
}

const recreateSchema = z.object({ id: z.string().min(1) });
/** Clone a done task back to todo in the same context, appended last. */
export async function recreateTask(input: z.infer<typeof recreateSchema>) {
  const { id } = recreateSchema.parse(input);
  const src = db.select().from(tasks).where(eq(tasks.id, id)).get();
  if (!src) throw new Error("Tâche introuvable");

  const last = db
    .select({ p: max(tasks.position) })
    .from(tasks)
    .where(eq(tasks.contextId, src.contextId))
    .get();

  const newId = cuid();
  db.insert(tasks)
    .values({
      id: newId,
      title: src.title,
      notes: src.notes,
      contextId: src.contextId,
      goalId: src.goalId,
      status: "todo",
      position: (last?.p ?? -1) + 1,
      dueDate: null,
    })
    .run();

  revalidatePath("/");
  revalidatePath("/history");
  return { id: newId };
}
