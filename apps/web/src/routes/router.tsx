import { appRoutes } from "@centralee/config";
import { createElement, lazy, type ReactElement, Suspense } from "react";
import { createBrowserRouter, Link } from "react-router-dom";
import { planEntitlements, type PlanEntitlements } from "@centralee/shared";
import { AppLayout } from "../components/layout/AppLayout";
import { NotFoundPage } from "../pages/NotFoundPage";
import { GuestGuard, RootRedirect } from "./AuthGuards";
import { pageRegistry } from "./pageRegistry";
import { routeEntitlements } from "../billing/routeEntitlements";
import { useBilling } from "../billing/BillingProvider";
import { featureLabel } from "../billing/entitlementUi";
import { checkoutPlans, paidPlanIds } from "../billing/pricing";
import { ArrowRight, Check, LockKeyhole } from "lucide-react";

const LoginPage = lazy(() => import("../pages/LoginPage").then((module) => ({ default: module.LoginPage })));
const SignupPage = lazy(() => import("../pages/SignupPage").then((module) => ({ default: module.SignupPage })));
const AuthActionPage = lazy(() => import("../pages/AuthActionPage").then((module) => ({ default: module.AuthActionPage })));
const PublicProjectPortalPage = lazy(() => import("../pages/PublicProjectPortalPage").then((module) => ({ default: module.PublicProjectPortalPage })));
const PublicProposalPage = lazy(() => import("../pages/PublicProposalPage").then((module) => ({ default: module.PublicProposalPage })));
const PublicContractSigningPage = lazy(() => import("../pages/PublicContractSigningPage").then((module) => ({ default: module.PublicContractSigningPage })));
const ProfileOnboardingPage = lazy(() => import("../pages/onboarding/ProfileOnboardingPage").then((module) => ({ default: module.ProfileOnboardingPage })));
const FreelancerTypePage = lazy(() => import("../pages/onboarding/FreelancerTypePage").then((module) => ({ default: module.FreelancerTypePage })));
const UsernamePage = lazy(() => import("../pages/onboarding/UsernamePage").then((module) => ({ default: module.UsernamePage })));
const AvatarPage = lazy(() => import("../pages/onboarding/AvatarPage").then((module) => ({ default: module.AvatarPage })));
const PricingPage = lazy(() => import("../pages/PricingPage").then((module) => ({ default: module.PricingPage })));

function RouteFallback() {
  return (
    <div className="grid min-h-[55dvh] place-items-center bg-background px-4 text-foreground" role="status">
      <div className="w-full max-w-5xl animate-pulse space-y-5">
        <div className="h-8 w-48 rounded-lg bg-muted" />
        <div className="grid gap-4 sm:grid-cols-3"><div className="h-28 rounded-xl bg-muted" /><div className="h-28 rounded-xl bg-muted" /><div className="h-28 rounded-xl bg-muted" /></div>
        <div className="h-64 rounded-xl bg-muted/80" />
        <span className="sr-only">Loading workspace</span>
      </div>
    </div>
  );
}

function withSuspense(element: ReactElement) {
  return <Suspense fallback={<RouteFallback />}>{element}</Suspense>;
}

function EntitledPage({ feature, children }: { feature: keyof PlanEntitlements; children: ReactElement }) {
  const { state, can } = useBilling();

  if (state.status === "ready" && !can(feature)) {
    const eligiblePlans = paidPlanIds.filter((plan) => Boolean(planEntitlements[plan][feature]));
    const firstPlan = eligiblePlans[0] ?? "basic";
    const selected = checkoutPlans[firstPlan];
    return (
      <section className="mx-auto max-w-5xl py-2 sm:py-6">
        <Link to="/dashboard" className="inline-flex min-h-10 items-center text-sm font-semibold text-muted-foreground hover:text-foreground">← Back to dashboard</Link>
        <div className="mt-3 overflow-hidden rounded-xl bg-[#0b3429] text-[#f4f2ea]">
          <div className="grid gap-8 p-6 sm:p-9 lg:grid-cols-[1.35fr_0.65fr] lg:items-end">
            <div>
              <span className="inline-flex items-center gap-2 rounded-md bg-white/10 px-3 py-1.5 text-xs font-semibold text-[#d8f06f]"><LockKeyhole className="h-3.5 w-3.5" /> Included with {selected.label} and above</span>
              <h1 className="mt-5 max-w-2xl text-3xl font-bold tracking-[-0.035em] text-white sm:text-4xl">Unlock {featureLabel(feature)} and keep the work moving.</h1>
              <p className="mt-4 max-w-2xl text-sm leading-6 text-[#c7ddd3]">Your workspace is ready. Choose a plan to activate this feature, increase your limits, and remove the stops between finding work and getting paid.</p>
            </div>
            <div className="lg:text-right">
              <Link to={`/pricing?feature=${feature}&plan=${firstPlan}`} className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-lg bg-[#d8f06f] px-5 text-sm font-bold text-[#031713] transition-colors hover:bg-[#e8f89a] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white lg:w-auto">
                Choose {selected.label}<ArrowRight className="h-4 w-4" />
              </Link>
              <p className="mt-3 text-xs text-[#a8d9bf]">See the complete plan before checkout.</p>
            </div>
          </div>
          <div className="grid border-t border-[#315248] sm:grid-cols-3">
            {["Access activates after payment confirmation", "Keep your existing workspace and records", "Change or cancel from your account"].map((benefit) => <p key={benefit} className="flex gap-2 border-[#315248] px-5 py-4 text-xs leading-5 text-[#e2eee8] sm:border-r last:border-r-0"><Check className="mt-0.5 h-4 w-4 shrink-0 text-[#d8f06f]" />{benefit}</p>)}
          </div>
        </div>

        <div className="mt-5 grid gap-5 lg:grid-cols-[1fr_1.25fr]">
          <div className="rounded-xl border border-border bg-card p-6">
            <h2 className="text-base font-bold text-foreground">What you unlock</h2>
            <ul className="mt-4 space-y-3">
              {selected.features.slice(0, 5).map((item) => <li key={item} className="flex gap-3 text-sm text-muted-foreground"><Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" />{item}</li>)}
            </ul>
          </div>
          <div className="rounded-xl border border-border bg-card p-6">
            <div className="flex items-end justify-between gap-4 border-b border-border pb-4"><div><h2 className="text-base font-bold text-foreground">Pick the plan that fits</h2><p className="mt-1 text-xs text-muted-foreground">Your selection opens on the checkout-ready pricing page.</p></div><Link to={`/pricing?feature=${feature}&plan=${firstPlan}`} className="text-xs font-bold text-primary hover:underline">Compare all</Link></div>
            <div className="divide-y divide-border">
              {eligiblePlans.map((planId) => <Link key={planId} to={`/pricing?feature=${feature}&plan=${planId}`} className="group flex min-h-16 items-center justify-between gap-4 py-4"><span><strong className="block text-sm text-foreground">{checkoutPlans[planId].label}</strong><small className="mt-1 block text-xs text-muted-foreground">{checkoutPlans[planId].summary}</small></span><span className="inline-flex shrink-0 items-center gap-1 text-xs font-bold text-primary">Choose<ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" /></span></Link>)}
            </div>
          </div>
        </div>
      </section>
    );
  }

  return children;
}

import { ScrollToTop } from "../components/ScrollToTop";
import { Outlet } from "react-router-dom";

function RootLayout() {
  return (
    <>
      <ScrollToTop />
      <Outlet />
    </>
  );
}

export const router = createBrowserRouter([
  {
    element: <RootLayout />,
    children: [
      // Root: smart redirect based on auth state
      { path: "/", element: <RootRedirect /> },

      // Guest-only pages: bounce authed users to their next route
      {
        path: "/login",
        element: (
          <GuestGuard>
            {withSuspense(<LoginPage />)}
          </GuestGuard>
        )
      },
      {
        path: "/signup",
        element: (
          <GuestGuard>
            {withSuspense(<SignupPage />)}
          </GuestGuard>
        )
      },

      // Auth callback — handles magic links, always accessible
      { path: "/auth/action", element: withSuspense(<AuthActionPage />) },

      // Public project portal
      { path: "/projects/:username/:projectSlug", element: withSuspense(<PublicProjectPortalPage />) },
      { path: "/proposals/:username/:proposalId/:publicToken", element: withSuspense(<PublicProposalPage />) },
      { path: "/contracts/sign/:signingToken", element: withSuspense(<PublicContractSigningPage />) },
      { path: "/pricing", element: withSuspense(<PricingPage />) },

      // Onboarding — always accessible (auth check lives in the API)
      { path: "/onboarding/profile", element: withSuspense(<ProfileOnboardingPage />) },
      { path: "/onboarding/freelancer-type", element: withSuspense(<FreelancerTypePage />) },
      { path: "/onboarding/username", element: withSuspense(<UsernamePage />) },
      { path: "/onboarding/avatar", element: withSuspense(<AvatarPage />) },

      // Authenticated app shell
      {
        element: <AppLayout />,
        children: [
          ...appRoutes.map((route) => {
            const Page = pageRegistry[route.path];
            const feature = routeEntitlements[route.path];

            return {
              path: route.path.slice(1),
              element: withSuspense(feature ? <EntitledPage feature={feature}>{createElement(Page)}</EntitledPage> : createElement(Page))
            };
          }),
          {
            path: "settings/account",
            element: withSuspense(createElement(pageRegistry["/settings/account"]))
          },
          {
            path: "theme",
            element: withSuspense(createElement(pageRegistry["/theme"]))
          }
        ]
      },

      { path: "*", element: <NotFoundPage /> }
    ]
  }
]);
