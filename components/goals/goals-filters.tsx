"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Search, X } from "lucide-react";
import type { PickerContext } from "@/lib/queries/pickers";
import { cn } from "@/lib/utils";

type Props = { contexts: PickerContext[] };

const TYPES = [
  { id: "all", label: "Tous" },
  { id: "binary", label: "Binaire" },
  { id: "quantitative", label: "Quantitatif" },
] as const;

const DEADLINE = [
  { id: "all", label: "Toutes" },
  { id: "yes", label: "Avec échéance" },
  { id: "no", label: "Sans échéance" },
] as const;

type TypeId = (typeof TYPES)[number]["id"];
type DeadlineId = (typeof DEADLINE)[number]["id"];

export function GoalsFilters({ contexts }: Props) {
  const router = useRouter();
  const sp = useSearchParams();
  const [, startTransition] = useTransition();

  const [q, setQ] = useState(sp.get("q") ?? "");
  const [ctxSet, setCtxSet] = useState<Set<string>>(
    new Set((sp.get("ctx") ?? "").split(",").filter(Boolean))
  );
  const [type, setType] = useState<TypeId>((sp.get("type") as TypeId) ?? "all");
  const [deadline, setDeadline] = useState<DeadlineId>(
    (sp.get("deadline") as DeadlineId) ?? "all"
  );

  useEffect(() => {
    const handle = setTimeout(() => {
      const params = new URLSearchParams();
      if (q.trim()) params.set("q", q.trim());
      if (ctxSet.size > 0) params.set("ctx", Array.from(ctxSet).join(","));
      if (type !== "all") params.set("type", type);
      if (deadline !== "all") params.set("deadline", deadline);
      const qs = params.toString();
      startTransition(() => {
        router.replace(qs ? `/goals?${qs}` : "/goals", { scroll: false });
      });
    }, 220);
    return () => clearTimeout(handle);
  }, [q, ctxSet, type, deadline, router]);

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
    setType("all");
    setDeadline("all");
  }

  const hasFilters =
    q.trim().length > 0 ||
    ctxSet.size > 0 ||
    type !== "all" ||
    deadline !== "all";

  return (
    <div className="space-y-3">
      {/* Search */}
      <div className="flex items-center gap-2 rounded-xl bg-surface px-3 py-2 ring-1 ring-line">
        <Search className="h-4 w-4 text-muted" />
        <input
          type="search"
          placeholder="Rechercher un objectif…"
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

      {/* Pills row */}
      <div className="flex flex-wrap items-center gap-3">
        <PillGroup
          label="Type"
          value={type}
          options={TYPES as unknown as { id: string; label: string }[]}
          onChange={(v) => setType(v as TypeId)}
        />
        <PillGroup
          label="Échéance"
          value={deadline}
          options={DEADLINE as unknown as { id: string; label: string }[]}
          onChange={(v) => setDeadline(v as DeadlineId)}
        />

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
          const on = ctxSet.has(c.id);
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => toggleCtx(c.id)}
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

function PillGroup({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: { id: string; label: string }[];
  onChange: (v: string) => void;
}) {
  return (
    <div className="inline-flex items-center gap-1.5">
      <span className="text-[11.5px] font-medium uppercase tracking-wider text-muted">
        {label}
      </span>
      <div className="inline-flex items-center gap-0.5 rounded-lg bg-surface2 p-0.5 text-[12px] font-medium ring-1 ring-line2">
        {options.map((o) => (
          <button
            key={o.id}
            type="button"
            onClick={() => onChange(o.id)}
            className={cn(
              "rounded-md px-2.5 py-1 transition",
              value === o.id
                ? "bg-surface text-ink shadow-soft"
                : "text-muted hover:text-ink"
            )}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}
