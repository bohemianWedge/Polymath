"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { Check, Loader2, NotebookPen } from "lucide-react";
import { saveRetroNotes } from "@/lib/actions/retro";

type Props = {
  weekId: string;
  initialBody: string;
};

type Status = "idle" | "saving" | "saved";

export function NotesEditor({ weekId, initialBody }: Props) {
  const [body, setBody] = useState(initialBody);
  const [status, setStatus] = useState<Status>("idle");
  const [, startTransition] = useTransition();
  const lastSaved = useRef(initialBody);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Reset when week changes (different initialBody)
  useEffect(() => {
    setBody(initialBody);
    lastSaved.current = initialBody;
    setStatus("idle");
  }, [initialBody, weekId]);

  // Debounced autosave
  useEffect(() => {
    if (body === lastSaved.current) return;
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      setStatus("saving");
      startTransition(async () => {
        await saveRetroNotes({ weekId, body });
        lastSaved.current = body;
        setStatus("saved");
        setTimeout(() => {
          // only reset to idle if nothing newer is pending
          if (lastSaved.current === body) setStatus("idle");
        }, 1500);
      });
    }, 800);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [body, weekId]);

  return (
    <section>
      <div className="mb-2 flex items-center justify-between">
        <h2 className="flex items-center gap-1.5 text-[12.5px] font-semibold uppercase tracking-wider text-muted">
          <NotebookPen className="h-3.5 w-3.5" />
          Notes de la semaine
        </h2>
        <SaveIndicator status={status} />
      </div>
      <textarea
        value={body}
        onChange={(e) => setBody(e.target.value)}
        placeholder="Ce qui a marché, ce qui n'a pas marché, ce que tu veux changer la semaine prochaine. Markdown supporté."
        rows={10}
        className="w-full resize-y rounded-xl bg-surface p-4 text-[14px] leading-relaxed text-ink outline-none ring-1 ring-line2 transition placeholder:text-muted focus:ring-2 focus:ring-accent"
      />
    </section>
  );
}

function SaveIndicator({ status }: { status: Status }) {
  if (status === "saving") {
    return (
      <span className="inline-flex items-center gap-1 text-[11.5px] text-muted">
        <Loader2 className="h-3 w-3 animate-spin" />
        Enregistrement…
      </span>
    );
  }
  if (status === "saved") {
    return (
      <span className="inline-flex items-center gap-1 text-[11.5px] text-emerald-700">
        <Check className="h-3 w-3" />
        Enregistré
      </span>
    );
  }
  return null;
}
