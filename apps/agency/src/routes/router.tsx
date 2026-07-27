import { appRoutes } from "@centralee/config";
import React, { createElement, lazy, type ReactElement, Suspense, useEffect, type ComponentType } from "react";
import { createBrowserRouter } from "react-router-dom";
import { type AgencyModuleKey, type PlanEntitlements } from "@centralee/shared";
import { AppLayout } from "../components/layout/AppLayout";
import { NotFoundPage } from "../pages/NotFoundPage";
import { AgencyPermissionGuard, GuestGuard, RootRedirect } from "./AuthGuards";
import { pageRegistry } from "./pageRegistry";
import { routeEntitlements } from "../billing/routeEntitlements";
import { useBilling } from "../billing/BillingProvider";
import { ArrowRight, LockKeyhole } from "lucide-react";
import { getHostMode } from "./hostMode";

type PageModule = { default: ComponentType };
type PageLoader = () => Promise<PageModule>;

const routePermissions: Partial<Record<import("@centralee/config").AppRoutePath, AgencyModuleKey>> = {
  "/crm": "crm", "/pipeline": "pipeline", "/leads": "leads", "/clients": "crm", "/feedback": "crm",
  "/projects": "projects", "/storage": "storage", "/proposals": "proposals", "/contracts": "contracts",
  "/invoices": "invoices", "/payments": "payments"
};

function reloadStaleChunk(key: string, load: PageLoader): PageLoader {
  const reloadKey = `centralee:chunk-reload:${key}`;
  return () =>
    load()
      .then((page) => {
        sessionStorage.removeItem(reloadKey);
        return page;
      })
      .catch((error) => {
        if (!sessionStorage.getItem(reloadKey)) {
          sessionStorage.setItem(reloadKey, "1");
          const url = new URL(window.location.href);
          url.searchParams.set("centralee-update", String(Date.now()));
          window.location.replace(url);
          return new Promise<PageModule>(() => {});
        }
        throw error;
      });
}


const LoginPage = lazy(reloadStaleChunk("login", () => import("../pages/LoginPage").then((m) => ({ default: m.LoginPage }))));
const SignupPage = lazy(reloadStaleChunk("signup", () => import("../pages/SignupPage").then((m) => ({ default: m.SignupPage }))));
const AuthActionPage = lazy(reloadStaleChunk("auth-action", () => import("../pages/AuthActionPage").then((m) => ({ default: m.AuthActionPage }))));
const PublicProjectPortalPage = lazy(reloadStaleChunk("public-project", () => import("../pages/PublicProjectPortalPage").then((m) => ({ default: m.PublicProjectPortalPage }))));
const PublicProposalPage = lazy(reloadStaleChunk("public-proposal", () => import("../pages/PublicProposalPage").then((m) => ({ default: m.PublicProposalPage }))));
const PublicContractSigningPage = lazy(reloadStaleChunk("public-contract", () => import("../pages/PublicContractSigningPage").then((m) => ({ default: m.PublicContractSigningPage }))));
const PublicFeedbackPage = lazy(reloadStaleChunk("public-feedback", () => import("../pages/PublicFeedbackPage").then((m) => ({ default: m.PublicFeedbackPage }))));
const PublicCustomFeedbackFormPage = lazy(reloadStaleChunk("public-feedback-form", () => import("../pages/PublicCustomFeedbackFormPage").then((m) => ({ default: m.PublicCustomFeedbackFormPage }))));
const ProfileOnboardingPage = lazy(reloadStaleChunk("onboarding-profile", () => import("../pages/onboarding/ProfileOnboardingPage").then((m) => ({ default: m.ProfileOnboardingPage }))));
const FreelancerTypePage = lazy(reloadStaleChunk("onboarding-type", () => import("../pages/onboarding/FreelancerTypePage").then((m) => ({ default: m.FreelancerTypePage }))));
const UsernamePage = lazy(reloadStaleChunk("onboarding-username", () => import("../pages/onboarding/UsernamePage").then((m) => ({ default: m.UsernamePage }))));
const AvatarPage = lazy(reloadStaleChunk("onboarding-avatar", () => import("../pages/onboarding/AvatarPage").then((m) => ({ default: m.AvatarPage }))));
const PricingPage = lazy(reloadStaleChunk("pricing", () => import("../pages/PricingPage").then((m) => ({ default: m.PricingPage }))));
const RazorpayTestPage = lazy(reloadStaleChunk("razorpay-test", () => import("../pages/RazorpayTestPage").then((m) => ({ default: m.RazorpayTestPage }))));
// DEV-only: lazy import kept here but route is conditionally added below — tree-shaken in production builds
const RazorpayLiveSmokePage = import.meta.env.DEV
  ? lazy(reloadStaleChunk("razorpay-live-smoke", () => import("../pages/RazorpayLiveSmokePage").then((m) => ({ default: m.RazorpayLiveSmokePage }))))
  : null;
const CommunityPage = lazy(reloadStaleChunk("community", () => import("../pages/CommunityPage").then((m) => ({ default: m.CommunityPage }))));
const CommunityPostPage = lazy(reloadStaleChunk("community-post", () => import("../pages/CommunityPage").then((m) => ({ default: m.CommunityPostPage }))));
const TeamPage = lazy(reloadStaleChunk('team', () => import('../pages/TeamPage').then(m => ({ default: m.TeamPage }))));
const JoinPage = lazy(reloadStaleChunk('join', () => import('../pages/JoinPage').then(m => ({ default: m.JoinPage }))));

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

function EntitledPage({ feature, label, children }: { feature: keyof PlanEntitlements; label: string; children: ReactElement }) {
  const { state, can, openUpgrade } = useBilling();

  useEffect(() => {
    if (state.status === "ready" && !can(feature)) openUpgrade({ feature, featureLabel: label });
  }, [can, feature, label, openUpgrade, state.status]);

  if (state.status !== "ready") return <RouteFallback />;

  if (!can(feature)) {
    return (
      <section className="mx-auto grid min-h-[65dvh] max-w-5xl place-items-center px-4 py-12 text-center">
        <div className="max-w-xl">
          <span className="mx-auto grid h-12 w-12 place-items-center rounded-xl bg-[#0b3429] text-[#d8f06f]"><LockKeyhole className="h-5 w-5" /></span>
          <h1 className="mt-5 text-2xl font-bold tracking-[-0.03em] text-foreground">{label} is ready when you are.</h1>
          <p className="mt-3 text-sm leading-6 text-muted-foreground">Checkout a plan to activate this area without losing your place or workspace data.</p>
          <button type="button" onClick={() => openUpgrade({ feature, featureLabel: label })} className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-lg bg-[#0b3429] px-5 text-sm font-bold text-white hover:bg-[#15513f]">Open checkout options<ArrowRight className="h-4 w-4" /></button>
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
      ...(getHostMode(window.location.hostname) !== 'agency' ? [{
        path: "/signup",
        element: (
          <GuestGuard>
            {withSuspense(<SignupPage />)}
          </GuestGuard>
        )
      }] : []),

      // Auth callback — handles magic links, always accessible
      { path: "/auth/action", element: withSuspense(<AuthActionPage />) },
      { path: "/join", element: withSuspense(<JoinPage />) },

      // Public project portal
      { path: "/projects/:username/:projectSlug", element: withSuspense(<PublicProjectPortalPage />) },
      { path: "/proposals/:username/:proposalId/:publicToken", element: withSuspense(<PublicProposalPage />) },
      { path: "/contracts/sign/:signingToken", element: withSuspense(<PublicContractSigningPage />) },
      { path: "/feedback/:workspaceId/:token", element: withSuspense(<PublicFeedbackPage />) },
      { path: "/forms/:workspaceId/:token", element: withSuspense(<PublicCustomFeedbackFormPage />) },
      { path: "/pricing", element: withSuspense(<PricingPage />) },
      { path: "/community", element: withSuspense(<CommunityPage />) },
      { path: "/community/:slug", element: withSuspense(<CommunityPostPage />) },
      ...(import.meta.env.DEV ? [{ path: "/razorpay-test", element: withSuspense(<RazorpayTestPage />) }] : []),
      ...(import.meta.env.DEV && RazorpayLiveSmokePage ? [{ path: "/razorpay-live-smoke", element: withSuspense(<RazorpayLiveSmokePage />) }] : []),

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
            const module = routePermissions[route.path];
            const page = module ? <AgencyPermissionGuard module={module}>{createElement(Page)}</AgencyPermissionGuard> : createElement(Page);

            return {
              path: route.path.slice(1),
              element: withSuspense(feature ? <EntitledPage feature={feature} label={route.label}>{page}</EntitledPage> : page)
            };
          }),
          {
            path: "settings/account",
            element: withSuspense(createElement(pageRegistry["/settings/account"]))
          },
          {
            path: "theme",
            element: withSuspense(createElement(pageRegistry["/theme"]))
          },
          {
            path: "team",
            element: withSuspense(createElement(pageRegistry["/team"]))
          }
        ]
      },

      { path: "*", element: <NotFoundPage /> }
    ]
  }
]);
