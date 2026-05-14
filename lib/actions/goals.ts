"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { goals } from "@/lib/db/schema";
import { cuid } from "@/lib/utils";

const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "expected YYYY-MM-DD");

const createSchema = z.object({
  contextId: z.string().min(1),
  title: z.string().min(1).max(300),
  description: z.string().nullable().optional(),
  type: z.enum(["binary", "quantitative"]),
  targetValue: z.number().int().positive().nullable().optional(),
  deadline: isoDate.nullable().optional(),
});

export async function createGoal(input: z.infer<typeof createSchema>) {
  const data = createSchema.parse(input);
  if (data.type === "quantitative" && !data.targetValue) {
    throw new Error("targetValue requis pour un goal quantitatif");
  }
  const id = cuid();
  db.insert(goals)
    .values({
      id,
      contextId: data.contextId,
      title: data.title,
      description: data.description ?? null,
      type: data.type,
      targetValue: data.type === "quantitative" ? data.targetValue ?? null : null,
      currentValue: 0,
      deadline: data.deadline ? new Date(data.deadline + "T00:00:00") : null,
      status: "active",
    })
    .run();

  revalidatePath("/");
  revalidatePath(`/context/${data.contextId}`);
  return { id };
}

const updateSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1).max(300).optional(),
  description: z.string().nullable().optional(),
  targetValue: z.number().int().positive().nullable().optional(),
  deadline: isoDate.nullable().optional(),
});

export async function updateGoal(input: z.infer<typeof updateSchema>) {
  const { id, deadline, ...rest } = updateSchema.parse(input);
  const patch: Record<string, unknown> = { ...rest };
  if (deadline !== undefined) {
    patch.deadline = deadline ? new Date(deadline + "T00:00:00") : null;
  }
  if (Object.keys(patch).length === 0) return;

  db.update(goals).set(patch).where(eq(goals.id, id)).run();
  const g = db.select().from(goals).where(eq(goals.id, id)).get();
  if (g) {
    revalidatePath(`/context/${g.contextId}`);
    revalidatePath("/");
  }
}

const incrementSchema = z.object({
  id: z.string().min(1),
  delta: z.number().int(),
});

export async function incrementGoal(input: z.infer<typeof incrementSchema>) {
  const { id, delta } = incrementSchema.parse(input);
  const g = db.select().from(goals).where(eq(goals.id, id)).get();
  if (!g) return;
  if (g.type !== "quantitative") return;

  const next = Math.max(0, g.currentValue + delta);
  const target = g.targetValue ?? 0;
  const achievedNow =
    g.status === "active" && target > 0 && next >= target;

  db.update(goals)
    .set({
      currentValue: next,
      ...(achievedNow
        ? { status: "achieved" as const, achievedAt: new Date() }
        : {}),
    })
    .where(eq(goals.id, id))
    .run();

  revalidatePath(`/context/${g.contextId}`);
  revalidatePath("/");
}

const markSchema = z.object({
  id: z.string().min(1),
  status: z.enum(["active", "achieved", "abandoned"]),
});

export async function markGoal(input: z.infer<typeof markSchema>) {
  const { id, status } = markSchema.parse(input);
  const g = db.select().from(goals).where(eq(goals.id, id)).get();
  if (!g) return;

  db.update(goals)
    .set({
      status,
      achievedAt: status === "achieved" ? new Date() : null,
    })
    .where(eq(goals.id, id))
    .run();

  revalidatePath(`/context/${g.contextId}`);
  revalidatePath("/");
}

const deleteSchema = z.object({ id: z.string().min(1) });
export async function deleteGoal(input: z.infer<typeof deleteSchema>) {
  const { id } = deleteSchema.parse(input);
  const g = db.select().from(goals).where(eq(goals.id, id)).get();
  if (!g) return;

  // Per the brief: deleting a goal detaches its tasks, doesn't delete them.
  // The schema's onDelete: 'set null' on tasks.goalId handles this automatically.
  db.delete(goals).where(eq(goals.id, id)).run();

  revalidatePath(`/context/${g.contextId}`);
  revalidatePath("/");
}
