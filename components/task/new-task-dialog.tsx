"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { ChevronDown, Target } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { useUi } from "@/lib/stores/ui";
import { createTask } from "@/lib/actions/tasks";
import type { PickerContext, PickerGoal } from "@/lib/queries/pickers";

type Props = {
  contexts: PickerContext[];
  goals: PickerGoal[];
};

export function NewTaskDialog({ contexts, goals }: Props) {
  const open = useUi((s) => s.newTaskOpen);
  const closeNewTask = useUi((s) => s.closeNewTask);
  const defaultCtx = useUi((s) => s.newTaskDefaultContextId);

  const inbox = contexts.find((c) => c.isInbox);
  const initialContextId = defaultCtx ?? inbox?.id ?? contexts[0]?.id ?? "";

  const [title, setTitle] = useState("");
  const [contextId, setContextId] = useState(initialContextId);
  const [goalId, setGoalId] = useState<string>("");
  const [isPending, startTransition] = useTransition();
  const inputRef = useRef<HTMLInputElement>(null);

  // reset form on each open + focus title
  useEffect(() => {
    if (open) {
      setTitle("");
      setContextId(defaultCtx ?? inbox?.id ?? contexts[0]?.id ?? "");
      setGoalId("");
      // focus is handled by Radix autoFocus, but force after state reset
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [open, defaultCtx, inbox, contexts]);

  const goalsForContext = useMemo(
    () => goals.filter((g) => g.contextId === contextId),
    [goals, contextId]
  );

  const selectedContext = contexts.find((c) => c.id === contextId);

  function submit(e?: React.FormEvent) {
    e?.preventDefault();
    const trimmed = title.trim();
    if (trimmed.length === 0) return;
    startTransition(async () => {
      await createTask({
        title: trimmed,
        contextId,
        goalId: goalId || null,
      });
      closeNewTask();
    });
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !o && closeNewTask()}>
      <DialogContent
        hideClose
        onOpenAutoFocus={(e) => {
          e.preventDefault();
          inputRef.current?.focus();
        }}
      >
        <DialogTitle>Nouvelle tâche</DialogTitle>
        <DialogDescription>
          Capturer rapidement une tâche dans le contexte choisi.
        </DialogDescription>

        <form onSubmit={submit} className="p-5">
          <div className="mb-4 flex items-center justify-between text-[12px] font-semibold uppercase tracking-wider text-muted">
            <span>Capture rapide</span>
            <span className="flex items-center gap-1">
              <kbd className="kbd">N</kbd>
            </span>
          </div>

          <div className="rounded-xl bg-bg p-4 ring-1 ring-line">
            <input
              ref={inputRef}
              type="text"
              autoFocus
              required
              maxLength={500}
              placeholder="Que veux-tu capturer ?"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full bg-transparent text-[15px] font-medium text-ink outline-none placeholder:text-muted"
            />

            <div className="mt-4 flex flex-wrap items-center gap-2">
              {/* Context picker */}
              <div className="relative inline-flex items-center">
                <span
                  className="pointer-events-none absolute left-2 grid h-5 w-5 place-items-center"
                  aria-hidden
                >
                  <span
                    className="h-1.5 w-1.5 rounded-full"
                    style={{ background: selectedContext?.color ?? "#71717A" }}
                  />
                </span>
                <select
                  aria-label="Contexte"
                  value={contextId}
                  onChange={(e) => {
                    setContextId(e.target.value);
                    setGoalId("");
                  }}
                  className="appearance-none rounded-md bg-surface2 py-1 pl-7 pr-7 text-[12px] font-medium text-ink ring-1 ring-line2 transition hover:bg-line2 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                >
                  {contexts.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  className="pointer-events-none absolute right-1.5 h-3 w-3 text-muted"
                  aria-hidden
                />
              </div>

              {/* Goal picker */}
              <div className="relative inline-flex items-center">
                <span
                  className="pointer-events-none absolute left-2 grid h-5 w-5 place-items-center text-muted"
                  aria-hidden
                >
                  <Target className="h-3 w-3" />
                </span>
                <select
                  aria-label="Objectif"
                  value={goalId}
                  onChange={(e) => setGoalId(e.target.value)}
                  className="appearance-none rounded-md bg-surface2 py-1 pl-7 pr-7 text-[12px] font-medium text-ink ring-1 ring-line2 transition hover:bg-line2 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent disabled:opacity-50"
                  disabled={goalsForContext.length === 0}
                >
                  <option value="">
                    {goalsForContext.length === 0
                      ? "Aucun objectif"
                      : "Sans objectif"}
                  </option>
                  {goalsForContext.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.title}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  className="pointer-events-none absolute right-1.5 h-3 w-3 text-muted"
                  aria-hidden
                />
              </div>
            </div>
          </div>

          <div className="mt-3 flex items-center justify-between text-[11.5px] text-muted">
            <span className="flex items-center gap-1">
              <kbd className="kbd">Échap</kbd> annuler
            </span>
            <button
              type="submit"
              disabled={isPending || title.trim().length === 0}
              className="inline-flex h-9 items-center gap-2 rounded-lg bg-ink px-3 text-[13px] font-semibold text-white shadow-soft transition hover:bg-ink/90 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-surface disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isPending ? "Ajout…" : "Ajouter"}
              <kbd className="kbd ml-1 border-white/15 bg-white/10 text-white/90">
                ↵
              </kbd>
            </button>
          </div>

        </form>
      </DialogContent>
    </Dialog>
  );
}
