import type { AuthSession } from "@centralee/shared";
import { FormEvent, useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { AuthLayout } from "../components/AuthLayout";
import { changeCurrentPassword, completeEmailLinkSignIn, requestAuthEmailLink } from "../auth/authActions";
import { useAuth } from "../auth/AuthProvider";
import { touchActivity } from "../auth/sessionActivity";

type ActionStage = "finishing" | "password_help" | "signup_password" | "error";

function EyeIcon({ open }: { open: boolean }) {
  return open ? (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  ) : (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
      <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
      <line x1="1" y1="1" x2="23" y2="23" />
    </svg>
  );
}

export function AuthActionPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { refreshSession } = useAuth();
  const [stage, setStage] = useState<ActionStage>("finishing");
  const [session, setSession] = useState<AuthSession | null>(null);
  const [message, setMessage] = useState("Finishing secure sign-in…");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [passwordError, setPasswordError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [resendSuccess, setResendSuccess] = useState(false);
  const maskTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Auto-mask password after 3 seconds of inactivity
  function handlePasswordChange(value: string) {
    setPassword(value);
    setShowPassword(true);
    if (maskTimerRef.current) clearTimeout(maskTimerRef.current);
    maskTimerRef.current = setTimeout(() => setShowPassword(false), 3000);
  }

  useEffect(() => () => { if (maskTimerRef.current) clearTimeout(maskTimerRef.current); }, []);

  function continueToNext(nextSession = session) {
    touchActivity();
    navigate(nextSession?.nextRoute ?? "/dashboard", { replace: true });
  }

  async function handlePasswordSubmit(event: FormEvent) {
    event.preventDefault();
    setPasswordError("");

    if (password.length < 8) {
      setPasswordError("Password must be at least 8 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setPasswordError("Passwords do not match.");
      return;
    }

    setIsSubmitting(true);

    try {
      await changeCurrentPassword(password);
      continueToNext();
    } catch (err) {
      setPasswordError(err instanceof Error ? err.message : "Could not set password. Try again.");
      setIsSubmitting(false);
    }
  }

  useEffect(() => {
    async function finish() {
      try {
        await completeEmailLinkSignIn(window.location.href);
        const nextSession = await refreshSession();
        setSession(nextSession);
        touchActivity();

        // Signup: ask for password
        if (params.get("intent") === "signup") {
          setMessage("Secure your account");
          setStage("signup_password");
          return;
        }

        if (params.get("intent") === "password_help") {
          setMessage("You're now signed in. You can continue or set a new password.");
          setStage("password_help");
          return;
        }

        // Plain login link — go straight to app
        continueToNext(nextSession);
      } catch (error) {
        if (error instanceof Error && error.message.includes("auth/invalid-action-code")) {
          setMessage("This link has already been used or has expired.");
        } else {
          setMessage(error instanceof Error ? error.message : "This link could not be used.");
        }
        setStage("error");
      }
    }

    void finish();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (stage === "signup_password") {
    return (
      <AuthLayout heroImage="/emails/signup-hero.png" quote={<>Secure your account.<br/>Lock it down.</>}>
        <section className="w-full">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent mb-2">Account Security</p>
          <h1 className="text-3xl font-semibold">Set a password</h1>
          <p className="mt-2 text-sm text-neutral-500">
            Create a password to secure your account so you can log in instantly next time.
          </p>

          <form className="mt-8 space-y-4" onSubmit={handlePasswordSubmit}>
            <div className="relative">
              <input
                className="w-full rounded-md border border-line bg-paper px-3 py-2 pr-10 text-sm outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/20"
                onChange={(e) => handlePasswordChange(e.target.value)}
                placeholder="New password (min 8 chars)"
                type={showPassword ? "text" : "password"}
                value={password}
              />
              <button
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute inset-y-0 right-0 flex items-center px-3 text-neutral-400 hover:text-ink transition-colors"
                onClick={() => {
                  if (maskTimerRef.current) clearTimeout(maskTimerRef.current);
                  setShowPassword((v) => !v);
                }}
                tabIndex={-1}
                type="button"
              >
                <EyeIcon open={showPassword} />
              </button>
            </div>

            <div className="relative">
              <input
                className="w-full rounded-md border border-line bg-paper px-3 py-2 pr-10 text-sm outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/20"
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Confirm password"
                type={showPassword ? "text" : "password"}
                value={confirmPassword}
              />
            </div>

            {passwordError && <p className="text-xs text-red-600">{passwordError}</p>}

            <button
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-md bg-ink px-4 py-3 text-sm font-semibold text-white transition-opacity disabled:opacity-60 hover:opacity-90"
              disabled={isSubmitting || !password}
              type="submit"
            >
              {isSubmitting ? "Saving…" : "Save and continue →"}
            </button>
          </form>
        </section>
      </AuthLayout>
    );
  }

  if (stage === "password_help") {
    return (
      <AuthLayout heroImage="/emails/password-help-hero.png" quote={<>Regain access to your workspace.</>}>
        <section className="w-full">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent mb-2">Security</p>
          <h1 className="text-3xl font-semibold">Account access</h1>
          <p className="mt-2 text-sm text-neutral-500">{message}</p>

          <form className="mt-8 space-y-4" onSubmit={handlePasswordSubmit}>
            <div className="relative">
              <input
                className="w-full rounded-md border border-line bg-paper px-3 py-2 pr-10 text-sm outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/20"
                onChange={(e) => handlePasswordChange(e.target.value)}
                placeholder="New password (min 8 chars)"
                type={showPassword ? "text" : "password"}
                value={password}
              />
              <button
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute inset-y-0 right-0 flex items-center px-3 text-neutral-400 hover:text-ink transition-colors"
                onClick={() => {
                  if (maskTimerRef.current) clearTimeout(maskTimerRef.current);
                  setShowPassword((v) => !v);
                }}
                tabIndex={-1}
                type="button"
              >
                <EyeIcon open={showPassword} />
              </button>
            </div>

            <div className="relative">
              <input
                className="w-full rounded-md border border-line bg-paper px-3 py-2 pr-10 text-sm outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/20"
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Confirm new password"
                type={showPassword ? "text" : "password"}
                value={confirmPassword}
              />
            </div>

            {passwordError && <p className="text-xs text-red-600">{passwordError}</p>}

            <button
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-md border border-line px-4 py-3 text-sm font-semibold transition-colors disabled:opacity-60 hover:bg-line"
              disabled={isSubmitting || !password}
              type="submit"
            >
              {isSubmitting ? "Saving…" : "Set new password"}
            </button>
            <button
              className="mt-2 flex w-full items-center justify-center gap-2 rounded-md bg-ink px-4 py-3 text-sm font-semibold text-white transition-opacity hover:opacity-90"
              onClick={() => continueToNext()}
              type="button"
            >
              Skip and continue →
            </button>
          </form>
        </section>
      </AuthLayout>
    );
  }

  if (stage === "error") {
    const handleResend = async () => {
      const email = localStorage.getItem("centralee_auth_email");
      const intent = params.get("intent") || "login";
      if (!email) {
        navigate("/login");
        return;
      }
      setIsResending(true);
      try {
        await requestAuthEmailLink(email, intent as any);
        setResendSuccess(true);
        
        const [local, domain] = email.split("@");
        const maskedEmail = domain ? `******${local.slice(-3)}@${domain}` : email;
        
        setMessage(`Sent to your registered email ${maskedEmail}`);
      } catch (err) {
        setMessage("Failed to send a new link. Please go back to login.");
      } finally {
        setIsResending(false);
      }
    };

    return (
      <AuthLayout heroImage="/emails/login-hero.png" quote={<>Oops.<br/>Let's try that again.</>}>
        <section className="w-full text-center">
          <div className={`mx-auto flex h-16 w-16 items-center justify-center rounded-full mb-4 ${resendSuccess ? "bg-accent/10" : "bg-red-100"}`}>
            {resendSuccess ? (
              <svg className="h-8 w-8 text-accent" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
              </svg>
            ) : (
              <svg className="h-8 w-8 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
            )}
          </div>
          <h1 className="text-2xl font-semibold">{resendSuccess ? "Link sent!" : "Link couldn't be used"}</h1>
          <p className="mt-2 text-sm text-neutral-500">{message}</p>
          
          {!resendSuccess && (
            <button
              className="mt-6 flex w-full items-center justify-center gap-2 rounded-md bg-ink px-4 py-3 text-sm font-semibold text-white transition-opacity disabled:opacity-60 hover:opacity-90"
              disabled={isResending}
              onClick={handleResend}
              type="button"
            >
              {isResending ? "Sending…" : "Get a new link"}
            </button>
          )}

          <div className="mt-4">
            <a className="inline-block text-sm font-semibold text-accent underline underline-offset-2 hover:opacity-80 transition-opacity" href="/login">
              Back to login
            </a>
          </div>
        </section>
      </AuthLayout>
    );
  }

  // "finishing" stage — loading spinner
  return (
    <AuthLayout heroImage="/emails/login-hero.png" quote={<>Just a moment.<br/>Securing your session.</>}>
      <section className="w-full text-center">
        <div className="mx-auto flex flex-col items-center justify-center space-y-6">
          <div
            style={{
              width: 48, height: 48,
              border: "3px solid #ded9cd",
              borderTopColor: "#165c4a",
              borderRadius: "50%",
              animation: "spin 0.8s linear infinite"
            }}
          />
          <p className="text-sm font-medium text-neutral-600">{message}</p>
          <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
        </div>
      </section>
    </AuthLayout>
  );
}
