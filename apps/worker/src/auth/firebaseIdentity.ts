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

  return {
    uid: user.localId,
    email: user.email,
    emailVerified: user.emailVerified ?? false,
    name: user.displayName
  };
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
