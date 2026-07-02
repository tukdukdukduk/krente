import type { AuthEmailIntent } from "@centralee/shared";
import type { Env } from "../env";
import { getGoogleAccessToken } from "./googleAccessToken";

export type CreateEmailActionLinkInput = {
  email: string;
  intent: AuthEmailIntent;
  continueUrl: string;
};

export type VerifiedFirebaseUser = {
  uid: string;
  email?: string;
  emailVerified: boolean;
  name?: string;
};

type CachedVerifiedUser = {
  user: VerifiedFirebaseUser;
  expiresAt: number;
};

const verifiedFirebaseTokenCache = new Map<string, CachedVerifiedUser>();
const VERIFIED_TOKEN_MAX_AGE_MS = 1000 * 60 * 10;

function decodeJwtExpiry(token: string) {
  const [, payload] = token.split(".");

  if (!payload) {
    return null;
  }

  try {
    const normalized = payload.replaceAll("-", "+").replaceAll("_", "/");
    const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, "=");
    const parsed = JSON.parse(atob(padded)) as { exp?: number };
    return typeof parsed.exp === "number" ? parsed.exp * 1000 : null;
  } catch {
    return null;
  }
}

export async function createEmailActionLink(env: Env, input: CreateEmailActionLinkInput) {
  const accessToken = await getGoogleAccessToken(env);
  const response = await fetch("https://identitytoolkit.googleapis.com/v1/accounts:sendOobCode", {
    method: "POST",
    headers: {
      authorization: `Bearer ${accessToken}`,
      "content-type": "application/json"
    },
    body: JSON.stringify({
      requestType: "EMAIL_SIGNIN",
      email: input.email,
      continueUrl: input.continueUrl,
      canHandleCodeInApp: true,
      returnOobLink: true,
      targetProjectId: env.FIREBASE_PROJECT_ID
    })
  });

  if (!response.ok) {
    throw new Error(`Firebase action link request failed with ${response.status}`);
  }

  const body = (await response.json()) as { oobLink?: string };

  if (!body.oobLink) {
    throw new Error("Firebase action link response did not include oobLink");
  }

  return body.oobLink;
}

export async function verifyFirebaseToken(env: Env, token: string): Promise<VerifiedFirebaseUser> {
  const cached = verifiedFirebaseTokenCache.get(token);

  if (cached && cached.expiresAt > Date.now()) {
    return cached.user;
  }

  const response = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${env.FIREBASE_WEB_API_KEY}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ idToken: token })
  });

  if (!response.ok) {
    throw new Error(`Firebase token lookup failed with ${response.status}`);
  }

  const body = (await response.json()) as {
    users?: Array<{
      localId: string;
      email?: string;
      emailVerified?: boolean;
      displayName?: string;
    }>;
  };
  const user = body.users?.[0];

  if (!user) {
    throw new Error("Firebase token lookup returned no user");
  }

  const verifiedUser = {
    uid: user.localId,
    email: user.email,
    emailVerified: user.emailVerified ?? false,
    name: user.displayName
  };

  verifiedFirebaseTokenCache.set(token, {
    user: verifiedUser,
    expiresAt: Math.min(decodeJwtExpiry(token) ?? Date.now() + VERIFIED_TOKEN_MAX_AGE_MS, Date.now() + VERIFIED_TOKEN_MAX_AGE_MS)
  });

  return verifiedUser;
}

export async function verifyFirebaseEmail(env: Env, email: string): Promise<VerifiedFirebaseUser | null> {
  try {
    const accessToken = await getGoogleAccessToken(env);
    const response = await fetch(`https://identitytoolkit.googleapis.com/v1/projects/${env.FIREBASE_PROJECT_ID}/accounts:lookup`, {
      method: "POST",
      headers: {
        authorization: `Bearer ${accessToken}`,
        "content-type": "application/json"
      },
      body: JSON.stringify({ email: [email] })
    });

    if (!response.ok) {
      return null;
    }

    const body = (await response.json()) as {
      users?: Array<{
        localId: string;
        email?: string;
        emailVerified?: boolean;
        displayName?: string;
      }>;
    };
    const user = body.users?.[0];

    if (!user) {
      return null;
    }

    return {
      uid: user.localId,
      email: user.email,
      emailVerified: user.emailVerified ?? false,
      name: user.displayName
    };
  } catch (error) {
    console.error("verifyFirebaseEmail error:", error);
    return null;
  }
}

export function resetVerifiedFirebaseTokenCache() {
  verifiedFirebaseTokenCache.clear();
}
