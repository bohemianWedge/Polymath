"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import {
  ArrowRight,
  Calendar,
  Check,
  ChevronDown,
  Clock,
  FileText,
  Folder,
  Target,
  Trash2,
  X,
} from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetTitle,
  SheetDescription,
  SheetClose,
} from "@/components/ui/sheet";
import { useUi } from "@/lib/stores/ui";
import {
  updateTask,
  toggleTaskDone,
  deleteTask,
} from "@/lib/actions/tasks";
import type { PickerContext, PickerGoal } from "@/lib/queries/pickers";
import { hexAlpha } from "@/lib/utils";

type Props = {
  contexts: PickerContext[];
  goals: PickerGoal[];
};

export function EditPanel({ contexts, goals }: Props) {
  const task = useUi((s) => s.editingTask);
  const closeEdit = useUi((s) => s.closeEdit);
  const open = task !== null;

  // local mirrors so typing feels instant
  const [title, setTitle] = useState("");
  const [notes, setNotes] = useState("");
  const [contextId, setContextId] = useState("");
  const [goalId, setGoalId] = useState<string>("");
  const [dueDate, setDueDate] = useState<string>("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [, startTransition] = useTransition();

  useEffect(() => {
    if (!task) return;
    setTitle(task.title);
    setNotes(task.notes ?? "");
    setContextId(task.contextId);
    setGoalId(task.goalId ?? "");
    setDueDate(task.dueDate ? toInputDate(task.dueDate) : "");
    setConfirmDelete(false);
  }, [task]);

  // dismiss the "Confirmer ?" state after 4s of inactivity
  useEffect(() => {
    if (!confirmDelete) return;
    const t = setTimeout(() => setConfirmDelete(false), 4000);
    return () => clearTimeout(t);
  }, [confirmDelete]);

  const goalsForContext = useMemo(
    () => goals.filter((g) => g.contextId === contextId),
    [goals, contextId]
  );
  const selectedContext = contexts.find((c) => c.id === contextId);

  function saveField(patch: Parameters<typeof updateTask>[0]) {
    startTransition(async () => {
      await updateTask(patch);
    });
  }

  function onTitleBlur() {
    if (!task) return;
    const trimmed = title.trim();
    if (trimmed.length === 0) {
      setTitle(task.title);
      return;
    }
    if (trimmed === task.title) return;
    saveField({ id: task.id, title: trimmed });
  }

  function onNotesBlur() {
    if (!task) return;
    const next = notes.trim() === "" ? null : notes;
    if (next === task.notes) return;
    saveField({ id: task.id, notes: next });
  }

  function onContextChange(next: string) {
    setContextId(next);
    setGoalId(""); // detach goal when changing context
    if (task) saveField({ id: task.id, contextId: next, goalId: null });
  }

  function onGoalChange(next: string) {
    setGoalId(next);
    if (task) saveField({ id: task.id, goalId: next || null });
  }

  function onDueChange(next: string) {
    setDueDate(next);
    if (task) saveField({ id: task.id, dueDate: next || null });
  }

  function onComplete() {
    if (!task) return;
    startTransition(async () => {
      await toggleTaskDone({ id: task.id, done: true });
      closeEdit();
    });
  }

  function onDelete() {
    if (!task) return;
    if (!confirmDelete) {
      setConfirmDelete(true);
      return;
    }
    startTransition(async () => {
      await deleteTask({ id: task.id });
      closeEdit();
    });
  }

  return (
    <Sheet open={open} onOpenChange={(o) => !o && closeEdit()}>
      <SheetContent>
        <SheetTitle>Édition de tâche</SheetTitle>
        <SheetDescription>
          Modifie titre, notes, contexte, objectif et échéance.
        </SheetDescription>

        {task && (
          <>
            <header className="flex items-center justify-between border-b border-line px-5 py-3.5">
              <span
                className="inline-flex items-center gap-1.5 rounded-md bg-accent-soft px-2 py-0.5 text-[11px] font-semibold text-accent"
                style={
                  selectedContext
                    ? {
                        background: hexAlpha(selectedContext.color, 0.12),
                        color: selectedContext.color,
                      }
                    : undefined
                }
              >
                <span
                  className="h-1.5 w-1.5 rounded-full"
                  style={{ background: selectedContext?.color ?? "#71717A" }}
                />
                {selectedContext?.name ?? "—"}
              </span>
              <SheetClose
                className="grid h-8 w-8 place-items-center rounded-lg text-muted transition hover:bg-surface2 hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                aria-label="Fermer (Échap)"
              >
                <X className="h-4 w-4" />
              </SheetClose>
            </header>

            <div className="scroll-x flex-1 overflow-y-auto px-5 py-5">
              <textarea
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                onBlur={onTitleBlur}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    (e.target as HTMLTextAreaElement).blur();
                  }
                }}
                rows={2}
                className="w-full resize-none bg-transparent text-[18px] font-semibold leading-snug text-ink outline-none placeholder:text-muted"
                placeholder="Titre de la tâche"
              />

              <div className="mt-4 grid grid-cols-[110px_1fr] gap-y-3 text-[13px]">
                <MetaLabel icon={<Folder className="h-3.5 w-3.5" />}>
                  Contexte
                </MetaLabel>
                <div>
                  <SelectPill
                    value={contextId}
                    onChange={onContextChange}
                    leading={
                      <span
                        className="h-1.5 w-1.5 rounded-full"
                        style={{
                          background: selectedContext?.color ?? "#71717A",
                        }}
                      />
                    }
                    options={contexts.map((c) => ({
                      value: c.id,
                      label: c.name,
                    }))}
                  />
                </div>

                <MetaLabel icon={<Target className="h-3.5 w-3.5" />}>
                  Objectif
                </MetaLabel>
                <div>
                  <SelectPill
                    value={goalId}
                    onChange={onGoalChange}
                    disabled={goalsForContext.length === 0}
                    options={[
                      {
                        value: "",
                        label:
                          goalsForContext.length === 0
                            ? "Aucun objectif"
                            : "Sans objectif",
                      },
                      ...goalsForContext.map((g) => ({
                        value: g.id,
                        label: g.title,
                      })),
                    ]}
                  />
                </div>

                <MetaLabel icon={<Calendar className="h-3.5 w-3.5" />}>
                  Échéance
                </MetaLabel>
                <div className="flex items-center gap-2">
                  <input
                    type="date"
                    value={dueDate}
                    onChange={(e) => onDueChange(e.target.value)}
                    className="rounded-md bg-surface2 px-2 py-1 text-[12.5px] font-medium text-ink ring-1 ring-line2 transition hover:bg-line2 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                  />
                  {dueDate && (
                    <button
                      type="button"
                      onClick={() => onDueChange("")}
                      className="text-[11px] font-medium text-muted hover:text-ink"
                    >
                      effacer
                    </button>
                  )}
                </div>

                <MetaLabel icon={<Clock className="h-3.5 w-3.5" />}>
                  Créée
                </MetaLabel>
                <div className="pt-1 text-[12.5px] text-muted">
                  {relativeFr(task.createdAt)}
                </div>
              </div>

              <div className="mt-6">
                <label className="mb-2 flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-wider text-muted">
                  <FileText className="h-3.5 w-3.5" />
                  Notes
                </label>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  onBlur={onNotesBlur}
                  rows={10}
                  placeholder="Markdown libre — dump cerveau."
                  className="w-full rounded-xl bg-surface2 p-3 text-[13.5px] leading-relaxed text-ink outline-none placeholder:text-muted focus:ring-2 focus:ring-accent"
                />
              </div>
            </div>

            <footer className="flex items-center justify-between gap-2 border-t border-line bg-surface px-5 py-3">
              <button
                type="button"
                onClick={onDelete}
                className={
                  "inline-flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-[13px] font-medium transition focus:outline-none focus-visible:ring-2 focus-visible:ring-danger " +
                  (confirmDelete
                    ? "bg-danger text-white hover:bg-rose-700"
                    : "text-danger hover:bg-rose-50")
                }
                aria-label={
                  confirmDelete ? "Confirmer la suppression" : "Supprimer"
                }
              >
                <Trash2 className="h-4 w-4" />
                {confirmDelete ? "Confirmer ?" : "Supprimer"}
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled
                  title="Déplacer (à venir)"
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line bg-surface px-3 text-[13px] font-medium text-muted shadow-soft transition disabled:cursor-not-allowed"
                >
                  <ArrowRight className="h-4 w-4" />
                  Déplacer
                </button>
                <button
                  type="button"
                  onClick={onComplete}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-ok px-3 text-[13px] font-semibold text-white shadow-soft transition hover:bg-emerald-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
                >
                  <Check className="h-4 w-4" />
                  Terminer
                </button>
              </div>
            </footer>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}

function MetaLabel({
  icon,
  children,
}: {
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-center gap-2 pt-1 text-muted">
      {icon}
      {children}
    </div>
  );
}

function SelectPill({
  value,
  onChange,
  options,
  leading,
  disabled,
}: {
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
  leading?: React.ReactNode;
  disabled?: boolean;
}) {
  return (
    <div className="relative inline-flex items-center">
      {leading && (
        <span
          className="pointer-events-none absolute left-2 grid h-5 w-5 place-items-center"
          aria-hidden
        >
          {leading}
        </span>
      )}
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
        className={
          "appearance-none rounded-md bg-surface2 py-1 pr-7 text-[12.5px] font-medium text-ink ring-1 ring-line2 transition hover:bg-line2 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent disabled:opacity-50 " +
          (leading ? "pl-7" : "pl-2")
        }
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <ChevronDown
        className="pointer-events-none absolute right-1.5 h-3 w-3 text-muted"
        aria-hidden
      />
    </div>
  );
}

function toInputDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

function relativeFr(d: Date): string {
  const diff = Date.now() - d.getTime();
  const day = 24 * 60 * 60 * 1000;
  if (diff < day) return "aujourd'hui";
  const days = Math.floor(diff / day);
  if (days === 1) return "hier";
  if (days < 7) return `il y a ${days} jours`;
  const weeks = Math.floor(days / 7);
  if (weeks < 4) return `il y a ${weeks} semaine${weeks > 1 ? "s" : ""}`;
  return d.toLocaleDateString("fr-FR", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

