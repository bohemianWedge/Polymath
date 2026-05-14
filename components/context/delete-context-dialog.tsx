"use client";

import { useEffect, useState, useTransition } from "react";
import { AlertTriangle, ArrowRight, Trash2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  deleteContext,
  listMigrationTargets,
  setContextArchived,
} from "@/lib/actions/contexts";

type Target = {
  id: string;
  name: string;
  color: string;
  isInbox: boolean;
};

type Props = {
  contextId: string;
  contextName: string;
  taskCount: number;
  goalCount: number;
  open: boolean;
  onClose: () => void;
};

export function DeleteContextDialog({
  contextId,
  contextName,
  taskCount,
  goalCount,
  open,
  onClose,
}: Props) {
  const [targets, setTargets] = useState<Target[]>([]);
  const [migrateTo, setMigrateTo] = useState<string>("");
  const [isPending, startTransition] = useTransition();
  const hasContent = taskCount > 0 || goalCount > 0;

  useEffect(() => {
    if (!open || !hasContent) return;
    let alive = true;
    listMigrationTargets(contextId).then((rows) => {
      if (!alive) return;
      setTargets(rows);
      // Default to Inbox if available
      const inbox = rows.find((r) => r.isInbox);
      setMigrateTo(inbox?.id ?? rows[0]?.id ?? "");
    });
    return () => {
      alive = false;
    };
  }, [open, hasContent, contextId]);

  function onDelete() {
    startTransition(async () => {
      await deleteContext({
        id: contextId,
        migrateTo: hasContent ? migrateTo : undefined,
      });
      onClose();
    });
  }

  function onArchive() {
    startTransition(async () => {
      await setContextArchived({ id: contextId, archive: true });
      onClose();
    });
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogTitle>Supprimer le contexte « {contextName} »</DialogTitle>
        <DialogDescription>
          Choisis comment traiter les tâches et les objectifs rattachés.
        </DialogDescription>

        <div className="p-5">
          <div className="mb-4 flex items-start gap-3 rounded-xl bg-rose-50 px-3 py-2.5 ring-1 ring-rose-200/70">
            <AlertTriangle className="mt-0.5 h-4 w-4 flex-none text-rose-700" />
            <div>
              <p className="text-[13px] font-semibold text-rose-800">
                Cette action est définitive.
              </p>
              <p className="mt-0.5 text-[12px] text-rose-700/80">
                {hasContent
                  ? `Ce contexte contient ${taskCount} tâche${
                      taskCount > 1 ? "s" : ""
                    } et ${goalCount} objectif${
                      goalCount > 1 ? "s" : ""
                    }. Choisis un contexte de migration ci-dessous, ou archive-le à la place.`
                  : "Ce contexte est vide. Tu peux le supprimer sans risque."}
              </p>
            </div>
          </div>

          {hasContent && (
            <div className="rounded-xl bg-bg p-4 ring-1 ring-line">
              <p className="mb-2 text-[11.5px] font-semibold uppercase tracking-wider text-muted">
                Migrer vers
              </p>
              <div className="space-y-1.5">
                {targets.map((t) => (
                  <label
                    key={t.id}
                    className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2 py-1.5 text-[13px] transition hover:bg-surface2"
                  >
                    <input
                      type="radio"
                      name="migrate-to"
                      value={t.id}
                      checked={migrateTo === t.id}
                      onChange={() => setMigrateTo(t.id)}
                      className="h-3.5 w-3.5 accent-ink"
                    />
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ background: t.color }}
                    />
                    <span className="font-medium text-ink">{t.name}</span>
                    {t.isInbox && (
                      <span className="ml-1 rounded bg-surface2 px-1.5 py-0.5 text-[10px] font-medium text-muted">
                        Inbox
                      </span>
                    )}
                  </label>
                ))}
              </div>
            </div>
          )}

          <div className="mt-4 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg px-3 py-2 text-[13px] font-medium text-muted transition hover:bg-surface2 hover:text-ink"
            >
              Annuler
            </button>
            <div className="flex items-center gap-2">
              {hasContent && (
                <button
                  type="button"
                  onClick={onArchive}
                  disabled={isPending}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line bg-surface px-3 text-[13px] font-medium text-ink shadow-soft transition hover:border-ink/30 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Archiver à la place
                </button>
              )}
              <button
                type="button"
                onClick={onDelete}
                disabled={isPending || (hasContent && !migrateTo)}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-danger px-3 text-[13px] font-semibold text-white shadow-soft transition hover:bg-rose-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-danger disabled:cursor-not-allowed disabled:opacity-50"
              >
                {hasContent ? (
                  <>
                    <ArrowRight className="h-4 w-4" />
                    Migrer puis supprimer
                  </>
                ) : (
                  <>
                    <Trash2 className="h-4 w-4" />
                    Supprimer
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
