"use client";

import { create } from "zustand";

export type EditingTask = {
  id: string;
  title: string;
  notes: string | null;
  contextId: string;
  goalId: string | null;
  dueDate: Date | null;
  createdAt: Date;
};

type UiState = {
  // Quick capture
  newTaskOpen: boolean;
  newTaskDefaultContextId: string | null;
  openNewTask: (contextId?: string | null) => void;
  closeNewTask: () => void;

  // Edit panel
  editingTask: EditingTask | null;
  openEdit: (task: EditingTask) => void;
  closeEdit: () => void;

  // Command palette
  paletteOpen: boolean;
  openPalette: () => void;
  closePalette: () => void;
  togglePalette: () => void;

  // Resources manager
  resourcesContextId: string | null;
  openResources: (contextId: string) => void;
  closeResources: () => void;
};

export const useUi = create<UiState>((set, get) => ({
  newTaskOpen: false,
  newTaskDefaultContextId: null,
  openNewTask: (contextId = null) =>
    set({ newTaskOpen: true, newTaskDefaultContextId: contextId }),
  closeNewTask: () =>
    set({ newTaskOpen: false, newTaskDefaultContextId: null }),

  editingTask: null,
  openEdit: (task) => set({ editingTask: task }),
  closeEdit: () => set({ editingTask: null }),

  paletteOpen: false,
  openPalette: () => set({ paletteOpen: true }),
  closePalette: () => set({ paletteOpen: false }),
  togglePalette: () => set({ paletteOpen: !get().paletteOpen }),

  resourcesContextId: null,
  openResources: (contextId) => set({ resourcesContextId: contextId }),
  closeResources: () => set({ resourcesContextId: null }),
}));
