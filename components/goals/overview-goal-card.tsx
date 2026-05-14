import Link from "next/link";
import { AlertTriangle, Calendar, Target } from "lucide-react";
import type { OverviewGoal } from "@/lib/queries/goals-overview";
import { cn } from "@/lib/utils";

type Props = { goal: OverviewGoal };

export function OverviewGoalCard({ goal }: Props) {
  const isQuantitative = goal.type === "quantitative" && goal.targetValue;
  const pct = isQuantitative
    ? Math.min(
        100,
        Math.round((goal.currentValue / (goal.targetValue ?? 1)) * 100)
      )
    : null;

  const dl = goal.deadline;
  const dlStatus = dl ? deadlineStatus(dl) : null;

  return (
    <Link
      href={`/context/${goal.contextId}#goal-${goal.id}`}
      className="group flex items-stretch gap-3 rounded-2xl bg-surface p-3.5 ring-1 ring-line2 transition hover:ring-line focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
    >
      {/* color rail */}
      <span
        aria-hidden
        className="w-1 flex-none rounded-full"
        style={{ background: goal.contextColor }}
      />

      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-[11.5px] font-medium text-muted">
              <span
                className="h-1.5 w-1.5 rounded-full"
                style={{ background: goal.contextColor }}
              />
              {goal.contextName}
            </div>
            <p className="mt-0.5 truncate text-[14px] font-semibold text-ink">
              {goal.title}
            </p>
          </div>

          <div className="flex items-center gap-1.5">
            <TypeChip type={goal.type} />
            {isQuantitative && (
              <span className="rounded-md bg-surface2 px-1.5 py-0.5 text-[11px] font-semibold tabular-nums text-ink ring-1 ring-line2">
                {goal.currentValue}
                <span className="text-muted">/{goal.targetValue}</span>
              </span>
            )}
          </div>
        </div>

        {pct !== null && (
          <div className="bar mt-2.5">
            <span style={{ width: `${pct}%`, background: goal.contextColor }} />
          </div>
        )}

        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px] text-muted">
          {dl ? (
            <DeadlineChip date={dl} status={dlStatus!} />
          ) : (
            <span className="inline-flex items-center gap-1">
              <Calendar className="h-3 w-3" />
              Pas d'échéance
            </span>
          )}

          {goal.taskTodo + goal.taskDone > 0 && (
            <span className="tabular-nums">
              {goal.taskDone}/{goal.taskTodo + goal.taskDone} tâche
              {goal.taskTodo + goal.taskDone > 1 ? "s" : ""}
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}

function TypeChip({ type }: { type: OverviewGoal["type"] }) {
  if (type === "quantitative") {
    return (
      <span className="inline-flex items-center gap-1 rounded-md bg-surface2 px-1.5 py-0.5 text-[10.5px] font-semibold text-muted ring-1 ring-line2">
        <Target className="h-3 w-3" />
        Quantitatif
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-md bg-surface2 px-1.5 py-0.5 text-[10.5px] font-semibold text-muted ring-1 ring-line2">
      Binaire
    </span>
  );
}

type DlStatus = {
  kind: "overdue" | "today" | "soon" | "later";
  label: string;
  days: number;
};

function deadlineStatus(dl: Date): DlStatus {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(dl);
  target.setHours(0, 0, 0, 0);
  const diffDays = Math.round(
    (target.getTime() - today.getTime()) / (24 * 60 * 60 * 1000)
  );
  if (diffDays < 0) {
    const n = -diffDays;
    return {
      kind: "overdue",
      days: diffDays,
      label: `En retard de ${n} jour${n > 1 ? "s" : ""}`,
    };
  }
  if (diffDays === 0) return { kind: "today", days: 0, label: "Aujourd'hui" };
  if (diffDays === 1) return { kind: "soon", days: 1, label: "Demain" };
  if (diffDays <= 7)
    return { kind: "soon", days: diffDays, label: `Dans ${diffDays} jours` };
  return { kind: "later", days: diffDays, label: `Dans ${diffDays} jours` };
}

function DeadlineChip({ date, status }: { date: Date; status: DlStatus }) {
  const fullDate = date.toLocaleDateString("fr-FR", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  if (status.kind === "overdue") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-1.5 py-0.5 text-[10.5px] font-semibold text-rose-700 ring-1 ring-rose-200/70">
        <AlertTriangle className="h-3 w-3" />
        {status.label} · {fullDate}
      </span>
    );
  }
  if (status.kind === "today") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-1.5 py-0.5 text-[10.5px] font-semibold text-amber-800 ring-1 ring-amber-200/70">
        <Calendar className="h-3 w-3" />
        {status.label}
      </span>
    );
  }
  if (status.kind === "soon") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-1.5 py-0.5 text-[10.5px] font-semibold text-amber-800 ring-1 ring-amber-200/70">
        <Calendar className="h-3 w-3" />
        {status.label} · {fullDate}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1">
      <Calendar className="h-3 w-3" />
      {fullDate}
      <span
        className={cn(
          "rounded px-1 text-[10px] font-medium",
          "text-muted"
        )}
      >
        ({status.label})
      </span>
    </span>
  );
}
