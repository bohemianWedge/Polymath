"use client";

import { create } from "zustand";

export type ToastKind = "success" | "error" | "info";

export type Toast = {
  id: string;
  kind: ToastKind;
  title: string;
  description?: string;
  action?: { label: string; onClick: () => void };
  ttl: number;
};

type ToastInput = Omit<Toast, "id" | "ttl"> & { ttl?: number };

type ToastsStore = {
  toasts: Toast[];
  push: (t: ToastInput) => string;
  dismiss: (id: string) => void;
  clear: () => void;
};

let counter = 0;

export const useToasts = create<ToastsStore>((set, get) => ({
  toasts: [],
  push: (t) => {
    const id = `t${Date.now()}-${++counter}`;
    const ttl = t.ttl ?? (t.kind === "error" ? 6000 : 4000);
    set((s) => ({ toasts: [...s.toasts, { ...t, id, ttl }].slice(-4) }));
    setTimeout(() => get().dismiss(id), ttl);
    return id;
  },
  dismiss: (id) =>
    set((s) => ({ toasts: s.toasts.filter((x) => x.id !== id) })),
  clear: () => set({ toasts: [] }),
}));
