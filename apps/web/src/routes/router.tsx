import { appRoutes } from "@centralee/config";
import { createBrowserRouter, Navigate } from "react-router-dom";
import { AppLayout } from "../components/layout/AppLayout";
import { LoginPage } from "../pages/LoginPage";
import { NotFoundPage } from "../pages/NotFoundPage";
import { SignupPage } from "../pages/SignupPage";
import { pageRegistry } from "./pageRegistry";

export const router = createBrowserRouter([
  { path: "/", element: <Navigate to="/login" replace /> },
  { path: "/login", element: <LoginPage /> },
  { path: "/signup", element: <SignupPage /> },
  {
    element: <AppLayout />,
    children: appRoutes.map((route) => ({
      path: route.path.slice(1),
      element: pageRegistry[route.path]()
    }))
  },
  { path: "*", element: <NotFoundPage /> }
]);
