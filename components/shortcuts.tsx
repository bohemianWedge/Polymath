"use client";

import { useEffect } from "react";
import { useUi } from "@/lib/stores/ui";

function isTypingTarget(el: EventTarget | null): boolean {
  if (!(el instanceof HTMLElement)) return false;
  const tag = el.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return true;
  if (el.isContentEditable) return true;
  return false;
}

export function Shortcuts() {
  const openNewTask = useUi((s) => s.openNewTask);
  const togglePalette = useUi((s) => s.togglePalette);
  const newTaskOpen = useUi((s) => s.newTaskOpen);
  const paletteOpen = useUi((s) => s.paletteOpen);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      // ⌘K / Ctrl+K — palette toggle (works even inside inputs)
      if ((e.metaKey || e.ctrlKey) && (e.key === "k" || e.key === "K")) {
        e.preventDefault();
        togglePalette();
        return;
      }

      // single-key shortcuts require no modifier + not typing
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (isTypingTarget(e.target)) return;
      if (newTaskOpen || paletteOpen) return;

      if (e.key === "n" || e.key === "N") {
        e.preventDefault();
        openNewTask();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [openNewTask, togglePalette, newTaskOpen, paletteOpen]);

  return null;
}
