import type { AuthSession } from "@centralee/shared";
import { FormEvent, useState, useRef, useCallback, useEffect } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../auth/AuthProvider";
import { apiGet, apiPatch, apiPost } from "../lib/apiClient";
import { firebaseAuth } from "../lib/firebase";
import Cropper from "react-easy-crop";
import imageCompression from "browser-image-compression";
import { User, Image as ImageIcon, Briefcase, CheckCircle2, XCircle, Save, Sparkles, Loader2, ShieldCheck, Mail, CreditCard, Globe2, HardDrive, Upload } from "lucide-react";
import { freelancerTypeLabels, freelancerTypes, type FreelancerType } from "@centralee/shared";
import { authorizeGoogleDrive, linkGoogleAccount, unlinkGoogleAccount, switchGoogleAccount, requestEmailChange } from "../auth/authActions";
import { Button } from "../components/ui/button";
import { sanitizePersonNameInput } from "../lib/inputValidation";
import { useBilling } from "../billing/BillingProvider";
import { PlanBadge } from "../components/billing/PlanBadge";
import { UsageMeter } from "../components/billing/UsageMeter";
import {
  createGoogleDriveFolder,
  getGoogleDriveFile,
  type GoogleDriveFileRecord,
  uploadToGoogleDrive
} from "../lib/googleDrive";

const genderOptions = [
  { value: "male", label: "Male" },
  { value: "female", label: "Female" },
  { value: "other", label: "Other" },
  { value: "prefer_not_to_say", label: "Rather not say" },
];

export function AccountPage() {
  const { session, token, refreshSession, firebaseUser } = useAuth();
  
  const [name, setName] = useState(session?.profile?.name || "");
  const [gender, setGender] = useState(session?.profile?.gender || "");
  const [dob, setDob] = useState(session?.profile?.dob || "");
  const [freelancerType, setFreelancerType] = useState<FreelancerType | "">(session?.profile?.freelancerType || "");
  
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const [isLinkingGoogle, setIsLinkingGoogle] = useState(false);
  const [isChangingEmail, setIsChangingEmail] = useState(false);
  const [showEmailModal, setShowEmailModal] = useState(false);
  const [newEmail, setNewEmail] = useState("");
  const { context: billingCtx, refreshBilling } = useBilling();
  const [isCancelling, setIsCancelling] = useState(false);
  const [isResuming, setIsResuming] = useState(false);
  const [wordpressConnection, setWordpressConnection] = useState<{ endpoint: string; workspaceId: string; secret: string } | null>(null);
  const [isCreatingWordpressConnection, setIsCreatingWordpressConnection] = useState(false);
  const [driveFiles, setDriveFiles] = useState<GoogleDriveFileRecord[]>([]);
  const [driveAccessToken, setDriveAccessToken] = useState("");
  const [driveFolderId, setDriveFolderId] = useState("");
  const [isConnectingDrive, setIsConnectingDrive] = useState(false);
  const [isUploadingDriveFile, setIsUploadingDriveFile] = useState(false);
  const driveFileInputRef = useRef<HTMLInputElement>(null);

  const hasActiveBilling = billingCtx && ["active", "past_due", "trialing"].includes(billingCtx.status);
  const nextMonthStart = () => { const d = new Date(); return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1)).toISOString(); };

  const providers = firebaseUser?.providerData.map(p => p.providerId) || [];
  const googleProvider = firebaseUser?.providerData.find(p => p.providerId === "google.com");
  const hasGoogleLinked = providers.includes("google.com");
  const hasPasswordLinked = providers.includes("password");

  useEffect(() => {
    if (!token) return;
    apiGet<GoogleDriveFileRecord[]>("/v1/integrations/google-drive/files", token)
      .then((files) => setDriveFiles(files.filter((file) => file.kind === "general")))
      .catch(() => {});
    apiGet<{ id: string } | null>("/v1/integrations/google-drive/folder", token).then((folder) => setDriveFolderId(folder?.id ?? "")).catch(() => {});
  }, [token]);

  async function handleLinkGoogle() {
    setIsLinkingGoogle(true);
    setError("");
    try {
      await linkGoogleAccount();
      await refreshSession();
      setStatus("Google account linked successfully!");
      setTimeout(() => setStatus(""), 4000);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to link Google account.");
    } finally {
      setIsLinkingGoogle(false);
    }
  }

  async function handleUnlinkGoogle() {
    setIsLinkingGoogle(true);
    setError("");
    try {
      await unlinkGoogleAccount();
      await refreshSession();
      setStatus("Google account unlinked.");
      setTimeout(() => setStatus(""), 4000);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to unlink Google account.");
    } finally {
      setIsLinkingGoogle(false);
    }
  }

  async function handleSwitchGoogle() {
    setIsLinkingGoogle(true);
    setError("");
    try {
      await switchGoogleAccount();
      await refreshSession();
      setStatus("Google account switched successfully!");
      setTimeout(() => setStatus(""), 4000);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to switch Google account.");
    } finally {
      setIsLinkingGoogle(false);
    }
  }

  async function createWordpressConnection() {
    if (!token) return;
    setIsCreatingWordpressConnection(true);
    setError("");
    try {
      setWordpressConnection(await apiPost("/v1/integrations/wordpress", {}, token));
      setStatus("WordPress connection created. Copy the key now—it will not be shown again.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not create the WordPress connection.");
    } finally {
      setIsCreatingWordpressConnection(false);
    }
  }

  async function uploadDriveFile(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file || !token || !driveAccessToken) return;
    setIsUploadingDriveFile(true);
    setError("");
    try {
      const uploaded = await uploadToGoogleDrive(driveAccessToken, driveFolderId, file);
      const saved = await apiPost<GoogleDriveFileRecord>(
        "/v1/integrations/google-drive/files",
        { ...uploaded, kind: "general" },
        token
      );
      setDriveFiles((files) => [saved, ...files]);
      setStatus(`${file.name} is in your Google Drive.`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not upload the file to Google Drive.");
    } finally {
      event.target.value = "";
      setIsUploadingDriveFile(false);
    }
  }

  async function connectGoogleDrive() {
    if (!token) return;
    setIsConnectingDrive(true);
    setError("");
    try {
      const accessToken = await authorizeGoogleDrive();
      setDriveAccessToken(accessToken);
      let currentFolderId = driveFolderId;
      if (currentFolderId) {
        try {
          const folder = await getGoogleDriveFile(accessToken, currentFolderId);
          if (folder.trashed) currentFolderId = "";
        } catch {
          currentFolderId = "";
        }
      }
      if (!currentFolderId) {
        const folder = await createGoogleDriveFolder(accessToken, "Centralee");
        await apiPost<{ id: string }>("/v1/integrations/google-drive/folder", folder, token);
        setDriveFolderId(folder.id);
      } else {
        setDriveFolderId(currentFolderId);
      }
      setStatus("Google Drive connected. Choose a file to upload.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not connect Google Drive.");
    } finally {
      setIsConnectingDrive(false);
    }
  }

  async function handleChangeEmail(e: FormEvent) {
    e.preventDefault();
    if (!newEmail || !newEmail.includes("@")) return;
    setIsChangingEmail(true);
    setError("");
    try {
      await requestEmailChange(newEmail);
      setStatus("Verification link sent! Please check your new email inbox to confirm.");
      setTimeout(() => setStatus(""), 6000);
      setShowEmailModal(false);
      setNewEmail("");
    } catch (err: any) {
      if (err.code === "auth/requires-recent-login") {
        setError("For security, you must log out and log back in to change your email.");
      } else {
        setError(err instanceof Error ? err.message : "Failed to initiate email change.");
      }
    } finally {
      setIsChangingEmail(false);
    }
  }

  const [imageSrc, setImageSrc] = useState<string | null>(null);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<{width: number; height: number; x: number; y: number} | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const onCropComplete = useCallback((_croppedArea: any, croppedAreaPixels: any) => {
    setCroppedAreaPixels(croppedAreaPixels);
  }, []);

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    if (e.target.files && e.target.files.length > 0) {
      const file = e.target.files[0];
      const reader = new FileReader();
      reader.addEventListener("load", () => setImageSrc(reader.result?.toString() || null));
      reader.readAsDataURL(file);
    }
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  async function getCroppedImg(imageSrc: string, pixelCrop: {width: number; height: number; x: number; y: number}): Promise<Blob> {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image();
      img.addEventListener("load", () => resolve(img));
      img.addEventListener("error", (error) => reject(error));
      img.src = imageSrc;
    });

    const canvas = document.createElement("canvas");
    canvas.width = pixelCrop.width;
    canvas.height = pixelCrop.height;
    const ctx = canvas.getContext("2d");

    if (!ctx) throw new Error("No 2d context");

    ctx.drawImage(
      image,
      pixelCrop.x,
      pixelCrop.y,
      pixelCrop.width,
      pixelCrop.height,
      0,
      0,
      pixelCrop.width,
      pixelCrop.height
    );

    return new Promise((resolve, reject) => {
      canvas.toBlob((file) => {
        if (file) resolve(file);
        else reject(new Error("Canvas toBlob failed"));
      }, "image/jpeg", 1);
    });
  }

  async function handleCropSave() {
    if (!imageSrc || !croppedAreaPixels || !token) return;
    setIsUploadingAvatar(true);
    setError("");
    
    try {
      const croppedBlob = await getCroppedImg(imageSrc, croppedAreaPixels);
      const compressedFile = await imageCompression(new File([croppedBlob], "avatar.jpg", { type: "image/jpeg" }), {
        maxSizeMB: 0.5,
        maxWidthOrHeight: 800,
        useWebWorker: true
      });

      const currentToken = await firebaseAuth.currentUser?.getIdToken();
      if (!currentToken) throw new Error("Not authenticated");
      
      const authData = await apiGet<{token: string, expire: number, signature: string}>("/v1/auth/imagekit-auth", currentToken);

      const formData = new FormData();
      formData.append("file", compressedFile);
      formData.append("publicKey", "public_gpe47GZnKTuqDj4ngDUSQtE5AfI=");
      formData.append("signature", authData.signature);
      formData.append("expire", authData.expire.toString());
      formData.append("token", authData.token);
      formData.append("fileName", `avatar_${session?.user?.uid || "user"}.jpg`);
      formData.append("folder", "/avatars");

      const uploadRes = await fetch("https://upload.imagekit.io/api/v1/files/upload", {
        method: "POST",
        body: formData
      });

      if (!uploadRes.ok) throw new Error("Failed to upload image.");
      const uploadData = await uploadRes.json();
      
      await apiPatch<AuthSession>("/v1/auth/profile", { avatarUrl: uploadData.url }, token);
      await refreshSession();
      
      setImageSrc(null);
      setStatus("Profile picture updated!");
      setTimeout(() => setStatus(""), 4000);
    } catch (e) {
      console.error(e);
      setError(e instanceof Error ? e.message : "Failed to upload avatar.");
    } finally {
      setIsUploadingAvatar(false);
    }
  }

  async function saveProfile(event: FormEvent) {
    event.preventDefault();
    if (!token) return;

    setError("");
    setStatus("");
    setIsSubmitting(true);

    try {
      await apiPatch<AuthSession>("/v1/auth/profile", {
        name: name.trim(),
        gender: gender || undefined,
        dob: dob || undefined,
        freelancerType: freelancerType || undefined
      }, token);
      
      await refreshSession();
      setStatus("Account settings saved successfully!");
      setTimeout(() => setStatus(""), 4000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save settings.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section className="space-y-8 pb-16">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-border/60 pb-6">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-primary bg-primary/10 px-2.5 py-0.5 rounded-full">
              <Sparkles className="h-3 w-3" /> Account Settings
            </span>
          </div>
          <h2 className="mt-2 text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">Personal Profile</h2>
          <p className="mt-1 text-sm text-muted-foreground max-w-2xl">
            Update your personal details, profile picture, and professional identity.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Button
            form="profile-form"
            type="submit"
            disabled={isSubmitting}
            isLoading={isSubmitting}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground shadow-md hover:bg-primary/90 transition-all duration-200 active:scale-95 disabled:opacity-50"
          >
            {!isSubmitting && <Save className="h-4 w-4" />}
            Save Profile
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
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700 flex items-center justify-between animate-in fade-in">
          <span className="flex items-center gap-2 font-semibold">
            <CheckCircle2 className="h-4 w-4 text-emerald-600" /> {status}
          </span>
          <button onClick={() => setStatus("")} className="text-emerald-500 hover:text-emerald-700">
            <XCircle className="h-4 w-4" />
          </button>
        </div>
      )}

      <div className="grid gap-8 lg:grid-cols-3 relative">
        <div className="lg:col-span-1 space-y-6 lg:sticky lg:top-32 lg:self-start">
          <div className="rounded-2xl border border-border/80 bg-card p-6 shadow-sm flex flex-col items-center text-center">
            <h3 className="font-bold text-base text-foreground flex items-center gap-2 w-full justify-center mb-6">
              <ImageIcon className="h-5 w-5 text-primary" /> Profile Picture
            </h3>
            
            <input
              type="file"
              accept="image/*"
              ref={fileInputRef}
              onChange={handleFileChange}
              className="hidden"
            />
            <button 
              type="button" 
              onClick={() => fileInputRef.current?.click()}
              className="group relative flex h-40 w-40 cursor-pointer flex-col items-center justify-center overflow-hidden rounded-full border-2 border-dashed border-border transition-colors hover:border-primary hover:bg-muted/50"
            >
              <div className="absolute inset-0 bg-background/60 opacity-0 transition-opacity group-hover:opacity-100 flex items-center justify-center z-10 backdrop-blur-sm">
                <span className="text-sm font-semibold text-foreground">Change Image</span>
              </div>
              {session?.profile?.avatarUrl ? (
                <img src={session?.profile?.avatarUrl} alt="Avatar" className="h-full w-full object-cover" />
              ) : (
                <User className="h-12 w-12 text-muted-foreground group-hover:text-primary transition-colors" />
              )}
            </button>
          </div>
        </div>

        <div className="lg:col-span-2">
          <form id="profile-form" className="space-y-6" onSubmit={saveProfile}>
            
            <div className="rounded-2xl border border-border/80 bg-card p-6 shadow-sm space-y-5">
              <div className="border-b border-border/60 pb-4">
                <h3 className="font-bold text-base text-foreground flex items-center gap-2">
                  <CreditCard className="h-5 w-5 text-blue-600" /> Centralee subscription
                </h3>
                <p className="mt-1 text-xs text-muted-foreground">
                  India billing uses Razorpay. All other countries use Dodo Payments.
                </p>
              </div>

              {hasActiveBilling ? (
                <div className="space-y-4">
                  {/* Plan summary */}
                  <div className="flex items-center justify-between rounded-xl border border-border bg-background p-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-bold text-foreground">
                          {billingCtx!.status === "trialing" ? "Agency Trial" : `${billingCtx!.plan.charAt(0).toUpperCase() + billingCtx!.plan.slice(1)} Plan`}
                        </p>
                        <PlanBadge plan={billingCtx!.plan} size="sm" />
                        {billingCtx!.founderSeatNumber && (
                          <span className="text-xs text-muted-foreground">Seat #{billingCtx!.founderSeatNumber}</span>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {billingCtx!.status === "trialing" ? `7-day Agency trial · ${billingCtx!.trialDaysRemaining ?? 0} days left` : billingCtx!.provider === "razorpay" ? "Paid through Razorpay" : billingCtx!.provider ? `Managed by ${billingCtx!.provider}` : "Lifetime access"}
                        {billingCtx!.currentPeriodEnd && ` · access until ${new Date(billingCtx!.currentPeriodEnd).toLocaleDateString()}`}
                        {billingCtx!.cancelAtPeriodEnd && ` · cancels at period end`}
                      </p>
                    </div>
                    <span className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${billingCtx!.status === "past_due" ? "bg-red-50 text-red-700" : "bg-emerald-50 text-emerald-700"}`}>
                      {billingCtx!.status.replace("_", " ")}
                    </span>
                  </div>

                  {/* Usage meters */}
                  <div className="grid gap-3 sm:grid-cols-3">
                    <UsageMeter label="Active clients" used={billingCtx!.usage.activeClients} limit={billingCtx!.limits.activeClients} />
                    <UsageMeter label="Monthly documents" used={billingCtx!.usage.documents} limit={billingCtx!.limits.monthlyDocuments} resetsAt={nextMonthStart()} />
                    <UsageMeter label="Client emails" used={billingCtx!.usage.clientEmails} limit={billingCtx!.limits.monthlyClientEmails === 0 ? 0 : billingCtx!.limits.monthlyClientEmails} resetsAt={nextMonthStart()} />
                  </div>

                  <div className="flex flex-col gap-3 border-t border-border/60 pt-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="text-sm font-bold text-foreground">Explore plans</p>
                      <p className="mt-1 text-xs text-muted-foreground">Compare every limit, automation, and client-facing feature.</p>
                    </div>
                    <Button asChild type="button" className="shrink-0"><Link to="/pricing">View plans</Link></Button>
                  </div>

                  {/* Cancel / Resume */}
                  {billingCtx!.plan !== "founder" && billingCtx!.status !== "trialing" && (
                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/60 pt-4">
                      <div>
                        <p className="text-xs font-semibold text-foreground">Subscription controls</p>
                        <p className="text-[11px] text-muted-foreground">Cancellation keeps access until the end of the paid billing period.</p>
                      </div>
                      {billingCtx!.cancelAtPeriodEnd && billingCtx!.provider === "razorpay" ? (
                        <span className="text-xs font-semibold text-muted-foreground">Cancellation scheduled</span>
                      ) : billingCtx!.cancelAtPeriodEnd ? (
                        <Button type="button" disabled={isResuming} isLoading={isResuming} onClick={async () => { setIsResuming(true); try { await apiPost("/v1/billing/resume", {}, token!); refreshBilling(); } catch (e: any) { setError(e.message); } finally { setIsResuming(false); } }}>
                          Resume subscription
                        </Button>
                      ) : (
                        <button type="button" disabled={isCancelling} className="text-xs text-red-600 hover:underline disabled:opacity-60" onClick={async () => { if (!confirm("Cancel at the end of this billing period?")) return; setIsCancelling(true); try { await apiPost("/v1/billing/cancel", {}, token!); refreshBilling(); } catch (e: any) { setError(e.message); } finally { setIsCancelling(false); } }}>
                          {isCancelling ? "Cancelling…" : "Cancel subscription"}
                        </button>
                      )}
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex flex-col gap-4 rounded-xl bg-muted/30 p-5 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-sm font-bold text-foreground">Your trial or subscription has ended</p>
                    <p className="mt-2 max-w-xl text-sm leading-6 text-muted-foreground">Your workspace data is preserved. Choose a paid plan to continue using Centralee.</p>
                  </div>
                  <Button asChild className="shrink-0"><Link to="/pricing">View plans</Link></Button>
                </div>
              )}
            </div>

            <div id="wordpress-lead-capture" className="rounded-2xl border border-border/80 bg-card p-6 shadow-sm space-y-4">
              <div className="border-b border-border/60 pb-4">
                <h3 className="font-bold text-base text-foreground flex items-center gap-2"><Globe2 className="h-5 w-5 text-primary" /> WordPress lead capture</h3>
                <p className="mt-1 text-xs text-muted-foreground">Send Contact Form 7 submissions straight into your lead list.</p>
              </div>
              <Button type="button" onClick={createWordpressConnection} disabled={isCreatingWordpressConnection} isLoading={isCreatingWordpressConnection}>
                {wordpressConnection ? "Rotate connection key" : "Create WordPress connection"}
              </Button>
              {wordpressConnection && <div className="space-y-3 rounded-xl border border-primary/20 bg-primary/[0.05] p-4 text-xs">
                <p className="font-semibold text-foreground">Copy these into Settings → Centralee Leads in the WordPress plugin.</p>
                {(["endpoint", "workspaceId", "secret"] as const).map((key) => <label key={key} className="block"><span className="mb-1 block font-semibold capitalize text-muted-foreground">{key === "workspaceId" ? "Workspace" : key === "secret" ? "Connection key" : key}</span><input readOnly value={wordpressConnection[key]} onFocus={(event) => event.currentTarget.select()} className="w-full rounded-lg border border-border bg-background px-3 py-2 font-mono text-[11px] text-foreground" /></label>)}
              </div>}
            </div>

            <div className="rounded-2xl border border-border/80 bg-card p-6 shadow-sm space-y-4">
              <div className="border-b border-border/60 pb-4"><h3 className="font-bold text-base text-foreground flex items-center gap-2"><HardDrive className="h-5 w-5 text-primary" /> Google Drive files</h3><p className="mt-1 text-xs text-muted-foreground">Files upload directly to a Centralee folder in your own Google Drive.</p></div>
              <input ref={driveFileInputRef} type="file" className="hidden" onChange={uploadDriveFile} />
              <div className="flex flex-wrap gap-3"><Button type="button" onClick={connectGoogleDrive} disabled={isConnectingDrive} isLoading={isConnectingDrive}>{driveAccessToken ? "Reconnect Google Drive" : "Connect Google Drive"}</Button><Button type="button" onClick={() => driveFileInputRef.current?.click()} disabled={!driveAccessToken || isUploadingDriveFile} isLoading={isUploadingDriveFile}>{!isUploadingDriveFile && <Upload className="h-4 w-4" />} Upload to Google Drive</Button></div>
              {driveFiles.length > 0 && <div className="divide-y divide-border rounded-xl border border-border">{driveFiles.slice(0, 3).map((file) => <a key={file.id} href={file.webViewLink} target="_blank" rel="noreferrer" className="flex items-center justify-between gap-3 px-4 py-3 text-sm hover:bg-muted/40"><span className="truncate font-medium text-foreground">{file.name}</span><span className="shrink-0 text-xs text-muted-foreground">Open in Drive</span></a>)}</div>}
            </div>

            <div className="rounded-2xl border border-border/80 bg-card p-6 shadow-sm space-y-5">
              <div className="border-b border-border/60 pb-4">
                <h3 className="font-bold text-base text-foreground flex items-center gap-2">
                  <User className="h-5 w-5 text-blue-600" /> Personal Details
                </h3>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="text-xs font-semibold text-foreground mb-1 block">Full Name</label>
                  <input
                    value={name}
                    onChange={(e) => setName(sanitizePersonNameInput(e.target.value))}
                    minLength={2}
                    placeholder="e.g. Aarav Sharma"
                    required
                    className="w-full rounded-xl border border-input bg-background px-3.5 py-2.5 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-foreground mb-1 block">Gender (Optional)</label>
                  <select
                    value={gender}
                    onChange={(e) => setGender(e.target.value)}
                    className="w-full rounded-xl border border-input bg-background px-3 py-2.5 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
                  >
                    <option value="">Select Gender</option>
                    {genderOptions.map(opt => (
                      <option key={opt.value} value={opt.value}>{opt.label}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-xs font-semibold text-foreground mb-1 block">Date of Birth (Optional)</label>
                  <input
                    type="date"
                    value={dob}
                    onChange={(e) => setDob(e.target.value)}
                    max={new Date().toISOString().split("T")[0]}
                    className="w-full rounded-xl border border-input bg-background px-3.5 py-2.5 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
                  />
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-border/80 bg-card p-6 shadow-sm space-y-5">
              <div className="border-b border-border/60 pb-4">
                <h3 className="font-bold text-base text-foreground flex items-center gap-2">
                  <Briefcase className="h-5 w-5 text-emerald-600" /> Professional Identity
                </h3>
              </div>

              <div>
                <label className="text-xs font-semibold text-foreground mb-1 block">Primary Profession</label>
                <select
                  value={freelancerType}
                  onChange={(e) => setFreelancerType(e.target.value as FreelancerType)}
                  className="w-full rounded-xl border border-input bg-background px-3 py-2.5 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
                >
                  <option value="">Select Profession</option>
                  {freelancerTypes.map(opt => (
                    <option key={opt} value={opt}>{freelancerTypeLabels[opt]}</option>
                  ))}
                </select>
                <p className="mt-2 text-xs text-muted-foreground">
                  This helps us personalize your dashboard and recommendations.
                </p>
              </div>
            </div>

            <div className="rounded-2xl border border-border/80 bg-card p-6 shadow-sm space-y-5">
              <div className="border-b border-border/60 pb-4">
                <h3 className="font-bold text-base text-foreground flex items-center gap-2">
                  <ShieldCheck className="h-5 w-5 text-purple-600" /> Security & Login Methods
                </h3>
              </div>

              <div className="space-y-4">
                <div className="flex items-center justify-between p-4 rounded-xl border border-border bg-background">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-50 text-blue-600">
                      <Mail className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-foreground">Email Address</p>
                      <p className="text-xs text-muted-foreground">{firebaseUser?.email || session?.user?.email}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="text-xs font-semibold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                      Primary
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowEmailModal(true)}
                      className="text-xs font-semibold px-3 py-1.5 rounded-lg border border-border text-foreground hover:bg-muted transition-colors"
                    >
                      Change
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between p-4 rounded-xl border border-border bg-background">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-red-50 text-red-600">
                      <svg width="20" height="20" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                        <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                        <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                        <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
                        <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
                      </svg>
                    </div>
                    <div>
                      <p className="text-sm font-bold text-foreground">Google Account</p>
                      <p className="text-xs text-muted-foreground">
                        {hasGoogleLinked ? (googleProvider?.email || "Connected") : "Not connected"}
                      </p>
                    </div>
                  </div>
                  
                  {hasGoogleLinked ? (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handleSwitchGoogle}
                        disabled={isLinkingGoogle}
                        className="text-xs font-semibold px-3 py-1.5 rounded-lg border border-border text-foreground hover:bg-muted transition-colors disabled:opacity-50"
                      >
                        {isLinkingGoogle ? "..." : "Switch"}
                      </button>
                      <button
                        type="button"
                        onClick={handleUnlinkGoogle}
                        disabled={isLinkingGoogle || providers.length === 1}
                        title={providers.length === 1 ? "Cannot unlink your only login method" : ""}
                        className="text-xs font-semibold px-3 py-1.5 rounded-lg border border-border text-rose-600 hover:bg-rose-50 transition-colors disabled:opacity-50"
                      >
                        {isLinkingGoogle ? "Working..." : "Unlink"}
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={handleLinkGoogle}
                      disabled={isLinkingGoogle}
                      className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 transition-colors disabled:opacity-50"
                    >
                      {isLinkingGoogle ? "Working..." : "Connect"}
                    </button>
                  )}
                </div>
              </div>
            </div>
          </form>
        </div>
      </div>

      {imageSrc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-md p-4">
          <div className="relative flex h-full max-h-[600px] w-full max-w-lg flex-col overflow-hidden rounded-xl bg-card border border-border">
            <div className="flex items-center justify-between border-b border-border/60 px-5 py-4">
              <h3 className="font-semibold text-foreground">Crop your picture</h3>
              <button 
                type="button" 
                onClick={() => setImageSrc(null)}
                className="text-muted-foreground hover:text-foreground transition-colors"
              >
                Cancel
              </button>
            </div>
            <div className="relative flex-1 bg-black">
              <Cropper
                image={imageSrc}
                crop={crop}
                zoom={zoom}
                aspect={1}
                onCropChange={setCrop}
                onCropComplete={onCropComplete}
                onZoomChange={setZoom}
                cropShape="round"
                showGrid={false}
              />
            </div>
            <div className="p-5 flex flex-col gap-4">
              <div className="flex items-center gap-3">
                <span className="text-xs font-semibold text-muted-foreground">Zoom</span>
                <input
                  type="range"
                  value={zoom}
                  min={1}
                  max={3}
                  step={0.1}
                  aria-labelledby="Zoom"
                  onChange={(e) => setZoom(Number(e.target.value))}
                  className="w-full accent-primary"
                />
              </div>
              <button
                type="button"
                onClick={handleCropSave}
                disabled={isUploadingAvatar}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-70"
              >
                {isUploadingAvatar ? (
                  <><Loader2 className="h-4 w-4 animate-spin" /> Uploading...</>
                ) : "Save Picture"}
              </button>
            </div>
          </div>
        </div>
      )}
      {showEmailModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-md p-4">
          <div className="relative flex w-full max-w-sm flex-col rounded-2xl bg-card border border-border shadow-xl">
            <div className="px-6 py-5 border-b border-border/60">
              <h3 className="text-lg font-bold text-foreground">Change Email Address</h3>
            </div>
            <form onSubmit={handleChangeEmail} className="p-6">
              <label className="text-xs font-semibold text-foreground mb-1 block">New Email</label>
              <input
                type="email"
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                placeholder="Enter new email address"
                required
                className="w-full rounded-xl border border-input bg-background px-3.5 py-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 mb-6"
              />
              <div className="flex items-center gap-3 justify-end">
                <button
                  type="button"
                  onClick={() => setShowEmailModal(false)}
                  disabled={isChangingEmail}
                  className="text-sm font-semibold px-4 py-2 rounded-xl text-muted-foreground hover:bg-muted transition-colors disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isChangingEmail || !newEmail.includes("@")}
                  className="text-sm font-semibold px-5 py-2 rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 transition-colors disabled:opacity-50 flex items-center gap-2"
                >
                  {isChangingEmail && <Loader2 className="h-4 w-4 animate-spin" />}
                  Send Verification
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
