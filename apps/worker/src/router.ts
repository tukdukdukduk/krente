import { apiRouteGroups } from "@centralee/config";
import { routeAuthRequest } from "./auth/authRoutes";
import type { Env } from "./env";
import { routeGrowthRequest, routePublicGrowthRequest } from "./growth/growthRoutes";
import { corsHeaders, errorResponse, jsonResponse } from "./responses";
import { sendAuthEmail } from "./auth/brevo";
import { sendWorkspaceEmail } from "./mail/zeptomail";
import { getInvoiceSendEmailTemplate, getProposalSendEmailTemplate } from "./mail/workspaceEmailTemplates";
import { getContractSendEmailTemplate } from "./contracts/emailTemplates";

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

    if (url.pathname === "/v1/test-emails") {
      if (request.method !== "POST") {
        return errorResponse("method_not_allowed", "Use POST to send test emails.", 405);
      }

      const body = (await request.json().catch(() => ({}))) as any;
      const email = body?.email;

      if (!email || email !== "leperanzi@gmail.com") {
        return errorResponse("forbidden", "Only authorized test emails are permitted.", 403);
      }

      const results: Record<string, any> = {};

      // 1. Auth Signup Email
      try {
        const res = await sendAuthEmail(env, {
          to: email,
          intent: "signup",
          actionLink: `${env.PUBLIC_APP_URL}/auth/action?intent=signup&apiKey=test&oobCode=test`,
          data: { name: "Test User", username: "testuser" }
        });
        results.signup = { success: true, messageId: res.messageId };
      } catch (err: any) {
        results.signup = { success: false, error: err.message };
      }

      // 2. Auth Login Email
      try {
        const res = await sendAuthEmail(env, {
          to: email,
          intent: "login",
          actionLink: `${env.PUBLIC_APP_URL}/auth/action?intent=login&apiKey=test&oobCode=test`,
          data: { name: "Test User", username: "testuser" }
        });
        results.login = { success: true, messageId: res.messageId };
      } catch (err: any) {
        results.login = { success: false, error: err.message };
      }

      // 3. Auth Password Help Email
      try {
        const res = await sendAuthEmail(env, {
          to: email,
          intent: "password_help",
          actionLink: `${env.PUBLIC_APP_URL}/auth/action?intent=password_help&apiKey=test&oobCode=test`,
          data: { name: "Test User", username: "testuser" }
        });
        results.password_help = { success: true, messageId: res.messageId };
      } catch (err: any) {
        results.password_help = { success: false, error: err.message };
      }

      // 4. Auth Welcome Email
      try {
        const res = await sendAuthEmail(env, {
          to: email,
          intent: "welcome",
          actionLink: `${env.PUBLIC_APP_URL}/dashboard`,
          data: { name: "Test User", username: "testuser" }
        });
        results.welcome = { success: true, messageId: res.messageId };
      } catch (err: any) {
        results.welcome = { success: false, error: err.message };
      }

      // 5. Workspace Invoice Email
      try {
        const template = getInvoiceSendEmailTemplate({
          invoiceNumber: "INV-2026-0001",
          recipientName: "Test Client",
          senderName: "Centralee Executive Studio",
          total: 1500,
          currency: "USD",
          dueDate: "2026-07-15"
        });
        const res = await sendWorkspaceEmail(env, {
          to: email,
          subject: template.subject,
          html: template.html,
          text: template.text
        });
        results.invoice = { success: true, response: res };
      } catch (err: any) {
        results.invoice = { success: false, error: err.message };
      }

      // 6. Workspace Proposal Email
      try {
        const template = getProposalSendEmailTemplate({
          title: "Premium Website Development",
          contactName: "Test Client",
          proposalUrl: `${env.PUBLIC_APP_URL}/proposals/test-workspace/prop_123/token_abc`,
          value: 4500,
          currency: "USD"
        });
        const res = await sendWorkspaceEmail(env, {
          to: email,
          subject: template.subject,
          html: template.html,
          text: template.text
        });
        results.proposal = { success: true, response: res };
      } catch (err: any) {
        results.proposal = { success: false, error: err.message };
      }

      // 7. Workspace Contract Email
      try {
        const template = getContractSendEmailTemplate({
          contractTitle: "Software Consulting Agreement",
          recipientName: "Test Client",
          signingUrl: `${env.PUBLIC_APP_URL}/contracts/test-workspace/contract_123/sign`,
          expiresAt: "2026-07-10"
        });
        const res = await sendWorkspaceEmail(env, {
          to: email,
          subject: template.subject,
          html: template.html,
          text: template.text
        });
        results.contract = { success: true, response: res };
      } catch (err: any) {
        results.contract = { success: false, error: err.message };
      }

      return jsonResponse({ email, results });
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
