import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { TopBar } from "@/components/top-bar";
import { HistoryFilters } from "@/components/history/history-filters";
import { DoneTaskRow } from "@/components/history/done-task-row";
import {
  listContextsForPicker,
  listActiveGoalsForPicker,
} from "@/lib/queries/pickers";
import { loadHistory } from "@/lib/queries/history";
import type { HistoryTask } from "@/lib/queries/history";

export const dynamic = "force-dynamic";

type SP = { [key: string]: string | string[] | undefined };

export default function HistoryPage({
  searchParams,
}: {
  searchParams: SP;
}) {
  const q = strParam(searchParams.q);
  const ctxCsv = strParam(searchParams.ctx);
  const contextIds = ctxCsv ? ctxCsv.split(",").filter(Boolean) : [];
  const goalId = strParam(searchParams.goal);
  const period = strParam(searchParams.period) ?? "all";
  const fromStr = strParam(searchParams.from);
  const toStr = strParam(searchParams.to);

  const range = computeRange(period, fromStr, toStr);

  const contexts = listContextsForPicker();
  const goalsForPickers = listActiveGoalsForPicker();

  const { items, truncated } = loadHistory({
    q,
    contextIds: contextIds.length > 0 ? contextIds : undefined,
    goalId: goalId || undefined,
    from: range.from,
    to: range.to,
  });

  const groups = groupByDay(items);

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

        <div className="mt-4">
          <p className="mb-1 text-[12px] font-medium uppercase tracking-[0.12em] text-muted">
            Historique
          </p>
          <h1 className="text-[26px] font-bold leading-tight tracking-tight">
            Ce que tu as terminé.
          </h1>
          <p className="mt-1 text-[13px] text-muted">
            {items.length} tâche{items.length > 1 ? "s" : ""}
            {truncated && " (limité aux 500 plus récentes — affine les filtres)"}
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-[860px] px-5 pb-5 pt-3">
        <HistoryFilters contexts={contexts} goals={goalsForPickers} />
      </section>

      <main className="mx-auto max-w-[860px] px-5 pb-16 pt-2">
        {items.length === 0 ? (
          <div className="rounded-2xl bg-surface2/50 px-6 py-12 text-center">
            <p className="text-[14px] font-medium text-ink">
              Rien à montrer ici.
            </p>
            <p className="mt-1 text-[12.5px] text-muted">
              Soit tu débutes, soit tes filtres sont trop restrictifs.
            </p>
          </div>
        ) : (
          <div className="space-y-7">
            {groups.map((g) => (
              <section key={g.key}>
                <div className="mb-2 flex items-baseline justify-between border-b border-line/60 pb-1.5">
                  <h2 className="text-[12.5px] font-semibold uppercase tracking-wider text-muted">
                    {g.label}
                  </h2>
                  <span className="text-[11px] font-semibold tabular-nums text-muted">
                    {g.items.length}
                  </span>
                </div>
                <div className="space-y-1.5">
                  {g.items.map((t) => (
                    <DoneTaskRow
                      key={t.id}
                      id={t.id}
                      title={t.title}
                      contextName={t.contextName}
                      contextColor={t.contextColor}
                      goalTitle={t.goalTitle}
                      completedAt={t.completedAt}
                    />
                  ))}
                </div>
              </section>
            ))}
          </div>
        )}
      </main>
    </>
  );
}

function strParam(v: string | string[] | undefined): string | undefined {
  if (Array.isArray(v)) return v[0];
  return v && v.length > 0 ? v : undefined;
}

function computeRange(
  period: string,
  fromStr: string | undefined,
  toStr: string | undefined
): { from?: Date; to?: Date } {
  const now = new Date();
  const day = 24 * 60 * 60 * 1000;
  if (period === "7d") {
    return { from: new Date(now.getTime() - 7 * day) };
  }
  if (period === "30d") {
    return { from: new Date(now.getTime() - 30 * day) };
  }
  if (period === "custom") {
    const from = fromStr ? new Date(fromStr + "T00:00:00") : undefined;
    const to = toStr ? new Date(toStr + "T23:59:59") : undefined;
    return { from, to };
  }
  return {};
}

type Group = {
  key: string;
  label: string;
  items: HistoryTask[];
};

function groupByDay(items: HistoryTask[]): Group[] {
  const today = startOfDay(new Date());
  const yesterday = new Date(today.getTime() - 24 * 60 * 60 * 1000);

  const buckets = new Map<string, Group>();
  for (const t of items) {
    const d = startOfDay(t.completedAt);
    const key = d.toISOString().slice(0, 10);
    if (!buckets.has(key)) {
      const label = labelFor(d, today, yesterday);
      buckets.set(key, { key, label, items: [] });
    }
    buckets.get(key)!.items.push(t);
  }
  return Array.from(buckets.values());
}

function startOfDay(d: Date): Date {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

function labelFor(day: Date, today: Date, yesterday: Date): string {
  if (day.getTime() === today.getTime()) return "Aujourd'hui";
  if (day.getTime() === yesterday.getTime()) return "Hier";

  const ageDays = Math.floor(
    (today.getTime() - day.getTime()) / (24 * 60 * 60 * 1000)
  );
  if (ageDays < 7) {
    return capitalize(
      day.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" })
    );
  }
  if (day.getFullYear() === today.getFullYear()) {
    return capitalize(
      day.toLocaleDateString("fr-FR", { day: "numeric", month: "long" })
    );
  }
  return capitalize(
    day.toLocaleDateString("fr-FR", {
      day: "numeric",
      month: "long",
      year: "numeric",
    })
  );
}

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}
