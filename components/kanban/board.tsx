"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import {
  DndContext,
  PointerSensor,
  KeyboardSensor,
  useSensor,
  useSensors,
  closestCorners,
  DragOverlay,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  horizontalListSortingStrategy,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { Plus } from "lucide-react";
import type { HomeColumn } from "@/lib/queries/home";
import { KanbanColumn } from "./column";
import { TaskRowGhost } from "./task-row";
import { reorderColumn, reorderContexts } from "@/lib/actions/dnd";
import { NewContextDialog } from "@/components/context/new-context-dialog";

const COL_PREFIX = "col:";
const TASK_PREFIX = "task:";

export function KanbanBoard({ initialColumns }: { initialColumns: HomeColumn[] }) {
  const [columns, setColumns] = useState<HomeColumn[]>(initialColumns);
  const [activeTask, setActiveTask] = useState<{
    title: string;
  } | null>(null);
  const [, startTransition] = useTransition();
  const isDraggingRef = useRef(false);

  // Re-sync local state when the server gives us fresh data (after any
  // revalidatePath). We skip the sync mid-drag to avoid snapping.
  useEffect(() => {
    if (isDraggingRef.current) return;
    setColumns(initialColumns);
  }, [initialColumns]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const columnIds = useMemo(
    () => columns.map((c) => COL_PREFIX + c.context.id),
    [columns]
  );

  function findColumnByTaskId(taskId: string): HomeColumn | undefined {
    return columns.find((c) => c.tasks.some((t) => t.id === taskId));
  }

  function findColumnByDroppableId(dropId: string): HomeColumn | undefined {
    // dropId can be COL_PREFIX+ctxId OR TASK_PREFIX+taskId
    if (dropId.startsWith(COL_PREFIX)) {
      const ctxId = dropId.slice(COL_PREFIX.length);
      return columns.find((c) => c.context.id === ctxId);
    }
    if (dropId.startsWith(TASK_PREFIX)) {
      return findColumnByTaskId(dropId.slice(TASK_PREFIX.length));
    }
    return undefined;
  }

  function handleDragStart(e: DragStartEvent) {
    isDraggingRef.current = true;
    const id = String(e.active.id);
    if (id.startsWith(TASK_PREFIX)) {
      const taskId = id.slice(TASK_PREFIX.length);
      const col = findColumnByTaskId(taskId);
      const t = col?.tasks.find((x) => x.id === taskId);
      setActiveTask(t ? { title: t.title } : null);
    }
  }

  function handleDragEnd(e: DragEndEvent) {
    isDraggingRef.current = false;
    setActiveTask(null);
    const { active, over } = e;
    if (!over) return;

    const activeId = String(active.id);
    const overId = String(over.id);

    // ── Column reorder ──
    if (activeId.startsWith(COL_PREFIX) && overId.startsWith(COL_PREFIX)) {
      if (activeId === overId) return;
      const fromCtxId = activeId.slice(COL_PREFIX.length);
      const toCtxId = overId.slice(COL_PREFIX.length);

      // Don't allow moving Inbox, don't allow swapping with Inbox
      const fromCol = columns.find((c) => c.context.id === fromCtxId);
      const toCol = columns.find((c) => c.context.id === toCtxId);
      if (!fromCol || !toCol) return;
      if (fromCol.context.isInbox || toCol.context.isInbox) return;

      const oldIdx = columns.findIndex((c) => c.context.id === fromCtxId);
      const newIdx = columns.findIndex((c) => c.context.id === toCtxId);
      const next = arrayMove(columns, oldIdx, newIdx);
      setColumns(next);

      const orderedIds = next.map((c) => c.context.id);
      startTransition(async () => {
        await reorderContexts({ contextIds: orderedIds });
      });
      return;
    }

    // ── Task move (within or across columns) ──
    if (activeId.startsWith(TASK_PREFIX)) {
      const taskId = activeId.slice(TASK_PREFIX.length);
      const fromCol = findColumnByTaskId(taskId);
      const toCol = findColumnByDroppableId(overId);
      if (!fromCol || !toCol) return;

      // Compute the new task list for the destination column
      const fromIdx = fromCol.tasks.findIndex((t) => t.id === taskId);
      if (fromIdx < 0) return;
      const task = fromCol.tasks[fromIdx];

      let toTasks: typeof toCol.tasks;
      if (fromCol.context.id === toCol.context.id) {
        // same column reorder
        if (overId === COL_PREFIX + toCol.context.id) return; // dropping on own column shell
        const overTaskId = overId.slice(TASK_PREFIX.length);
        const toIdx = toCol.tasks.findIndex((t) => t.id === overTaskId);
        if (toIdx < 0 || toIdx === fromIdx) return;
        toTasks = arrayMove(toCol.tasks, fromIdx, toIdx);
      } else {
        // cross-column move
        const stripped = fromCol.tasks.filter((t) => t.id !== taskId);
        let insertAt: number;
        if (overId.startsWith(TASK_PREFIX)) {
          const overTaskId = overId.slice(TASK_PREFIX.length);
          insertAt = toCol.tasks.findIndex((t) => t.id === overTaskId);
          if (insertAt < 0) insertAt = toCol.tasks.length;
        } else {
          // dropped on column shell
          insertAt = toCol.tasks.length;
        }
        // task moves to destination column with cleared goal (goal belongs to old context)
        const moved = { ...task, contextId: toCol.context.id, goalId: null };
        toTasks = [
          ...toCol.tasks.slice(0, insertAt),
          moved,
          ...toCol.tasks.slice(insertAt),
        ];

        // also need to update fromCol to remove the task
        setColumns((prev) =>
          prev.map((c) => {
            if (c.context.id === fromCol.context.id) {
              return { ...c, tasks: stripped, todoCount: stripped.length };
            }
            if (c.context.id === toCol.context.id) {
              return { ...c, tasks: toTasks, todoCount: toTasks.length };
            }
            return c;
          })
        );

        const orderedIds = toTasks.map((t) => t.id);
        const fromIds = stripped.map((t) => t.id);
        startTransition(async () => {
          await Promise.all([
            reorderColumn({
              contextId: toCol.context.id,
              taskIds: orderedIds,
            }),
            reorderColumn({
              contextId: fromCol.context.id,
              taskIds: fromIds,
            }),
          ]);
        });
        return;
      }

      // same-column commit
      setColumns((prev) =>
        prev.map((c) =>
          c.context.id === toCol.context.id ? { ...c, tasks: toTasks } : c
        )
      );
      const orderedIds = toTasks.map((t) => t.id);
      startTransition(async () => {
        await reorderColumn({ contextId: toCol.context.id, taskIds: orderedIds });
      });
    }
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      onDragCancel={() => {
        isDraggingRef.current = false;
        setActiveTask(null);
      }}
    >
      <SortableContext
        items={columnIds}
        strategy={horizontalListSortingStrategy}
      >
        <div className="scroll-x flex snap-x snap-mandatory items-stretch gap-3 overflow-x-auto pb-4 pt-1">
          {columns.map((col) => (
            <SortableContext
              key={col.context.id}
              items={col.tasks.map((t) => TASK_PREFIX + t.id)}
              strategy={verticalListSortingStrategy}
            >
              <KanbanColumn
                data={col}
                columnDroppableId={COL_PREFIX + col.context.id}
              />
            </SortableContext>
          ))}

          <NewContextDialog
            openAfterCreate={false}
            trigger={
              <button
                type="button"
                className="animate-fade-in flex w-[270px] flex-none cursor-pointer snap-start flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-line bg-transparent p-6 text-[13px] font-medium text-muted transition hover:border-ink/30 hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                <span className="grid h-9 w-9 place-items-center rounded-xl bg-surface ring-1 ring-line">
                  <Plus className="h-4 w-4" />
                </span>
                Nouveau contexte
              </button>
            }
          />

          <div className="w-2 flex-none" aria-hidden />
        </div>
      </SortableContext>

      <DragOverlay dropAnimation={{ duration: 180, easing: "cubic-bezier(0.16,1,0.3,1)" }}>
        {activeTask ? <TaskRowGhost title={activeTask.title} /> : null}
      </DragOverlay>
    </DndContext>
  );
}
