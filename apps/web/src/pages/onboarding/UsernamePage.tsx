import type { AuthSession } from "@centralee/shared";
import { FormEvent, useEffect, useState } from "react";
import { useNavigate, Navigate } from "react-router-dom";
import { AuthLayout } from "../../components/AuthLayout";
import { useAuth } from "../../auth/AuthProvider";
import { apiGet, apiPost } from "../../lib/apiClient";
import { firebaseAuth } from "../../lib/firebase";

type UsernameAvailability = {
  username: string;
  available: boolean;
};

const typeSuffixes: Record<string, string> = {
  web_developer: "web",
  backend_developer: "backend",
  designer: "designs",
  consultant: "consulting",
  mobile_app_developer: "mobile",
  marketer: "marketing",
  writer_copywriter: "writing",
  video_editor: "edits",
  photographer: "photography",
  virtual_assistant: "va"
};

import { shouldRedirectOnboarding } from "../../routes/onboardingOrder";

export function UsernamePage() {
  const navigate = useNavigate();
  const { token, refreshSession, session } = useAuth();
  const [username, setUsername] = useState(session?.profile?.username || "");
  const [placeholder, setPlaceholder] = useState("apoorvdesigns");
  const [message, setMessage] = useState("");
  const [isChecking, setIsChecking] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (session && shouldRedirectOnboarding("/onboarding/username", session.nextRoute)) {
    return <Navigate to={session.nextRoute!} replace />;
  }

  useEffect(() => {
    if (!token || !session?.profile?.name || !session?.profile?.freelancerType) return;
    
    const namePart = session.profile.name.split(" ")[0].toLowerCase().replace(/[^a-z0-9]/g, "");
    const typePart = typeSuffixes[session.profile.freelancerType] || "pro";
    const base = `${namePart}${typePart}`;

    let isMounted = true;
    async function findAvailable() {
      for (let i = 0; i < 5; i++) {
        if (!isMounted) break;
        const candidate = i === 0 ? base : `${base}${i}`;
        try {
          const res = await apiGet<UsernameAvailability>(`/v1/auth/usernames/${encodeURIComponent(candidate)}`, token as string);
          if (res.available && isMounted) {
            setUsername((prev) => prev === "" ? candidate : prev);
            break;
          }
        } catch (e) {
          // fallback to base if network fails
        }
      }
    }
    
    findAvailable();
    return () => { isMounted = false; };
  }, [token, session?.profile?.name, session?.profile?.freelancerType]);

  async function check() {
    if (!token || !username || isChecking) return;

    setIsChecking(true);
    try {
      const result = await apiGet<UsernameAvailability>(`/v1/auth/usernames/${encodeURIComponent(username)}`, token);
      setMessage(result.available ? "Username is available." : "Username is not available.");
    } finally {
      setIsChecking(false);
    }
  }

  async function complete(event: FormEvent) {
    event.preventDefault();
    const currentToken = await firebaseAuth.currentUser?.getIdToken();
    if (!currentToken || isSubmitting) return;

    setIsSubmitting(true);
    try {
      const sessionRes = await apiPost<AuthSession>("/v1/auth/onboarding/username", { username }, currentToken);
      await refreshSession();
      navigate(sessionRes.nextRoute, { replace: true });
    } catch (e) {
      setIsSubmitting(false);
      setMessage(e instanceof Error ? e.message : "Failed to complete onboarding.");
    }
  }

  return (
    <AuthLayout 
      heroImage="/emails/welcome-hero.png" 
      quote={<>Claim your space.<br/>The final step.</>}
      onBack={() => navigate("/onboarding/type")}
    >
      <form className="w-full space-y-5" onSubmit={complete}>
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent mb-2">Step 3 of 4</p>
          <h1 className="text-2xl sm:text-3xl font-semibold">Choose your username</h1>
        </div>
        <div className="relative">
          <input
            className="w-full rounded-md border border-line px-3 py-2 outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/20"
            onChange={(event) => setUsername(event.target.value)}
            placeholder={placeholder}
            value={username}
          />
        </div>
        <button className="w-full rounded-md border border-line px-4 py-2.5 text-sm font-semibold flex items-center justify-center disabled:opacity-70 disabled:cursor-not-allowed" onClick={check} type="button" disabled={isChecking}>
          {isChecking ? (
            <svg className="h-4 w-4 animate-spin text-ink" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" fill="currentColor" />
            </svg>
          ) : "Check availability"}
        </button>
        <button className="flex w-full items-center justify-center gap-2 rounded-md bg-ink px-4 py-3 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-70 disabled:cursor-not-allowed" type="submit" disabled={isSubmitting}>
          {isSubmitting ? (
            <>
              <svg className="h-4 w-4 animate-spin text-white" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" fill="currentColor" />
              </svg>
              Saving...
            </>
          ) : "Continue →"}
        </button>
        {message ? <p className="text-sm text-neutral-600">{message}</p> : null}
      </form>
    </AuthLayout>
  );
}
