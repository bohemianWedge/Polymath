import Link from "next/link";
import { ArrowLeft, Plus } from "lucide-react";
import { TopBar } from "@/components/top-bar";
import { GoalsFilters } from "@/components/goals/goals-filters";
import { OverviewGoalCard } from "@/components/goals/overview-goal-card";
import { listContextsForPicker } from "@/lib/queries/pickers";
import { loadGoalsOverview } from "@/lib/queries/goals-overview";

export const dynamic = "force-dynamic";

type SP = { [key: string]: string | string[] | undefined };

export default function GoalsPage({ searchParams }: { searchParams: SP }) {
  const q = strParam(searchParams.q);
  const contextIds = csvParam(searchParams.ctx);
  const type = strParam(searchParams.type) as
    | "binary"
    | "quantitative"
    | undefined;
  const validType =
    type === "binary" || type === "quantitative" ? type : undefined;
  const hasDeadline = strParam(searchParams.deadline) as
    | "yes"
    | "no"
    | undefined;
  const validDeadline = hasDeadline === "yes" || hasDeadline === "no" ? hasDeadline : undefined;

  const contexts = listContextsForPicker();
  const items = loadGoalsOverview({
    q,
    contextIds: contextIds.length > 0 ? contextIds : undefined,
    type: validType,
    hasDeadline: validDeadline,
  });

  // Bucket: overdue / today-and-7d / later / no deadline
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const week = new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000);

  const overdue = items.filter(
    (g) => g.deadline && g.deadline.getTime() < today.getTime()
  );
  const soon = items.filter(
    (g) =>
      g.deadline &&
      g.deadline.getTime() >= today.getTime() &&
      g.deadline.getTime() <= week.getTime()
  );
  const later = items.filter(
    (g) => g.deadline && g.deadline.getTime() > week.getTime()
  );
  const undated = items.filter((g) => !g.deadline);

  return (
    <>
      <TopBar />

      <section className="mx-auto max-w-[860px] px-5 pb-2 pt-7">
        <Link
          href="/"
          className="inline-flex w-fit items-center gap-1.5 rounded-lg px-2 py-1 text-[12.5px] font-medium text-muted transition hover:bg-surface2 hover:text-ink"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Retour à l'accueil
        </Link>

        <div className="mt-4 flex items-end justify-between gap-6">
          <div>
            <p className="mb-1 text-[12px] font-medium uppercase tracking-[0.12em] text-muted">
              Objectifs
            </p>
            <h1 className="text-[26px] font-bold leading-tight tracking-tight">
              Ce que tu vises.
            </h1>
            <p className="mt-1 text-[13px] text-muted">
              {items.length} actif{items.length > 1 ? "s" : ""}
              {overdue.length > 0 && (
                <>
                  {" · "}
                  <span className="font-semibold text-rose-700">
                    {overdue.length} en retard
                  </span>
                </>
              )}
              {soon.length > 0 && (
                <>
                  {" · "}
                  <span className="font-semibold text-amber-800">
                    {soon.length} dans 7 jours
                  </span>
                </>
              )}
            </p>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-[860px] px-5 pb-5 pt-3">
        <GoalsFilters contexts={contexts} />
      </section>

      <main className="mx-auto max-w-[860px] px-5 pb-16 pt-2">
        {items.length === 0 ? (
          <div className="rounded-2xl bg-surface2/50 px-6 py-12 text-center">
            <div className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-2xl bg-surface text-muted ring-1 ring-line">
              <Plus className="h-5 w-5" />
            </div>
            <p className="text-[14px] font-medium text-ink">
              Aucun objectif actif.
            </p>
            <p className="mt-1 text-[12.5px] text-muted">
              Ouvre un contexte et crée un objectif depuis sa page.
            </p>
          </div>
        ) : (
          <div className="space-y-8">
            <Bucket title="En retard" items={overdue} tone="rose" />
            <Bucket title="Dans les 7 jours" items={soon} tone="amber" />
            <Bucket title="Plus tard" items={later} tone="muted" />
            <Bucket title="Sans échéance" items={undated} tone="muted" />
          </div>
        )}
      </main>
    </>
  );
}

function Bucket({
  title,
  items,
  tone,
}: {
  title: string;
  items: import("@/lib/queries/goals-overview").OverviewGoal[];
  tone: "rose" | "amber" | "muted";
}) {
  if (items.length === 0) return null;
  const toneClass =
    tone === "rose"
      ? "text-rose-700"
      : tone === "amber"
        ? "text-amber-800"
        : "text-muted";
  return (
    <section>
      <div className="mb-2 flex items-baseline justify-between border-b border-line/60 pb-1.5">
        <h2
          className={`text-[12.5px] font-semibold uppercase tracking-wider ${toneClass}`}
        >
          {title}
        </h2>
        <span className="text-[11px] font-semibold tabular-nums text-muted">
          {items.length}
        </span>
      </div>
      <div className="space-y-2">
        {items.map((g) => (
          <OverviewGoalCard key={g.id} goal={g} />
        ))}
      </div>
    </section>
  );
}

function strParam(v: string | string[] | undefined): string | undefined {
  if (Array.isArray(v)) return v[0];
  return v && v.length > 0 ? v : undefined;
}

function csvParam(v: string | string[] | undefined): string[] {
  const s = strParam(v);
  if (!s) return [];
  return s.split(",").filter(Boolean);
}
