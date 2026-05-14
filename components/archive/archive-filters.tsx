"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Search, X } from "lucide-react";
import type { PickerContext } from "@/lib/queries/pickers";
import { cn } from "@/lib/utils";

type Props = {
  contexts: PickerContext[];
};

const PERIODS = [
  { id: "all", label: "Tout" },
  { id: "30d", label: "30 derniers jours" },
  { id: "year", label: "Cette année" },
  { id: "custom", label: "Plage…" },
] as const;

type PeriodId = (typeof PERIODS)[number]["id"];

const STATUSES = [
  { id: "achieved", label: "Atteints", className: "data-[on=true]:border-emerald-300 data-[on=true]:bg-emerald-50 data-[on=true]:text-emerald-800" },
  { id: "failed", label: "Échoués", className: "data-[on=true]:border-rose-300 data-[on=true]:bg-rose-50 data-[on=true]:text-rose-800" },
  { id: "abandoned", label: "Abandonnés", className: "data-[on=true]:border-line data-[on=true]:bg-surface2 data-[on=true]:text-ink" },
] as const;

type StatusId = (typeof STATUSES)[number]["id"];

export function ArchiveFilters({ contexts }: Props) {
  const router = useRouter();
  const sp = useSearchParams();
  const [, startTransition] = useTransition();

  const [q, setQ] = useState(sp.get("q") ?? "");
  const [ctxSet, setCtxSet] = useState<Set<string>>(
    new Set((sp.get("ctx") ?? "").split(",").filter(Boolean))
  );
  const [statusSet, setStatusSet] = useState<Set<StatusId>>(() => {
    const raw = (sp.get("status") ?? "").split(",").filter(Boolean) as StatusId[];
    return new Set(raw);
  });
  const [period, setPeriod] = useState<PeriodId>(
    (sp.get("period") ?? "all") as PeriodId
  );
  const [from, setFrom] = useState(sp.get("from") ?? "");
  const [to, setTo] = useState(sp.get("to") ?? "");

  useEffect(() => {
    const handle = setTimeout(() => {
      const params = new URLSearchParams();
      if (q.trim()) params.set("q", q.trim());
      if (ctxSet.size > 0) params.set("ctx", Array.from(ctxSet).join(","));
      if (statusSet.size > 0)
        params.set("status", Array.from(statusSet).join(","));
      if (period !== "all") params.set("period", period);
      if (period === "custom") {
        if (from) params.set("from", from);
        if (to) params.set("to", to);
      }
      const qs = params.toString();
      startTransition(() => {
        router.replace(qs ? `/archive?${qs}` : "/archive", { scroll: false });
      });
    }, 220);
    return () => clearTimeout(handle);
  }, [q, ctxSet, statusSet, period, from, to, router]);

  function toggleSet<T>(setter: (s: Set<T>) => void, current: Set<T>, id: T) {
    const next = new Set(current);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setter(next);
  }

  function clearAll() {
    setQ("");
    setCtxSet(new Set());
    setStatusSet(new Set());
    setPeriod("all");
    setFrom("");
    setTo("");
  }

  const hasFilters =
    q.trim().length > 0 ||
    ctxSet.size > 0 ||
    statusSet.size > 0 ||
    period !== "all";

  return (
    <div className="space-y-3">
      {/* Search bar */}
      <div className="flex items-center gap-2 rounded-xl bg-surface px-3 py-2 ring-1 ring-line">
        <Search className="h-4 w-4 text-muted" />
        <input
          type="search"
          placeholder="Rechercher dans tes objectifs archivés…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          className="flex-1 bg-transparent text-[14px] text-ink outline-none placeholder:text-muted"
        />
        {q && (
          <button
            type="button"
            onClick={() => setQ("")}
            aria-label="Effacer"
            className="grid h-6 w-6 place-items-center rounded-md text-muted transition hover:bg-surface2 hover:text-ink"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {/* Period pills + status chips + clear */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="inline-flex items-center gap-0.5 rounded-lg bg-surface2 p-0.5 text-[12px] font-medium ring-1 ring-line2">
          {PERIODS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setPeriod(p.id)}
              className={cn(
                "rounded-md px-2.5 py-1 transition",
                period === p.id
                  ? "bg-surface text-ink shadow-soft"
                  : "text-muted hover:text-ink"
              )}
            >
              {p.label}
            </button>
          ))}
        </div>

        {period === "custom" && (
          <>
            <div className="inline-flex items-center gap-1 rounded-md bg-surface2 px-2 py-1 text-[12px] font-medium ring-1 ring-line2">
              <span className="text-muted">Du</span>
              <input
                type="date"
                value={from}
                onChange={(e) => setFrom(e.target.value)}
                className="bg-transparent text-ink outline-none"
              />
            </div>
            <div className="inline-flex items-center gap-1 rounded-md bg-surface2 px-2 py-1 text-[12px] font-medium ring-1 ring-line2">
              <span className="text-muted">au</span>
              <input
                type="date"
                value={to}
                onChange={(e) => setTo(e.target.value)}
                className="bg-transparent text-ink outline-none"
              />
            </div>
          </>
        )}

        <div className="flex-1" />

        {hasFilters && (
          <button
            type="button"
            onClick={clearAll}
            className="rounded-md px-2 py-1 text-[12px] font-medium text-muted transition hover:bg-surface2 hover:text-ink"
          >
            Effacer les filtres
          </button>
        )}
      </div>

      {/* Status chips */}
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="mr-1 text-[11.5px] font-medium uppercase tracking-wider text-muted">
          Statut
        </span>
        {STATUSES.map((s) => {
          const on = statusSet.has(s.id);
          return (
            <button
              key={s.id}
              type="button"
              data-on={on}
              onClick={() =>
                toggleSet<StatusId>(setStatusSet, statusSet, s.id)
              }
              className={cn(
                "rounded-full border border-line bg-surface px-2.5 py-1 text-[12px] font-medium text-ink transition hover:border-ink/30",
                s.className
              )}
            >
              {s.label}
            </button>
          );
        })}
      </div>

      {/* Context chips */}
      <div className="flex flex-wrap gap-1.5">
        {contexts.map((c) => {
          const on = ctxSet.has(c.id);
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => toggleSet(setCtxSet, ctxSet, c.id)}
              aria-pressed={on}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[12px] font-medium transition",
                on
                  ? "border-ink bg-ink text-white"
                  : "border-line bg-surface text-ink hover:border-ink/30"
              )}
            >
              <span
                className="h-1.5 w-1.5 rounded-full"
                style={{ background: c.color }}
              />
              {c.name}
            </button>
          );
        })}
      </div>
    </div>
  );
}
