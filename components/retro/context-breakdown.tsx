import Link from "next/link";
import type { ContextLine } from "@/lib/queries/retro";
import { DeltaPill } from "./stat-card";

type Props = { lines: ContextLine[] };

export function ContextBreakdown({ lines }: Props) {
  if (lines.length === 0) {
    return (
      <p className="rounded-xl bg-surface2/50 px-4 py-3 text-[12.5px] text-muted">
        Aucune tâche faite cette semaine ni la précédente.
      </p>
    );
  }

  const max = Math.max(
    1,
    ...lines.map((l) => Math.max(l.count, l.prev))
  );

  return (
    <div className="space-y-2">
      {lines.map((l) => {
        const pctNow = (l.count / max) * 100;
        const pctPrev = (l.prev / max) * 100;
        const delta = l.count - l.prev;
        return (
          <Link
            key={l.contextId}
            href={`/context/${l.contextId}`}
            className="group flex items-center gap-3 rounded-xl bg-surface p-3 ring-1 ring-line2 transition hover:ring-line"
          >
            <span
              aria-hidden
              className="h-2 w-2 flex-none rounded-full"
              style={{ background: l.contextColor }}
            />
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline justify-between gap-2">
                <p className="truncate text-[13px] font-semibold text-ink">
                  {l.contextName}
                </p>
                <span className="flex items-center gap-1.5 text-[12px] tabular-nums">
                  <span className="font-semibold text-ink">{l.count}</span>
                  <span className="text-muted">/ {l.prev} sem. dern.</span>
                  <DeltaPill delta={delta} />
                </span>
              </div>
              <div className="relative mt-2 h-1.5">
                {/* previous-week bar (faint) */}
                <span
                  className="absolute left-0 top-0 h-1.5 rounded-full bg-line2"
                  style={{ width: `${pctPrev}%` }}
                />
                {/* this-week bar (colored) */}
                <span
                  className="absolute left-0 top-0 h-1.5 rounded-full"
                  style={{
                    width: `${pctNow}%`,
                    background: l.contextColor,
                  }}
                />
              </div>
            </div>
          </Link>
        );
      })}
    </div>
  );
}
