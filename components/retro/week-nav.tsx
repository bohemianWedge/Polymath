import Link from "next/link";
import { ChevronLeft, ChevronRight, CalendarClock } from "lucide-react";
import {
  formatWeekLabel,
  formatWeekRangeShort,
  prevWeekId,
  nextWeekId,
  isCurrentWeek,
  currentWeekId,
} from "@/lib/iso-week";

export function WeekNav({ weekId }: { weekId: string }) {
  const prev = prevWeekId(weekId);
  const next = nextWeekId(weekId);
  const isCurrent = isCurrentWeek(weekId);

  return (
    <div className="flex items-center justify-between gap-3">
      <div>
        <p className="text-[12px] font-medium uppercase tracking-[0.12em] text-muted">
          Rétro {isCurrent && "· cette semaine"}
        </p>
        <h1 className="mt-1 text-[26px] font-bold leading-tight tracking-tight">
          {formatWeekLabel(weekId)}
        </h1>
        <p className="mt-1 text-[13px] text-muted">
          {formatWeekRangeShort(weekId)}
        </p>
      </div>

      <div className="flex items-center gap-1">
        <Link
          href={`/retro/${prev}`}
          aria-label="Semaine précédente"
          className="grid h-9 w-9 place-items-center rounded-lg border border-line bg-surface text-ink shadow-soft transition hover:border-ink/30"
        >
          <ChevronLeft className="h-4 w-4" />
        </Link>
        {!isCurrent && (
          <Link
            href={`/retro/${currentWeekId()}`}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line bg-surface px-3 text-[13px] font-medium text-ink shadow-soft transition hover:border-ink/30"
          >
            <CalendarClock className="h-4 w-4" />
            Cette semaine
          </Link>
        )}
        <Link
          href={`/retro/${next}`}
          aria-label="Semaine suivante"
          className="grid h-9 w-9 place-items-center rounded-lg border border-line bg-surface text-ink shadow-soft transition hover:border-ink/30"
        >
          <ChevronRight className="h-4 w-4" />
        </Link>
      </div>
    </div>
  );
}
