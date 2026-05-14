"use client";

import { AlertTriangle, CheckCircle2, Info, X } from "lucide-react";
import { useToasts } from "@/lib/stores/toasts";
import { cn } from "@/lib/utils";

export function Toaster() {
  const toasts = useToasts((s) => s.toasts);
  const dismiss = useToasts((s) => s.dismiss);

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      aria-atomic="false"
      className="pointer-events-none fixed bottom-4 right-4 z-[100] flex w-[min(380px,90vw)] flex-col gap-2"
    >
      {toasts.map((t) => (
        <div
          key={t.id}
          role="status"
          className={cn(
            "polymath-toast pointer-events-auto flex items-start gap-3 rounded-xl bg-ink p-3 text-white shadow-soft",
            t.kind === "error" && "ring-1 ring-rose-300/30"
          )}
        >
          <span
            className={cn(
              "mt-0.5 grid h-6 w-6 flex-none place-items-center rounded-full text-white/95",
              t.kind === "success" && "bg-emerald-500/25 text-emerald-200",
              t.kind === "error" && "bg-rose-500/25 text-rose-200",
              t.kind === "info" && "bg-white/10 text-white/90"
            )}
            aria-hidden
          >
            {t.kind === "success" && <CheckCircle2 className="h-3.5 w-3.5" />}
            {t.kind === "error" && <AlertTriangle className="h-3.5 w-3.5" />}
            {t.kind === "info" && <Info className="h-3.5 w-3.5" />}
          </span>

          <div className="min-w-0 flex-1">
            <p className="text-[13px] font-semibold">{t.title}</p>
            {t.description && (
              <p className="mt-0.5 text-[12px] leading-snug text-white/70">
                {t.description}
              </p>
            )}
            {t.action && (
              <button
                type="button"
                onClick={() => {
                  t.action!.onClick();
                  dismiss(t.id);
                }}
                className="mt-1.5 inline-flex h-7 items-center rounded-md bg-white/10 px-2 text-[11.5px] font-semibold text-white transition hover:bg-white/15"
              >
                {t.action.label}
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => dismiss(t.id)}
            aria-label="Fermer"
            className="grid h-6 w-6 flex-none place-items-center rounded-md text-white/60 transition hover:bg-white/10 hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
}
