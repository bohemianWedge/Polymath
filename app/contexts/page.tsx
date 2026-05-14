import Link from "next/link";
import { ArrowLeft, Plus } from "lucide-react";
import { TopBar } from "@/components/top-bar";
import { ContextRow } from "@/components/context/context-row";
import { NewContextDialog } from "@/components/context/new-context-dialog";
import { loadContextsOverview } from "@/lib/queries/contexts-overview";

export const dynamic = "force-dynamic";

export default function ContextsPage() {
  const { active, archived } = loadContextsOverview();

  return (
    <>
      <TopBar />

      <section className="mx-auto max-w-[860px] px-5 pb-4 pt-7">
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
              Réglages
            </p>
            <h1 className="text-[26px] font-bold leading-tight tracking-tight">
              Gérer les contextes
            </h1>
            <p className="mt-1 text-[13px] text-muted">
              {active.length} actif{active.length > 1 ? "s" : ""}
              {archived.length > 0 && (
                <>
                  {" · "}
                  {archived.length} archivé{archived.length > 1 ? "s" : ""}
                </>
              )}
            </p>
          </div>

          <NewContextDialog
            openAfterCreate={false}
            trigger={
              <button
                type="button"
                className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-lg bg-ink px-3 text-[13px] font-semibold text-white shadow-soft transition hover:bg-ink/90 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                <Plus className="h-4 w-4" />
                Nouveau contexte
              </button>
            }
          />
        </div>
      </section>

      <main className="mx-auto max-w-[860px] px-5 pb-16 pt-4">
        <section>
          <h2 className="mb-3 text-[12px] font-semibold uppercase tracking-wider text-muted">
            Actifs
          </h2>
          <div className="space-y-2">
            {active.map((c) => (
              <ContextRow key={c.id} ctx={c} />
            ))}
          </div>
        </section>

        {archived.length > 0 && (
          <section className="mt-10">
            <h2 className="mb-3 text-[12px] font-semibold uppercase tracking-wider text-muted">
              Archivés
            </h2>
            <div className="space-y-2">
              {archived.map((c) => (
                <ContextRow key={c.id} ctx={c} />
              ))}
            </div>
          </section>
        )}
      </main>
    </>
  );
}
