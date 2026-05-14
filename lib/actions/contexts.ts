"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { eq, count, and, max, ne } from "drizzle-orm";
import { db, sqlite } from "@/lib/db/client";
import { contexts, goals, tasks } from "@/lib/db/schema";
import { cuid } from "@/lib/utils";

const hexColor = z
  .string()
  .regex(/^#[0-9a-fA-F]{6}$/, "expected #RRGGBB");

const createSchema = z.object({
  name: z.string().min(1).max(80),
  color: hexColor.default("#71717A"),
});

export async function createContext(input: z.infer<typeof createSchema>) {
  const data = createSchema.parse(input);
  // append at the end
  const last = db
    .select({ p: max(contexts.position) })
    .from(contexts)
    .get();
  const id = cuid();
  db.insert(contexts)
    .values({
      id,
      name: data.name.trim(),
      color: data.color,
      position: (last?.p ?? 0) + 1,
      isArchived: false,
      isInbox: false,
    })
    .run();
  revalidatePath("/");
  revalidatePath("/contexts");
  return { id };
}

const updateSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1).max(80).optional(),
  color: hexColor.optional(),
});

export async function updateContext(input: z.infer<typeof updateSchema>) {
  const { id, ...patch } = updateSchema.parse(input);
  if (Object.keys(patch).length === 0) return;

  const ctx = db.select().from(contexts).where(eq(contexts.id, id)).get();
  if (!ctx) throw new Error("Contexte introuvable");
  if (ctx.isInbox) {
    // Inbox cannot be renamed or recolored beyond defaults
    throw new Error("L'Inbox n'est pas modifiable");
  }

  if (patch.name !== undefined) patch.name = patch.name.trim();
  db.update(contexts).set(patch).where(eq(contexts.id, id)).run();

  revalidatePath("/");
  revalidatePath("/contexts");
  revalidatePath(`/context/${id}`);
}

const archiveSchema = z.object({
  id: z.string().min(1),
  archive: z.boolean(),
});

export async function setContextArchived(input: z.infer<typeof archiveSchema>) {
  const { id, archive } = archiveSchema.parse(input);
  const ctx = db.select().from(contexts).where(eq(contexts.id, id)).get();
  if (!ctx) throw new Error("Contexte introuvable");
  if (ctx.isInbox) throw new Error("L'Inbox ne peut pas être archivée");

  db.update(contexts)
    .set({ isArchived: archive })
    .where(eq(contexts.id, id))
    .run();
  revalidatePath("/");
  revalidatePath("/contexts");
}

const deleteSchema = z.object({
  id: z.string().min(1),
  migrateTo: z.string().min(1).optional(),
});

export type ContextDeletionPreview = {
  taskCount: number;
  goalCount: number;
  canDelete: boolean;
};

/** Read-only check used by the UI before showing the delete dialog. */
export async function previewContextDeletion(
  id: string
): Promise<ContextDeletionPreview> {
  const ctx = db.select().from(contexts).where(eq(contexts.id, id)).get();
  if (!ctx) return { taskCount: 0, goalCount: 0, canDelete: false };
  if (ctx.isInbox) return { taskCount: 0, goalCount: 0, canDelete: false };

  const t = db
    .select({ c: count() })
    .from(tasks)
    .where(eq(tasks.contextId, id))
    .get();
  const g = db
    .select({ c: count() })
    .from(goals)
    .where(eq(goals.contextId, id))
    .get();
  return {
    taskCount: t?.c ?? 0,
    goalCount: g?.c ?? 0,
    canDelete: true,
  };
}

export async function deleteContext(input: z.infer<typeof deleteSchema>) {
  const { id, migrateTo } = deleteSchema.parse(input);
  const ctx = db.select().from(contexts).where(eq(contexts.id, id)).get();
  if (!ctx) throw new Error("Contexte introuvable");
  if (ctx.isInbox) throw new Error("L'Inbox ne peut pas être supprimée");

  const t = db
    .select({ c: count() })
    .from(tasks)
    .where(eq(tasks.contextId, id))
    .get();
  const g = db
    .select({ c: count() })
    .from(goals)
    .where(eq(goals.contextId, id))
    .get();

  const hasContent = (t?.c ?? 0) > 0 || (g?.c ?? 0) > 0;

  if (hasContent && !migrateTo) {
    throw new Error(
      "Le contexte n'est pas vide. Choisis un contexte de migration ou archive-le."
    );
  }

  if (hasContent && migrateTo) {
    const target = db
      .select()
      .from(contexts)
      .where(eq(contexts.id, migrateTo))
      .get();
    if (!target) throw new Error("Contexte de migration introuvable");
    if (target.id === id)
      throw new Error("La migration doit cibler un autre contexte");

    const tx = sqlite.transaction(() => {
      db.update(tasks)
        .set({ contextId: migrateTo })
        .where(eq(tasks.contextId, id))
        .run();
      db.update(goals)
        .set({ contextId: migrateTo })
        .where(eq(goals.contextId, id))
        .run();
      db.delete(contexts).where(eq(contexts.id, id)).run();
    });
    tx();
  } else {
    db.delete(contexts).where(eq(contexts.id, id)).run();
  }

  revalidatePath("/");
  revalidatePath("/contexts");
  revalidatePath(`/context/${id}`);
  if (migrateTo) revalidatePath(`/context/${migrateTo}`);
}

/** Used by the delete dialog to populate the migration target picker. */
export async function listMigrationTargets(excludeId: string) {
  return db
    .select({
      id: contexts.id,
      name: contexts.name,
      color: contexts.color,
      isInbox: contexts.isInbox,
    })
    .from(contexts)
    .where(and(eq(contexts.isArchived, false), ne(contexts.id, excludeId)))
    .all();
}
