import {
  authEmailLinkRequestSchema,
  policyConsentSchema,
  onboardingCompleteSchema,
  onboardingAvatarSchema,
  onboardingFreelancerTypeSchema,
  onboardingProfileSchema,
  usernameSchema,
  updateProfileSchema
} from "@centralee/shared";
import type { Env } from "../env";
import { errorResponse, jsonResponse } from "../responses";
import { sendAuthEmail as defaultSendAuthEmail } from "./brevo";
import {
  createEmailActionLink as defaultCreateEmailActionLink,
  verifyFirebaseToken as defaultVerifyFirebaseToken,
  verifyFirebaseEmail as defaultVerifyFirebaseEmail,
  type VerifiedFirebaseUser
} from "./firebaseIdentity";
import { createFirestoreAuthStore, type AuthStore } from "./firestoreAuthStore";
import { acceptAgencyInviteSchema } from "@centralee/shared";
import { acceptAgencyInvite, findPendingInviteByToken, getAgencyConfig, getAgencyMember, getAgencyOwnerUid } from "../agency/agencyStore";

async function sha256hex(text: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
}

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

async function sessionFrom(env: Env, user: VerifiedFirebaseUser, profile: Awaited<ReturnType<AuthStore["getProfile"]>>) {
  const onboardingStatus = profile?.onboardingStatus ?? "needs_profile";
  const nextRoute =
    onboardingStatus === "complete"
      ? "/dashboard"
      : onboardingStatus === "needs_freelancer_type"
        ? "/onboarding/freelancer-type"
        : onboardingStatus === "needs_username"
          ? "/onboarding/username"
          : onboardingStatus === "needs_avatar"
            ? "/onboarding/avatar"
            : "/onboarding/profile";

  const workspaceId = profile?.workspaceId ?? user.workspaceId ?? profile?.username;
  const agency = workspaceId ? await getAgencyConfig(env, workspaceId) : null;
  const membership = agency && workspaceId ? await getAgencyMember(env, workspaceId, user.uid) : null;
  const ownerUid = agency && workspaceId ? await getAgencyOwnerUid(env, workspaceId) : null;
  const isOwner = Boolean(agency && (membership?.role === "owner" || agency.ownerUid === user.uid || ownerUid === user.uid || agency.ownerEmail?.toLowerCase() === user.email?.toLowerCase()));

  return {
    authenticated: true,
    user,
    profile: profile ?? { onboardingStatus, username: null },
    workspace: workspaceId ? {
      id: workspaceId,
      slug: workspaceId,
      ...(agency ? {
        agencyMode: true,
        role: isOwner ? "owner" : membership?.role ?? "member",
        permissions: membership?.permissions,
        brandName: agency.brandName,
        logoUrl: agency.logoUrl ?? undefined,
        brandColor: agency.brandColor ?? undefined,
        maxSeats: agency.maxSeats
      } : {})
    } : null,
    nextRoute
  };
}

async function createImageKitSignature(env: Env) {
  if (!env.IMAGEKIT_PRIVATE_KEY) {
    throw new Error("ImageKit signing is not configured.");
  }

  const token = crypto.randomUUID();
  const expire = Math.floor(Date.now() / 1000) + 60 * 30;
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(env.IMAGEKIT_PRIVATE_KEY),
    { name: "HMAC", hash: "SHA-1" },
    false,
    ["sign"]
  );
  const signatureBuffer = await crypto.subtle.sign("HMAC", key, encoder.encode(token + expire));
  const signature = Array.from(new Uint8Array(signatureBuffer))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");

  return { token, expire, signature };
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
      return errorResponse("validation_error", "Enter a valid email and accept the current Terms and Privacy Policy for signup.", 400);
    }

    try {
      const continueUrl = `${env.PUBLIC_APP_URL}/auth/action?intent=${parsed.data.intent}`;
      const actionLink = await createEmailActionLink(env, {
        email: parsed.data.email,
        intent: parsed.data.intent,
        continueUrl
      });

      if (parsed.data.intent === "signup") {
        const store = dependencies.store ?? createFirestoreAuthStore(env);
        await store.recordPolicyConsent({
          email: parsed.data.email,
          termsVersion: parsed.data.termsVersion!,
          privacyVersion: parsed.data.privacyVersion!,
          source: "email_signup",
          userAgent: request.headers.get("user-agent") ?? undefined
        });
      }

      let name: string | undefined;
      let username: string | undefined;

      if (parsed.data.intent !== "signup") {
        const store = dependencies.store ?? createFirestoreAuthStore(env);
        const fbUser = await defaultVerifyFirebaseEmail(env, parsed.data.email);
        if (fbUser) {
          const profile = await store.getProfile(fbUser.uid);
          if (profile) {
            name = profile.name;
            username = profile.username ?? undefined;
          }
        }
      }

      await sendAuthEmail(env, { 
        to: parsed.data.email, 
        intent: parsed.data.intent, 
        actionLink,
        data: { name, username }
      });

      return jsonResponse({ sent: true });
    } catch (err) {
      console.error("[auth/email-link] provider error:", err instanceof Error ? err.message : err);
      return errorResponse("provider_error", "We could not send that email right now.", 502);
    }
  }

  if (url.pathname === "/v1/auth/join") {
    if (request.method !== "POST") {
      return errorResponse("method_not_allowed", "Use POST to join workspace.", 405);
    }

    const body = await request.json().catch(() => null);
    const parsed = acceptAgencyInviteSchema.safeParse(body);

    if (!parsed.success) {
      return errorResponse("validation_error", "Check the form fields and try again.", 400);
    }

    try {
      const tokenHash = await sha256hex(parsed.data.token);
      const invite = await findPendingInviteByToken(env, tokenHash);

      if (!invite) {
        return errorResponse("validation_error", "Invalid or already used invite link.", 400);
      }

      if (new Date(invite.expiresAt).getTime() < Date.now()) {
        return errorResponse("validation_error", "This invite link has expired.", 400);
      }

      const store = dependencies.store ?? createFirestoreAuthStore(env);
      const usernameAvailable = await store.isUsernameAvailable(parsed.data.username);

      if (!usernameAvailable) {
        return errorResponse("username_unavailable", "That username is already taken.", 409);
      }

      // Create or update Firebase user
      const signUpRes = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=${env.FIREBASE_WEB_API_KEY}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: invite.email,
          password: parsed.data.password,
          returnSecureToken: true
        })
      });

      const signUpData = await signUpRes.json() as any;

      if (!signUpRes.ok) {
        if (signUpData.error?.message === 'EMAIL_EXISTS') {
           return errorResponse("validation_error", "An account with this email already exists. Log in instead.", 400);
        }
        throw new Error(signUpData.error?.message || "Failed to create user");
      }

      const uid = signUpData.localId;

      await acceptAgencyInvite(env, invite.workspaceId, invite.email, uid, parsed.data.username, invite.permissions);

      // We must mark invite as used (done within acceptAgencyInvite? Actually, I need to do it. Let me just update it in acceptAgencyInvite or directly here.)
      // wait, the prompt says "Create/update the Firestore member record via acceptAgencyInvite()", "Mark invite as used in agencyInvites"
      // Let's create an update for it. Wait, I should add tokenHash to acceptAgencyInvite to do both atomically. But it's okay to do it via another function or direct write.
      // I'll call a quick fetch to mark it used.
      const token = await import("./googleAccessToken").then(m => m.getGoogleAccessToken(env, "https://www.googleapis.com/auth/datastore"));
      await fetch(`https://firestore.googleapis.com/v1/projects/${env.FIREBASE_PROJECT_ID}/databases/(default)/documents/agencyInvites/${tokenHash}?updateMask.fieldPaths=used`, {
        method: "PATCH",
        headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
        body: JSON.stringify({ fields: { used: { booleanValue: true } } })
      });

      // Create minimal profile
      // Using store.saveUsername equivalent but without full workspace creation? No, they are just a member.
      // So just create a user doc and username doc.
      await fetch(`https://firestore.googleapis.com/v1/projects/${env.FIREBASE_PROJECT_ID}/databases/(default)/documents:commit`, {
        method: 'POST',
        headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
        body: JSON.stringify({ writes: [
          {
            update: {
              name: `projects/${env.FIREBASE_PROJECT_ID}/databases/(default)/documents/users/${uid}`,
              fields: {
                uid: { stringValue: uid },
                email: { stringValue: invite.email },
                emailVerified: { booleanValue: true },
                username: { stringValue: parsed.data.username },
                workspaceId: { stringValue: invite.workspaceId },
                onboardingStatus: { stringValue: "complete" }
              }
            }
          },
          {
            update: {
              name: `projects/${env.FIREBASE_PROJECT_ID}/databases/(default)/documents/usernames/${parsed.data.username}`,
              fields: {
                username: { stringValue: parsed.data.username },
                uid: { stringValue: uid },
                workspaceId: { stringValue: invite.workspaceId }
              }
            }
          }
        ]})
      });

      const { setFirebaseCustomClaims } = await import("./firebaseIdentity");
      await setFirebaseCustomClaims(env, uid, {
        username: parsed.data.username,
        onboardingStatus: "complete",
        workspaceId: invite.workspaceId,
        role: "member"
      });

      return jsonResponse({ success: true });
    } catch (err) {
      console.error("[auth/join] error:", err instanceof Error ? err.message : err);
      return errorResponse("internal_error", "Could not complete registration.", 500);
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
    return jsonResponse(await sessionFrom(env, user, profile));
  }

  if (url.pathname === "/v1/auth/policy-consent") {
    if (request.method !== "POST") {
      return errorResponse("method_not_allowed", "Use POST for policy consent.", 405);
    }

    const body = await request.json().catch(() => null);
    const parsed = policyConsentSchema.safeParse(body);
    if (!parsed.success) {
      return errorResponse("validation_error", "Current Terms and Privacy Policy acceptance is required.", 400);
    }

    await store.recordPolicyConsent({
      uid: user.uid,
      email: user.email,
      termsVersion: parsed.data.termsVersion,
      privacyVersion: parsed.data.privacyVersion,
      source: "google_signup",
      userAgent: request.headers.get("user-agent") ?? undefined
    });
    return jsonResponse({ recorded: true });
  }

  if (url.pathname === "/v1/auth/onboarding/profile" && request.method === "POST") {
    const body = await request.json().catch(() => null);
    const parsed = onboardingProfileSchema.safeParse(body);

    if (!parsed.success) {
      return errorResponse("validation_error", "Check the profile fields and try again.", 400);
    }

    try {
      const profile = await store.saveProfile(user.uid, parsed.data);
      return jsonResponse(await sessionFrom(env, user, profile));
    } catch (err) {
      console.error("[auth/onboarding/profile] store error:", err instanceof Error ? err.message : err);
      return errorResponse("provider_error", "Could not save your profile. Please try again.", 502);
    }
  }

  if (url.pathname === "/v1/auth/onboarding/freelancer-type" && request.method === "POST") {
    const body = await request.json().catch(() => null);
    const parsed = onboardingFreelancerTypeSchema.safeParse(body);

    if (!parsed.success) {
      return errorResponse("validation_error", "Choose a valid freelancer type.", 400);
    }

    try {
      const profile = await store.saveFreelancerType(user.uid, parsed.data.freelancerType);
      return jsonResponse(await sessionFrom(env, user, profile));
    } catch (err) {
      console.error("[auth/onboarding/freelancer-type] store error:", err instanceof Error ? err.message : err);
      return errorResponse("provider_error", "Could not save your selection. Please try again.", 502);
    }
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

  if (url.pathname === "/v1/auth/onboarding/username" && request.method === "POST") {
    const body = await request.json().catch(() => null);
    const parsed = onboardingCompleteSchema.safeParse(body);

    if (!parsed.success) {
      return errorResponse("validation_error", "Choose a valid username.", 400);
    }

    const existingProfile = await store.getProfile(user.uid);

    if (existingProfile?.username) {
      if (existingProfile.username === parsed.data.username) {
        return jsonResponse(await sessionFrom(env, user, existingProfile));
      }

      return errorResponse("username_unavailable", "Username cannot be changed after workspace creation.", 409);
    }

    try {
      const profile = await store.saveUsername({ ...user, username: parsed.data.username });
      return jsonResponse(await sessionFrom(env, user, profile));
    } catch (err) {
      console.error("[auth/onboarding/username] store error:", err instanceof Error ? err.message : err);
      return errorResponse("username_unavailable", "That username is not available.", 409);
    }
  }

  if (url.pathname === "/v1/auth/onboarding/complete" && request.method === "POST") {
    const body = await request.json().catch(() => null);
    const parsed = onboardingAvatarSchema.safeParse(body);

    if (!parsed.success) {
      return errorResponse("validation_error", "Invalid avatar.", 400);
    }

    try {
      const profile = await store.completeAvatar(user.uid, parsed.data.avatarUrl);
      
      if (user.email) {
        await sendAuthEmail(env, {
          to: user.email,
          intent: "welcome",
          actionLink: "https://app.centralee.com/dashboard",
          data: { name: profile.name, username: profile.username || undefined }
        }).catch((err) => console.error("[auth/welcome_email] failed:", err));
      }

      return jsonResponse(await sessionFrom(env, user, profile));
    } catch (err) {
      console.error("[auth/onboarding/complete] store error:", err instanceof Error ? err.message : err);
      return errorResponse("provider_error", "Could not complete onboarding.", 502);
    }
  }

  if (url.pathname === "/v1/auth/profile" && request.method === "PATCH") {
    const body = await request.json().catch(() => null);
    const parsed = updateProfileSchema.safeParse(body);

    if (!parsed.success) {
      return errorResponse("validation_error", "Check the profile fields and try again.", 400);
    }

    try {
      const profile = await store.updateProfile(user.uid, parsed.data);
      return jsonResponse(await sessionFrom(env, user, profile));
    } catch (err) {
      console.error("[auth/profile] store error:", err instanceof Error ? err.message : err);
      return errorResponse("provider_error", "Could not update your profile. Please try again.", 502);
    }
  }

  if (url.pathname === "/v1/auth/imagekit-auth" || url.pathname === "/v1/uploads/imagekit-signature") {
    const expectedMethod = url.pathname === "/v1/auth/imagekit-auth" ? "GET" : "POST";

    if (request.method !== expectedMethod) {
      return errorResponse("method_not_allowed", `Use ${expectedMethod} for ImageKit upload signatures.`, 405);
    }

    try {
      return jsonResponse(await createImageKitSignature(env));
    } catch (err) {
      console.error("[auth/imagekit-signature] config error:", err instanceof Error ? err.message : err);
      return errorResponse("provider_error", "Image uploads are not configured right now.", 502);
    }
  }

  const postOnlyAuthRoutes = new Set([
    "/v1/auth/onboarding/profile",
    "/v1/auth/onboarding/freelancer-type",
    "/v1/auth/onboarding/username",
    "/v1/auth/onboarding/complete",
    "/v1/auth/join"
  ]);


  if (postOnlyAuthRoutes.has(url.pathname)) {
    return errorResponse("method_not_allowed", "Use POST for this auth route.", 405);
  }

  if (url.pathname.startsWith("/v1/auth/usernames/")) {
    return errorResponse("method_not_allowed", "Use GET for username availability checks.", 405);
  }

  return errorResponse("not_found", "Auth route not found.", 404, { path: url.pathname });
}
