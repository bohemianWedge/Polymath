"use client";

import { useRef, useState, useTransition } from "react";
import Link from "next/link";
import {
  Archive,
  ArchiveRestore,
  ChevronDown,
  ImageUp,
  Inbox as InboxIcon,
  Palette,
  Trash2,
  X,
  ExternalLink,
} from "lucide-react";
import type { ContextRow as ContextRowData } from "@/lib/queries/contexts-overview";
import { ContextAvatar } from "@/components/kanban/context-avatar";
import { ColorSwatches } from "./color-swatches";
import {
  updateContext,
  setContextArchived,
  previewContextDeletion,
} from "@/lib/actions/contexts";
import {
  uploadContextImage,
  removeContextImage,
} from "@/lib/actions/context-image";
import { DeleteContextDialog } from "./delete-context-dialog";
import { cn } from "@/lib/utils";

export function ContextRow({ ctx }: { ctx: ContextRowData }) {
  const [name, setName] = useState(ctx.name);
  const [color, setColor] = useState(ctx.color);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [previewCounts, setPreviewCounts] = useState<{
    taskCount: number;
    goalCount: number;
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [, startTransition] = useTransition();

  const readOnly = ctx.isInbox;

  function onNameBlur() {
    const trimmed = name.trim();
    if (trimmed.length === 0) {
      setName(ctx.name);
      return;
    }
    if (trimmed === ctx.name) return;
    startTransition(async () => {
      await updateContext({ id: ctx.id, name: trimmed });
    });
  }

  function onColorChange(hex: string) {
    setColor(hex);
    setPaletteOpen(false);
    startTransition(async () => {
      await updateContext({ id: ctx.id, color: hex });
    });
  }

  function onToggleArchive() {
    startTransition(async () => {
      await setContextArchived({ id: ctx.id, archive: !ctx.isArchived });
    });
  }

  async function openDeleteDialog() {
    const counts = await previewContextDeletion(ctx.id);
    if (!counts.canDelete) return;
    setPreviewCounts({
      taskCount: counts.taskCount,
      goalCount: counts.goalCount,
    });
    setDeleteOpen(true);
  }

  function onPickFile() {
    fileInputRef.current?.click();
  }

  function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const ok = ["image/jpeg", "image/png", "image/webp"].includes(file.type);
    if (!ok) {
      alert("Format non supporté. JPG, PNG ou WebP attendus.");
      e.target.value = "";
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      alert("Image trop volumineuse (max 5 Mo).");
      e.target.value = "";
      return;
    }
    const fd = new FormData();
    fd.set("contextId", ctx.id);
    fd.set("file", file);
    startTransition(async () => {
      await uploadContextImage(fd);
    });
    e.target.value = "";
  }

  function onRemoveImage() {
    const fd = new FormData();
    fd.set("contextId", ctx.id);
    startTransition(async () => {
      await removeContextImage(fd);
    });
  }

  return (
    <article
      className={cn(
        "group flex items-center gap-3 rounded-xl bg-surface p-3 ring-1 ring-line2 transition hover:ring-line",
        ctx.isArchived && "opacity-70"
      )}
    >
      <ContextAvatar
        id={ctx.id}
        name={name}
        color={color}
        imagePath={ctx.imagePath}
        isInbox={ctx.isInbox}
      />

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={name}
            disabled={readOnly}
            onChange={(e) => setName(e.target.value)}
            onBlur={onNameBlur}
            onKeyDown={(e) => {
              if (e.key === "Enter") (e.target as HTMLInputElement).blur();
              if (e.key === "Escape") {
                setName(ctx.name);
                (e.target as HTMLInputElement).blur();
              }
            }}
            className="min-w-0 flex-1 bg-transparent text-[14px] font-semibold text-ink outline-none focus:underline focus:decoration-line decoration-2 underline-offset-4 disabled:cursor-default"
          />
          {ctx.isInbox && (
            <span className="inline-flex items-center gap-1 rounded-md bg-ink/5 px-1.5 py-0.5 text-[10px] font-semibold text-muted">
              <InboxIcon className="h-3 w-3" />
              Système
            </span>
          )}
          {ctx.isArchived && (
            <span className="inline-flex items-center gap-1 rounded-md bg-surface2 px-1.5 py-0.5 text-[10px] font-semibold text-muted ring-1 ring-line2">
              Archivé
            </span>
          )}
        </div>
        <p className="mt-0.5 text-[11.5px] text-muted">
          {ctx.todoCount} tâche{ctx.todoCount > 1 ? "s" : ""} ·{" "}
          {ctx.goalActiveCount} objectif
          {ctx.goalActiveCount > 1 ? "s" : ""} actif
          {ctx.goalActiveCount > 1 ? "s" : ""}
        </p>
      </div>

      <div className="flex items-center gap-1">
        {/* image upload */}
        {!readOnly && (
          <>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={onFile}
              className="hidden"
            />
            <button
              type="button"
              onClick={onPickFile}
              aria-label={ctx.imagePath ? "Remplacer l'image" : "Importer une image"}
              title={ctx.imagePath ? "Remplacer l'image" : "Importer une image"}
              className="grid h-8 w-8 place-items-center rounded-lg text-muted transition hover:bg-surface2 hover:text-ink"
            >
              <ImageUp className="h-4 w-4" />
            </button>
            {ctx.imagePath && (
              <button
                type="button"
                onClick={onRemoveImage}
                aria-label="Retirer l'image"
                title="Retirer l'image"
                className="grid h-8 w-8 place-items-center rounded-lg text-muted transition hover:bg-surface2 hover:text-ink"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </>
        )}

        {/* color picker */}
        {!readOnly && (
          <div className="relative">
            <button
              type="button"
              onClick={() => setPaletteOpen((v) => !v)}
              aria-label="Changer la couleur"
              className="grid h-8 w-8 place-items-center rounded-lg text-muted transition hover:bg-surface2 hover:text-ink"
            >
              <Palette className="h-4 w-4" />
              <ChevronDown className="absolute bottom-0.5 right-0.5 h-2.5 w-2.5" />
            </button>
            {paletteOpen && (
              <div
                className="absolute right-0 top-9 z-20 rounded-xl bg-surface p-2 shadow-soft ring-1 ring-line"
                onMouseLeave={() => setPaletteOpen(false)}
              >
                <ColorSwatches
                  value={color}
                  onChange={onColorChange}
                  size="sm"
                />
              </div>
            )}
          </div>
        )}

        {/* open detail */}
        <Link
          href={`/context/${ctx.id}`}
          aria-label="Ouvrir le contexte"
          className="grid h-8 w-8 place-items-center rounded-lg text-muted transition hover:bg-surface2 hover:text-ink"
        >
          <ExternalLink className="h-4 w-4" />
        </Link>

        {!readOnly && (
          <>
            <button
              type="button"
              onClick={onToggleArchive}
              aria-label={ctx.isArchived ? "Désarchiver" : "Archiver"}
              className="grid h-8 w-8 place-items-center rounded-lg text-muted transition hover:bg-surface2 hover:text-ink"
            >
              {ctx.isArchived ? (
                <ArchiveRestore className="h-4 w-4" />
              ) : (
                <Archive className="h-4 w-4" />
              )}
            </button>
            <button
              type="button"
              onClick={openDeleteDialog}
              aria-label="Supprimer"
              className="grid h-8 w-8 place-items-center rounded-lg text-muted transition hover:bg-rose-50 hover:text-danger"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </>
        )}
      </div>

      {deleteOpen && previewCounts && (
        <DeleteContextDialog
          contextId={ctx.id}
          contextName={ctx.name}
          taskCount={previewCounts.taskCount}
          goalCount={previewCounts.goalCount}
          open={deleteOpen}
          onClose={() => setDeleteOpen(false)}
        />
      )}
    </article>
  );
}
