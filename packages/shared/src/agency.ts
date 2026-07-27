// Agency module permission keys
export const agencyModuleKeys = [
  'leads',
  'crm',
  'pipeline',
  'projects',
  'proposals',
  'contracts',
  'invoices',
  'payments',
  'storage',
  'community',
] as const;

export type AgencyModuleKey = typeof agencyModuleKeys[number];

export type AgencyPermissions = Record<AgencyModuleKey, boolean>;

export type AgencyRole = 'owner' | 'member';

export type AgencyInviteStatus = 'pending' | 'accepted' | 'expired';

export type AgencyMember = {
  uid: string;
  email: string;
  username: string | null;
  name: string | null;
  role: AgencyRole;
  permissions: AgencyPermissions;
  inviteStatus: AgencyInviteStatus;
  invitedAt: string;
  acceptedAt: string | null;
};

export type AgencyWorkspaceConfig = {
  workspaceId: string;
  agencyMode: boolean;
  subdomain: string; // e.g. 'nameofagency'
  brandName: string;
  logoUrl: string | null;
  brandColor: string | null; // CSS hex e.g. '#2563eb'
  maxSeats: number;
  ownerEmail: string | null;
  ownerUid: string | null;
  emailFooter: string | null;
  agencyEnabledAt: string;
};

export const defaultAgencyPermissions: AgencyPermissions = {
  leads: true,
  crm: true,
  pipeline: true,
  projects: true,
  proposals: true,
  contracts: true,
  invoices: true,
  payments: false,
  storage: true,
  community: false,
};

// Zod schemas
import { z } from 'zod';

export const agencyPermissionsSchema = z.object({
  leads: z.boolean(),
  crm: z.boolean(),
  pipeline: z.boolean(),
  projects: z.boolean(),
  proposals: z.boolean(),
  contracts: z.boolean(),
  invoices: z.boolean(),
  payments: z.boolean(),
  storage: z.boolean(),
  community: z.boolean(),
});

export const sendAgencyInviteSchema = z.object({
  email: z.string().trim().email(),
  name: z.string().trim().min(2).max(100).optional(),
  permissions: agencyPermissionsSchema,
});

export const acceptAgencyInviteSchema = z.object({
  token: z.string().min(1),
  password: z.string().min(8).max(128),
  username: z.string().min(3).max(30).regex(/^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/, 'Use lowercase letters, numbers, and hyphens only.'),
});

export type SendAgencyInviteInput = z.infer<typeof sendAgencyInviteSchema>;
export type AcceptAgencyInviteInput = z.infer<typeof acceptAgencyInviteSchema>;

export type AgencyInviteTokenPayload = {
  workspaceId: string;
  email: string;
  permissions: AgencyPermissions;
  issuedAt: number;
  expiresAt: number;
};
