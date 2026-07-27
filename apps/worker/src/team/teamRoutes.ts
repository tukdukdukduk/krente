import { z } from 'zod';
import { agencyPermissionsSchema, sendAgencyInviteSchema, type AgencyPermissions } from '@centralee/shared';
import type { Env } from '../env';
import { errorResponse, jsonResponse } from '../responses';
import { verifyFirebaseToken as defaultVerifyFirebaseToken } from '../auth/firebaseIdentity';
import { createFirestoreAuthStore } from '../auth/firestoreAuthStore';
import { workspaceContext } from '../growth/growthRoutes';
import {
  getAgencyConfig,
  getAgencyOwnerUid,
  getAgencyMembers,
  createAgencyInvite,
  updateMemberPermissions,
  removeMember,
  countActiveMembers
} from '../agency/agencyStore';
import { agencyInviteEmail } from '../mail/workspaceEmailTemplates';
import { sendWorkspaceEmail as defaultSendWorkspaceEmail } from '../mail/zeptomail';
import { getGoogleAccessToken } from '../auth/googleAccessToken'; // Ensure crypto.subtle can be used

type TeamRouteDependencies = {
  verifyFirebaseToken?: typeof defaultVerifyFirebaseToken;
  sendWorkspaceEmail?: typeof defaultSendWorkspaceEmail;
};

async function sha256hex(text: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
}

function pathParts(pathname: string) {
  return pathname.split('/').filter(Boolean);
}

async function jsonBody(request: Request) {
  return request.json().catch(() => null);
}

export async function routeTeamRequest(
  request: Request,
  env: Env,
  dependencies: TeamRouteDependencies = {}
): Promise<Response> {
  const url = new URL(request.url);
  const verifyFirebaseToken = dependencies.verifyFirebaseToken ?? defaultVerifyFirebaseToken;
  const sendWorkspaceEmail = dependencies.sendWorkspaceEmail ?? defaultSendWorkspaceEmail;
  const authStore = createFirestoreAuthStore(env);
  const context = await workspaceContext(request, env, verifyFirebaseToken, authStore);

  if (context instanceof Response) {
    return context;
  }

  const { user, workspaceId } = context;
  const parts = pathParts(url.pathname);

  // Helper to verify if caller is an owner
  const checkOwner = async () => {
    const config = await getAgencyConfig(env, workspaceId);
    const members = await getAgencyMembers(env, workspaceId);
    const me = members.find(m => m.uid === user.uid);
    const ownerUid = await getAgencyOwnerUid(env, workspaceId);
    if (me?.role !== 'owner' && config?.ownerUid !== user.uid && ownerUid !== user.uid && config?.ownerEmail?.toLowerCase() !== user.email?.toLowerCase()) {
      return errorResponse('forbidden', 'Only workspace owners can perform this action.', 403);
    }
    return null;
  };

  try {
    if (url.pathname === '/api/team/members') {
      if (request.method !== 'GET') {
        return errorResponse('method_not_allowed', 'Use GET for members list.', 405);
      }
      const ownerError = await checkOwner();
      if (ownerError) return ownerError;
      const members = await getAgencyMembers(env, workspaceId);
      return jsonResponse(members);
    }

    if (url.pathname === '/api/team/invite') {
      if (request.method !== 'POST') {
        return errorResponse('method_not_allowed', 'Use POST to send invite.', 405);
      }

      const ownerError = await checkOwner();
      if (ownerError) return ownerError;

      const parsed = sendAgencyInviteSchema.safeParse(await jsonBody(request));
      if (!parsed.success) {
        return errorResponse('validation_error', 'Invalid invite payload.', 400);
      }

      const activeCount = await countActiveMembers(env, workspaceId);
      const config = await getAgencyConfig(env, workspaceId);
      const maxSeats = config?.maxSeats ?? 1;

      if (activeCount >= maxSeats) {
        return errorResponse('forbidden', 'Seat limit reached. Upgrade your plan to add more members.', 403);
      }

      const inviteToken = Array.from(crypto.getRandomValues(new Uint8Array(32)))
        .map(b => b.toString(16).padStart(2, '0')).join('');
      const tokenHash = await sha256hex(inviteToken);
      
      const expiresInHours = 72;
      const expiresAt = new Date(Date.now() + expiresInHours * 3600000).toISOString();

      await createAgencyInvite(env, workspaceId, {
        email: parsed.data.email,
        name: parsed.data.name,
        permissions: parsed.data.permissions,
        inviteToken: tokenHash,
        expiresAt
      });

      const profile = await authStore.getProfile(user.uid);
      const inviterName = profile?.name ?? 'A team member';
      const agencyBrandName = config?.brandName ?? workspaceId;

      const inviteUrl = `${env.PUBLIC_APP_URL}/join?token=${inviteToken}`;
      const emailTemplate = agencyInviteEmail({
        recipientName: parsed.data.name ?? parsed.data.email.split('@')[0],
        agencyBrandName,
        inviterName,
        inviteUrl,
        expiresInHours
      });

      await sendWorkspaceEmail(env, {
        to: parsed.data.email,
        subject: emailTemplate.subject,
        html: emailTemplate.html,
        text: emailTemplate.text,
        workspaceId,
        category: 'agency_invite'
      });

      return jsonResponse({ success: true, email: parsed.data.email });
    }

    // PATCH /api/team/members/:uid
    if (parts[0] === 'api' && parts[1] === 'team' && parts[2] === 'members' && parts[3] && parts.length === 4) {
      if (request.method === 'PATCH') {
        const ownerError = await checkOwner();
        if (ownerError) return ownerError;

        const body = await jsonBody(request) as { permissions?: unknown } | null;
        const parsed = agencyPermissionsSchema.safeParse(body?.permissions);
        if (!parsed.success) {
           return errorResponse('validation_error', 'Invalid permissions.', 400);
        }

        await updateMemberPermissions(env, workspaceId, parts[3], parsed.data as AgencyPermissions);
        return jsonResponse({ success: true });
      }

      if (request.method === 'DELETE') {
        const ownerError = await checkOwner();
        if (ownerError) return ownerError;

        if (parts[3] === user.uid) {
           return errorResponse('forbidden', 'You cannot remove yourself.', 403);
        }

        await removeMember(env, workspaceId, parts[3]);
        return jsonResponse({ success: true });
      }
      
      return errorResponse('method_not_allowed', 'Use PATCH or DELETE.', 405);
    }

    if (url.pathname === '/api/team/config') {
      if (request.method !== 'GET') {
        return errorResponse('method_not_allowed', 'Use GET for config.', 405);
      }
      const config = await getAgencyConfig(env, workspaceId);
      return jsonResponse(config ?? { workspaceId });
    }

    return errorResponse('not_found', 'Team route not found.', 404, { path: url.pathname });
  } catch (err) {
    console.error('[teamRoutes] error:', err instanceof Error ? err.message : err);
    return errorResponse('internal_error', 'Could not complete the request.', 500);
  }
}
