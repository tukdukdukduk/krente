import type { AuthSession } from "@centralee/shared";
import { FormEvent, useEffect, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { useAuth } from "../../auth/AuthProvider";
import {
  AuthLayout,
  AuthSpinner,
  authInputClassName,
  authLabelClassName,
  authPrimaryActionClassName,
  authSecondaryActionClassName,
  authStateTransitionClassName
} from "../../components/AuthLayout";
import { apiGet, apiPost } from "../../lib/apiClient";
import { firebaseAuth } from "../../lib/firebase";
import { shouldRedirectOnboarding } from "../../routes/onboardingOrder";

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

export function UsernamePage() {
  const navigate = useNavigate();
  const { token, refreshSession, session } = useAuth();
  const [username, setUsername] = useState(session?.profile?.username || "");
  const [message, setMessage] = useState("");
  const [messageTone, setMessageTone] = useState<"success" | "error">("success");
  const [isChecking, setIsChecking] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const redirectTo = session && shouldRedirectOnboarding("/onboarding/username", session.nextRoute)
    ? session.nextRoute
    : null;

  useEffect(() => {
    if (redirectTo || !token || !session?.profile?.name || !session?.profile?.freelancerType) return;

    const namePart = session.profile.name.split(" ")[0].toLowerCase().replace(/[^a-z0-9]/g, "");
    const typePart = typeSuffixes[session.profile.freelancerType] || "pro";
    const base = `${namePart}${typePart}`;
    let isMounted = true;

    async function findAvailable() {
      for (let index = 0; index < 5; index += 1) {
        if (!isMounted) break;
        const candidate = index === 0 ? base : `${base}${index}`;
        try {
          const result = await apiGet<UsernameAvailability>(`/v1/auth/usernames/${encodeURIComponent(candidate)}`, token as string);
          if (result.available && isMounted) {
            setUsername((current) => current === "" ? candidate : current);
            break;
          }
        } catch {
          // Keep the suggested base editable when availability lookup is unavailable.
        }
      }
    }

    void findAvailable();
    return () => {
      isMounted = false;
    };
  }, [redirectTo, token, session?.profile?.name, session?.profile?.freelancerType]);

  if (redirectTo) {
    return <Navigate to={redirectTo} replace />;
  }

  async function check() {
    if (!token || !username || isChecking) return;

    setIsChecking(true);
    setMessage("");
    try {
      const result = await apiGet<UsernameAvailability>(`/v1/auth/usernames/${encodeURIComponent(username)}`, token);
      setMessage(result.available ? "Username is available." : "Username is already taken.");
      setMessageTone(result.available ? "success" : "error");
    } catch (requestError) {
      setMessage(requestError instanceof Error ? requestError.message : "We could not check that username. Try again.");
      setMessageTone("error");
    } finally {
      setIsChecking(false);
    }
  }

  async function complete(event: FormEvent) {
    event.preventDefault();
    const currentToken = await firebaseAuth.currentUser?.getIdToken();
    if (!currentToken || isSubmitting) return;

    setIsSubmitting(true);
    setMessage("");
    try {
      const nextSession = await apiPost<AuthSession>("/v1/auth/onboarding/username", { username }, currentToken);
      await refreshSession();
      navigate(nextSession.nextRoute, { replace: true });
    } catch (requestError) {
      setIsSubmitting(false);
      setMessage(requestError instanceof Error ? requestError.message : "Failed to save your username.");
      setMessageTone("error");
    }
  }

  return (
    <AuthLayout
      heroImage="/emails/welcome-hero.png"
      onBack={() => navigate("/onboarding/freelancer-type")}
      progress={{ current: 3, total: 4 }}
      quote={<>Claim the name clients will recognize.<br />Centralee keeps it attached to the work.</>}
    >
      <form className={`${authStateTransitionClassName} w-full space-y-4`} onSubmit={complete}>
        <div className="mb-6">
          <h1 className="text-balance text-[30px] font-bold leading-[1.1] tracking-[-0.03em]">Choose your username</h1>
          <p className="mt-3 text-sm leading-6 text-muted-foreground">This becomes part of your secure public client links. Keep it short and easy to share.</p>
        </div>

        <div>
          <label className={authLabelClassName} htmlFor="workspace-username">Username</label>
          <input
            aria-describedby="username-help username-message"
            aria-invalid={messageTone === "error" && message ? true : undefined}
            autoCapitalize="none"
            autoComplete="username"
            className={authInputClassName}
            id="workspace-username"
            onChange={(event) => {
              setUsername(event.target.value);
              setMessage("");
            }}
            placeholder="apoorvdesigns"
            required
            spellCheck={false}
            value={username}
          />
          <p className="mt-2 text-xs leading-5 text-muted-foreground" id="username-help">Letters and numbers work best.</p>
        </div>

        <button className={authSecondaryActionClassName} disabled={isChecking || !username.trim()} onClick={check} type="button">
          {isChecking ? <AuthSpinner /> : null}
          {isChecking ? "Checking…" : "Check availability"}
        </button>
        <button className={authPrimaryActionClassName} disabled={isSubmitting || !username.trim()} type="submit">
          {isSubmitting ? <AuthSpinner /> : null}
          {isSubmitting ? "Saving…" : "Continue"}
        </button>

        <p
          className={`min-h-5 text-sm ${messageTone === "error" ? "text-destructive" : "text-foreground"}`}
          id="username-message"
          role={messageTone === "error" && message ? "alert" : "status"}
          aria-live="polite"
        >
          {message}
        </p>
      </form>
    </AuthLayout>
  );
}
