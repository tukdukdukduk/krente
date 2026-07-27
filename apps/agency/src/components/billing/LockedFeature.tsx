import React from "react";
import type { PlanEntitlements } from "@centralee/shared";
import { ArrowRight, LockKeyhole } from "lucide-react";
import { useBilling } from "../../billing/BillingProvider";
import { featureLabel } from "../../billing/entitlementUi";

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
      <button
        className="group flex min-h-14 w-full items-center gap-3 rounded-xl border border-[#315248] bg-[#0b3429] px-4 text-left text-sm text-[#e2eee8] transition-colors hover:bg-[#15513f] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d8f06f]"
        onClick={() => openUpgrade({ feature, featureLabel: featureLabelOverride ?? featureLabel(feature) })}
        type="button"
      >
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-white/10 text-[#d8f06f]"><LockKeyhole className="h-4 w-4" /></span>
        <span className="min-w-0 flex-1"><strong className="block text-white">Unlock {featureLabelOverride ?? featureLabel(feature)}</strong><small className="mt-0.5 block text-xs text-[#a8d9bf]">Checkout a plan to activate this feature.</small></span>
        <span className="inline-flex shrink-0 items-center gap-1 font-semibold text-[#d8f06f]">View plans<ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" /></span>
      </button>
    );
  }

  return (
    <div className="relative">
      <div className="pointer-events-none select-none opacity-35">{children}</div>
      <button
        className="absolute inset-0 grid place-items-center rounded-xl bg-background/70 backdrop-blur-[2px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        onClick={() => openUpgrade({ feature, featureLabel: featureLabelOverride ?? featureLabel(feature) })}
        type="button"
      >
        <span className="inline-flex items-center gap-2 rounded-lg bg-[#0b3429] px-4 py-2.5 text-sm font-semibold text-white"><LockKeyhole className="h-4 w-4 text-[#d8f06f]" />Unlock feature</span>
      </button>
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
      type="button"
    >
      <LockKeyhole className="h-4 w-4" />
      {children}
    </button>
  );
}
