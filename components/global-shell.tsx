"use client";

import { Shortcuts } from "@/components/shortcuts";
import { NewTaskDialog } from "@/components/task/new-task-dialog";
import { EditPanel } from "@/components/task/edit-panel";
import { CommandPalette } from "@/components/palette/command-palette";
import { Toaster } from "@/components/toaster";
import { ResourcesDialog } from "@/components/resources/resources-dialog";
import type { PickerContext, PickerGoal } from "@/lib/queries/pickers";
import type { SearchIndex } from "@/lib/queries/search-index";
import type { Resource } from "@/lib/db/schema";

type Props = {
  contexts: PickerContext[];
  goals: PickerGoal[];
  searchIndex: SearchIndex;
  resourcesByContext: Map<string, Resource[]>;
  contextNames: Map<string, string>;
};

export function GlobalShell({
  contexts,
  goals,
  searchIndex,
  resourcesByContext,
  contextNames,
}: Props) {
  return (
    <>
      <Shortcuts />
      <NewTaskDialog contexts={contexts} goals={goals} />
      <EditPanel contexts={contexts} goals={goals} />
      <CommandPalette index={searchIndex} />
      <ResourcesDialog
        resourcesByContext={resourcesByContext}
        contextNames={contextNames}
      />
      <Toaster />
    </>
  );
}
