"use client";

import { useEffect, useState, useTransition } from "react";
import {
  Check,
  Minus,
  Plus,
  Trash2,
  AlertTriangle,
  RotateCcw,
  Calendar,
} from "lucide-react";
import type { Goal } from "@/lib/db/schema";
import {
  incrementGoal,
  markGoal,
  deleteGoal,
  updateGoal,
} from "@/lib/actions/goals";

type Props = {
  goal: Goal;
  color: string;
};

export function GoalCardFull({ goal, color }: Props) {
  const [, startTransition] = useTransition();
  const [title, setTitle] = useState(goal.title);
  const [deadline, setDeadline] = useState<string>(
    goal.deadline ? toInputDate(goal.deadline) : ""
  );
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (!confirmDelete) return;
    const t = setTimeout(() => setConfirmDelete(false), 4000);
    return () => clearTimeout(t);
  }, [confirmDelete]);

  const isQuantitative = goal.type === "quantitative" && goal.targetValue;
  const pct = isQuantitative
    ? Math.min(
        100,
        Math.round((goal.currentValue / (goal.targetValue ?? 1)) * 100)
      )
    : null;

  const isAchieved = goal.status === "achieved";
  const isExpired =
    goal.status === "active" &&
    goal.deadline &&
    goal.deadline.getTime() < Date.now();

  function persist(patch: Parameters<typeof updateGoal>[0]) {
    startTransition(async () => {
      await updateGoal(patch);
    });
  }

  function onTitleBlur() {
    const trimmed = title.trim();
    if (trimmed.length === 0) {
      setTitle(goal.title);
      return;
    }
    if (trimmed === goal.title) return;
    persist({ id: goal.id, title: trimmed });
  }

  function onDeadlineChange(v: string) {
    setDeadline(v);
    persist({ id: goal.id, deadline: v || null });
  }

  function inc(delta: number) {
    startTransition(async () => {
      await incrementGoal({ id: goal.id, delta });
    });
  }

  function onMark(status: "active" | "achieved" | "abandoned") {
    startTransition(async () => {
      await markGoal({ id: goal.id, status });
    });
  }

  function onDelete() {
    if (!confirmDelete) {
      setConfirmDelete(true);
      return;
    }
    startTransition(async () => {
      await deleteGoal({ id: goal.id });
    });
  }

  return (
    <article className="group rounded-2xl bg-surface p-4 ring-1 ring-line2 transition hover:ring-line">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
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
            rows={1}
            className="w-full resize-none bg-transparent text-[15px] font-semibold leading-snug text-ink outline-none placeholder:text-muted"
            placeholder="Titre de l'objectif"
          />

          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[11.5px] text-muted">
            <span className="inline-flex items-center gap-1">
              <span
                className="h-1.5 w-1.5 rounded-full"
                style={{ background: color }}
              />
              {goal.type === "quantitative" ? "Quantitatif" : "Binaire"}
            </span>

            <span className="inline-flex items-center gap-1">
              <Calendar className="h-3 w-3" />
              <input
                type="date"
                value={deadline}
                onChange={(e) => onDeadlineChange(e.target.value)}
                className="rounded-md bg-transparent text-[11.5px] font-medium text-muted outline-none hover:text-ink focus:text-ink"
              />
              {deadline && (
                <button
                  onClick={() => onDeadlineChange("")}
                  className="ml-0.5 text-[10px] text-muted hover:text-ink"
                >
                  ×
                </button>
              )}
            </span>

            {isAchieved && (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700 ring-1 ring-emerald-200/70">
                <Check className="h-3 w-3" />
                Atteint
              </span>
            )}
            {isExpired && !isAchieved && (
              <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-1.5 py-0.5 text-[10px] font-semibold text-rose-700 ring-1 ring-rose-200/70">
                <AlertTriangle className="h-3 w-3" />
                Expiré
              </span>
            )}
          </div>
        </div>

        {/* Right rail: actions */}
        <div className="flex items-center gap-1">
          {goal.type === "quantitative" && !isAchieved && (
            <div className="flex items-center gap-0.5 rounded-lg bg-surface2 p-0.5 ring-1 ring-line2">
              <IconBtn
                aria="−1"
                onClick={() => inc(-1)}
                disabled={goal.currentValue <= 0}
              >
                <Minus className="h-3.5 w-3.5" />
              </IconBtn>
              <span className="px-1 text-[12px] font-semibold tabular-nums text-ink">
                {goal.currentValue}
                <span className="text-muted">
                  /{goal.targetValue}
                </span>
              </span>
              <IconBtn aria="+1" onClick={() => inc(1)}>
                <Plus className="h-3.5 w-3.5" />
              </IconBtn>
            </div>
          )}

          {goal.type === "binary" && !isAchieved && (
            <button
              type="button"
              onClick={() => onMark("achieved")}
              className="inline-flex h-7 items-center gap-1.5 rounded-md bg-ok px-2 text-[11.5px] font-semibold text-white shadow-soft transition hover:bg-emerald-700"
            >
              <Check className="h-3.5 w-3.5" />
              Atteindre
            </button>
          )}

          {isAchieved && (
            <button
              type="button"
              onClick={() => onMark("active")}
              className="inline-flex h-7 items-center gap-1.5 rounded-md bg-surface2 px-2 text-[11.5px] font-medium text-muted ring-1 ring-line2 transition hover:bg-line2 hover:text-ink"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Rouvrir
            </button>
          )}

          <button
            type="button"
            onClick={onDelete}
            aria-label={confirmDelete ? "Confirmer la suppression" : "Supprimer"}
            className={
              "grid h-7 w-7 place-items-center rounded-md transition " +
              (confirmDelete
                ? "bg-danger text-white"
                : "text-muted hover:bg-rose-50 hover:text-danger")
            }
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {pct !== null && !isAchieved && (
        <div className="bar mt-3">
          <span style={{ width: `${pct}%`, background: color }} />
        </div>
      )}
    </article>
  );
}

function IconBtn({
  children,
  onClick,
  disabled,
  aria,
}: {
  children: React.ReactNode;
  onClick: () => void;
  disabled?: boolean;
  aria: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={aria}
      className="grid h-6 w-6 place-items-center rounded-md text-muted transition hover:bg-surface hover:text-ink disabled:cursor-not-allowed disabled:opacity-40"
    >
      {children}
    </button>
  );
}

function toInputDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}
