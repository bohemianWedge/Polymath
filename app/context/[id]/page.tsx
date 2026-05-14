import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Target } from "lucide-react";
import { loadContextDetail } from "@/lib/queries/context-detail";
import { TopBar } from "@/components/top-bar";
import { ContextAvatar } from "@/components/kanban/context-avatar";
import { TaskRow } from "@/components/kanban/task-row";
import { GoalCardFull } from "@/components/context/goal-card-full";
import { NewGoalDialog } from "@/components/context/new-goal-dialog";
import { ContextResourceMenu } from "@/components/resources/context-resource-menu";
import { hexAlpha } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default function ContextPage({
  params,
  searchParams,
}: {
  params: { id: string };
  searchParams: { [key: string]: string | string[] | undefined };
}) {
  const data = loadContextDetail(params.id);
  if (!data) notFound();
  const initialOpenNewGoal = searchParams["new-goal"] === "1";

  const {
    context: ctx,
    goalsActive,
    goalsAchievedRecent,
    tasksByGoal,
    orphanTasks,
    resources,
  } = data;

  const totalTasks =
    orphanTasks.length +
    Array.from(tasksByGoal.values()).reduce((s, l) => s + l.length, 0);

  return (
    <>
      <TopBar />

      {/* Hero header */}
      <section
        className="border-b border-line/70"
        style={{
          background: `linear-gradient(180deg, ${hexAlpha(ctx.color, 0.08)} 0%, transparent 100%)`,
        }}
      >
        <div className="mx-auto flex max-w-[1100px] flex-col gap-5 px-5 pb-8 pt-7">
          <Link
            href="/"
            className="inline-flex w-fit items-center gap-1.5 rounded-lg px-2 py-1 text-[12.5px] font-medium text-muted transition hover:bg-surface2 hover:text-ink"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Retour à l'accueil
          </Link>

          <div className="flex items-end justify-between gap-6">
            <ContextResourceMenu
              contextId={ctx.id}
              contextName={ctx.name}
              isInbox={ctx.isInbox}
              isArchived={ctx.isArchived}
              resources={resources}
            >
              <div className="flex cursor-default items-center gap-4">
                <ContextAvatar
                  id={ctx.id}
                  name={ctx.name}
                  color={ctx.color}
                  imagePath={ctx.imagePath}
                  isInbox={ctx.isInbox}
                  size="md"
                  className="!h-14 !w-14 !text-[20px] rounded-2xl"
                />
                <div>
                  <div className="mb-1 flex items-center gap-2">
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ background: ctx.color }}
                    />
                    <span className="text-[12px] font-medium uppercase tracking-[0.12em] text-muted">
                      Contexte
                    </span>
                  </div>
                  <h1 className="text-[28px] font-bold leading-tight tracking-tight">
                    {ctx.name}
                  </h1>
                  <p className="mt-1 text-[13px] text-muted">
                    {goalsActive.length} objectif
                    {goalsActive.length > 1 ? "s" : ""} actif
                    {goalsActive.length > 1 ? "s" : ""} · {totalTasks} tâche
                    {totalTasks > 1 ? "s" : ""} en cours
                  </p>
                </div>
              </div>
            </ContextResourceMenu>

            {!ctx.isInbox && (
              <NewGoalDialog
                contextId={ctx.id}
                contextColor={ctx.color}
                initialOpen={initialOpenNewGoal}
              />
            )}
          </div>
        </div>
      </section>

      <main className="mx-auto max-w-[1100px] px-5 pb-16 pt-8">
        {/* Active goals + their tasks */}
        {goalsActive.length === 0 && goalsAchievedRecent.length === 0 ? (
          <EmptyGoalsState ctx={ctx} />
        ) : (
          <div className="space-y-8">
            {goalsActive.map((g) => {
              const ts = tasksByGoal.get(g.id) ?? [];
              return (
                <section
                  key={g.id}
                  id={`goal-${g.id}`}
                  className="goal-anchor scroll-mt-24"
                >
                  <GoalCardFull goal={g} color={ctx.color} />
                  {ts.length > 0 ? (
                    <div className="mt-3 space-y-1.5 pl-4">
                      {ts.map((t) => (
                        <TaskRow
                          key={t.id}
                          task={{
                            id: t.id,
                            title: t.title,
                            notes: t.notes,
                            contextId: t.contextId,
                            goalId: t.goalId,
                            dueDate: t.dueDate,
                            createdAt: t.createdAt,
                          }}
                          goalTitle={null}
                        />
                      ))}
                    </div>
                  ) : (
                    <p className="mt-3 pl-4 text-[12px] text-muted">
                      Aucune tâche rattachée à cet objectif.
                    </p>
                  )}
                </section>
              );
            })}

            {goalsAchievedRecent.length > 0 && (
              <section>
                <h2 className="mb-3 text-[12px] font-semibold uppercase tracking-wider text-muted">
                  Atteints cette semaine
                </h2>
                <div className="space-y-3">
                  {goalsAchievedRecent.map((g) => (
                    <div
                      key={g.id}
                      id={`goal-${g.id}`}
                      className="goal-anchor scroll-mt-24"
                    >
                      <GoalCardFull goal={g} color={ctx.color} />
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>
        )}

        {/* Orphan tasks */}
        <section className="mt-10">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-[12px] font-semibold uppercase tracking-wider text-muted">
              Sans objectif
            </h2>
            <span className="text-[11px] font-semibold tabular-nums text-muted">
              {orphanTasks.length}
            </span>
          </div>
          {orphanTasks.length === 0 ? (
            <p className="rounded-xl bg-surface2/50 px-4 py-3 text-[12.5px] text-muted">
              Toutes les tâches sont rattachées à un objectif. 👌
            </p>
          ) : (
            <div className="space-y-1.5">
              {orphanTasks.map((t) => (
                <TaskRow
                  key={t.id}
                  task={{
                    id: t.id,
                    title: t.title,
                    notes: t.notes,
                    contextId: t.contextId,
                    goalId: t.goalId,
                    dueDate: t.dueDate,
                    createdAt: t.createdAt,
                  }}
                  goalTitle={null}
                />
              ))}
            </div>
          )}
        </section>
      </main>
    </>
  );
}

function EmptyGoalsState({ ctx }: { ctx: { isInbox: boolean; color: string; id: string } }) {
  if (ctx.isInbox) {
    return (
      <div className="rounded-2xl bg-surface2/50 px-6 py-10 text-center">
        <p className="text-[14px] font-medium text-ink">
          L'Inbox n'a pas d'objectifs.
        </p>
        <p className="mt-1 text-[12.5px] text-muted">
          Range tes tâches dans un contexte pour suivre une progression.
        </p>
      </div>
    );
  }
  return (
    <div className="rounded-2xl bg-surface2/50 px-6 py-10 text-center">
      <div
        className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-2xl"
        style={{ background: hexAlpha(ctx.color, 0.12), color: ctx.color }}
      >
        <Target className="h-5 w-5" />
      </div>
      <p className="text-[14px] font-medium text-ink">
        Aucun objectif pour le moment.
      </p>
      <p className="mt-1 text-[12.5px] text-muted">
        Définis ce que tu veux accomplir dans ce contexte.
      </p>
    </div>
  );
}
