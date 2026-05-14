"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  Archive,
  ArchiveRestore,
  ExternalLink,
  Pencil,
  Plus,
  Settings2,
} from "lucide-react";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuLabel,
  ContextMenuSeparator,
  ContextMenuTrigger,
} from "@/components/ui/context-menu";
import { ResourceIcon, resourceTypeColor } from "./resource-icon";
import { useUi } from "@/lib/stores/ui";
import { useToasts } from "@/lib/stores/toasts";
import { openResource } from "@/lib/actions/resources";
import { setContextArchived } from "@/lib/actions/contexts";
import type { Resource } from "@/lib/db/schema";

type Props = {
  contextId: string;
  contextName: string;
  isInbox: boolean;
  isArchived: boolean;
  resources: Resource[];
  children: React.ReactNode;
  /** disables the right-click trigger (useful if a Link inside is the primary action) */
  disabled?: boolean;
};

export function ContextResourceMenu({
  contextId,
  contextName,
  isInbox,
  isArchived,
  resources,
  children,
  disabled,
}: Props) {
  const router = useRouter();
  const openResources = useUi((s) => s.openResources);
  const pushToast = useToasts((s) => s.push);
  const [, startTransition] = useTransition();

  function onOpen(r: Resource) {
    startTransition(async () => {
      const res = await openResource({ id: r.id });
      if (!res.ok) {
        pushToast({
          kind: "error",
          title: `Impossible d'ouvrir « ${r.label} »`,
          description: res.error,
          action: {
            label: "Modifier",
            onClick: () => openResources(contextId),
          },
        });
      }
    });
  }

  function onArchive() {
    startTransition(async () => {
      await setContextArchived({ id: contextId, archive: !isArchived });
    });
  }

  return (
    <ContextMenu>
      <ContextMenuTrigger disabled={disabled} asChild>
        {children}
      </ContextMenuTrigger>
      <ContextMenuContent>
        <ContextMenuLabel>{contextName}</ContextMenuLabel>

        {resources.length === 0 ? (
          <ContextMenuItem disabled>Aucune ressource liée</ContextMenuItem>
        ) : (
          resources.map((r) => (
            <ContextMenuItem
              key={r.id}
              onSelect={(e) => {
                e.preventDefault();
                onOpen(r);
              }}
            >
              <span
                className="grid h-5 w-5 flex-none place-items-center"
                style={{ color: resourceTypeColor(r.type) }}
                aria-hidden
              >
                <ResourceIcon type={r.type} className="h-3.5 w-3.5" />
              </span>
              <span className="min-w-0 flex-1 truncate">{r.label}</span>
              <ExternalLink className="h-3 w-3 flex-none text-muted opacity-60" />
            </ContextMenuItem>
          ))
        )}

        <ContextMenuSeparator />

        {resources.length === 0 ? (
          <ContextMenuItem
            onSelect={(e) => {
              e.preventDefault();
              openResources(contextId);
            }}
          >
            <span className="grid h-5 w-5 flex-none place-items-center text-muted" aria-hidden>
              <Plus className="h-3.5 w-3.5" />
            </span>
            Ajouter une ressource…
          </ContextMenuItem>
        ) : (
          <ContextMenuItem
            onSelect={(e) => {
              e.preventDefault();
              openResources(contextId);
            }}
          >
            <span className="grid h-5 w-5 flex-none place-items-center text-muted" aria-hidden>
              <Settings2 className="h-3.5 w-3.5" />
            </span>
            Gérer les ressources…
          </ContextMenuItem>
        )}

        {!isInbox && (
          <>
            <ContextMenuSeparator />
            <ContextMenuItem
              onSelect={(e) => {
                e.preventDefault();
                router.push("/contexts");
              }}
            >
              <span className="grid h-5 w-5 flex-none place-items-center text-muted" aria-hidden>
                <Pencil className="h-3.5 w-3.5" />
              </span>
              Éditer le contexte
            </ContextMenuItem>
            <ContextMenuItem
              onSelect={(e) => {
                e.preventDefault();
                onArchive();
              }}
            >
              <span className="grid h-5 w-5 flex-none place-items-center text-muted" aria-hidden>
                {isArchived ? (
                  <ArchiveRestore className="h-3.5 w-3.5" />
                ) : (
                  <Archive className="h-3.5 w-3.5" />
                )}
              </span>
              {isArchived ? "Désarchiver le contexte" : "Archiver le contexte"}
            </ContextMenuItem>
          </>
        )}
      </ContextMenuContent>
    </ContextMenu>
  );
}
