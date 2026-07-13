import React from "react";
import type { PlanEntitlements } from "@centralee/shared";
import { useBilling } from "../../billing/BillingProvider";
import { upgradeUrl, featureLabel } from "../../billing/entitlementUi";

type LockedFeatureProps = {
  feature: keyof PlanEntitlements;
  children: React.ReactNode;
  /** If true, renders children with lock overlay instead of hiding them */
  overlay?: boolean;
  featureLabelOverride?: string;
};

type LockedButtonProps = {
  feature: keyof PlanEntitlements;
  featureLabelOverride?: string;
  children: React.ReactNode;
  className?: string;
  id?: string;
  resource?: string;
};

/** Wrapper that hides or overlays content when the feature is not available. */
export function LockedFeature({ feature, children, overlay = false, featureLabelOverride }: LockedFeatureProps) {
  const { can, openUpgrade } = useBilling();

  if (can(feature)) return <>{children}</>;

  if (!overlay) {
    return (
      <div
        style={{
          padding: "0.75rem 1rem",
          borderRadius: 8,
          background: "var(--color-surface-2, #f3f4f6)",
          border: "1px dashed var(--color-border, #d1d5db)",
          display: "flex",
          alignItems: "center",
          gap: "0.5rem",
          fontSize: "0.875rem",
          color: "var(--color-muted, #6b7280)",
          cursor: "pointer"
        }}
        onClick={() => openUpgrade({ feature, featureLabel: featureLabelOverride ?? featureLabel(feature) })}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => e.key === "Enter" && openUpgrade({ feature, featureLabel: featureLabelOverride ?? featureLabel(feature) })}
      >
        <span>🔒</span>
        <span>{featureLabelOverride ?? featureLabel(feature)} is available on higher plans.</span>
        <a
          href={upgradeUrl(feature)}
          onClick={(e) => { e.preventDefault(); openUpgrade({ feature, featureLabel: featureLabelOverride ?? featureLabel(feature) }); }}
          style={{ color: "var(--color-accent, #6366f1)", fontWeight: 600, textDecoration: "none" }}
        >
          Upgrade
        </a>
      </div>
    );
  }

  return (
    <div style={{ position: "relative", display: "contents" }}>
      <div style={{ pointerEvents: "none", opacity: 0.4, userSelect: "none" }}>{children}</div>
      <div
        style={{
          position: "absolute", inset: 0,
          display: "flex", alignItems: "center", justifyContent: "center",
          background: "rgba(255,255,255,0.5)", backdropFilter: "blur(2px)",
          borderRadius: 8, cursor: "pointer"
        }}
        onClick={() => openUpgrade({ feature, featureLabel: featureLabelOverride ?? featureLabel(feature) })}
      >
        <span style={{ fontSize: "1.25rem" }}>🔒</span>
      </div>
    </div>
  );
}

/** A button that shows a lock icon and opens the upgrade dialog when feature is gated. */
export function LockedButton({ feature, featureLabelOverride, children, className = "", id, resource }: LockedButtonProps) {
  const { can, openUpgrade } = useBilling();

  if (can(feature)) return null; // caller renders the real button when unlocked

  return (
    <button
      id={id}
      className={className}
      onClick={() => openUpgrade({ feature, featureLabel: featureLabelOverride ?? featureLabel(feature), resource })}
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: "0.375rem",
        padding: "0.5rem 1rem",
        borderRadius: 8,
        border: "1px solid var(--color-border, #d1d5db)",
        background: "var(--color-surface, #fff)",
        color: "var(--color-muted, #6b7280)",
        fontSize: "0.875rem",
        cursor: "pointer",
        fontWeight: 500
      }}
      type="button"
    >
      <span>🔒</span>
      {children}
    </button>
  );
}
