"use client";

import { Check } from "lucide-react";
import { CONTEXT_PALETTE } from "@/lib/palette";
import { cn, readableOn } from "@/lib/utils";

type Props = {
  value: string;
  onChange: (hex: string) => void;
  size?: "sm" | "md";
};

export function ColorSwatches({ value, onChange, size = "md" }: Props) {
  const dim = size === "sm" ? "h-6 w-6" : "h-7 w-7";

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {CONTEXT_PALETTE.map((c) => {
        const selected = c.hex.toLowerCase() === value.toLowerCase();
        return (
          <button
            key={c.hex}
            type="button"
            aria-label={c.name}
            title={c.name}
            onClick={() => onChange(c.hex)}
            style={{ background: c.hex, color: readableOn(c.hex) }}
            className={cn(
              "grid place-items-center rounded-full transition focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-surface",
              dim,
              selected ? "shadow-soft ring-2 ring-ink/80" : "ring-1 ring-ink/10 hover:ring-ink/30"
            )}
          >
            {selected && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
          </button>
        );
      })}
    </div>
  );
}
