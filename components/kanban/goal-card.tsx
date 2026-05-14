import type { Goal } from "@/lib/db/schema";
import { Check, AlertTriangle } from "lucide-react";

type Props = {
  goal: Goal;
  color: string;
};

export function GoalCard({ goal, color }: Props) {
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

  return (
    <div className="rounded-xl bg-surface p-2.5 ring-1 ring-line2">
      <div className="flex items-center justify-between gap-2">
        <p className="truncate text-[12px] font-semibold text-ink">
          {goal.title}
        </p>
        {isAchieved ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700 ring-1 ring-emerald-200/70">
            <Check className="h-3 w-3" />
            Atteint
          </span>
        ) : isExpired ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-1.5 py-0.5 text-[10px] font-semibold text-rose-700 ring-1 ring-rose-200/70">
            <AlertTriangle className="h-3 w-3" />
            Expiré
          </span>
        ) : isQuantitative ? (
          <span className="text-[11px] font-semibold tabular-nums text-muted">
            {goal.currentValue}/{goal.targetValue}
          </span>
        ) : null}
      </div>

      {pct !== null && !isAchieved && (
        <div className="bar mt-1.5">
          <span style={{ width: `${pct}%`, background: color }} />
        </div>
      )}

      {goal.deadline && !isAchieved && (
        <p className="mt-1.5 text-[10.5px] font-medium text-muted">
          Échéance · {formatDeadline(goal.deadline)}
        </p>
      )}
    </div>
  );
}

function formatDeadline(d: Date): string {
  return d.toLocaleDateString("fr-FR", {
    day: "numeric",
    month: "long",
  });
}
