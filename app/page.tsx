import Link from "next/link";
import { loadHomeColumns } from "@/lib/queries/home";
import { KanbanBoard } from "@/components/kanban/board";
import { TopBar } from "@/components/top-bar";
import { LayoutGrid, SlidersHorizontal } from "lucide-react";

export const dynamic = "force-dynamic";

export default function HomePage() {
  const columns = loadHomeColumns();

  const totalTasks = columns.reduce((sum, c) => sum + c.todoCount, 0);
  const activeGoals = columns.reduce(
    (sum, c) => sum + c.goals.filter((g) => g.status === "active").length,
    0
  );
  const today = new Date().toLocaleDateString("fr-FR", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });

  return (
    <>
      <TopBar />

      <section className="mx-auto max-w-[1600px] px-5 pt-7 pb-4">
        <div className="flex items-end justify-between gap-6">
          <div>
            <p className="mb-1 text-[12px] font-medium uppercase tracking-[0.12em] text-muted">
              {today}
            </p>
            <h1 className="text-[26px] font-bold leading-tight tracking-tight">
              Tes vies en parallèle.
            </h1>
            <p className="mt-1 text-[14px] text-muted">
              {columns.length} contexte{columns.length > 1 ? "s" : ""} ·{" "}
              {totalTasks} tâche{totalTasks > 1 ? "s" : ""} en cours ·{" "}
              {activeGoals} objectif{activeGoals > 1 ? "s" : ""} actif
              {activeGoals > 1 ? "s" : ""}
            </p>
          </div>

          <div className="hidden items-center gap-2 md:flex">
            <Link
              href="/contexts"
              className="inline-flex h-9 items-center gap-2 rounded-lg border border-line bg-surface px-3 text-[13px] font-medium text-ink shadow-soft transition hover:border-ink/30"
            >
              <LayoutGrid className="h-4 w-4" />
              Gérer les contextes
            </Link>
            <button className="inline-flex h-9 items-center gap-2 rounded-lg border border-line bg-surface px-3 text-[13px] font-medium text-ink shadow-soft transition hover:border-ink/30">
              <SlidersHorizontal className="h-4 w-4" />
              Filtres
            </button>
          </div>
        </div>
      </section>

      <main className="mx-auto max-w-[1600px] px-2 pb-12 md:px-5">
        <KanbanBoard initialColumns={columns} />
      </main>
    </>
  );
}
