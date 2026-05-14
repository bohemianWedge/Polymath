"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import {
  Check,
  ExternalLink,
  GripVertical,
  Pencil,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import {
  DndContext,
  PointerSensor,
  KeyboardSensor,
  useSensor,
  useSensors,
  closestCenter,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  ResourceIcon,
  resourceTypeColor,
  resourceTypeLabel,
} from "./resource-icon";
import {
  createResource,
  deleteResource,
  openResource,
  openResourceRaw,
  reorderResources,
  updateResource,
} from "@/lib/actions/resources";
import { useUi } from "@/lib/stores/ui";
import { useToasts } from "@/lib/stores/toasts";
import type { Resource, ResourceType } from "@/lib/db/schema";
import { cn } from "@/lib/utils";

type Props = {
  resourcesByContext: Map<string, Resource[]>;
  contextNames: Map<string, string>;
};

const TYPES: ResourceType[] = [
  "folder",
  "obsidian",
  "url",
  "terminal",
  "app",
];

const TARGET_HINTS: Record<ResourceType, string> = {
  folder: "~/Dev/passerelle",
  obsidian: "MonVault",
  url: "https://example.com",
  terminal: "~/Dev/passerelle",
  app: "Discord (ou /Applications/Discord.app)",
};

export function ResourcesDialog({ resourcesByContext, contextNames }: Props) {
  const contextId = useUi((s) => s.resourcesContextId);
  const close = useUi((s) => s.closeResources);
  const open = contextId !== null;

  const initialList = useMemo(() => {
    if (!contextId) return [];
    return resourcesByContext.get(contextId) ?? [];
  }, [contextId, resourcesByContext]);

  // Local optimistic mirror of the list, in case of reorder during the session
  const [items, setItems] = useState<Resource[]>(initialList);
  useEffect(() => {
    setItems(initialList);
  }, [initialList]);

  return (
    <Dialog open={open} onOpenChange={(o) => !o && close()}>
      <DialogContent className="!max-w-[600px]">
        <DialogTitle>Ressources</DialogTitle>
        <DialogDescription>
          Liens, dossiers, vaults et applications associés à ce contexte.
        </DialogDescription>

        {contextId && (
          <ResourcesPanel
            contextId={contextId}
            contextName={contextNames.get(contextId) ?? "Contexte"}
            items={items}
            setItems={setItems}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function ResourcesPanel({
  contextId,
  contextName,
  items,
  setItems,
}: {
  contextId: string;
  contextName: string;
  items: Resource[];
  setItems: (next: Resource[]) => void;
}) {
  const [adding, setAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  function onDragEnd(e: DragEndEvent) {
    const { active, over } = e;
    if (!over || active.id === over.id) return;
    const oldIdx = items.findIndex((i) => i.id === active.id);
    const newIdx = items.findIndex((i) => i.id === over.id);
    if (oldIdx < 0 || newIdx < 0) return;
    const next = arrayMove(items, oldIdx, newIdx);
    setItems(next);
    startTransition(async () => {
      await reorderResources({
        contextId,
        ids: next.map((i) => i.id),
      });
    });
  }

  return (
    <div className="p-5">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div>
          <p className="text-[11.5px] font-semibold uppercase tracking-wider text-muted">
            Contexte
          </p>
          <p className="mt-0.5 text-[14px] font-semibold text-ink">
            {contextName}
          </p>
        </div>
        {!adding && (
          <button
            type="button"
            onClick={() => setAdding(true)}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-ink px-3 text-[13px] font-semibold text-white shadow-soft transition hover:bg-ink/90"
          >
            <Plus className="h-4 w-4" />
            Ajouter
          </button>
        )}
      </div>

      {items.length === 0 && !adding && (
        <div className="rounded-xl bg-surface2/50 px-4 py-6 text-center">
          <p className="text-[13px] font-medium text-ink">
            Aucune ressource liée.
          </p>
          <p className="mt-0.5 text-[11.5px] text-muted">
            Ajoute un dossier, une URL ou un vault pour ouvrir d'un clic
            depuis le menu contextuel de la colonne.
          </p>
        </div>
      )}

      {items.length > 0 && (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={onDragEnd}
        >
          <SortableContext
            items={items.map((i) => i.id)}
            strategy={verticalListSortingStrategy}
          >
            <ul className="space-y-1.5">
              {items.map((r) =>
                editingId === r.id ? (
                  <li key={r.id}>
                    <ResourceForm
                      contextId={contextId}
                      initial={r}
                      onDone={() => setEditingId(null)}
                    />
                  </li>
                ) : (
                  <SortableRow
                    key={r.id}
                    resource={r}
                    onEdit={() => setEditingId(r.id)}
                  />
                )
              )}
            </ul>
          </SortableContext>
        </DndContext>
      )}

      {adding && (
        <div className="mt-3">
          <ResourceForm
            contextId={contextId}
            initial={null}
            onDone={() => setAdding(false)}
          />
        </div>
      )}
    </div>
  );
}

function SortableRow({
  resource,
  onEdit,
}: {
  resource: Resource;
  onEdit: () => void;
}) {
  const sortable = useSortable({ id: resource.id });
  const {
    setNodeRef,
    attributes,
    listeners,
    transform,
    transition,
    isDragging,
  } = sortable;

  const [confirmDel, setConfirmDel] = useState(false);
  const [, startTransition] = useTransition();
  const pushToast = useToasts((s) => s.push);

  useEffect(() => {
    if (!confirmDel) return;
    const t = setTimeout(() => setConfirmDel(false), 4000);
    return () => clearTimeout(t);
  }, [confirmDel]);

  function onOpen() {
    startTransition(async () => {
      const res = await openResource({ id: resource.id });
      if (!res.ok) {
        pushToast({
          kind: "error",
          title: "Impossible d'ouvrir",
          description: res.error,
        });
      }
    });
  }

  function onDelete() {
    if (!confirmDel) {
      setConfirmDel(true);
      return;
    }
    startTransition(async () => {
      await deleteResource({ id: resource.id });
    });
  }

  return (
    <li
      ref={setNodeRef}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
      }}
      className={cn(
        "group flex items-center gap-2 rounded-xl bg-surface p-2.5 ring-1 ring-line2",
        isDragging && "opacity-50 ring-accent"
      )}
    >
      <button
        type="button"
        {...attributes}
        {...listeners}
        aria-label="Réorganiser"
        className="grid h-6 w-6 flex-none cursor-grab place-items-center rounded-md text-muted opacity-0 transition hover:bg-surface2 hover:text-ink group-hover:opacity-100 active:cursor-grabbing"
      >
        <GripVertical className="h-3.5 w-3.5" />
      </button>

      <span
        aria-hidden
        className="grid h-7 w-7 flex-none place-items-center rounded-lg bg-surface2"
        style={{ color: resourceTypeColor(resource.type) }}
      >
        <ResourceIcon type={resource.type} className="h-4 w-4" />
      </span>

      <div className="min-w-0 flex-1">
        <p className="truncate text-[13px] font-semibold text-ink">
          {resource.label}
        </p>
        <p className="truncate text-[11px] text-muted">
          <span className="text-muted/80">
            {resourceTypeLabel(resource.type)} ·
          </span>{" "}
          <span className="font-mono">{resource.target}</span>
        </p>
      </div>

      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={onOpen}
          aria-label="Ouvrir"
          className="grid h-7 w-7 place-items-center rounded-md text-muted transition hover:bg-surface2 hover:text-ink"
        >
          <ExternalLink className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={onEdit}
          aria-label="Modifier"
          className="grid h-7 w-7 place-items-center rounded-md text-muted transition hover:bg-surface2 hover:text-ink"
        >
          <Pencil className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={onDelete}
          aria-label={confirmDel ? "Confirmer" : "Supprimer"}
          className={cn(
            "grid h-7 w-7 place-items-center rounded-md transition",
            confirmDel
              ? "bg-danger text-white"
              : "text-muted hover:bg-rose-50 hover:text-danger"
          )}
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>
    </li>
  );
}

function ResourceForm({
  contextId,
  initial,
  onDone,
}: {
  contextId: string;
  initial: Resource | null;
  onDone: () => void;
}) {
  const [type, setType] = useState<ResourceType>(initial?.type ?? "folder");
  const [label, setLabel] = useState(initial?.label ?? "");
  const [target, setTarget] = useState(initial?.target ?? "");
  const [isPending, startTransition] = useTransition();
  const [testing, setTesting] = useState(false);
  const pushToast = useToasts((s) => s.push);

  const isEdit = initial !== null;

  function submit(e?: React.FormEvent) {
    e?.preventDefault();
    const l = label.trim();
    const t = target.trim();
    if (l.length === 0 || t.length === 0) return;
    startTransition(async () => {
      try {
        if (isEdit) {
          await updateResource({
            id: initial!.id,
            type,
            label: l,
            target: t,
          });
          pushToast({ kind: "success", title: "Ressource enregistrée" });
        } else {
          await createResource({
            contextId,
            type,
            label: l,
            target: t,
          });
          pushToast({ kind: "success", title: "Ressource ajoutée" });
        }
        onDone();
      } catch (err) {
        pushToast({
          kind: "error",
          title: "Validation échouée",
          description:
            err instanceof Error ? err.message : "Erreur inconnue",
        });
      }
    });
  }

  async function onTest() {
    const t = target.trim();
    if (t.length === 0) return;
    setTesting(true);
    const res = await openResourceRaw({ type, target: t });
    setTesting(false);
    if (res.ok) {
      pushToast({
        kind: "success",
        title: "Ouverture déclenchée",
        description: "Vérifie l'app cible pour confirmer.",
      });
    } else {
      pushToast({
        kind: "error",
        title: "Test échoué",
        description: res.error,
      });
    }
  }

  return (
    <form
      onSubmit={submit}
      className="rounded-xl bg-bg p-4 ring-1 ring-line"
    >
      <div className="flex items-center justify-between gap-2">
        <p className="text-[11.5px] font-semibold uppercase tracking-wider text-muted">
          {isEdit ? "Modifier la ressource" : "Nouvelle ressource"}
        </p>
        <button
          type="button"
          onClick={onDone}
          aria-label="Annuler"
          className="grid h-6 w-6 place-items-center rounded-md text-muted transition hover:bg-surface2 hover:text-ink"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="mt-3 space-y-2.5">
        {/* Type selector */}
        <div className="flex flex-wrap gap-1.5">
          {TYPES.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setType(t)}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-[11.5px] font-medium ring-1 transition",
                type === t
                  ? "bg-ink text-white ring-ink"
                  : "bg-surface text-ink ring-line hover:ring-ink/30"
              )}
            >
              <ResourceIcon type={t} className="h-3 w-3" />
              {resourceTypeLabel(t)}
            </button>
          ))}
        </div>

        {/* Label */}
        <input
          type="text"
          required
          maxLength={120}
          placeholder="Nom affiché (ex. Dev folder)"
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          className="w-full rounded-md bg-surface px-2.5 py-1.5 text-[13px] text-ink ring-1 ring-line outline-none focus:ring-2 focus:ring-accent"
        />

        {/* Target */}
        <input
          type="text"
          required
          maxLength={2000}
          placeholder={TARGET_HINTS[type]}
          value={target}
          onChange={(e) => setTarget(e.target.value)}
          spellCheck={false}
          className="w-full rounded-md bg-surface px-2.5 py-1.5 font-mono text-[12.5px] text-ink ring-1 ring-line outline-none focus:ring-2 focus:ring-accent"
        />

        {(type === "folder" || type === "terminal") && (
          <p className="text-[11px] text-muted">
            Chemin absolu (commence par <span className="font-mono">/</span> ou{" "}
            <span className="font-mono">~</span>).
          </p>
        )}
      </div>

      <div className="mt-3 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onTest}
          disabled={testing || target.trim().length === 0}
          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line bg-surface px-3 text-[13px] font-medium text-ink shadow-soft transition hover:border-ink/30 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {testing ? "Test…" : "Tester"}
        </button>
        <button
          type="submit"
          disabled={
            isPending || label.trim().length === 0 || target.trim().length === 0
          }
          className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-ink px-3 text-[13px] font-semibold text-white shadow-soft transition hover:bg-ink/90 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Check className="h-4 w-4" />
          {isEdit ? "Enregistrer" : "Ajouter"}
        </button>
      </div>
    </form>
  );
}
