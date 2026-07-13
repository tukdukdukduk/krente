import { useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { useBilling } from "../billing/BillingProvider";
import { FEATURE_LABELS, featureLabel } from "../billing/entitlementUi";
import type { PlanEntitlements } from "@centralee/shared";

/** The pricing route intentionally uses the same conversion surface as every locked feature. */
export function PricingPage() {
  const [searchParams] = useSearchParams();
  const { openUpgrade } = useBilling();
  const requestedFeature = searchParams.get("feature");
  const label = requestedFeature && requestedFeature in FEATURE_LABELS
    ? featureLabel(requestedFeature as keyof PlanEntitlements)
    : "Centralee plans";

  useEffect(() => {
    openUpgrade({ ...(requestedFeature && requestedFeature in FEATURE_LABELS ? { feature: requestedFeature as keyof PlanEntitlements } : {}), featureLabel: label });
  }, [label, openUpgrade, requestedFeature]);

  return <main className="grid min-h-screen place-items-center bg-background"><span className="text-sm text-muted-foreground">Opening checkout options…</span></main>;
}
