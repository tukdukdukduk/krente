import { appRoutes } from "@centralee/config";
import { createElement } from "react";
import { createBrowserRouter } from "react-router-dom";
import { AppLayout } from "../components/layout/AppLayout";
import { AuthActionPage } from "../pages/AuthActionPage";
import { LoginPage } from "../pages/LoginPage";
import { NotFoundPage } from "../pages/NotFoundPage";
import { PublicProjectPortalPage } from "../pages/PublicProjectPortalPage";
import { FreelancerTypePage } from "../pages/onboarding/FreelancerTypePage";
import { ProfileOnboardingPage } from "../pages/onboarding/ProfileOnboardingPage";
import { UsernamePage } from "../pages/onboarding/UsernamePage";
import { AvatarPage } from "../pages/onboarding/AvatarPage";
import { SignupPage } from "../pages/SignupPage";
import { GuestGuard, RootRedirect } from "./AuthGuards";
import { pageRegistry } from "./pageRegistry";

export const router = createBrowserRouter([
  // Root: smart redirect based on auth state
  { path: "/", element: <RootRedirect /> },

  // Guest-only pages: bounce authed users to their next route
  {
    path: "/login",
    element: (
      <GuestGuard>
        <LoginPage />
      </GuestGuard>
    )
  },
  {
    path: "/signup",
    element: (
      <GuestGuard>
        <SignupPage />
      </GuestGuard>
    )
  },

  // Auth callback — handles magic links, always accessible
  { path: "/auth/action", element: <AuthActionPage /> },

  // Public project portal
  { path: "/projects/:username/:projectSlug", element: <PublicProjectPortalPage /> },

  // Onboarding — always accessible (auth check lives in the API)
  { path: "/onboarding/profile", element: <ProfileOnboardingPage /> },
  { path: "/onboarding/freelancer-type", element: <FreelancerTypePage /> },
  { path: "/onboarding/username", element: <UsernamePage /> },
  { path: "/onboarding/avatar", element: <AvatarPage /> },

  // Authenticated app shell
  {
    element: <AppLayout />,
    children: appRoutes.map((route) => {
      const Page = pageRegistry[route.path];

      return {
        path: route.path.slice(1),
        element: createElement(Page)
      };
    })
  },

  { path: "*", element: <NotFoundPage /> }
]);
