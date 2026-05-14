import { asc, eq } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { resources } from "@/lib/db/schema";
import type { Resource } from "@/lib/db/schema";

export function listResourcesForContext(contextId: string): Resource[] {
  return db
    .select()
    .from(resources)
    .where(eq(resources.contextId, contextId))
    .orderBy(asc(resources.position), asc(resources.createdAt))
    .all();
}

export function listAllResources(): Map<string, Resource[]> {
  const rows = db
    .select()
    .from(resources)
    .orderBy(asc(resources.position), asc(resources.createdAt))
    .all();
  const m = new Map<string, Resource[]>();
  for (const r of rows) {
    const arr = m.get(r.contextId) ?? [];
    arr.push(r);
    m.set(r.contextId, arr);
  }
  return m;
}
