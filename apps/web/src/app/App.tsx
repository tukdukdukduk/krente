import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createBrowserRouter, RouterProvider } from "react-router-dom";
import { AuthProvider } from "../auth/AuthProvider";
import { MarketingLandingPage } from "../pages/MarketingLandingPage";
import { isMarketingHostname } from "../routes/hostMode";
import { router } from "../routes/router";
import { ThemeProvider } from "../components/ThemeProvider";
import { BillingProvider } from "../billing/BillingProvider";
import { UpgradeDialog } from "../components/billing/UpgradeDialog";

const queryClient = new QueryClient();
const marketingRouter = createBrowserRouter([{ path: "*", element: <MarketingLandingPage /> }]);

function currentHostname() {
  return typeof window === "undefined" ? "" : window.location.hostname;
}

export function App() {
  if (isMarketingHostname(currentHostname())) {
    return <RouterProvider router={marketingRouter} />;
  }

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <AuthProvider>
          <BillingProvider>
            <RouterProvider router={router} />
            <UpgradeDialog />
          </BillingProvider>
        </AuthProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}
