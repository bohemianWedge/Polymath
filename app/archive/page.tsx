import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { TopBar } from "@/components/top-bar";
import { ArchiveFilters } from "@/components/archive/archive-filters";
import { ArchivedGoalRow } from "@/components/archive/archived-goal-row";
import { listContextsForPicker } from "@/lib/queries/pickers";
import { loadArchive } from "@/lib/queries/archive";
import type { ArchivedGoal, GoalStatus } from "@/lib/queries/archive";

export const dynamic = "force-dynamic";

type SP = { [key: string]: string | string[] | undefined };

const VALID_STATUSES: GoalStatus[] = ["achieved", "failed", "abandoned"];

export default function ArchivePage({ searchParams }: { searchParams: SP }) {
  const q = strParam(searchParams.q);
  const contextIds = csvParam(searchParams.ctx);
  const rawStatuses = csvParam(searchParams.status) as GoalStatus[];
  const statuses = rawStatuses.filter((s) => VALID_STATUSES.includes(s));
  const period = strParam(searchParams.period) ?? "all";
  const fromStr = strParam(searchParams.from);
  const toStr = strParam(searchParams.to);

  const range = computeRange(period, fromStr, toStr);

  const contexts = listContextsForPicker();
  const { items, truncated } = loadArchive({
    q,
    contextIds: contextIds.length > 0 ? contextIds : undefined,
    statuses: statuses.length > 0 ? statuses : undefined,
    from: range.from,
    to: range.to,
  });

  const groups = groupByMonth(items);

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
            Archive
          </p>
          <h1 className="text-[26px] font-bold leading-tight tracking-tight">
            Tes objectifs clôturés.
          </h1>
          <p className="mt-1 text-[13px] text-muted">
            {items.length} objectif{items.length > 1 ? "s" : ""}
            {truncated && " (limité aux 500 plus récents — affine les filtres)"}
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-[860px] px-5 pb-5 pt-3">
        <ArchiveFilters contexts={contexts} />
      </section>

      <main className="mx-auto max-w-[860px] px-5 pb-16 pt-2">
        {items.length === 0 ? (
          <div className="rounded-2xl bg-surface2/50 px-6 py-12 text-center">
            <p className="text-[14px] font-medium text-ink">
              Rien dans l'archive.
            </p>
            <p className="mt-1 text-[12.5px] text-muted">
              Tes objectifs atteints, échoués ou abandonnés apparaîtront ici.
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
                  {g.items.map((goal) => (
                    <ArchivedGoalRow key={goal.id} goal={goal} />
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

function csvParam(v: string | string[] | undefined): string[] {
  const s = strParam(v);
  if (!s) return [];
  return s.split(",").filter(Boolean);
}

function computeRange(
  period: string,
  fromStr: string | undefined,
  toStr: string | undefined
): { from?: Date; to?: Date } {
  const now = new Date();
  const day = 24 * 60 * 60 * 1000;
  if (period === "30d") return { from: new Date(now.getTime() - 30 * day) };
  if (period === "year") {
    const start = new Date(now.getFullYear(), 0, 1);
    return { from: start };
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
  items: ArchivedGoal[];
};

function groupByMonth(items: ArchivedGoal[]): Group[] {
  const buckets = new Map<string, Group>();
  for (const g of items) {
    const ref = g.closedAt ?? g.createdAt;
    const key = `${ref.getFullYear()}-${String(ref.getMonth() + 1).padStart(2, "0")}`;
    if (!buckets.has(key)) {
      const label = capitalize(
        ref.toLocaleDateString("fr-FR", {
          month: "long",
          year: "numeric",
        })
      );
      buckets.set(key, { key, label, items: [] });
    }
    buckets.get(key)!.items.push(g);
  }
  return Array.from(buckets.values());
}

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}
