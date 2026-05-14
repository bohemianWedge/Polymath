"use client";

import { useState, useTransition } from "react";
import { Target } from "lucide-react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { cn } from "@/lib/utils";
import { toggleTaskDone } from "@/lib/actions/tasks";
import { useUi, type EditingTask } from "@/lib/stores/ui";

type Props = {
  task: EditingTask;
  goalTitle?: string | null;
};

export function TaskRow({ task, goalTitle }: Props) {
  const [isPending, startTransition] = useTransition();
  const [hidden, setHidden] = useState(false);
  const openEdit = useUi((s) => s.openEdit);

  const sortable = useSortable({ id: "task:" + task.id });
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = sortable;

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  function onCheck(e: React.MouseEvent) {
    e.stopPropagation();
    setHidden(true);
    startTransition(async () => {
      await toggleTaskDone({ id: task.id, done: true });
    });
  }

  function onOpen() {
    openEdit(task);
  }

  function onKey(e: React.KeyboardEvent) {
    if (e.key === "Enter") {
      e.preventDefault();
      onOpen();
    }
  }

  if (hidden) return null;

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      role="button"
      tabIndex={0}
      onClick={onOpen}
      onKeyDown={onKey}
      className={cn(
        "group flex items-start gap-2 rounded-xl bg-surface p-2.5 ring-1 ring-line2 transition hover:ring-line focus:outline-none focus-visible:ring-2 focus-visible:ring-accent",
        "cursor-grab active:cursor-grabbing",
        isPending && "opacity-50",
        isDragging && "opacity-30 ring-accent shadow-soft"
      )}
    >
      <button
        type="button"
        onClick={onCheck}
        onPointerDown={(e) => e.stopPropagation()}
        aria-label="Marquer comme terminée"
        className="check mt-0.5 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-surface2"
      />
      <div className="min-w-0 flex-1">
        <p className="text-[13px] leading-snug text-ink">{task.title}</p>
        {goalTitle && (
          <div className="mt-1.5 flex items-center gap-1.5">
            <span className="inline-flex items-center gap-1 rounded-md bg-accent-soft px-1.5 py-0.5 text-[10px] font-semibold text-accent">
              <Target className="h-3 w-3" />
              <span className="truncate max-w-[180px]">{goalTitle}</span>
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * Visual stand-in shown in the DragOverlay while a task is being dragged.
 * Mirrors the row's look without the sortable wiring.
 */
export function TaskRowGhost({ title }: { title: string }) {
  return (
    <div className="flex w-[244px] items-start gap-2 rounded-xl bg-surface p-2.5 shadow-soft ring-1.5 ring-accent">
      <span className="check mt-0.5" aria-hidden />
      <p className="text-[13px] leading-snug text-ink">{title}</p>
    </div>
  );
}
