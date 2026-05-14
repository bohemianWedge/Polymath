"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Search, X } from "lucide-react";
import type {
  PickerContext,
  PickerGoal,
} from "@/lib/queries/pickers";
import { cn } from "@/lib/utils";

type Props = {
  contexts: PickerContext[];
  goals: PickerGoal[];
};

const PERIODS = [
  { id: "all", label: "Tout" },
  { id: "7d", label: "7 derniers jours" },
  { id: "30d", label: "30 derniers jours" },
  { id: "custom", label: "Plage…" },
] as const;

type PeriodId = (typeof PERIODS)[number]["id"];

export function HistoryFilters({ contexts, goals }: Props) {
  const router = useRouter();
  const sp = useSearchParams();
  const [, startTransition] = useTransition();

  const initialQ = sp.get("q") ?? "";
  const initialCtx = (sp.get("ctx") ?? "").split(",").filter(Boolean);
  const initialGoal = sp.get("goal") ?? "";
  const initialPeriod = (sp.get("period") ?? "all") as PeriodId;
  const initialFrom = sp.get("from") ?? "";
  const initialTo = sp.get("to") ?? "";

  const [q, setQ] = useState(initialQ);
  const [ctxSet, setCtxSet] = useState<Set<string>>(new Set(initialCtx));
  const [goalId, setGoalId] = useState(initialGoal);
  const [period, setPeriod] = useState<PeriodId>(initialPeriod);
  const [from, setFrom] = useState(initialFrom);
  const [to, setTo] = useState(initialTo);

  const goalsForCtx = useMemo(() => {
    if (ctxSet.size === 0) return goals;
    return goals.filter((g) => ctxSet.has(g.contextId));
  }, [goals, ctxSet]);

  // If the selected goal no longer matches the context filter, clear it.
  useEffect(() => {
    if (goalId && !goalsForCtx.find((g) => g.id === goalId)) {
      setGoalId("");
    }
  }, [goalsForCtx, goalId]);

  // Debounced URL push when filters change.
  useEffect(() => {
    const handle = setTimeout(() => {
      const params = new URLSearchParams();
      if (q.trim()) params.set("q", q.trim());
      if (ctxSet.size > 0) params.set("ctx", Array.from(ctxSet).join(","));
      if (goalId) params.set("goal", goalId);
      if (period !== "all") params.set("period", period);
      if (period === "custom") {
        if (from) params.set("from", from);
        if (to) params.set("to", to);
      }
      const qs = params.toString();
      startTransition(() => {
        router.replace(qs ? `/history?${qs}` : "/history", { scroll: false });
      });
    }, 220);
    return () => clearTimeout(handle);
  }, [q, ctxSet, goalId, period, from, to, router]);

  function toggleCtx(id: string) {
    setCtxSet((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function clearAll() {
    setQ("");
    setCtxSet(new Set());
    setGoalId("");
    setPeriod("all");
    setFrom("");
    setTo("");
  }

  const hasFilters =
    q.trim().length > 0 ||
    ctxSet.size > 0 ||
    goalId !== "" ||
    period !== "all";

  return (
    <div className="space-y-3">
      {/* Search bar */}
      <div className="flex items-center gap-2 rounded-xl bg-surface px-3 py-2 ring-1 ring-line">
        <Search className="h-4 w-4 text-muted" />
        <input
          type="search"
          placeholder="Rechercher dans tes tâches terminées…"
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

      {/* Period pills + clear */}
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

      {/* Context chips */}
      <div className="flex flex-wrap gap-1.5">
        {contexts.map((c) => {
          const active = ctxSet.has(c.id);
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => toggleCtx(c.id)}
              aria-pressed={active}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[12px] font-medium transition",
                active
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

      {/* Goal select — only show when at least one ctx selected */}
      {ctxSet.size > 0 && goalsForCtx.length > 0 && (
        <div className="flex items-center gap-2">
          <label className="text-[12px] font-medium text-muted">
            Objectif :
          </label>
          <select
            value={goalId}
            onChange={(e) => setGoalId(e.target.value)}
            className="rounded-md bg-surface px-2 py-1 text-[12.5px] font-medium text-ink ring-1 ring-line focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            <option value="">Tous</option>
            {goalsForCtx.map((g) => (
              <option key={g.id} value={g.id}>
                {g.title}
              </option>
            ))}
          </select>
        </div>
      )}
    </div>
  );
}
