export const ONBOARDING_ORDER: Record<string, number> = {
  "/onboarding/profile": 1,
  "/onboarding/freelancer-type": 2,
  "/onboarding/username": 3,
  "/onboarding/avatar": 4,
  "/dashboard": 5
};

/**
 * Checks if the user should be redirected forward to their required nextRoute.
 * Returns true if the user is attempting to skip ahead to a route they haven't unlocked yet,
 * or if they have completely finished onboarding and should be on the dashboard.
 */
export function shouldRedirectOnboarding(currentRoute: string, nextRoute: string | undefined): boolean {
  if (!nextRoute) return false;
  
  const currentStep = ONBOARDING_ORDER[currentRoute] || 0;
  const targetStep = ONBOARDING_ORDER[nextRoute] || 0;
  
  // If they have completed onboarding (targetStep is dashboard or higher), always bounce them to dashboard.
  if (targetStep >= 5) {
    return true;
  }
  
  // If target step is strictly greater than current step, they are trying to skip ahead.
  if (targetStep > 0 && targetStep < currentStep) {
    return true;
  }
  
  return false;
}
