"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { Calendar, Target } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { createGoal } from "@/lib/actions/goals";

type Props = {
  contextId: string;
  contextColor: string;
  initialOpen?: boolean;
};

export function NewGoalDialog({
  contextId,
  contextColor,
  initialOpen,
}: Props) {
  const [open, setOpen] = useState(!!initialOpen);
  const [title, setTitle] = useState("");
  const [type, setType] = useState<"binary" | "quantitative">("binary");
  const [target, setTarget] = useState<string>("");
  const [deadline, setDeadline] = useState<string>("");
  const [isPending, startTransition] = useTransition();
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setTitle("");
      setType("binary");
      setTarget("");
      setDeadline("");
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [open]);

  function submit(e?: React.FormEvent) {
    e?.preventDefault();
    const trimmed = title.trim();
    if (trimmed.length === 0) return;
    const targetNum =
      type === "quantitative" ? Math.max(1, parseInt(target, 10) || 0) : null;
    if (type === "quantitative" && !targetNum) return;

    startTransition(async () => {
      await createGoal({
        contextId,
        title: trimmed,
        type,
        targetValue: targetNum,
        deadline: deadline || null,
      });
      setOpen(false);
    });
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex h-9 items-center gap-2 rounded-lg border border-line bg-surface px-3 text-[13px] font-semibold text-ink shadow-soft transition hover:border-ink/30 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
      >
        <Target className="h-4 w-4" style={{ color: contextColor }} />
        Nouvel objectif
      </button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogTitle>Nouvel objectif</DialogTitle>
          <DialogDescription>
            Crée un objectif rattaché à ce contexte.
          </DialogDescription>

          <form onSubmit={submit} className="p-5">
            <div className="mb-4 flex items-center gap-2 text-[12px] font-semibold uppercase tracking-wider text-muted">
              <Target className="h-3.5 w-3.5" style={{ color: contextColor }} />
              Nouvel objectif
            </div>

            <div className="rounded-xl bg-bg p-4 ring-1 ring-line">
              <input
                ref={inputRef}
                type="text"
                required
                maxLength={300}
                placeholder="Ex. 30 élèves inscrits avant juin"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full bg-transparent text-[15px] font-medium text-ink outline-none placeholder:text-muted"
              />

              <div className="mt-4 flex flex-wrap items-center gap-2">
                <div className="inline-flex items-center gap-0.5 rounded-md bg-surface2 p-0.5 text-[11.5px] font-medium ring-1 ring-line2">
                  <button
                    type="button"
                    onClick={() => setType("binary")}
                    className={
                      "rounded px-2 py-0.5 transition " +
                      (type === "binary"
                        ? "bg-surface text-ink shadow-soft"
                        : "text-muted hover:text-ink")
                    }
                  >
                    Binaire
                  </button>
                  <button
                    type="button"
                    onClick={() => setType("quantitative")}
                    className={
                      "rounded px-2 py-0.5 transition " +
                      (type === "quantitative"
                        ? "bg-surface text-ink shadow-soft"
                        : "text-muted hover:text-ink")
                    }
                  >
                    Quantitatif
                  </button>
                </div>

                {type === "quantitative" && (
                  <div className="inline-flex items-center gap-1 rounded-md bg-surface2 px-2 py-1 text-[12px] font-medium text-ink ring-1 ring-line2">
                    <span className="text-muted">Cible</span>
                    <input
                      type="number"
                      min={1}
                      value={target}
                      onChange={(e) => setTarget(e.target.value)}
                      placeholder="30"
                      className="w-16 bg-transparent tabular-nums outline-none"
                    />
                  </div>
                )}

                <div className="inline-flex items-center gap-1 rounded-md bg-surface2 px-2 py-1 text-[12px] font-medium ring-1 ring-line2">
                  <Calendar className="h-3 w-3 text-muted" />
                  <input
                    type="date"
                    value={deadline}
                    onChange={(e) => setDeadline(e.target.value)}
                    className="bg-transparent text-[12px] text-ink outline-none"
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
                disabled={
                  isPending ||
                  title.trim().length === 0 ||
                  (type === "quantitative" &&
                    (!target || parseInt(target, 10) <= 0))
                }
                className="inline-flex h-9 items-center gap-2 rounded-lg bg-ink px-3 text-[13px] font-semibold text-white shadow-soft transition hover:bg-ink/90 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isPending ? "Création…" : "Créer"}
                <kbd className="kbd ml-1 border-white/15 bg-white/10 text-white/90">
                  ↵
                </kbd>
              </button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
