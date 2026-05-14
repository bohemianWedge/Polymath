import { NextResponse } from "next/server";
import path from "node:path";
import fs from "node:fs";
import { eq } from "drizzle-orm";
import { db, paths } from "@/lib/db/client";
import { contexts } from "@/lib/db/schema";

export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  { params }: { params: { id: string } }
) {
  const ctx = db
    .select()
    .from(contexts)
    .where(eq(contexts.id, params.id))
    .get();
  if (!ctx || !ctx.imagePath) {
    return new NextResponse(null, { status: 404 });
  }

  const full = path.join(paths.images, ctx.imagePath);
  if (!fs.existsSync(full)) {
    return new NextResponse(null, { status: 404 });
  }

  const buf = fs.readFileSync(full);
  // Convert Node Buffer to a fresh ArrayBuffer slice for Web BodyInit
  const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);

  return new NextResponse(ab as ArrayBuffer, {
    status: 200,
    headers: {
      "Content-Type": "image/jpeg",
      // The filename includes a timestamp, so the URL we serve is effectively
      // immutable for a given imagePath. Cache aggressively.
      "Cache-Control": "private, max-age=86400, immutable",
    },
  });
}
