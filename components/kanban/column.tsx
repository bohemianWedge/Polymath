"use client";

import Link from "next/link";
import { Plus } from "lucide-react";
import { useDroppable } from "@dnd-kit/core";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { cn } from "@/lib/utils";
import type { HomeColumn } from "@/lib/queries/home";
import { ContextAvatar } from "./context-avatar";
import { GoalCard } from "./goal-card";
import { TaskRow } from "./task-row";
import { ContextResourceMenu } from "@/components/resources/context-resource-menu";
import { useUi } from "@/lib/stores/ui";

export function KanbanColumn({
  data,
  columnDroppableId,
}: {
  data: HomeColumn;
  columnDroppableId: string;
}) {
  const { context: ctx, goals, tasks, todoCount } = data;
  const sublabel = ctx.isInbox ? "À ranger" : null;
  const openNewTask = useUi((s) => s.openNewTask);

  // Column is sortable except Inbox (it's pinned at position 0)
  const sortable = useSortable({
    id: columnDroppableId,
    disabled: ctx.isInbox,
  });
  const {
    setNodeRef,
    setActivatorNodeRef,
    attributes,
    listeners,
    transform,
    transition,
    isDragging,
  } = sortable;

  // The column body is also a drop target for tasks (so empty columns work)
  const { setNodeRef: setBodyRef, isOver } = useDroppable({
    id: columnDroppableId,
  });

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <article
      ref={setNodeRef}
      style={style}
      className={cn(
        "animate-fade-in flex w-[270px] flex-none snap-start flex-col rounded-2xl bg-surface2/70 p-2.5",
        isDragging && "opacity-50 ring-2 ring-accent"
      )}
    >
      <ContextResourceMenu
        contextId={ctx.id}
        contextName={ctx.name}
        isInbox={ctx.isInbox}
        isArchived={ctx.isArchived}
        resources={data.resources}
      >
        <header
          ref={ctx.isInbox ? undefined : setActivatorNodeRef}
          {...(ctx.isInbox ? {} : attributes)}
          {...(ctx.isInbox ? {} : listeners)}
          className={cn(
            "flex items-center gap-2.5 px-1.5 pb-2.5 pt-1",
            !ctx.isInbox && "cursor-grab active:cursor-grabbing"
          )}
        >
          <Link
            href={`/context/${ctx.id}`}
            onPointerDown={(e) => e.stopPropagation()}
            className="flex min-w-0 flex-1 items-center gap-2.5 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            <ContextAvatar
              id={ctx.id}
              name={ctx.name}
              color={ctx.color}
              imagePath={ctx.imagePath}
              isInbox={ctx.isInbox}
            />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <span
                  className="h-2 w-2 flex-none rounded-full"
                  style={{ background: ctx.color }}
                  aria-hidden
                />
                <h2 className="truncate text-[14px] font-semibold tracking-tight">
                  {ctx.name}
                </h2>
              </div>
              {sublabel && (
                <p className="mt-0.5 text-[11px] text-muted">{sublabel}</p>
              )}
            </div>
          </Link>
          <span className="rounded-md bg-surface px-1.5 py-0.5 text-[11px] font-semibold text-muted ring-1 ring-line tabular-nums">
            {todoCount}
          </span>
        </header>
      </ContextResourceMenu>

      {goals.length > 0 && (
        <div className="mb-2 space-y-1.5">
          {goals.map((g) => (
            <GoalCard key={g.id} goal={g} color={ctx.color} />
          ))}
        </div>
      )}

      <div
        ref={setBodyRef}
        className={cn(
          "min-h-[60px] space-y-1.5 rounded-xl transition",
          isOver && "bg-accent-soft/40 ring-1.5 ring-accent/40"
        )}
      >
        {tasks.length === 0 && goals.length === 0 ? (
          <p className="px-2 py-3 text-[12px] text-muted">
            {ctx.isInbox
              ? "Rien à ranger pour le moment."
              : "Aucune tâche en cours."}
          </p>
        ) : (
          tasks.map((t) => (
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
              goalTitle={t.goalTitle}
            />
          ))
        )}
      </div>

      <button
        type="button"
        onClick={() => openNewTask(ctx.id)}
        className="mt-2 flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-[12px] font-medium text-muted transition hover:bg-surface hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
      >
        <Plus className="h-3.5 w-3.5" />
        Ajouter
      </button>
    </article>
  );
}
