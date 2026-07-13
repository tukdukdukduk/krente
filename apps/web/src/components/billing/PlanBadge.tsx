import React from "react";
import type { PlanId } from "@centralee/shared";
import { PLAN_LABELS, PLAN_COLORS } from "../../billing/entitlementUi";

type PlanBadgeProps = {
  plan: PlanId;
  size?: "sm" | "md";
  className?: string;
};

export function PlanBadge({ plan, size = "md", className = "" }: PlanBadgeProps) {
  const label = PLAN_LABELS[plan] ?? plan;
  const color = PLAN_COLORS[plan];

  const sizeClass = size === "sm"
    ? "px-1.5 py-0.5 text-xs"
    : "px-2 py-1 text-xs font-semibold";

  return (
    <span
      className={`inline-flex items-center rounded-full ${sizeClass} ${className}`}
      style={{
        background: `color-mix(in srgb, ${color} 15%, transparent)`,
        color,
        border: `1px solid color-mix(in srgb, ${color} 30%, transparent)`
      }}
    >
      {label}
    </span>
  );
}
