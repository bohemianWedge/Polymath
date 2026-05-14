import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function cuid() {
  // small, dependency-free id; not collision-proof for distributed use,
  // good enough for a local single-user app.
  return (
    Date.now().toString(36) +
    Math.random().toString(36).slice(2, 10)
  );
}

export function readableOn(hex: string): string {
  // pick black or white text for a hex background based on luminance
  const m = hex.replace("#", "");
  const r = parseInt(m.slice(0, 2), 16);
  const g = parseInt(m.slice(2, 4), 16);
  const b = parseInt(m.slice(4, 6), 16);
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return lum > 0.6 ? "#1A1A1A" : "#FFFFFF";
}

export function initialsFromName(name: string): string {
  const parts = name.trim().split(/\s+/).slice(0, 2);
  return parts.map((p) => p[0]?.toUpperCase() ?? "").join("");
}

export function hexAlpha(hex: string, alpha: number): string {
  const m = hex.replace("#", "");
  const r = parseInt(m.slice(0, 2), 16);
  const g = parseInt(m.slice(2, 4), 16);
  const b = parseInt(m.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/**
 * Build the URL for a context image. The imagePath itself contains a
 * timestamp suffix, so we use it as a version key — the URL changes
 * automatically on each upload and the browser fetches fresh bytes.
 */
export function contextImageUrl(
  contextId: string,
  imagePath: string | null
): string | null {
  if (!imagePath) return null;
  const v = imagePath.match(/_(\d+)\./)?.[1] ?? "";
  return `/api/context-image/${contextId}${v ? `?v=${v}` : ""}`;
}
