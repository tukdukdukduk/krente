import React from "react";

type UsageMeterProps = {
  label: string;
  used: number;
  limit: number | null;
  resetsAt?: string | null;
  className?: string;
  compact?: boolean;
};

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export function UsageMeter({ label, used, limit, resetsAt, className = "", compact = false }: UsageMeterProps) {
  const isUnlimited = limit === null;
  const pct = isUnlimited ? 0 : Math.min(100, (used / Math.max(limit!, 1)) * 100);
  const atLimit = !isUnlimited && used >= limit!;
  const nearLimit = !isUnlimited && pct >= 80;

  const barColor = atLimit
    ? "var(--color-danger, #ef4444)"
    : nearLimit
      ? "var(--color-warning, #f59e0b)"
      : "var(--color-accent, #6366f1)";

  if (compact) {
    return (
      <span className={`inline-flex items-center gap-1.5 text-xs ${className}`} title={label}>
        <span style={{ color: atLimit ? "var(--color-danger, #ef4444)" : "inherit" }}>
          {isUnlimited ? "∞" : `${used}/${limit}`}
        </span>
        <span style={{ color: "var(--color-muted, #6b7280)" }}>{label}</span>
      </span>
    );
  }

  return (
    <div className={`space-y-1 ${className}`}>
      <div className="flex items-center justify-between text-xs">
        <span style={{ color: "var(--color-muted, #6b7280)" }}>{label}</span>
        <span style={{ color: atLimit ? "var(--color-danger, #ef4444)" : "inherit", fontVariantNumeric: "tabular-nums" }}>
          {isUnlimited ? "Unlimited" : `${used.toLocaleString()} / ${limit!.toLocaleString()}`}
        </span>
      </div>
      {!isUnlimited && (
        <div style={{ height: 4, borderRadius: 2, background: "var(--color-border, #e5e7eb)", overflow: "hidden" }}>
          <div
            style={{
              height: "100%",
              width: `${pct}%`,
              background: barColor,
              borderRadius: 2,
              transition: "width 0.3s ease"
            }}
          />
        </div>
      )}
      {resetsAt && !isUnlimited && (
        <p style={{ color: "var(--color-muted, #6b7280)", fontSize: "0.7rem", margin: 0 }}>
          Resets {formatDate(resetsAt)}
        </p>
      )}
    </div>
  );
}
