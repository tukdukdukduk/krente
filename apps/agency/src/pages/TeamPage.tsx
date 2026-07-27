import React, { FormEvent, useEffect, useState } from "react";
import { useAuth } from "../auth/AuthProvider";
import { apiGet, apiPost, apiPatch, apiDelete } from "../lib/apiClient";
import {
  AgencyMember,
  AgencyPermissions,
  agencyModuleKeys,
  defaultAgencyPermissions,
} from "@centralee/shared";
import {
  Users,
  ShieldCheck,
  Mail,
  Trash2,
  Edit3,
  Plus,
  AlertCircle,
  XCircle,
  CheckCircle2,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "../components/ui/dialog";
import { Button } from "../components/ui/button";

export function TeamPage() {
  const { token, session } = useAuth();
  const role = session?.workspace?.role;
  const isOwner = role === "owner";
  
  const [members, setMembers] = useState<AgencyMember[]>([]);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  
  const [isInviteOpen, setIsInviteOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteName, setInviteName] = useState("");
  const [invitePermissions, setInvitePermissions] = useState<AgencyPermissions>(defaultAgencyPermissions);
  
  const [editMemberUid, setEditMemberUid] = useState<string | null>(null);
  const [editPermissions, setEditPermissions] = useState<AgencyPermissions>(defaultAgencyPermissions);

  useEffect(() => {
    if (token && isOwner) {
      loadMembers();
    }
  }, [token, isOwner]);

  async function loadMembers() {
    if (!token) return;
    try {
      const data = await apiGet<AgencyMember[]>("/api/team/members", token);
      setMembers(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load team members");
    }
  }

  async function handleInvite(e: FormEvent) {
    e.preventDefault();
    if (!token) return;
    setIsLoading(true);
    setError("");
    try {
      await apiPost("/api/team/invite", { email: inviteEmail, name: inviteName, permissions: invitePermissions }, token);
      setStatus("Invite sent successfully!");
      setIsInviteOpen(false);
      setInviteEmail("");
      setInviteName("");
      setInvitePermissions(defaultAgencyPermissions);
      await loadMembers();
      setTimeout(() => setStatus(""), 4000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to send invite");
    } finally {
      setIsLoading(false);
    }
  }

  async function handleEdit(e: FormEvent) {
    e.preventDefault();
    if (!token || !editMemberUid) return;
    setIsLoading(true);
    setError("");
    try {
      await apiPatch(`/api/team/members/${editMemberUid}`, { permissions: editPermissions }, token);
      setStatus("Permissions updated successfully!");
      setIsEditOpen(false);
      setEditMemberUid(null);
      await loadMembers();
      setTimeout(() => setStatus(""), 4000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update permissions");
    } finally {
      setIsLoading(false);
    }
  }

  async function handleRemove(uid: string) {
    if (!token || !window.confirm("Are you sure you want to remove this member?")) return;
    setError("");
    try {
      await apiDelete(`/api/team/members/${uid}`, token);
      setStatus("Member removed successfully!");
      await loadMembers();
      setTimeout(() => setStatus(""), 4000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to remove member");
    }
  }

  function openEdit(member: AgencyMember) {
    setEditMemberUid(member.uid);
    setEditPermissions(member.permissions);
    setIsEditOpen(true);
  }

  if (!isOwner) {
    return (
      <div className="flex h-full min-h-[50vh] flex-col items-center justify-center text-center">
        <ShieldCheck className="mx-auto h-12 w-12 text-rose-500 mb-4" />
        <h2 className="text-2xl font-bold text-foreground">Access Denied</h2>
        <p className="mt-2 text-muted-foreground">You do not have permission to view the team settings. Only workspace owners can access this page.</p>
      </div>
    );
  }

  const maxSeats = session?.workspace?.maxSeats ?? 5; // Default fallback if not available
  const usedSeats = members.length;

  return (
    <section className="space-y-8 pb-12">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-border/60 pb-6">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-primary bg-primary/10 px-2.5 py-0.5 rounded-full">
              <Users className="h-3 w-3" /> System
            </span>
          </div>
          <h2 className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-foreground">Team Members</h2>
          <p className="mt-1 text-sm text-muted-foreground max-w-2xl">
            Manage agency team members, permissions, and seat limits.
          </p>
        </div>
        <div className="flex items-center gap-4 shrink-0">
          <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground bg-muted px-3 py-1.5 rounded-lg border border-border/60">
            <Users className="h-4 w-4" />
            <span>{usedSeats} / {maxSeats} seats used</span>
          </div>
          <Button
            onClick={() => setIsInviteOpen(true)}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground shadow-md hover:bg-primary/90 transition-all"
          >
            <Plus className="h-4 w-4" />
            Invite Member
          </Button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700 flex items-center justify-between">
          <span>{error}</span>
          <button onClick={() => setError("")} className="text-rose-500 hover:text-rose-700">
            <XCircle className="h-4 w-4" />
          </button>
        </div>
      )}

      {status && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700 flex items-center justify-between">
          <span className="flex items-center gap-2 font-semibold">
            <CheckCircle2 className="h-4 w-4 text-emerald-600" /> {status}
          </span>
          <button onClick={() => setStatus("")} className="text-emerald-500 hover:text-emerald-700">
            <XCircle className="h-4 w-4" />
          </button>
        </div>
      )}

      <div className="rounded-2xl border border-border/80 bg-card shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm border-collapse">
            <thead className="bg-muted/40 text-xs font-bold uppercase tracking-wider text-muted-foreground border-b border-border/60">
              <tr>
                <th className="px-5 py-3.5">Member</th>
                <th className="px-5 py-3.5">Role & Status</th>
                <th className="px-5 py-3.5">Permissions</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {members.map(member => (
                <tr key={member.uid} className="group hover:bg-muted/30 transition-colors">
                  <td className="px-5 py-4">
                    <div className="font-bold text-foreground">{member.name || "Unknown"}</div>
                    <div className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                      <Mail className="h-3 w-3" /> {member.email}
                    </div>
                    {member.username && (
                      <div className="text-xs text-muted-foreground mt-0.5">@{member.username}</div>
                    )}
                  </td>
                  <td className="px-5 py-4">
                    <div className="space-y-1">
                      <span className="inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-wider bg-muted px-2 py-0.5 rounded-full border border-border/50">
                        {member.role}
                      </span>
                      <div className="text-[11px] text-muted-foreground capitalize">
                        Status: {member.inviteStatus}
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-4">
                    <div className="flex flex-wrap gap-1">
                      {agencyModuleKeys.map(key => (
                        member.permissions[key] ? (
                          <span key={key} className="inline-flex items-center gap-1 rounded-md bg-emerald-500/10 px-2 py-0.5 text-[10px] font-medium text-emerald-700 border border-emerald-500/20 capitalize">
                            {key}
                          </span>
                        ) : null
                      ))}
                    </div>
                  </td>
                  <td className="px-5 py-4 text-right">
                    <div className="flex min-w-[176px] items-center justify-end gap-2">
                      <button
                        onClick={() => openEdit(member)}
                        className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-border bg-background px-3 text-xs font-semibold text-foreground transition-colors hover:bg-muted"
                      >
                        <Edit3 className="h-4 w-4" /> Edit
                      </button>
                      <button
                        onClick={() => handleRemove(member.uid)}
                        className="inline-flex min-h-10 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold text-[#8B2B2B] transition-colors hover:bg-rose-50"
                      >
                        <Trash2 className="h-4 w-4" /> Remove
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {members.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-5 py-10 text-center text-muted-foreground">
                    No team members found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Dialog open={isInviteOpen} onOpenChange={setIsInviteOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Invite Team Member</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleInvite} className="space-y-4">
            <div>
              <label className="text-xs font-semibold block mb-1">Email</label>
              <input type="email" required value={inviteEmail} onChange={e => setInviteEmail(e.target.value)} className="w-full rounded-xl border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20" />
            </div>
            <div>
              <label className="text-xs font-semibold block mb-1">Name (Optional)</label>
              <input type="text" value={inviteName} onChange={e => setInviteName(e.target.value)} className="w-full rounded-xl border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20" />
            </div>
            <div>
              <label className="text-xs font-semibold block mb-2">Permissions</label>
              <div className="grid grid-cols-2 gap-2">
                {agencyModuleKeys.map(key => (
                  <label key={key} className="flex items-center gap-2 text-xs font-medium cursor-pointer">
                    <input 
                      type="checkbox" 
                      checked={invitePermissions[key]} 
                      onChange={e => setInvitePermissions(p => ({ ...p, [key]: e.target.checked }))}
                      className="rounded border-input text-primary focus:ring-primary"
                    />
                    <span className="capitalize">{key}</span>
                  </label>
                ))}
              </div>
            </div>
            <div className="pt-4">
              <Button type="submit" disabled={isLoading} className="w-full">
                {isLoading ? "Sending..." : "Send Invite"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Edit Permissions</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleEdit} className="space-y-4">
            <div>
              <label className="text-xs font-semibold block mb-2">Permissions</label>
              <div className="grid grid-cols-2 gap-2">
                {agencyModuleKeys.map(key => (
                  <label key={key} className="flex items-center gap-2 text-xs font-medium cursor-pointer">
                    <input 
                      type="checkbox" 
                      checked={editPermissions[key]} 
                      onChange={e => setEditPermissions(p => ({ ...p, [key]: e.target.checked }))}
                      className="rounded border-input text-primary focus:ring-primary"
                    />
                    <span className="capitalize">{key}</span>
                  </label>
                ))}
              </div>
            </div>
            <div className="pt-4">
              <Button type="submit" disabled={isLoading} className="w-full">
                {isLoading ? "Saving..." : "Save Changes"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </section>
  );
}
