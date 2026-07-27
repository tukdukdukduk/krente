import type { FreelancerType } from "@centralee/shared";
import type { Env } from "../env";
import { getGoogleAccessToken } from "./googleAccessToken";
import { setFirebaseCustomClaims } from "./firebaseIdentity";

export type AuthProfile = {
  onboardingStatus: "needs_profile" | "needs_freelancer_type" | "needs_username" | "needs_avatar" | "complete";
  name?: string;
  gender?: string;
  dob?: string;
  freelancerType?: FreelancerType;
  username: string | null;
  workspaceId?: string;
  avatarUrl?: string;
};

export type AuthStore = {
  recordPolicyConsent(input: {
    uid?: string;
    email?: string;
    termsVersion: string;
    privacyVersion: string;
    source: "email_signup" | "google_signup";
    userAgent?: string;
  }): Promise<void>;
  getProfile(uid: string): Promise<AuthProfile | null>;
  saveProfile(uid: string, input: { name: string; gender?: string; dob?: string }): Promise<AuthProfile>;
  saveFreelancerType(uid: string, freelancerType: FreelancerType): Promise<AuthProfile>;
  isUsernameAvailable(username: string): Promise<boolean>;
  saveUsername(input: {
    uid: string;
    email?: string;
    emailVerified: boolean;
    name?: string;
    username: string;
  }): Promise<AuthProfile>;
  completeAvatar(uid: string, avatarUrl?: string): Promise<AuthProfile>;
  updateProfile(
    uid: string,
    input: { name?: string; gender?: string; dob?: string; freelancerType?: FreelancerType; avatarUrl?: string }
  ): Promise<AuthProfile>;
};

type FirestoreValue =
  | { stringValue: string }
  | { booleanValue: boolean }
  | { integerValue: string }
  | { nullValue: null };

type FirestoreDocument = {
  name: string;
  fields?: Record<string, FirestoreValue>;
};

type CachedAuthProfile = {
  profile: AuthProfile | null;
  expiresAt: number;
};

const AUTH_PROFILE_TTL_MS = 1000 * 2;
const authProfileCache = new Map<string, CachedAuthProfile>();
const FREELANCER_TRIAL_DAYS = 15;

function documentsBase(env: Env) {
  return `https://firestore.googleapis.com/v1/projects/${env.FIREBASE_PROJECT_ID}/databases/(default)/documents`;
}

function documentName(env: Env, path: string) {
  return `projects/${env.FIREBASE_PROJECT_ID}/databases/(default)/documents/${path}`;
}

function stringValue(value: string | undefined | null): FirestoreValue {
  return value ? { stringValue: value } : { nullValue: null };
}

function optionalIntegerValue(value: number | undefined): FirestoreValue {
  return typeof value === "number" ? { integerValue: String(value) } : { nullValue: null };
}

function readString(fields: Record<string, FirestoreValue> | undefined, key: string) {
  const value = fields?.[key];
  return value && "stringValue" in value ? value.stringValue : undefined;
}

function readNumber(fields: Record<string, FirestoreValue> | undefined, key: string) {
  const value = fields?.[key];
  return value && "integerValue" in value ? Number(value.integerValue) : undefined;
}

function profileFromDocument(document: FirestoreDocument | null): AuthProfile | null {
  if (!document?.fields) {
    return null;
  }

  return {
    onboardingStatus:
      (readString(document.fields, "onboardingStatus") as AuthProfile["onboardingStatus"] | undefined) ?? "needs_profile",
    name: readString(document.fields, "name"),
    gender: readString(document.fields, "gender"),
    dob: readString(document.fields, "dob"),
    freelancerType: readString(document.fields, "freelancerType") as FreelancerType | undefined,
    username: readString(document.fields, "username") ?? null,
    workspaceId: readString(document.fields, "workspaceId"),
    avatarUrl: readString(document.fields, "avatarUrl")
  };
}

function authProfileCacheKey(env: Env, uid: string) {
  return `${env.FIREBASE_PROJECT_ID}:${uid}`;
}

function baseProfile(existing: AuthProfile | null) {
  return {
    username: existing?.username ?? null,
    onboardingStatus: existing?.onboardingStatus ?? "needs_profile"
  } as const;
}

function readCachedProfile(env: Env, uid: string) {
  const cacheKey = authProfileCacheKey(env, uid);
  const cached = authProfileCache.get(cacheKey);

  if (!cached) {
    return undefined;
  }

  if (cached.expiresAt <= Date.now()) {
    authProfileCache.delete(cacheKey);
    return undefined;
  }

  return cached.profile;
}

function writeCachedProfile(env: Env, uid: string, profile: AuthProfile | null) {
  authProfileCache.set(authProfileCacheKey(env, uid), {
    profile,
    expiresAt: Date.now() + AUTH_PROFILE_TTL_MS
  });
}

async function firestoreFetch(env: Env, path: string, init: RequestInit = {}) {
  const token = await getGoogleAccessToken(env, "https://www.googleapis.com/auth/datastore");

  return fetch(`${documentsBase(env)}${path}`, {
    ...init,
    headers: {
      authorization: `Bearer ${token}`,
      "content-type": "application/json",
      ...init.headers
    }
  });
}

async function getDocument(env: Env, path: string) {
  const response = await firestoreFetch(env, `/${path}`);

  if (response.status === 404) {
    return null;
  }

  if (!response.ok) {
    throw new Error(`Firestore get ${path} failed with ${response.status}`);
  }

  return (await response.json()) as FirestoreDocument;
}

async function commit(env: Env, writes: unknown[]) {
  const token = await getGoogleAccessToken(env, "https://www.googleapis.com/auth/datastore");
  const response = await fetch(`${documentsBase(env)}:commit`, {
    method: "POST",
    headers: {
      authorization: `Bearer ${token}`,
      "content-type": "application/json"
    },
    body: JSON.stringify({ writes })
  });

  if (!response.ok) {
    throw new Error(`Firestore commit failed with ${response.status}`);
  }
}

function updateWrite(env: Env, path: string, fields: Record<string, FirestoreValue>) {
  return {
    update: {
      name: documentName(env, path),
      fields
    }
  };
}

function patchWrite(env: Env, path: string, fields: Record<string, FirestoreValue>) {
  return {
    update: {
      name: documentName(env, path),
      fields
    },
    updateMask: {
      fieldPaths: Object.keys(fields)
    }
  };
}

function createWrite(env: Env, path: string, fields: Record<string, FirestoreValue>) {
  return {
    update: {
      name: documentName(env, path),
      fields
    },
    currentDocument: { exists: false }
  };
}

export function createFirestoreAuthStore(env: Env): AuthStore {
  return {
    async recordPolicyConsent(input) {
      const acceptedAt = new Date().toISOString();
      await commit(env, [
        createWrite(env, `policyConsents/${crypto.randomUUID()}`, {
          uid: stringValue(input.uid),
          email: stringValue(input.email?.trim().toLowerCase()),
          termsAccepted: { booleanValue: true },
          privacyAccepted: { booleanValue: true },
          termsVersion: { stringValue: input.termsVersion },
          privacyVersion: { stringValue: input.privacyVersion },
          source: { stringValue: input.source },
          acceptedAt: { stringValue: acceptedAt },
          userAgent: stringValue(input.userAgent)
        })
      ]);
    },

    async getProfile(uid) {
      const cached = readCachedProfile(env, uid);

      if (cached !== undefined) {
        return cached;
      }

      const profile = profileFromDocument(await getDocument(env, `users/${uid}`));
      writeCachedProfile(env, uid, profile);
      if (profile?.onboardingStatus === "complete" && profile.username) {
        setFirebaseCustomClaims(env, uid, { username: profile.username, onboardingStatus: "complete" });
      }
      return profile;
    },

    async saveProfile(uid, input) {
      const existing = await this.getProfile(uid);
      const onboardingStatus: AuthProfile["onboardingStatus"] =
        existing?.onboardingStatus === "complete" || existing?.freelancerType ? existing.onboardingStatus : "needs_freelancer_type";

      await commit(env, [
        updateWrite(env, `users/${uid}`, {
          name: stringValue(input.name),
          gender: stringValue(input.gender),
          dob: stringValue(input.dob),
          freelancerType: stringValue(existing?.freelancerType),
          onboardingStatus: { stringValue: onboardingStatus },
          username: stringValue(existing?.username),
          avatarUrl: stringValue(existing?.avatarUrl)
        })
      ]);

      const profile: AuthProfile = {
        ...baseProfile(existing),
        name: input.name,
        gender: input.gender,
        dob: input.dob,
        freelancerType: existing?.freelancerType,
        username: existing?.username ?? null,
        onboardingStatus,
        avatarUrl: existing?.avatarUrl
      };

      writeCachedProfile(env, uid, profile);
      return profile;
    },

    async saveFreelancerType(uid, freelancerType) {
      const existing = await this.getProfile(uid);

      await commit(env, [
        updateWrite(env, `users/${uid}`, {
          name: stringValue(existing?.name),
          gender: stringValue(existing?.gender),
          dob: stringValue(existing?.dob),
          freelancerType: { stringValue: freelancerType },
          onboardingStatus: { stringValue: "needs_username" },
          username: stringValue(existing?.username),
          avatarUrl: stringValue(existing?.avatarUrl)
        })
      ]);

      const profile: AuthProfile = {
        ...baseProfile(existing),
        name: existing?.name,
        gender: existing?.gender,
        dob: existing?.dob,
        freelancerType,
        username: existing?.username ?? null,
        onboardingStatus: "needs_username",
        avatarUrl: existing?.avatarUrl
      };

      writeCachedProfile(env, uid, profile);
      return profile;
    },

    async isUsernameAvailable(username) {
      return (await getDocument(env, `usernames/${username}`)) === null;
    },

    async saveUsername(input) {
      const existing = await this.getProfile(input.uid);
      const freelancerType = existing?.freelancerType;

      if (!existing?.name || !freelancerType) {
        throw new Error("Profile and freelancer type are required before username completion");
      }

      const now = new Date().toISOString();
      const trialEndsAt = new Date(Date.parse(now) + FREELANCER_TRIAL_DAYS * 86_400_000).toISOString();

      await commit(env, [
        createWrite(env, `usernames/${input.username}`, {
          username: { stringValue: input.username },
          uid: { stringValue: input.uid },
          workspaceId: { stringValue: input.username },
          freelancerType: { stringValue: freelancerType },
          createdAt: { stringValue: now }
        }),
        updateWrite(env, `users/${input.uid}`, {
          uid: { stringValue: input.uid },
          email: stringValue(input.email),
          emailVerified: { booleanValue: input.emailVerified },
          name: { stringValue: existing.name },
          gender: stringValue(existing.gender),
          dob: stringValue(existing.dob),
          freelancerType: { stringValue: freelancerType },
          username: { stringValue: input.username },
          workspaceId: { stringValue: input.username },
          onboardingStatus: { stringValue: "needs_avatar" },
          updatedAt: { stringValue: now },
          avatarUrl: stringValue(existing.avatarUrl)
        }),
        createWrite(env, `workspaces/${input.username}`, {
          id: { stringValue: input.username },
          slug: { stringValue: input.username },
          name: { stringValue: input.username },
          ownerUserId: { stringValue: input.uid },
          billingEmail: stringValue(input.email),
          freelancerType: { stringValue: freelancerType },
          currency: { stringValue: "INR" },
          timezone: { stringValue: "Asia/Kolkata" },
          createdAt: { stringValue: now },
          updatedAt: { stringValue: now }
        }),
        createWrite(env, `workspaces/${input.username}/members/${input.uid}`, {
          uid: { stringValue: input.uid },
          role: { stringValue: "owner" },
          createdAt: { stringValue: now }
        }),
        createWrite(env, `billingSubscriptions/${input.username}`, {
          workspaceId: { stringValue: input.username },
          userId: { stringValue: input.uid },
          plan: { stringValue: "pro" },
          trialPlan: { stringValue: "pro" },
          status: { stringValue: "trialing" },
          provider: { stringValue: "system" },
          interval: { stringValue: "monthly" },
          trialStartedAt: { stringValue: now },
          trialEndsAt: { stringValue: trialEndsAt },
          currentPeriodEnd: { stringValue: trialEndsAt },
          updatedAt: { stringValue: now }
        })
      ]);

      const profile: AuthProfile = {
        ...baseProfile(existing),
        name: existing.name,
        gender: existing.gender,
        dob: existing.dob,
        freelancerType,
        username: input.username,
        onboardingStatus: "needs_avatar",
        avatarUrl: existing?.avatarUrl
      };

      writeCachedProfile(env, input.uid, profile);
      return profile;
    },

    async completeAvatar(uid, avatarUrl) {
      const existing = await this.getProfile(uid);
      if (!existing?.username || !existing?.freelancerType || !existing?.name) {
        throw new Error("Missing profile data");
      }

      const fields: Record<string, FirestoreValue> = {
        onboardingStatus: { stringValue: "complete" }
      };
      if (avatarUrl) {
        fields.avatarUrl = { stringValue: avatarUrl };
      }

      await commit(env, [
        patchWrite(env, `users/${uid}`, fields)
      ]);

      const profile: AuthProfile = {
        ...baseProfile(existing),
        name: existing.name,
        gender: existing.gender,
        dob: existing.dob,
        freelancerType: existing.freelancerType,
        username: existing.username,
        onboardingStatus: "complete",
        avatarUrl: avatarUrl ?? existing.avatarUrl
      };

      writeCachedProfile(env, uid, profile);
      setFirebaseCustomClaims(env, uid, { username: existing.username, onboardingStatus: "complete" });
      return profile;
    },

    async updateProfile(uid, input) {
      const existing = await this.getProfile(uid);
      if (!existing) {
        throw new Error("Profile not found");
      }

      const fields: Record<string, FirestoreValue> = {};
      if (input.name !== undefined) fields.name = { stringValue: input.name };
      if (input.gender !== undefined) fields.gender = stringValue(input.gender);
      if (input.dob !== undefined) fields.dob = stringValue(input.dob);
      if (input.freelancerType !== undefined) fields.freelancerType = stringValue(input.freelancerType);
      if (input.avatarUrl !== undefined) fields.avatarUrl = stringValue(input.avatarUrl);

      if (Object.keys(fields).length > 0) {
        await commit(env, [patchWrite(env, `users/${uid}`, fields)]);
      }

      const profile: AuthProfile = {
        ...baseProfile(existing),
        name: input.name !== undefined ? input.name : existing.name,
        gender: input.gender !== undefined ? input.gender : existing.gender,
        dob: input.dob !== undefined ? input.dob : existing.dob,
        freelancerType: input.freelancerType !== undefined ? input.freelancerType : existing.freelancerType,
        username: existing.username,
        onboardingStatus: existing.onboardingStatus,
        avatarUrl: input.avatarUrl !== undefined ? input.avatarUrl : existing.avatarUrl
      };

      writeCachedProfile(env, uid, profile);
      return profile;
    }
  };
}
