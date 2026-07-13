import type { AuthSession } from "@centralee/shared";
import { FormEvent, useState, useRef, useCallback, useEffect } from "react";
import { useAuth } from "../auth/AuthProvider";
import { apiGet, apiPatch, apiPost } from "../lib/apiClient";
import { firebaseAuth } from "../lib/firebase";
import Cropper from "react-easy-crop";
import imageCompression from "browser-image-compression";
import { User, Image as ImageIcon, Briefcase, CheckCircle2, XCircle, Save, Sparkles, Loader2, ShieldCheck, Mail, CreditCard } from "lucide-react";
import { freelancerTypeLabels, freelancerTypes, type FreelancerType } from "@centralee/shared";
import { linkGoogleAccount, unlinkGoogleAccount, switchGoogleAccount, requestEmailChange } from "../auth/authActions";
import { Button } from "../components/ui/button";
import { sanitizePersonNameInput } from "../lib/inputValidation";
import { useBilling } from "../billing/BillingProvider";
import { PlanBadge } from "../components/billing/PlanBadge";
import { UsageMeter } from "../components/billing/UsageMeter";

const genderOptions = [
  { value: "male", label: "Male" },
  { value: "female", label: "Female" },
  { value: "other", label: "Other" },
  { value: "prefer_not_to_say", label: "Rather not say" },
];

const checkoutPlans = {
  basic: { label: "Basic", indiaPrice: "₹499", internationalPrice: "$7", summary: "For a tidy client pipeline", features: "10 clients · 50 client emails" },
  operational: { label: "Operational", indiaPrice: "₹999", internationalPrice: "$15", summary: "For a business in motion", features: "Unlimited clients · automations · 250 emails" },
  pro: { label: "Pro", indiaPrice: "₹1,999", internationalPrice: "$29", summary: "For a polished client experience", features: "Custom branding · advanced reports · 1,000 emails" },
  founder: { label: "Founder Edition", indiaPrice: "₹8,000", internationalPrice: "$100", summary: "Everything in Pro, for life", features: "One payment · lifetime access" }
} as const;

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
  const [billingCountry, setBillingCountry] = useState("IN");
  const [billingPlan, setBillingPlan] = useState<"basic" | "operational" | "pro" | "founder">("operational");
  const [billingInterval, setBillingInterval] = useState<"monthly" | "annual">("monthly");
  const [isStartingCheckout, setIsStartingCheckout] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);
  const [isResuming, setIsResuming] = useState(false);
  const [isChangingPlan, setIsChangingPlan] = useState(false);

  const hasActiveBilling = billingCtx && ["active", "past_due"].includes(billingCtx.status);
  const selectedCheckoutPlan = checkoutPlans[billingPlan];
  const selectedPlanPrice = billingCountry === "IN" ? selectedCheckoutPlan.indiaPrice : selectedCheckoutPlan.internationalPrice;
  const checkoutProvider = billingCountry === "IN" ? "Razorpay" : "Dodo Payments";
  const nextMonthStart = () => { const d = new Date(); return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1)).toISOString(); };

  useEffect(() => {
    const apiBase = import.meta.env.VITE_API_BASE_URL ?? (import.meta.env.DEV ? "http://localhost:8787" : "https://apifreelancer.centralee.com");
    fetch(`${apiBase}/v1/public/billing/pricing-context`)
      .then((response) => response.ok ? response.json() : Promise.reject())
      .then((value: { country?: string }) => value.country?.length === 2 && setBillingCountry(value.country))
      .catch(() => undefined);
  }, []);

  async function startCheckout() {
    if (!token) return;
    setError("");
    setIsStartingCheckout(true);
    try {
      const result = await apiPost<
        | { provider: "dodo"; checkoutUrl: string }
        | { provider: "razorpay"; checkout: { keyId: string; name: string; subscriptionId?: string; orderId?: string; amount?: number; currency?: string } }
      >("/v1/billing/checkout", { billingCountry, plan: billingPlan, interval: billingInterval }, token);
      if (result.provider === "dodo") {
        window.location.assign(result.checkoutUrl);
        return;
      }
      if (!(window as any).Razorpay) {
        await new Promise<void>((resolve, reject) => {
          const script = document.createElement("script");
          script.src = "https://checkout.razorpay.com/v1/checkout.js";
          script.onload = () => resolve();
          script.onerror = () => reject(new Error("Could not load Razorpay checkout."));
          document.head.appendChild(script);
        });
      }
      new (window as any).Razorpay({
        key: result.checkout.keyId,
        ...(result.checkout.subscriptionId ? { subscription_id: result.checkout.subscriptionId } : {}),
        ...(result.checkout.orderId ? { order_id: result.checkout.orderId, amount: result.checkout.amount, currency: result.checkout.currency } : {}),
        name: result.checkout.name,
        description: billingPlan === "founder" ? "Founders Edition · lifetime" : `${billingPlan} · ${billingInterval}`,
        prefill: { email: firebaseUser?.email ?? session?.user?.email },
        theme: { color: "#2563eb" },
        handler: () => setStatus("Payment received. Your subscription will activate after verification.")
      }).open();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not start checkout.");
    } finally {
      setIsStartingCheckout(false);
    }
  }

  async function changePlan(plan: "basic" | "operational" | "pro") {
    if (!token || !billingCtx) return;
    setError("");
    setIsChangingPlan(true);
    try {
      const result = await apiPost<{ scheduled: boolean }>("/v1/billing/change-plan", { plan, interval: billingInterval }, token);
      setStatus(result.scheduled ? "Your plan change is scheduled for the next billing cycle." : "Your upgrade is processing. Access updates after provider confirmation.");
      await refreshBilling();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not change the subscription plan.");
    } finally {
      setIsChangingPlan(false);
    }
  }

  const providers = firebaseUser?.providerData.map(p => p.providerId) || [];
  const googleProvider = firebaseUser?.providerData.find(p => p.providerId === "google.com");
  const hasGoogleLinked = providers.includes("google.com");
  const hasPasswordLinked = providers.includes("password");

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
                          {billingCtx!.plan.charAt(0).toUpperCase() + billingCtx!.plan.slice(1)} Plan
                        </p>
                        <PlanBadge plan={billingCtx!.plan} size="sm" />
                        {billingCtx!.founderSeatNumber && (
                          <span className="text-xs text-muted-foreground">Seat #{billingCtx!.founderSeatNumber}</span>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {billingCtx!.provider ? `Managed by ${billingCtx!.provider}` : "Lifetime access"}
                        {billingCtx!.currentPeriodEnd && ` · renews ${new Date(billingCtx!.currentPeriodEnd).toLocaleDateString()}`}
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

                  {billingCtx!.plan !== "founder" && billingCtx!.plan !== "pro" && (
                    <div className="rounded-xl border border-border bg-muted/20 p-4 space-y-3">
                      <div className="flex flex-wrap items-end justify-between gap-3">
                        <div>
                          <p className="text-sm font-bold text-foreground">Upgrade your subscription</p>
                          <p className="mt-1 text-xs text-muted-foreground">Unlock higher limits and more automation without creating a second subscription.</p>
                        </div>
                        <label className="text-xs font-semibold text-foreground">
                          Billing interval
                          <select value={billingInterval} onChange={(event) => setBillingInterval(event.target.value as "monthly" | "annual")} className="ml-2 rounded-lg border border-input bg-background px-2 py-1.5 text-xs">
                            <option value="monthly">Monthly</option>
                            <option value="annual">Annual</option>
                          </select>
                        </label>
                      </div>
                      <div className="grid gap-3 sm:grid-cols-2">
                        {(["operational", "pro"] as const)
                          .filter((plan) => billingCtx!.plan === "basic" || plan === "pro")
                          .map((plan) => {
                            const india = billingCtx!.billingCountry === "IN";
                            const price = plan === "operational" ? (india ? "₹999" : "$15") : (india ? "₹1,999" : "$29");
                            return (
                              <div key={plan} className="flex items-center justify-between gap-3 rounded-xl border border-border bg-background p-3">
                                <div>
                                  <p className="text-sm font-bold capitalize text-foreground">{plan}</p>
                                  <p className="text-xs text-muted-foreground">{price}/month · {plan === "pro" ? "branding, advanced reports, 1,000 emails" : "automations, meetings, 250 emails"}</p>
                                </div>
                                <Button type="button" size="sm" disabled={isChangingPlan} onClick={() => changePlan(plan)}>Upgrade</Button>
                              </div>
                            );
                          })}
                      </div>
                    </div>
                  )}

                  {/* Cancel / Resume */}
                  {billingCtx!.plan !== "founder" && (
                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/60 pt-4">
                      <div>
                        <p className="text-xs font-semibold text-foreground">Subscription controls</p>
                        <p className="text-[11px] text-muted-foreground">Cancellation keeps access until the end of the paid billing period.</p>
                      </div>
                      {billingCtx!.cancelAtPeriodEnd ? (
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
                <div className="space-y-5">
                  <div className="flex flex-col gap-3 border-y border-border/60 py-3 sm:flex-row sm:items-center sm:justify-between">
                    <label className="flex items-center gap-2 text-xs font-semibold text-foreground">
                      Paying from
                      <select value={billingCountry} onChange={(event) => setBillingCountry(event.target.value)} className="min-w-36 rounded-lg border border-input bg-background px-2.5 py-1.5 text-xs font-medium">
                        <option value="IN">India</option>
                        <option value="US">United States</option>
                        <option value="GB">United Kingdom</option>
                        <option value="CA">Canada</option>
                        <option value="AU">Australia</option>
                        <option value="DE">Germany</option>
                        <option value="SG">Singapore</option>
                        {!['IN', 'US', 'GB', 'CA', 'AU', 'DE', 'SG', 'OTHER'].includes(billingCountry) && <option value={billingCountry}>Detected country ({billingCountry})</option>}
                        <option value="OTHER">Other country</option>
                      </select>
                    </label>
                    <p className="text-xs text-muted-foreground">Secure checkout with {checkoutProvider}</p>
                  </div>

                  <div>
                    <div className="mb-3 flex items-baseline justify-between gap-3">
                      <div>
                        <p className="text-sm font-bold text-foreground">Choose your plan</p>
                        <p className="mt-0.5 text-xs text-muted-foreground">Upgrade the parts of Centralee that save you time.</p>
                      </div>
                      <p className="shrink-0 font-mono text-sm font-bold text-foreground">{selectedPlanPrice}{billingPlan === "founder" ? " once" : "/mo"}</p>
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Subscription plan">
                      {(Object.entries(checkoutPlans) as Array<[typeof billingPlan, typeof checkoutPlans[typeof billingPlan]]>).map(([plan, details]) => (
                        <label key={plan} className="block cursor-pointer">
                          <input className="peer sr-only" type="radio" name="billing-plan" value={plan} checked={billingPlan === plan} onChange={() => setBillingPlan(plan)} />
                          <span className="flex min-h-32 flex-col rounded-xl border border-border bg-background p-4 transition-[background-color,border-color,box-shadow] duration-200 peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-focus-visible:ring-offset-2 peer-checked:border-primary peer-checked:bg-primary/[0.06]">
                            <span className="flex items-start justify-between gap-3">
                              <span className="text-sm font-bold text-foreground">{details.label}</span>
                              <span className="font-mono text-sm font-bold text-foreground">{billingCountry === "IN" ? details.indiaPrice : details.internationalPrice}</span>
                            </span>
                            <span className="mt-2 text-xs font-medium text-foreground">{details.summary}</span>
                            <span className="mt-1 text-xs leading-5 text-muted-foreground">{details.features}</span>
                          </span>
                        </label>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-col gap-3 border-t border-border/60 pt-4 sm:flex-row sm:items-center sm:justify-between">
                    {billingPlan === "founder" ? (
                      <p className="text-xs text-muted-foreground">Founder Edition is a one-time purchase with no renewal.</p>
                    ) : (
                      <div className="flex items-center gap-2" role="radiogroup" aria-label="Billing interval">
                        <span className="text-xs font-semibold text-foreground">Billing</span>
                        {(["monthly", "annual"] as const).map((interval) => (
                          <label key={interval} className="cursor-pointer">
                            <input className="peer sr-only" type="radio" name="billing-interval" value={interval} checked={billingInterval === interval} onChange={() => setBillingInterval(interval)} />
                            <span className="block rounded-lg border border-border bg-background px-3 py-1.5 text-xs font-semibold capitalize text-muted-foreground transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-checked:border-primary peer-checked:bg-primary peer-checked:text-primary-foreground">{interval}</span>
                          </label>
                        ))}
                      </div>
                    )}
                    <Button type="button" onClick={startCheckout} disabled={isStartingCheckout || billingCountry === "OTHER"} isLoading={isStartingCheckout}>
                      {!isStartingCheckout && <CreditCard className="h-4 w-4" />}
                      {billingPlan === "founder" ? `Get Founder Edition · ${selectedPlanPrice}` : `Continue to checkout · ${selectedPlanPrice}/mo`}
                    </Button>
                  </div>
                  {billingCountry === "OTHER" && <p className="text-xs text-amber-700">Choose your exact billing country before checkout.</p>}
                </div>
              )}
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
