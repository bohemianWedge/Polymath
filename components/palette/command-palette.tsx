"use client";

import { useMemo } from "react";
import { useRouter } from "next/navigation";
import { Command } from "cmdk";
import {
  Circle,
  CircleCheck,
  Folder,
  Home,
  LayoutGrid,
  Plus,
  Search,
  Target,
} from "lucide-react";
import { useUi } from "@/lib/stores/ui";
import type { SearchIndex } from "@/lib/queries/search-index";

type Props = {
  index: SearchIndex;
};

export function CommandPalette({ index }: Props) {
  const open = useUi((s) => s.paletteOpen);
  const closePalette = useUi((s) => s.closePalette);
  const openNewTask = useUi((s) => s.openNewTask);
  const router = useRouter();

  const activeContexts = useMemo(
    () => index.contexts.filter((c) => !c.isArchived),
    [index.contexts]
  );
  const contextNameById = useMemo(() => {
    const m = new Map<string, string>();
    for (const c of index.contexts) m.set(c.id, c.name);
    return m;
  }, [index.contexts]);
  const contextColorById = useMemo(() => {
    const m = new Map<string, string>();
    for (const c of index.contexts) m.set(c.id, c.color);
    return m;
  }, [index.contexts]);

  function go(href: string) {
    closePalette();
    router.push(href);
  }

  function runNewTask(contextId?: string) {
    closePalette();
    openNewTask(contextId ?? null);
  }

  function runNewGoal(contextId: string) {
    closePalette();
    router.push(`/context/${contextId}?new-goal=1`);
  }

  return (
    <Command.Dialog
      open={open}
      onOpenChange={(o) => (o ? null : closePalette())}
      label="Palette de commandes"
      // Render into Radix portal-like overlay; we wrap in our own styles
      className="polymath-cmdk-dialog fixed left-1/2 top-[14%] z-[60] w-[92vw] max-w-[640px] -translate-x-1/2 overflow-hidden rounded-2xl border border-line bg-surface shadow-soft outline-none"
      overlayClassName="polymath-cmdk-overlay fixed inset-0 z-[55] bg-ink/40 backdrop-blur-[2px]"
    >
      <div className="flex items-center gap-2 border-b border-line px-3 py-2.5">
        <Search className="h-4 w-4 text-muted" aria-hidden />
        <Command.Input
          placeholder="Rechercher, naviguer, créer…"
          className="flex-1 bg-transparent text-[14px] text-ink outline-none placeholder:text-muted"
        />
        <span className="flex items-center gap-1">
          <kbd className="kbd">Échap</kbd>
        </span>
      </div>

      <Command.List className="scroll-y max-h-[60vh] overflow-y-auto p-1.5">
        <Command.Empty className="px-3 py-8 text-center text-[13px] text-muted">
          Aucun résultat.
        </Command.Empty>

        {/* Navigation */}
        <Command.Group
          heading="Navigation"
          className="cmdk-group [&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-[11px] [&_[cmdk-group-heading]]:font-semibold [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-wider [&_[cmdk-group-heading]]:text-muted"
        >
          <CmdItem
            value="accueil home kanban"
            onSelect={() => go("/")}
            icon={<Home className="h-3.5 w-3.5" />}
            label="Accueil"
          />
          <CmdItem
            value="contextes gerer reglages"
            onSelect={() => go("/contexts")}
            icon={<LayoutGrid className="h-3.5 w-3.5" />}
            label="Gérer les contextes"
          />
        </Command.Group>

        {/* Contexts */}
        {activeContexts.length > 0 && (
          <Command.Group
            heading="Contextes"
            className="cmdk-group [&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-[11px] [&_[cmdk-group-heading]]:font-semibold [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-wider [&_[cmdk-group-heading]]:text-muted"
          >
            {activeContexts.map((c) => (
              <CmdItem
                key={c.id}
                value={`ouvrir contexte ${c.name}`}
                onSelect={() => go(`/context/${c.id}`)}
                icon={
                  <span
                    className="block h-2 w-2 rounded-full"
                    style={{ background: c.color }}
                  />
                }
                label={`Ouvrir « ${c.name} »`}
              />
            ))}
          </Command.Group>
        )}

        {/* Tasks */}
        {index.tasks.length > 0 && (
          <Command.Group
            heading="Tâches"
            className="cmdk-group [&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-[11px] [&_[cmdk-group-heading]]:font-semibold [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-wider [&_[cmdk-group-heading]]:text-muted"
          >
            {index.tasks.slice(0, 80).map((t) => {
              const ctxName = contextNameById.get(t.contextId) ?? "—";
              const ctxColor = contextColorById.get(t.contextId) ?? "#71717A";
              return (
                <CmdItem
                  key={t.id}
                  value={`${t.title} ${t.notes ?? ""} ${ctxName}`}
                  onSelect={() => go(`/context/${t.contextId}`)}
                  icon={
                    t.status === "done" ? (
                      <CircleCheck className="h-3.5 w-3.5 text-ok" />
                    ) : (
                      <Circle className="h-3.5 w-3.5 text-muted" />
                    )
                  }
                  label={t.title}
                  trailing={
                    <span className="flex items-center gap-1 text-[11px] text-muted">
                      <span
                        className="h-1.5 w-1.5 rounded-full"
                        style={{ background: ctxColor }}
                      />
                      {ctxName}
                    </span>
                  }
                />
              );
            })}
          </Command.Group>
        )}

        {/* Goals */}
        {index.goals.length > 0 && (
          <Command.Group
            heading="Objectifs"
            className="cmdk-group [&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-[11px] [&_[cmdk-group-heading]]:font-semibold [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-wider [&_[cmdk-group-heading]]:text-muted"
          >
            {index.goals.slice(0, 50).map((g) => {
              const ctxName = contextNameById.get(g.contextId) ?? "—";
              const ctxColor = contextColorById.get(g.contextId) ?? "#71717A";
              return (
                <CmdItem
                  key={g.id}
                  value={`goal ${g.title} ${ctxName} ${g.status}`}
                  onSelect={() => go(`/context/${g.contextId}`)}
                  icon={<Target className="h-3.5 w-3.5 text-muted" />}
                  label={g.title}
                  trailing={
                    <span className="flex items-center gap-2 text-[11px] text-muted">
                      <StatusChip status={g.status} />
                      <span className="flex items-center gap-1">
                        <span
                          className="h-1.5 w-1.5 rounded-full"
                          style={{ background: ctxColor }}
                        />
                        {ctxName}
                      </span>
                    </span>
                  }
                />
              );
            })}
          </Command.Group>
        )}

        {/* Actions — create in each context */}
        <Command.Group
          heading="Créer"
          className="cmdk-group [&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-[11px] [&_[cmdk-group-heading]]:font-semibold [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-wider [&_[cmdk-group-heading]]:text-muted"
        >
          <CmdItem
            value="nouvelle tache rapide"
            onSelect={() => runNewTask()}
            icon={<Plus className="h-3.5 w-3.5" />}
            label="Nouvelle tâche…"
            trailing={
              <span className="flex items-center gap-1">
                <kbd className="kbd">N</kbd>
              </span>
            }
          />
          {activeContexts.map((c) => (
            <CmdItem
              key={`new-task-${c.id}`}
              value={`nouvelle tache dans ${c.name}`}
              onSelect={() => runNewTask(c.id)}
              icon={<Plus className="h-3.5 w-3.5" />}
              label={
                <>
                  Nouvelle tâche dans{" "}
                  <span className="font-semibold">{c.name}</span>
                </>
              }
              trailing={
                <span
                  className="h-1.5 w-1.5 rounded-full"
                  style={{ background: c.color }}
                />
              }
            />
          ))}
          {activeContexts
            .filter((c) => !c.isInbox)
            .map((c) => (
              <CmdItem
                key={`new-goal-${c.id}`}
                value={`nouvel objectif goal dans ${c.name}`}
                onSelect={() => runNewGoal(c.id)}
                icon={<Target className="h-3.5 w-3.5" />}
                label={
                  <>
                    Nouvel objectif dans{" "}
                    <span className="font-semibold">{c.name}</span>
                  </>
                }
                trailing={
                  <span
                    className="h-1.5 w-1.5 rounded-full"
                    style={{ background: c.color }}
                  />
                }
              />
            ))}
          <CmdItem
            value="nouveau contexte"
            onSelect={() => go("/contexts")}
            icon={<Folder className="h-3.5 w-3.5" />}
            label="Nouveau contexte…"
          />
        </Command.Group>
      </Command.List>
    </Command.Dialog>
  );
}

function CmdItem({
  value,
  onSelect,
  icon,
  label,
  trailing,
}: {
  value: string;
  onSelect: () => void;
  icon: React.ReactNode;
  label: React.ReactNode;
  trailing?: React.ReactNode;
}) {
  return (
    <Command.Item
      value={value}
      onSelect={onSelect}
      className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2 py-2 text-[13px] text-ink data-[selected=true]:bg-accent-soft"
    >
      <span className="grid h-5 w-5 flex-none place-items-center text-muted">
        {icon}
      </span>
      <span className="min-w-0 flex-1 truncate">{label}</span>
      {trailing}
    </Command.Item>
  );
}

function StatusChip({ status }: { status: string }) {
  if (status === "achieved") {
    return (
      <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700 ring-1 ring-emerald-200/70">
        Atteint
      </span>
    );
  }
  if (status === "failed") {
    return (
      <span className="rounded bg-rose-50 px-1.5 py-0.5 text-[10px] font-semibold text-rose-700 ring-1 ring-rose-200/70">
        Échoué
      </span>
    );
  }
  if (status === "abandoned") {
    return (
      <span className="rounded bg-surface2 px-1.5 py-0.5 text-[10px] font-semibold text-muted ring-1 ring-line2">
        Abandonné
      </span>
    );
  }
  return null;
}
