import { apiRouteGroups } from "@centralee/config";
import { routeAuthRequest } from "./auth/authRoutes";
import type { Env } from "./env";
import { routeGrowthRequest, routePublicGrowthRequest } from "./growth/growthRoutes";
import { corsHeaders, errorResponse, jsonResponse } from "./responses";

function isKnownRouteGroup(pathname: string) {
  return apiRouteGroups.some((routeGroup) => pathname === routeGroup || pathname.startsWith(`${routeGroup}/`));
}

export async function routeRequest(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);

  if (request.method === "OPTIONS") {
    return new Response(null, {
      status: 204,
      headers: corsHeaders
    });
  }

  try {
    if (url.pathname === "/health") {
      return jsonResponse({ ok: true, service: "centralee-freelancer-api" });
    }

    if (url.pathname === "/v1/test-mockup") {
      const { sendMeetingEmail } = await import("./meetings/zeptomail");
      
      // 1. Request
      await sendMeetingEmail(env, {
        kind: "meeting_request",
        to: "leperanzi@gmail.com",
        freelancerName: "John Doe",
        clientName: "Jane Smith",
        projectName: "Website Redesign",
        requestedStartAt: new Date(Date.now() + 2 * 86400000).toISOString(),
        requestedEndAt: new Date(Date.now() + 2 * 86400000 + 3600000).toISOString(),
        requestedTimezone: "UTC",
        projectLink: "https://app.centralee.com/projects/john/website-redesign"
      });

      // 2. Confirmed (to client)
      await sendMeetingEmail(env, {
        kind: "meeting_confirmed",
        to: "leperanzi@gmail.com",
        freelancerName: "John Doe",
        clientName: "Jane Smith",
        projectName: "Website Redesign",
        requestedStartAt: new Date(Date.now() + 2 * 86400000).toISOString(),
        requestedEndAt: new Date(Date.now() + 2 * 86400000 + 3600000).toISOString(),
        requestedTimezone: "UTC",
        meetUrl: "https://meet.google.com/abc-defg-hij",
        projectLink: "https://app.centralee.com/projects/john/website-redesign"
      });

      // 3. 20-min Reminder (Client)
      await sendMeetingEmail(env, {
        kind: "meeting_reminder_20m",
        to: "leperanzi@gmail.com",
        freelancerName: "John Doe",
        clientName: "Jane Smith",
        projectName: "Website Redesign",
        requestedStartAt: new Date(Date.now() + 20 * 60000).toISOString(),
        requestedEndAt: new Date(Date.now() + 80 * 60000).toISOString(),
        requestedTimezone: "UTC",
        meetUrl: "https://meet.google.com/abc-defg-hij"
      });

      // 4. 20-min Reminder (Freelancer)
      await sendMeetingEmail(env, {
        kind: "meeting_reminder_20m",
        to: "leperanzi@gmail.com",
        freelancerName: "John Doe",
        clientName: "Jane Smith",
        projectName: "Website Redesign",
        requestedStartAt: new Date(Date.now() + 20 * 60000).toISOString(),
        requestedEndAt: new Date(Date.now() + 80 * 60000).toISOString(),
        requestedTimezone: "UTC",
        meetUrl: "https://meet.google.com/abc-defg-hij"
      });

      return jsonResponse({ ok: true, message: "Mockups sent!" });
    }

    if (url.pathname.startsWith("/v1/auth/")) {
      return await routeAuthRequest(request, env);
    }

    if (url.pathname === "/v1/uploads/imagekit-signature") {
      return await routeAuthRequest(request, env);
    }

    if (
      url.pathname.startsWith("/v1/public/projects/") ||
      url.pathname.startsWith("/v1/public/contracts/") ||
      url.pathname.startsWith("/v1/public/proposals/")
    ) {
      return await routePublicGrowthRequest(request, env);
    }

    if (
      url.pathname === "/v1/projects" ||
      url.pathname.startsWith("/v1/projects/") ||
      url.pathname === "/v1/dashboard" ||
      url.pathname.startsWith("/v1/dashboard/") ||
      url.pathname === "/v1/invoices" ||
      url.pathname.startsWith("/v1/invoices/") ||
      url.pathname === "/v1/contracts" ||
      url.pathname.startsWith("/v1/contracts/") ||
      url.pathname === "/v1/money" ||
      url.pathname.startsWith("/v1/money/") ||
      url.pathname === "/v1/crm" ||
      url.pathname.startsWith("/v1/crm/") ||
      url.pathname === "/v1/proposals" ||
      url.pathname.startsWith("/v1/proposals/") ||
      url.pathname === "/v1/clients" ||
      url.pathname.startsWith("/v1/clients/") ||
      url.pathname === "/v1/settings" ||
      url.pathname.startsWith("/v1/settings/") ||
      url.pathname === "/v1/meetings" ||
      url.pathname.startsWith("/v1/meetings/") ||
      url.pathname === "/v1/notifications" ||
      url.pathname.startsWith("/v1/notifications/") ||
      url.pathname === "/v1/lead-sources" ||
      url.pathname.startsWith("/v1/lead-sources/") ||
      url.pathname === "/v1/leads" ||
      url.pathname.startsWith("/v1/leads/") ||
      url.pathname === "/v1/pipeline" ||
      url.pathname.startsWith("/v1/pipeline/")
    ) {
      return await routeGrowthRequest(request, env);
    }

    if (isKnownRouteGroup(url.pathname)) {
      return errorResponse(
        "not_implemented",
        "This API route group is reserved by the scaffold and has not been implemented yet.",
        501,
        { path: url.pathname }
      );
    }

    return errorResponse("not_found", "API route not found.", 404, { path: url.pathname });
  } catch (err) {
    console.error("[router] unhandled error:", err instanceof Error ? err.message : err);
    return errorResponse("internal_error", "An unexpected error occurred.", 500);
  }
}
