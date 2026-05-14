import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  Target,
  Link2,
  Unlink,
  XCircle,
} from "lucide-react";
import { TopBar } from "@/components/top-bar";
import { WeekNav } from "@/components/retro/week-nav";
import { StatCard, DeltaPill } from "@/components/retro/stat-card";
import { ContextBreakdown } from "@/components/retro/context-breakdown";
import { NotesEditor } from "@/components/retro/notes-editor";
import { loadRetroData } from "@/lib/queries/retro";
import { parseWeekId } from "@/lib/iso-week";

export const dynamic = "force-dynamic";

export default function RetroPage({ params }: { params: { week: string } }) {
  if (!parseWeekId(params.week)) notFound();
  const data = loadRetroData(params.week);
  if (!data) notFound();

  const { totals, perContext, achieved, closed, notes, weekId } = data;
  const delta = totals.tasksDone - totals.tasksDonePrev;
  const ratio =
    totals.tasksDone > 0
      ? Math.round((totals.tasksWithGoal / totals.tasksDone) * 100)
      : null;

  return (
    <>
      <TopBar />

      <section className="mx-auto max-w-[960px] px-5 pb-2 pt-7">
        <Link
          href="/"
          className="inline-flex w-fit items-center gap-1.5 rounded-lg px-2 py-1 text-[12.5px] font-medium text-muted transition hover:bg-surface2 hover:text-ink"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Retour à l'accueil
        </Link>

        <div className="mt-4">
          <WeekNav weekId={weekId} />
        </div>
      </section>

      <main className="mx-auto max-w-[960px] space-y-8 px-5 pb-16 pt-6">
        {/* Stat cards */}
        <section className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <StatCard
            label="Tâches faites"
            value={totals.tasksDone}
            icon={<CheckCircle2 className="h-4 w-4" />}
            tone={totals.tasksDone > 0 ? "good" : "neutral"}
            sub={
              <span className="inline-flex items-center gap-1.5">
                <DeltaPill delta={delta} />
                vs {totals.tasksDonePrev} sem. dernière
              </span>
            }
          />
          <StatCard
            label="Objectifs atteints"
            value={totals.goalsAchieved}
            icon={<Target className="h-4 w-4" />}
            tone={totals.goalsAchieved > 0 ? "good" : "neutral"}
            sub={
              totals.goalsClosed > 0
                ? `${totals.goalsClosed} échéance${totals.goalsClosed > 1 ? "s" : ""} dépassée${totals.goalsClosed > 1 ? "s" : ""}`
                : "—"
            }
          />
          <StatCard
            label="Avec objectif"
            value={ratio !== null ? `${ratio}%` : "—"}
            icon={<Link2 className="h-4 w-4" />}
            tone="neutral"
            sub={
              totals.tasksDone > 0
                ? `${totals.tasksWithGoal}/${totals.tasksDone} tâches rattachées`
                : "Aucune tâche à mesurer"
            }
          />
          <StatCard
            label="Orphelines"
            value={totals.tasksOrphan}
            icon={<Unlink className="h-4 w-4" />}
            tone={totals.tasksOrphan > totals.tasksWithGoal ? "warn" : "neutral"}
            sub="Tâches sans objectif rattaché"
          />
        </section>

        {/* Per-context breakdown */}
        <section>
          <h2 className="mb-3 text-[12.5px] font-semibold uppercase tracking-wider text-muted">
            Par contexte
          </h2>
          <ContextBreakdown lines={perContext} />
        </section>

        {/* Achieved goals */}
        {achieved.length > 0 && (
          <section>
            <h2 className="mb-3 text-[12.5px] font-semibold uppercase tracking-wider text-muted">
              Objectifs atteints cette semaine
            </h2>
            <div className="space-y-1.5">
              {achieved.map((g) => (
                <Link
                  key={g.id}
                  href={`/context/${g.contextId}#goal-${g.id}`}
                  className="group flex items-center gap-3 rounded-xl bg-surface p-3 ring-1 ring-line2 transition hover:ring-line"
                >
                  <span
                    aria-hidden
                    className="grid h-7 w-7 flex-none place-items-center rounded-lg bg-emerald-50 text-emerald-700"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13.5px] font-semibold text-ink">
                      {g.title}
                    </p>
                    <p className="mt-0.5 flex items-center gap-1 text-[11.5px] text-muted">
                      <span
                        className="h-1.5 w-1.5 rounded-full"
                        style={{ background: g.contextColor }}
                      />
                      {g.contextName}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* Failed goals */}
        {closed.length > 0 && (
          <section>
            <h2 className="mb-3 text-[12.5px] font-semibold uppercase tracking-wider text-muted">
              Échéances dépassées cette semaine
            </h2>
            <div className="space-y-1.5">
              {closed.map((g) => (
                <Link
                  key={g.id}
                  href={`/context/${g.contextId}#goal-${g.id}`}
                  className="group flex items-center gap-3 rounded-xl bg-surface p-3 ring-1 ring-line2 transition hover:ring-line"
                >
                  <span
                    aria-hidden
                    className="grid h-7 w-7 flex-none place-items-center rounded-lg bg-rose-50 text-rose-700"
                  >
                    <XCircle className="h-4 w-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13.5px] font-semibold text-ink">
                      {g.title}
                    </p>
                    <p className="mt-0.5 flex items-center gap-1 text-[11.5px] text-muted">
                      <span
                        className="h-1.5 w-1.5 rounded-full"
                        style={{ background: g.contextColor }}
                      />
                      {g.contextName}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* Notes editor */}
        <NotesEditor weekId={weekId} initialBody={notes} />
      </main>
    </>
  );
}
