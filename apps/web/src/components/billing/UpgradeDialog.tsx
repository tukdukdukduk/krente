import React, { useEffect, useRef } from "react";
import { useBilling } from "../../billing/BillingProvider";
import { planLabel, upgradeUrl, featureLabel as getFeatureLabel } from "../../billing/entitlementUi";
import { PlanBadge } from "./PlanBadge";
import { UsageMeter } from "./UsageMeter";
import type { PlanEntitlements } from "@centralee/shared";

function nextMonthStart() {
  const d = new Date();
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1)).toISOString();
}

export function UpgradeDialog() {
  const { upgradeTarget, closeUpgrade, context } = useBilling();
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const el = dialogRef.current;
    if (!el) return;
    if (upgradeTarget) {
      if (!el.open) el.showModal();
    } else {
      if (el.open) el.close();
    }
  }, [upgradeTarget]);

  // Close on backdrop click
  const handleBackdropClick = (e: React.MouseEvent<HTMLDialogElement>) => {
    if (e.target === dialogRef.current) closeUpgrade();
  };

  if (!upgradeTarget) return null;

  const { feature, featureLabel: label, resource, used, limit, resetsAt } = upgradeTarget;
  const displayLabel = label ?? (feature ? getFeatureLabel(feature as keyof PlanEntitlements) : "This feature");
  const currentPlan = context?.plan ?? "free";
  const isQuota = resource !== undefined;

  return (
    <dialog
      ref={dialogRef}
      onClick={handleBackdropClick}
      onKeyDown={(e) => e.key === "Escape" && closeUpgrade()}
      style={{
        border: "none",
        borderRadius: 16,
        padding: 0,
        maxWidth: 440,
        width: "90vw",
        boxShadow: "0 24px 80px rgba(0,0,0,0.18)",
        background: "var(--color-surface, #fff)"
      }}
    >
      <div style={{ padding: "1.5rem" }}>
        {/* Header */}
        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: "1.25rem" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
            <div style={{
              width: 40, height: 40, borderRadius: 10,
              background: "color-mix(in srgb, var(--color-accent, #6366f1) 12%, transparent)",
              display: "flex", alignItems: "center", justifyContent: "center", fontSize: "1.25rem"
            }}>
              {isQuota ? "📊" : "🔒"}
            </div>
            <div>
              <h2 style={{ margin: 0, fontSize: "1rem", fontWeight: 700, color: "var(--color-text, #111)" }}>
                {isQuota ? `${displayLabel} limit reached` : `Upgrade to use ${displayLabel}`}
              </h2>
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginTop: 4 }}>
                <span style={{ fontSize: "0.75rem", color: "var(--color-muted, #6b7280)" }}>Current plan:</span>
                <PlanBadge plan={currentPlan} size="sm" />
              </div>
            </div>
          </div>
          <button
            onClick={closeUpgrade}
            aria-label="Close"
            style={{
              background: "none", border: "none", cursor: "pointer", fontSize: "1.25rem",
              color: "var(--color-muted, #6b7280)", lineHeight: 1, padding: 4
            }}
          >
            ×
          </button>
        </div>

        {/* Quota meter if applicable */}
        {isQuota && used !== undefined && limit !== undefined && (
          <div style={{
            padding: "0.875rem", borderRadius: 10, marginBottom: "1.25rem",
            background: "var(--color-surface-2, #f9fafb)",
            border: "1px solid var(--color-border, #e5e7eb)"
          }}>
            <UsageMeter
              label={displayLabel}
              used={used}
              limit={limit}
              resetsAt={resetsAt ?? nextMonthStart()}
            />
          </div>
        )}

        {/* Message */}
        <p style={{ margin: "0 0 1.25rem", fontSize: "0.875rem", color: "var(--color-text-2, #374151)", lineHeight: 1.6 }}>
          {isQuota
            ? `This workspace has used all ${limit?.toLocaleString()} ${displayLabel.toLowerCase()} allowed on the ${planLabel(currentPlan)} plan. Upgrade to get more.`
            : `${displayLabel} is available on higher plans. Upgrade your plan to unlock this feature.`
          }
        </p>

        {/* Actions */}
        <div style={{ display: "flex", flexDirection: "column", gap: "0.625rem" }}>
          <a
            href={upgradeUrl(feature, resource)}
            onClick={closeUpgrade}
            style={{
              display: "block", textAlign: "center",
              padding: "0.625rem 1rem",
              borderRadius: 8,
              background: "var(--color-accent, #6366f1)",
              color: "#fff",
              fontWeight: 600,
              fontSize: "0.875rem",
              textDecoration: "none"
            }}
          >
            View upgrade options →
          </a>
          <button
            onClick={closeUpgrade}
            style={{
              padding: "0.5rem", borderRadius: 8, border: "none",
              background: "none", cursor: "pointer",
              fontSize: "0.875rem", color: "var(--color-muted, #6b7280)"
            }}
          >
            Not now
          </button>
        </div>
      </div>
    </dialog>
  );
}
