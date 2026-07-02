import type { Env } from "../env";

const tokenEndpoint = "https://oauth2.googleapis.com/token";
const ACCESS_TOKEN_SKEW_MS = 60 * 1000;

type CachedAccessToken = {
  accessToken: string;
  expiresAt: number;
};

const googleAccessTokenCache = new Map<string, CachedAccessToken>();

function base64Url(input: ArrayBuffer | string) {
  const bytes = typeof input === "string" ? new TextEncoder().encode(input) : new Uint8Array(input);
  let binary = "";

  bytes.forEach((byte) => {
    binary += String.fromCharCode(byte);
  });

  return btoa(binary).replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "");
}

function pemToArrayBuffer(pem: string) {
  const normalized = pem.replace(/\\n/g, "\n");
  const base64 = normalized
    .replace("-----BEGIN PRIVATE KEY-----", "")
    .replace("-----END PRIVATE KEY-----", "")
    .replace(/\s/g, "");
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);

  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }

  return bytes.buffer;
}

async function signJwt(env: Env, scope: string, subject?: string) {
  const now = Math.floor(Date.now() / 1000);
  const header = base64Url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claims = base64Url(
    JSON.stringify({
      iss: env.FIREBASE_CLIENT_EMAIL,
      ...(subject ? { sub: subject } : {}),
      scope,
      aud: tokenEndpoint,
      iat: now,
      exp: now + 3600
    })
  );
  const unsigned = `${header}.${claims}`;
  const key = await crypto.subtle.importKey(
    "pkcs8",
    pemToArrayBuffer(env.FIREBASE_PRIVATE_KEY),
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const signature = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", key, new TextEncoder().encode(unsigned));

  return `${unsigned}.${base64Url(signature)}`;
}

export async function getGoogleAccessToken(
  env: Env,
  scope = "https://www.googleapis.com/auth/identitytoolkit",
  subject?: string
) {
  const cacheKey = `${scope}:${subject ?? ""}`;
  const cached = googleAccessTokenCache.get(cacheKey);

  if (cached && cached.expiresAt > Date.now() + ACCESS_TOKEN_SKEW_MS) {
    return cached.accessToken;
  }

  const assertion = await signJwt(env, scope, subject);
  const response = await fetch(tokenEndpoint, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion
    })
  });

  if (!response.ok) {
    throw new Error(`Google OAuth token request failed with ${response.status}`);
  }

  const body = (await response.json()) as { access_token: string; expires_in?: number };
  googleAccessTokenCache.set(cacheKey, {
    accessToken: body.access_token,
    expiresAt: Date.now() + Math.max((body.expires_in ?? 3600) * 1000 - ACCESS_TOKEN_SKEW_MS, 1000)
  });

  return body.access_token;
}

export function resetGoogleAccessTokenCache() {
  googleAccessTokenCache.clear();
}
