import Link from "next/link";
import { Check, X, Ban, Target, Clock, ArrowRight } from "lucide-react";
import type { ArchivedGoal } from "@/lib/queries/archive";

type Props = { goal: ArchivedGoal };

export function ArchivedGoalRow({ goal }: Props) {
  const duration = goal.closedAt
    ? humanDuration(goal.createdAt, goal.closedAt)
    : null;

  return (
    <Link
      href={`/context/${goal.contextId}`}
      className="group flex items-start gap-3 rounded-xl bg-surface p-3 ring-1 ring-line2 transition hover:ring-line focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
    >
      <StatusIcon status={goal.status} />

      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-3">
          <p className="text-[13.5px] font-semibold leading-snug text-ink">
            {goal.title}
          </p>
          <StatusChip status={goal.status} />
        </div>

        <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px] text-muted">
          <span className="inline-flex items-center gap-1">
            <span
              className="h-1.5 w-1.5 rounded-full"
              style={{ background: goal.contextColor }}
            />
            {goal.contextName}
          </span>

          {goal.closedAt && (
            <span className="inline-flex items-center gap-1">
              <Check className="h-3 w-3" />
              {formatDate(goal.closedAt)}
            </span>
          )}

          {duration && (
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3 w-3" />
              {duration}
            </span>
          )}

          {goal.type === "quantitative" && goal.targetValue && (
            <span className="inline-flex items-center gap-1 tabular-nums">
              <Target className="h-3 w-3" />
              {goal.currentValue}/{goal.targetValue}
            </span>
          )}

          {goal.taskTotal > 0 && (
            <span className="tabular-nums">
              {goal.taskDone}/{goal.taskTotal} tâche
              {goal.taskTotal > 1 ? "s" : ""}
            </span>
          )}
        </div>
      </div>

      <ArrowRight className="mt-1 h-4 w-4 flex-none text-muted opacity-0 transition group-hover:translate-x-0.5 group-hover:opacity-100" />
    </Link>
  );
}

function StatusIcon({ status }: { status: ArchivedGoal["status"] }) {
  if (status === "achieved") {
    return (
      <span
        aria-hidden
        className="mt-0.5 grid h-7 w-7 flex-none place-items-center rounded-lg bg-emerald-50 text-emerald-700"
      >
        <Check className="h-4 w-4" strokeWidth={2.5} />
      </span>
    );
  }
  if (status === "failed") {
    return (
      <span
        aria-hidden
        className="mt-0.5 grid h-7 w-7 flex-none place-items-center rounded-lg bg-rose-50 text-rose-700"
      >
        <X className="h-4 w-4" strokeWidth={2.5} />
      </span>
    );
  }
  return (
    <span
      aria-hidden
      className="mt-0.5 grid h-7 w-7 flex-none place-items-center rounded-lg bg-surface2 text-muted"
    >
      <Ban className="h-4 w-4" strokeWidth={2.2} />
    </span>
  );
}

function StatusChip({ status }: { status: ArchivedGoal["status"] }) {
  if (status === "achieved") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700 ring-1 ring-emerald-200/70">
        Atteint
      </span>
    );
  }
  if (status === "failed") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-1.5 py-0.5 text-[10px] font-semibold text-rose-700 ring-1 ring-rose-200/70">
        Échoué
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-surface2 px-1.5 py-0.5 text-[10px] font-semibold text-muted ring-1 ring-line2">
      Abandonné
    </span>
  );
}

function formatDate(d: Date): string {
  return d.toLocaleDateString("fr-FR", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function humanDuration(from: Date, to: Date): string {
  const ms = to.getTime() - from.getTime();
  if (ms < 0) return "—";
  const day = 24 * 60 * 60 * 1000;
  const days = Math.max(1, Math.round(ms / day));
  if (days === 1) return "1 jour";
  if (days < 14) return `${days} jours`;
  const weeks = Math.round(days / 7);
  if (weeks < 8) return `${weeks} semaines`;
  const months = Math.round(days / 30);
  if (months < 18) return `${months} mois`;
  const years = Math.round((days / 365) * 10) / 10;
  return `${years} an${years > 1 ? "s" : ""}`;
}
