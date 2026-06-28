import { appRoutes } from "@centralee/config";
import { createBrowserRouter, Navigate } from "react-router-dom";
import { AppLayout } from "../components/layout/AppLayout";
import { AuthActionPage } from "../pages/AuthActionPage";
import { LoginPage } from "../pages/LoginPage";
import { NotFoundPage } from "../pages/NotFoundPage";
import { FreelancerTypePage } from "../pages/onboarding/FreelancerTypePage";
import { ProfileOnboardingPage } from "../pages/onboarding/ProfileOnboardingPage";
import { UsernamePage } from "../pages/onboarding/UsernamePage";
import { SignupPage } from "../pages/SignupPage";
import { pageRegistry } from "./pageRegistry";

export const router = createBrowserRouter([
  { path: "/", element: <Navigate to="/login" replace /> },
  { path: "/login", element: <LoginPage /> },
  { path: "/signup", element: <SignupPage /> },
  { path: "/auth/action", element: <AuthActionPage /> },
  { path: "/onboarding/profile", element: <ProfileOnboardingPage /> },
  { path: "/onboarding/freelancer-type", element: <FreelancerTypePage /> },
  { path: "/onboarding/username", element: <UsernamePage /> },
  {
    element: <AppLayout />,
    children: appRoutes.map((route) => ({
      path: route.path.slice(1),
      element: pageRegistry[route.path]()
    }))
  },
  { path: "*", element: <NotFoundPage /> }
]);
