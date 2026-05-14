"use server";

import path from "node:path";
import fs from "node:fs";
import sharp from "sharp";
import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { db, paths } from "@/lib/db/client";
import { contexts } from "@/lib/db/schema";

const MAX_BYTES = 5 * 1024 * 1024; // 5 MB
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];

/**
 * Upload a context image. Resized to 200x200 (cover, JPEG q85)
 * and stored at ~/.local/share/polymath/images/ctx_{id}_{ts}.jpg.
 * Old image is deleted if present.
 */
export async function uploadContextImage(formData: FormData) {
  const id = String(formData.get("contextId") ?? "");
  const file = formData.get("file");

  if (!id) throw new Error("contextId manquant");
  if (!(file instanceof File)) throw new Error("Fichier manquant");
  if (!ALLOWED_TYPES.includes(file.type)) {
    throw new Error("Format non supporté (JPG, PNG, WebP uniquement)");
  }
  if (file.size > MAX_BYTES) {
    throw new Error("Image trop volumineuse (max 5 Mo)");
  }

  const ctx = db.select().from(contexts).where(eq(contexts.id, id)).get();
  if (!ctx) throw new Error("Contexte introuvable");
  if (ctx.isInbox) throw new Error("L'Inbox n'accepte pas d'image");

  // Resize and convert to JPEG
  const buf = Buffer.from(await file.arrayBuffer());
  const out = await sharp(buf)
    .rotate() // honor EXIF orientation
    .resize(200, 200, { fit: "cover", position: "centre" })
    .jpeg({ quality: 85, mozjpeg: true })
    .toBuffer();

  const ts = Date.now();
  const filename = `ctx_${id}_${ts}.jpg`;
  const fullPath = path.join(paths.images, filename);

  fs.mkdirSync(paths.images, { recursive: true });
  fs.writeFileSync(fullPath, out);

  // Delete old image (if any) AFTER the new one is on disk
  if (ctx.imagePath) {
    const oldPath = path.join(paths.images, ctx.imagePath);
    if (fs.existsSync(oldPath)) {
      try {
        fs.unlinkSync(oldPath);
      } catch {
        // ignore — file might already be gone
      }
    }
  }

  db.update(contexts)
    .set({ imagePath: filename })
    .where(eq(contexts.id, id))
    .run();

  revalidatePath("/");
  revalidatePath("/contexts");
  revalidatePath(`/context/${id}`);
}

export async function removeContextImage(formData: FormData) {
  const id = String(formData.get("contextId") ?? "");
  if (!id) throw new Error("contextId manquant");

  const ctx = db.select().from(contexts).where(eq(contexts.id, id)).get();
  if (!ctx) throw new Error("Contexte introuvable");

  if (ctx.imagePath) {
    const oldPath = path.join(paths.images, ctx.imagePath);
    if (fs.existsSync(oldPath)) {
      try {
        fs.unlinkSync(oldPath);
      } catch {
        // ignore
      }
    }
  }

  db.update(contexts)
    .set({ imagePath: null })
    .where(eq(contexts.id, id))
    .run();

  revalidatePath("/");
  revalidatePath("/contexts");
  revalidatePath(`/context/${id}`);
}
