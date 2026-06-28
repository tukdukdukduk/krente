import {
  authEmailLinkRequestSchema,
  onboardingCompleteSchema,
  onboardingFreelancerTypeSchema,
  onboardingProfileSchema,
  usernameSchema
} from "@centralee/shared";
import type { Env } from "../env";
import { errorResponse, jsonResponse } from "../responses";
import { sendAuthEmail as defaultSendAuthEmail } from "./brevo";
import {
  createEmailActionLink as defaultCreateEmailActionLink,
  verifyFirebaseToken as defaultVerifyFirebaseToken,
  type VerifiedFirebaseUser
} from "./firebaseIdentity";
import { createFirestoreAuthStore, type AuthStore } from "./firestoreAuthStore";

type AuthRouteDependencies = {
  createEmailActionLink?: typeof defaultCreateEmailActionLink;
  sendAuthEmail?: typeof defaultSendAuthEmail;
  verifyFirebaseToken?: typeof defaultVerifyFirebaseToken;
  store?: AuthStore;
};

function bearerToken(request: Request) {
  const authorization = request.headers.get("authorization");

  if (!authorization?.startsWith("Bearer ")) {
    return null;
  }

  return authorization.slice("Bearer ".length);
}

async function verifiedUser(request: Request, env: Env, verifyFirebaseToken: typeof defaultVerifyFirebaseToken) {
  const token = bearerToken(request);

  if (!token) {
    return null;
  }

  return verifyFirebaseToken(env, token);
}

function sessionFrom(user: VerifiedFirebaseUser, profile: Awaited<ReturnType<AuthStore["getProfile"]>>) {
  const onboardingStatus = profile?.onboardingStatus ?? "needs_profile";
  const nextRoute =
    onboardingStatus === "complete"
      ? "/dashboard"
      : onboardingStatus === "needs_freelancer_type"
        ? "/onboarding/freelancer-type"
        : onboardingStatus === "needs_username"
          ? "/onboarding/username"
          : "/onboarding/profile";

  return {
    authenticated: true,
    user,
    profile: profile ?? { onboardingStatus, username: null },
    workspace: profile?.username ? { id: profile.username, slug: profile.username } : null,
    nextRoute
  };
}

export async function routeAuthRequest(request: Request, env: Env, dependencies: AuthRouteDependencies = {}): Promise<Response> {
  const url = new URL(request.url);
  const createEmailActionLink = dependencies.createEmailActionLink ?? defaultCreateEmailActionLink;
  const sendAuthEmail = dependencies.sendAuthEmail ?? defaultSendAuthEmail;
  const verifyFirebaseToken = dependencies.verifyFirebaseToken ?? defaultVerifyFirebaseToken;

  if (url.pathname === "/v1/auth/email-link") {
    if (request.method !== "POST") {
      return errorResponse("method_not_allowed", "Use POST for auth email links.", 405);
    }

    const body = await request.json().catch(() => null);
    const parsed = authEmailLinkRequestSchema.safeParse(body);

    if (!parsed.success) {
      return errorResponse("validation_error", "Enter a valid email address.", 400);
    }

    try {
      const continueUrl = `${env.PUBLIC_APP_URL}/auth/action?intent=${parsed.data.intent}`;
      const actionLink = await createEmailActionLink(env, { ...parsed.data, continueUrl });
      await sendAuthEmail(env, { to: parsed.data.email, intent: parsed.data.intent, actionLink });

      return jsonResponse({ sent: true });
    } catch {
      return errorResponse("provider_error", "We could not send that email right now.", 502);
    }
  }

  const store = dependencies.store ?? createFirestoreAuthStore(env);
  let user: VerifiedFirebaseUser;

  try {
    const maybeUser = await verifiedUser(request, env, verifyFirebaseToken);

    if (!maybeUser) {
      return errorResponse("missing_authorization", "Missing Authorization bearer token.", 401);
    }

    user = maybeUser;
  } catch {
    return errorResponse("invalid_authorization", "Invalid Authorization bearer token.", 401);
  }

  if (url.pathname === "/v1/auth/session") {
    if (request.method !== "GET") {
      return errorResponse("method_not_allowed", "Use GET for session lookup.", 405);
    }

    const profile = await store.getProfile(user.uid);
    return jsonResponse(sessionFrom(user, profile));
  }

  if (url.pathname === "/v1/auth/onboarding/profile" && request.method === "POST") {
    const body = await request.json().catch(() => null);
    const parsed = onboardingProfileSchema.safeParse(body);

    if (!parsed.success) {
      return errorResponse("validation_error", "Check the profile fields and try again.", 400);
    }

    const profile = await store.saveProfile(user.uid, parsed.data);
    return jsonResponse(sessionFrom(user, profile));
  }

  if (url.pathname === "/v1/auth/onboarding/freelancer-type" && request.method === "POST") {
    const body = await request.json().catch(() => null);
    const parsed = onboardingFreelancerTypeSchema.safeParse(body);

    if (!parsed.success) {
      return errorResponse("validation_error", "Choose a valid freelancer type.", 400);
    }

    const profile = await store.saveFreelancerType(user.uid, parsed.data.freelancerType);
    return jsonResponse(sessionFrom(user, profile));
  }

  if (url.pathname.startsWith("/v1/auth/usernames/") && request.method === "GET") {
    const candidate = decodeURIComponent(url.pathname.replace("/v1/auth/usernames/", ""));
    const parsed = usernameSchema.safeParse(candidate);

    if (!parsed.success) {
      return errorResponse("validation_error", "Choose a valid username.", 400);
    }

    const available = await store.isUsernameAvailable(parsed.data);
    return jsonResponse({ username: parsed.data, available });
  }

  if (url.pathname === "/v1/auth/onboarding/complete" && request.method === "POST") {
    const body = await request.json().catch(() => null);
    const parsed = onboardingCompleteSchema.safeParse(body);

    if (!parsed.success) {
      return errorResponse("validation_error", "Choose a valid username.", 400);
    }

    try {
      const profile = await store.completeOnboarding({ ...user, username: parsed.data.username });
      return jsonResponse(sessionFrom(user, profile));
    } catch {
      return errorResponse("username_unavailable", "That username is not available.", 409);
    }
  }

  return errorResponse("not_found", "Auth route not found.", 404, { path: url.pathname });
}
