import { appRoutes } from "@centralee/config";
import { createElement, lazy, type ReactElement, Suspense } from "react";
import { createBrowserRouter, Link } from "react-router-dom";
import type { PlanEntitlements } from "@centralee/shared";
import { AppLayout } from "../components/layout/AppLayout";
import { NotFoundPage } from "../pages/NotFoundPage";
import { GuestGuard, RootRedirect } from "./AuthGuards";
import { pageRegistry } from "./pageRegistry";
import { routeEntitlements } from "../billing/routeEntitlements";
import { useBilling } from "../billing/BillingProvider";
import { featureLabel } from "../billing/entitlementUi";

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
  const { state, can, openUpgrade } = useBilling();

  if (state.status === "ready" && !can(feature)) {
    return (
      <section className="mx-auto grid min-h-[52dvh] max-w-xl place-items-center text-center">
        <div className="rounded-xl border border-border bg-card p-6 sm:p-8">
          <p className="text-sm font-semibold text-primary">Available on paid plans</p>
          <h1 className="mt-2 text-2xl font-bold tracking-[-0.03em] text-foreground">{featureLabel(feature)}</h1>
          <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-muted-foreground">
            Upgrade to unlock this part of your client operating system.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button type="button" onClick={() => openUpgrade({ feature, featureLabel: featureLabel(feature) })} className="min-h-10 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground">
              View plans
            </button>
            <Link to="/dashboard" className="inline-flex min-h-10 items-center rounded-lg border border-border px-4 text-sm font-semibold text-foreground hover:bg-muted">
              Back to dashboard
            </Link>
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
