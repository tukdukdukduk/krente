import type { Env } from '../env';
import type { AgencyMember, AgencyPermissions, AgencyWorkspaceConfig, AgencyInviteTokenPayload } from '@centralee/shared';
import { getGoogleAccessToken } from '../auth/googleAccessToken';

type FirestoreValue =
  | { stringValue: string }
  | { booleanValue: boolean }
  | { integerValue: string }
  | { nullValue: null }
  | { mapValue: { fields: Record<string, FirestoreValue> } };

type FirestoreDocument = {
  name: string;
  fields?: Record<string, FirestoreValue>;
};

function documentsBase(env: Env) {
  return `https://firestore.googleapis.com/v1/projects/${env.FIREBASE_PROJECT_ID}/databases/(default)/documents`;
}

function documentName(env: Env, path: string) {
  return `projects/${env.FIREBASE_PROJECT_ID}/databases/(default)/documents/${path}`;
}

async function firestoreFetch(env: Env, path: string, init: RequestInit = {}) {
  const token = await getGoogleAccessToken(env, 'https://www.googleapis.com/auth/datastore');
  return fetch(`${documentsBase(env)}${path}`, {
    ...init,
    headers: {
      authorization: `Bearer ${token}`,
      'content-type': 'application/json',
      ...init.headers
    }
  });
}

async function getDocument(env: Env, path: string): Promise<FirestoreDocument | null> {
  const response = await firestoreFetch(env, `/${path}`);
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`Firestore get ${path} failed with ${response.status}`);
  return (await response.json()) as FirestoreDocument;
}

async function commit(env: Env, writes: unknown[]) {
  const token = await getGoogleAccessToken(env, 'https://www.googleapis.com/auth/datastore');
  const response = await fetch(`${documentsBase(env)}:commit`, {
    method: 'POST',
    headers: {
      authorization: `Bearer ${token}`,
      'content-type': 'application/json'
    },
    body: JSON.stringify({ writes })
  });
  if (!response.ok) throw new Error(`Firestore commit failed with ${response.status}`);
}

function stringValue(value: string | undefined | null): FirestoreValue {
  return value ? { stringValue: value } : { nullValue: null };
}

function booleanValue(value: boolean | undefined | null): FirestoreValue {
  return typeof value === 'boolean' ? { booleanValue: value } : { nullValue: null };
}

function integerValue(value: number | undefined | null): FirestoreValue {
  return typeof value === 'number' ? { integerValue: String(value) } : { nullValue: null };
}

function mapValue(fields: Record<string, FirestoreValue>): FirestoreValue {
  return { mapValue: { fields } };
}

function readString(fields: Record<string, FirestoreValue> | undefined, key: string) {
  const value = fields?.[key];
  return value && 'stringValue' in value ? value.stringValue : undefined;
}

function readBoolean(fields: Record<string, FirestoreValue> | undefined, key: string) {
  const value = fields?.[key];
  return value && 'booleanValue' in value ? value.booleanValue : undefined;
}

function readNumber(fields: Record<string, FirestoreValue> | undefined, key: string) {
  const value = fields?.[key];
  return value && 'integerValue' in value ? Number(value.integerValue) : undefined;
}

function readMap(fields: Record<string, FirestoreValue> | undefined, key: string) {
  const value = fields?.[key];
  return value && 'mapValue' in value ? value.mapValue.fields : undefined;
}

function parsePermissions(fields: Record<string, FirestoreValue> | undefined): AgencyPermissions {
  if (!fields) return {} as AgencyPermissions;
  return {
    leads: readBoolean(fields, 'leads') ?? false,
    crm: readBoolean(fields, 'crm') ?? false,
    pipeline: readBoolean(fields, 'pipeline') ?? false,
    projects: readBoolean(fields, 'projects') ?? false,
    proposals: readBoolean(fields, 'proposals') ?? false,
    contracts: readBoolean(fields, 'contracts') ?? false,
    invoices: readBoolean(fields, 'invoices') ?? false,
    payments: readBoolean(fields, 'payments') ?? false,
    storage: readBoolean(fields, 'storage') ?? false,
    community: readBoolean(fields, 'community') ?? false,
  };
}

function encodePermissions(permissions: AgencyPermissions): FirestoreValue {
  return mapValue({
    leads: booleanValue(permissions.leads),
    crm: booleanValue(permissions.crm),
    pipeline: booleanValue(permissions.pipeline),
    projects: booleanValue(permissions.projects),
    proposals: booleanValue(permissions.proposals),
    contracts: booleanValue(permissions.contracts),
    invoices: booleanValue(permissions.invoices),
    payments: booleanValue(permissions.payments),
    storage: booleanValue(permissions.storage),
    community: booleanValue(permissions.community),
  });
}

function writeDocument(env: Env, path: string, fields: Record<string, FirestoreValue>) {
  return {
    update: {
      name: documentName(env, path),
      fields
    }
  };
}

function updateWrite(env: Env, path: string, fields: Record<string, FirestoreValue>) {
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

export async function getAgencyConfig(env: Env, workspaceId: string): Promise<AgencyWorkspaceConfig | null> {
  const doc = await getDocument(env, `agencyConfig/${workspaceId}`);
  if (!doc?.fields) return null;
  return {
    workspaceId: readString(doc.fields, 'workspaceId') ?? workspaceId,
    agencyMode: readBoolean(doc.fields, 'agencyMode') ?? false,
    subdomain: readString(doc.fields, 'subdomain') ?? '',
    brandName: readString(doc.fields, 'brandName') ?? '',
    logoUrl: readString(doc.fields, 'logoUrl') ?? null,
    brandColor: readString(doc.fields, 'brandColor') ?? null,
    maxSeats: readNumber(doc.fields, 'maxSeats') ?? 1,
    ownerEmail: readString(doc.fields, 'ownerEmail') ?? null,
    ownerUid: readString(doc.fields, 'ownerUid') ?? null,
    emailFooter: readString(doc.fields, 'emailFooter') ?? null,
    agencyEnabledAt: readString(doc.fields, 'agencyEnabledAt') ?? '',
  };
}

export async function getAgencyOwnerUid(env: Env, workspaceId: string): Promise<string | null> {
  const workspace = await getDocument(env, `workspaces/${workspaceId}`);
  return readString(workspace?.fields, 'ownerUserId') ?? null;
}

export async function getAgencyMembers(env: Env, workspaceId: string): Promise<AgencyMember[]> {
  const response = await firestoreFetch(env, `:runQuery`, {
    method: 'POST',
    body: JSON.stringify({
      structuredQuery: {
        from: [{ collectionId: 'agencyMembers' }],
        where: {
          fieldFilter: {
            field: { fieldPath: 'workspaceId' },
            op: 'EQUAL',
            value: { stringValue: workspaceId }
          }
        }
      }
    })
  });
  if (!response.ok) throw new Error(`Firestore query failed with ${response.status}`);
  const data = await response.json() as any[];
  return data.map(item => {
    const doc = item.document as FirestoreDocument;
    if (!doc?.fields) return null;
    if (readBoolean(doc.fields, 'disabled')) return null; // filter disabled
    return {
      uid: readString(doc.fields, 'uid') ?? '',
      email: readString(doc.fields, 'email') ?? '',
      username: readString(doc.fields, 'username') ?? null,
      name: readString(doc.fields, 'name') ?? null,
      role: readString(doc.fields, 'role') as any,
      permissions: parsePermissions(readMap(doc.fields, 'permissions')),
      inviteStatus: readString(doc.fields, 'inviteStatus') as any,
      invitedAt: readString(doc.fields, 'invitedAt') ?? '',
      acceptedAt: readString(doc.fields, 'acceptedAt') ?? null,
    };
  }).filter(Boolean) as AgencyMember[];
}

export async function getAgencyMember(env: Env, workspaceId: string, uid: string): Promise<AgencyMember | null> {
  const doc = await getDocument(env, `agencyMembers/${workspaceId}_${uid}`);
  if (!doc?.fields) return null;
  if (readBoolean(doc.fields, 'disabled')) return null;
  return {
    uid: readString(doc.fields, 'uid') ?? '',
    email: readString(doc.fields, 'email') ?? '',
    username: readString(doc.fields, 'username') ?? null,
    name: readString(doc.fields, 'name') ?? null,
    role: readString(doc.fields, 'role') as any,
    permissions: parsePermissions(readMap(doc.fields, 'permissions')),
    inviteStatus: readString(doc.fields, 'inviteStatus') as any,
    invitedAt: readString(doc.fields, 'invitedAt') ?? '',
    acceptedAt: readString(doc.fields, 'acceptedAt') ?? null,
  };
}

export async function createAgencyInvite(env: Env, workspaceId: string, invite: {
  email: string;
  name?: string;
  permissions: AgencyPermissions;
  inviteToken: string;
  expiresAt: string;
}): Promise<void> {
  const invitedAt = new Date().toISOString();
  await commit(env, [
    writeDocument(env, `agencyInvites/${invite.inviteToken}`, {
      workspaceId: stringValue(workspaceId),
      email: stringValue(invite.email.toLowerCase()),
      permissions: encodePermissions(invite.permissions),
      expiresAt: stringValue(invite.expiresAt),
      used: booleanValue(false)
    }),
    writeDocument(env, `agencyMembers/${workspaceId}_${invite.email.toLowerCase()}`, {
      workspaceId: stringValue(workspaceId),
      uid: stringValue(''), // placeholder until accepted
      email: stringValue(invite.email.toLowerCase()),
      name: stringValue(invite.name),
      role: stringValue('member'),
      permissions: encodePermissions(invite.permissions),
      inviteStatus: stringValue('pending'),
      invitedAt: stringValue(invitedAt),
    })
  ]);
}

export async function acceptAgencyInvite(env: Env, workspaceId: string, email: string, uid: string, username: string, permissions: AgencyPermissions): Promise<void> {
  const acceptedAt = new Date().toISOString();
  await commit(env, [
    writeDocument(env, `agencyMembers/${workspaceId}_${uid}`, {
      workspaceId: stringValue(workspaceId),
      uid: stringValue(uid),
      email: stringValue(email),
      username: stringValue(username),
      role: stringValue('member'),
      permissions: encodePermissions(permissions),
      inviteStatus: stringValue('accepted'),
      acceptedAt: stringValue(acceptedAt),
    }),
    updateWrite(env, `agencyMembers/${workspaceId}_${email.toLowerCase()}`, {
      disabled: booleanValue(true)
    })
  ]);
}

export async function findPendingInviteByToken(env: Env, tokenHash: string): Promise<{ workspaceId: string; email: string; permissions: AgencyPermissions; expiresAt: string } | null> {
  const doc = await getDocument(env, `agencyInvites/${tokenHash}`);
  if (!doc?.fields) return null;
  if (readBoolean(doc.fields, 'used')) return null;
  return {
    workspaceId: readString(doc.fields, 'workspaceId') ?? '',
    email: readString(doc.fields, 'email') ?? '',
    permissions: parsePermissions(readMap(doc.fields, 'permissions')),
    expiresAt: readString(doc.fields, 'expiresAt') ?? '',
  };
}

export async function updateMemberPermissions(env: Env, workspaceId: string, uid: string, permissions: AgencyPermissions): Promise<void> {
  await commit(env, [
    updateWrite(env, `agencyMembers/${workspaceId}_${uid}`, {
      permissions: encodePermissions(permissions)
    })
  ]);
}

export async function removeMember(env: Env, workspaceId: string, uid: string): Promise<void> {
  await commit(env, [
    updateWrite(env, `agencyMembers/${workspaceId}_${uid}`, {
      disabled: booleanValue(true)
    })
  ]);
}

export async function countActiveMembers(env: Env, workspaceId: string): Promise<number> {
  const members = await getAgencyMembers(env, workspaceId);
  return members.length;
}
