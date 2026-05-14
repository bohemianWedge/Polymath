import { cn } from "@/lib/utils";

type Props = {
  label: string;
  value: number | string;
  sub?: React.ReactNode;
  tone?: "neutral" | "good" | "warn";
  icon?: React.ReactNode;
};

export function StatCard({ label, value, sub, tone = "neutral", icon }: Props) {
  return (
    <div className="rounded-2xl bg-surface p-4 ring-1 ring-line2">
      <div className="flex items-start justify-between gap-3">
        <p className="text-[11.5px] font-semibold uppercase tracking-wider text-muted">
          {label}
        </p>
        {icon && (
          <span
            className={cn(
              "grid h-7 w-7 place-items-center rounded-lg",
              tone === "good" && "bg-emerald-50 text-emerald-700",
              tone === "warn" && "bg-amber-50 text-amber-800",
              tone === "neutral" && "bg-surface2 text-muted"
            )}
            aria-hidden
          >
            {icon}
          </span>
        )}
      </div>
      <p className="mt-2 text-[28px] font-bold leading-none tabular-nums tracking-tight text-ink">
        {value}
      </p>
      {sub && <p className="mt-1.5 text-[12px] text-muted">{sub}</p>}
    </div>
  );
}

export function DeltaPill({ delta }: { delta: number }) {
  if (delta === 0) {
    return (
      <span className="rounded-md bg-surface2 px-1.5 py-0.5 text-[10.5px] font-semibold tabular-nums text-muted ring-1 ring-line2">
        =
      </span>
    );
  }
  const positive = delta > 0;
  return (
    <span
      className={cn(
        "rounded-md px-1.5 py-0.5 text-[10.5px] font-semibold tabular-nums ring-1",
        positive
          ? "bg-emerald-50 text-emerald-700 ring-emerald-200/70"
          : "bg-rose-50 text-rose-700 ring-rose-200/70"
      )}
    >
      {positive ? "+" : ""}
      {delta}
    </span>
  );
}
