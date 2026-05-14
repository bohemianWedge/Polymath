"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db/client";
import { retroNotes } from "@/lib/db/schema";
import { parseWeekId } from "@/lib/iso-week";

const schema = z.object({
  weekId: z.string().min(1),
  body: z.string().max(20000),
});

export async function saveRetroNotes(input: z.infer<typeof schema>) {
  const { weekId, body } = schema.parse(input);
  if (!parseWeekId(weekId)) throw new Error("weekId invalide");

  db.insert(retroNotes)
    .values({ weekId, body, updatedAt: new Date() })
    .onConflictDoUpdate({
      target: retroNotes.weekId,
      set: { body, updatedAt: new Date() },
    })
    .run();

  revalidatePath(`/retro/${weekId}`);
}
