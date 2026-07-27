import { firebaseAuth } from "./firebase";

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? "https://apifreelancer.centralee.com";

export class AdminApiError extends Error {
  constructor(message: string, readonly status: number) { super(message); }
}

export async function adminApi<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = await firebaseAuth.currentUser?.getIdToken();
  if (!token) throw new AdminApiError("Administrator authentication is required.", 401);
  const response = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      authorization: `Bearer ${token}`,
      "content-type": "application/json",
      ...init.headers
    }
  });
  const body = await response.json().catch(() => null) as { data?: T; error?: { message?: string } } | null;
  if (!response.ok) throw new AdminApiError(body?.error?.message ?? `Request failed (${response.status})`, response.status);
  return body?.data as T;
}

export interface Agency {
  id: string;
  brandName?: string;
  subdomain?: string;
  maxSeats: number;
  monthlyCostInr: number;
  suspended?: boolean;
  createdAt?: string;
}

export interface CreateAgencyInput {
  subdomain: string;
  brandName: string;
  ownerEmail: string;
  ownerName: string;
  maxSeats: number;
  notes?: string;
}

export interface AgencyDetail extends Agency {
  members: any[];
}

export interface AgencyConfig {
  maxSeats: number;
  brandName: string;
  logoUrl?: string;
  brandColor?: string;
  emailFooter?: string;
  suspended: boolean;
}

export async function listAgencies(token?: string): Promise<Agency[]> {
  return adminApi<Agency[]>("/v1/admin/agencies");
}

export async function createAgency(token: string | undefined, data: CreateAgencyInput): Promise<{workspaceId: string}> {
  return adminApi<{workspaceId: string}>("/v1/admin/agencies", {
    method: "POST",
    body: JSON.stringify(data)
  });
}

export async function getAgency(token: string | undefined, workspaceId: string): Promise<AgencyDetail> {
  return adminApi<AgencyDetail>(`/v1/admin/agencies/${workspaceId}`);
}

export async function updateAgency(token: string | undefined, workspaceId: string, data: Partial<AgencyConfig>): Promise<void> {
  await adminApi(`/v1/admin/agencies/${workspaceId}`, {
    method: "PATCH",
    body: JSON.stringify(data)
  });
}
