"use client";

import { useEffect, useState, useTransition } from "react";
import { Check, RotateCcw, Target, Trash2 } from "lucide-react";
import { recreateTask, deleteTask } from "@/lib/actions/tasks";
import { cn } from "@/lib/utils";

type Props = {
  id: string;
  title: string;
  contextName: string;
  contextColor: string;
  goalTitle: string | null;
  completedAt: Date;
};

export function DoneTaskRow({
  id,
  title,
  contextName,
  contextColor,
  goalTitle,
  completedAt,
}: Props) {
  const [isPending, startTransition] = useTransition();
  const [recreated, setRecreated] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [removed, setRemoved] = useState(false);

  // Auto-reset the "Confirmer ?" state after 4s of inactivity
  useEffect(() => {
    if (!confirmDelete) return;
    const t = setTimeout(() => setConfirmDelete(false), 4000);
    return () => clearTimeout(t);
  }, [confirmDelete]);

  function onRecreate() {
    startTransition(async () => {
      await recreateTask({ id });
      setRecreated(true);
      setTimeout(() => setRecreated(false), 2200);
    });
  }

  function onDelete() {
    if (!confirmDelete) {
      setConfirmDelete(true);
      return;
    }
    setRemoved(true);
    startTransition(async () => {
      await deleteTask({ id });
    });
  }

  if (removed) return null;

  return (
    <article
      className={cn(
        "group flex items-start gap-2.5 rounded-xl bg-surface p-2.5 ring-1 ring-line2 transition hover:ring-line",
        isPending && "opacity-60"
      )}
    >
      <span
        aria-hidden
        className="mt-0.5 grid h-[18px] w-[18px] flex-none place-items-center rounded-full bg-ok text-white"
      >
        <Check className="h-3 w-3" strokeWidth={3} />
      </span>

      <div className="min-w-0 flex-1">
        <p className="text-[13px] leading-snug text-ink line-through decoration-muted/40 decoration-1">
          {title}
        </p>
        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted">
          <span className="inline-flex items-center gap-1">
            <span
              className="h-1.5 w-1.5 rounded-full"
              style={{ background: contextColor }}
            />
            {contextName}
          </span>
          {goalTitle && (
            <span className="inline-flex items-center gap-1">
              <Target className="h-3 w-3" />
              <span className="max-w-[220px] truncate">{goalTitle}</span>
            </span>
          )}
          <span className="tabular-nums">
            {completedAt.toLocaleTimeString("fr-FR", {
              hour: "2-digit",
              minute: "2-digit",
            })}
          </span>
        </div>
      </div>

      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={onRecreate}
          disabled={isPending || recreated}
          className={cn(
            "inline-flex h-7 items-center gap-1.5 rounded-md px-2 text-[11.5px] font-medium transition focus:outline-none focus-visible:ring-2 focus-visible:ring-accent",
            recreated
              ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/70"
              : "text-muted opacity-0 ring-1 ring-line2 hover:bg-surface2 hover:text-ink group-hover:opacity-100 focus-visible:opacity-100"
          )}
          aria-label="Recréer une tâche similaire"
        >
          {recreated ? (
            <>
              <Check className="h-3.5 w-3.5" />
              Recréée
            </>
          ) : (
            <>
              <RotateCcw className="h-3.5 w-3.5" />
              Recréer
            </>
          )}
        </button>

        <button
          type="button"
          onClick={onDelete}
          disabled={isPending}
          aria-label={confirmDelete ? "Confirmer la suppression" : "Supprimer"}
          className={cn(
            "inline-flex h-7 items-center gap-1.5 rounded-md px-2 text-[11.5px] font-medium transition focus:outline-none focus-visible:ring-2 focus-visible:ring-danger",
            confirmDelete
              ? "bg-danger text-white opacity-100"
              : "text-muted opacity-0 hover:bg-rose-50 hover:text-danger group-hover:opacity-100 focus-visible:opacity-100"
          )}
        >
          <Trash2 className="h-3.5 w-3.5" />
          {confirmDelete ? "Confirmer ?" : "Supprimer"}
        </button>
      </div>
    </article>
  );
}
