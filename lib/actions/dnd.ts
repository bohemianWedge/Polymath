"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { sqlite } from "@/lib/db/client";
import { tasks, contexts } from "@/lib/db/schema";

const reorderColumnSchema = z.object({
  contextId: z.string().min(1),
  taskIds: z.array(z.string().min(1)),
});

/**
 * Rewrites the contents of a single column.
 * Used for both within-column reorder and cross-column moves:
 * any task in `taskIds` that doesn't currently belong to `contextId`
 * is migrated to it. Positions are set to match the array order.
 */
export async function reorderColumn(
  input: z.infer<typeof reorderColumnSchema>
) {
  const { contextId, taskIds } = reorderColumnSchema.parse(input);

  const tx = sqlite.transaction((ids: string[]) => {
    ids.forEach((id, idx) => {
      db.update(tasks)
        .set({ contextId, position: idx })
        .where(eq(tasks.id, id))
        .run();
    });
  });
  tx(taskIds);

  revalidatePath("/");
}

const reorderContextsSchema = z.object({
  contextIds: z.array(z.string().min(1)),
});

/**
 * Reorders contexts. The Inbox is forced to position 0 — any incoming
 * order that places it elsewhere is corrected server-side.
 */
export async function reorderContexts(
  input: z.infer<typeof reorderContextsSchema>
) {
  const { contextIds } = reorderContextsSchema.parse(input);

  const inbox = db
    .select()
    .from(contexts)
    .where(eq(contexts.isInbox, true))
    .get();

  // Filter out inbox from incoming order, then re-prepend it
  const cleaned = contextIds.filter((id) => !inbox || id !== inbox.id);
  const final = inbox ? [inbox.id, ...cleaned] : cleaned;

  const tx = sqlite.transaction((ids: string[]) => {
    ids.forEach((id, idx) => {
      db.update(contexts)
        .set({ position: idx })
        .where(eq(contexts.id, id))
        .run();
    });
  });
  tx(final);

  revalidatePath("/");
}
