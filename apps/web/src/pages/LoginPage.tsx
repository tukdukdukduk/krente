import { FormEvent, useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AuthLayout } from "../components/AuthLayout";
import { fetchAuthMethods, requestAuthEmailLink, signInWithGoogle, signInWithPassword } from "../auth/authActions";
import { useAuth } from "../auth/AuthProvider";
import { touchActivity } from "../auth/sessionActivity";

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

function LoadingOverlay() {
  return (
    <div
      style={{
        position: "fixed", inset: 0, background: "rgba(247,245,239,0.85)",
        backdropFilter: "blur(6px)", display: "flex", flexDirection: "column",
        alignItems: "center", justifyContent: "center", gap: "16px", zIndex: 50
      }}
    >
      <div style={{
        width: 40, height: 40, border: "3px solid #ded9cd",
        borderTopColor: "#165c4a", borderRadius: "50%",
        animation: "spin 0.8s linear infinite"
      }} />
      <p style={{ color: "#165c4a", fontWeight: 600, fontSize: 15 }}>Signing you in…</p>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}

export function LoginPage() {
  const navigate = useNavigate();
  const { refreshSession } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isNavigating, setIsNavigating] = useState(false);
  const [isCheckingEmail, setIsCheckingEmail] = useState(false);
  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5 | 6>(1);
  const [conflictEmail, setConflictEmail] = useState("");
  const [successIntent, setSuccessIntent] = useState<"login" | "password_help" | "signup" | null>(null);
  const [isResendSuccess, setIsResendSuccess] = useState(false);
  const maskTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Auto-mask password after 3 seconds of inactivity
  function handlePasswordChange(value: string) {
    setPassword(value);
    setShowPassword(true);
    if (maskTimerRef.current) clearTimeout(maskTimerRef.current);
    maskTimerRef.current = setTimeout(() => setShowPassword(false), 3000);
  }

  useEffect(() => () => { if (maskTimerRef.current) clearTimeout(maskTimerRef.current); }, []);

  async function finishAuth() {
    setIsNavigating(true);
    touchActivity();
    const session = await refreshSession();
    navigate(session?.nextRoute ?? "/dashboard", { replace: true });
  }

  async function handleGoogle() {
    try {
      setMessage("");
      setIsSubmitting(true);
      await signInWithGoogle();
      await finishAuth();
    } catch (error: any) {
      if (error.code === "auth/account-exists-with-different-credential") {
        setConflictEmail(error.customData?.email || "");
        setStep(6);
      } else {
        setMessage(error instanceof Error ? error.message : "Google login failed. Try again.");
      }
      setIsSubmitting(false);
    }
  }

  async function handleContinue(e: FormEvent) {
    e.preventDefault();
    if (!email || !email.includes("@")) return;

    const domain = email.split("@")[1]?.toLowerCase();
    const allowed = [
      "gmail.com", "google.com", "googlemail.com",
      "outlook.com", "hotmail.com", "live.com", "msn.com",
      "protonmail.com", "proton.me",
      "yahoo.com", "icloud.com", "me.com", "mac.com"
    ];

    if (!domain || !allowed.includes(domain)) {
      setMessage("Please use a supported personal email provider (Gmail, Outlook, ProtonMail, Yahoo, iCloud).");
      return;
    }
    try {
      setIsCheckingEmail(true);
      setMessage("");
      const methods = await fetchAuthMethods(email);
      if (methods.length === 0) {
        setStep(3); // Unregistered email step
      } else if (methods.includes("google.com") && !methods.includes("password")) {
        setStep(5); // Google only account
      } else {
        setStep(2); // Registered email step
      }
    } catch {
      setStep(2); // fallback to step 2 on network error
    } finally {
      setIsCheckingEmail(false);
    }
  }

  async function handlePassword(event: FormEvent) {
    event.preventDefault();
    try {
      setMessage("");
      setIsSubmitting(true);
      await signInWithPassword(email, password);
      await finishAuth();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Login failed. Check your email and password.");
      setIsSubmitting(false);
      setIsNavigating(false);
    }
  }

  async function handleEmailLink(intent: "login" | "password_help" | "signup") {
    try {
      setMessage("");
      setIsSubmitting(true);
      await requestAuthEmailLink(email, intent);
      if (step === 4) {
        setIsResendSuccess(true);
        setTimeout(() => setIsResendSuccess(false), 3000);
      } else {
        setSuccessIntent(intent);
        setStep(4);
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "We could not send that email. Try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <>
      {isNavigating && <LoadingOverlay />}
      <AuthLayout 
        heroImage="/emails/login-hero.png" 
        quote={<>Welcome back.<br/>Let's get back to work.</>}
      >
        <section className="w-full">
        {step === 1 && (
          <>
            <h1 className="text-3xl font-semibold">Log in to your workspace</h1>

            <button
              className="mt-8 w-full rounded-md border border-line px-4 py-2.5 text-sm font-semibold transition-colors hover:bg-line disabled:opacity-60"
              disabled={isSubmitting}
              onClick={handleGoogle}
              type="button"
            >
              {isSubmitting ? "Working…" : "Continue with Google"}
            </button>
          </>
        )}

        {step === 4 ? (
          <div className="mt-8 space-y-6 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-accent/10 mb-4">
              <svg className="h-8 w-8 text-accent" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
              </svg>
            </div>
            {(() => {
              const copy = {
                login: {
                  title: "Login link sent",
                  desc: "We've sent a secure magic link to log you in to:",
                },
                password_help: {
                  title: "Password reset link sent",
                  desc: "We've sent a secure link to reset your password to:",
                },
                signup: {
                  title: "Signup link sent",
                  desc: "We've sent a secure link to create your workspace to:",
                }
              }[successIntent || "login"];
              return (
                <>
                  <h2 className="text-2xl font-semibold">{copy.title}</h2>
                  <p className="text-sm text-neutral-600">
                    {copy.desc}<br/>
                    <span className="font-semibold text-ink mt-1 inline-block">{email}</span>
                  </p>
                </>
              );
            })()}

            <div className="space-y-3 pt-4">
              <button
                className="w-full rounded-md border border-line bg-paper px-4 py-2.5 text-sm font-semibold transition-colors hover:bg-line disabled:opacity-60"
                disabled={isSubmitting || isResendSuccess}
                onClick={() => handleEmailLink(successIntent || "login")}
                type="button"
              >
                {isSubmitting ? "Sending..." : isResendSuccess ? "Link sent!" : "Send again"}
              </button>
              <a
                className="flex w-full items-center justify-center gap-2 rounded-md bg-ink px-4 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-90"
                href="https://app.centralee.com"
              >
                Return to home
              </a>
            </div>
          </div>
        ) : (
          <form className="mt-5 space-y-4" onSubmit={step === 1 ? handleContinue : handlePassword}>
            {step === 1 ? (
              <>
                <label className="block text-sm font-medium">
                  Email
                  <input
                    className="mt-2 w-full rounded-md border border-line bg-paper px-3 py-2 outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/20"
                    onChange={(e) => {
                      setEmail(e.target.value);
                      setMessage("");
                    }}
                    required
                    type="email"
                    value={email}
                  />
                </label>

                <button
                  className="flex w-full items-center justify-center gap-2 rounded-md bg-ink px-4 py-2.5 text-sm font-semibold text-white transition-opacity disabled:opacity-60"
                  disabled={isCheckingEmail || isSubmitting}
                  type="submit"
                >
                  {isCheckingEmail ? (
                    <>
                      <span style={{ width: 16, height: 16, border: "2px solid rgba(255,255,255,0.3)", borderTopColor: "#fff", borderRadius: "50%", display: "inline-block", animation: "spin 0.8s linear infinite" }} />
                      Checking...
                    </>
                  ) : "Continue with Email"}
                </button>
              </>
            ) : step === 2 ? (
              <>
                <div className="flex items-center justify-between text-sm mb-2 px-1">
                  <span className="font-medium text-neutral-600 truncate mr-2">{email}</span>
                  <button type="button" onClick={() => { setStep(1); setMessage(""); }} className="text-accent font-semibold hover:underline shrink-0">Edit</button>
                </div>

                <label className="block text-sm font-medium">
                  Password
                  <div className="relative mt-2">
                    <input
                      className="w-full rounded-md border border-line bg-paper px-3 py-2 pr-10 outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/20"
                      onChange={(e) => handlePasswordChange(e.target.value)}
                      required
                      autoFocus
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
                </label>

                <button
                  className="flex w-full items-center justify-center gap-2 rounded-md bg-ink px-4 py-2.5 text-sm font-semibold text-white transition-opacity disabled:opacity-60"
                  disabled={isSubmitting}
                  type="submit"
                >
                  {isSubmitting ? (
                    <>
                      <span style={{ width: 16, height: 16, border: "2px solid rgba(255,255,255,0.3)", borderTopColor: "#fff", borderRadius: "50%", display: "inline-block", animation: "spin 0.8s linear infinite" }} />
                      Signing in…
                    </>
                  ) : (
                    <>Log in <span style={{ fontSize: 16 }}>→</span></>
                  )}
                </button>

                <div className="relative mt-5 mb-1">
                  <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-line"></div></div>
                  <div className="relative flex justify-center text-xs uppercase tracking-widest font-semibold"><span className="bg-paper px-2 text-neutral-400">Or</span></div>
                </div>

                <button
                  className="w-full rounded-md border border-line px-4 py-2.5 text-sm font-semibold transition-colors hover:bg-line disabled:opacity-60"
                  disabled={isSubmitting}
                  onClick={() => handleEmailLink("login")}
                  type="button"
                >
                  {isSubmitting ? "Sending…" : "Send login link"}
                </button>

                <button
                  className="mt-3 w-full text-sm font-semibold text-accent disabled:opacity-60"
                  disabled={isSubmitting}
                  onClick={() => handleEmailLink("password_help")}
                  type="button"
                >
                  Forgot password?
                </button>
              </>
            ) : (
              <>
                <div className="flex items-center justify-between text-sm mb-4 px-1">
                  <span className="font-medium text-neutral-600 truncate mr-2">{email}</span>
                  <button type="button" onClick={() => { setStep(1); setMessage(""); }} className="text-accent font-semibold hover:underline shrink-0">Edit</button>
                </div>
                
                <div className="rounded-md bg-neutral-50 p-4 border border-neutral-200 mb-4">
                  <p className="text-sm text-neutral-700">Oh, this email isn't registered! Would you like to make an account with this email?</p>
                </div>

                <button
                  className="flex w-full items-center justify-center gap-2 rounded-md bg-accent px-4 py-2.5 text-sm font-semibold text-white transition-opacity disabled:opacity-60"
                  disabled={isSubmitting}
                  onClick={() => handleEmailLink("signup")}
                  type="button"
                >
                  {isSubmitting ? "Sending..." : "Send sign up link"}
                </button>
              </>
            )}
          </form>
        )}

        {step === 5 && (
          <div className="mt-8 space-y-6 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-accent/10 mb-4">
              <svg className="h-8 w-8 text-accent" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 14.5v-5h2v5h-2zm1-7a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3z" />
              </svg>
            </div>
            <h2 className="text-2xl font-semibold">Account found</h2>

            <div className="space-y-3 mt-8">
              <button
                className="w-full rounded-md border border-line bg-white px-4 py-2.5 text-sm font-semibold transition-colors hover:bg-neutral-50 disabled:opacity-60 flex items-center justify-center gap-2"
                disabled={isSubmitting}
                onClick={handleGoogle}
                type="button"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                  <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                  <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                  <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
                  <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
                </svg>
                {isSubmitting ? "Working…" : "Continue with Google"}
              </button>
              <button
                className="w-full rounded-md bg-ink px-4 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-60"
                disabled={isSubmitting}
                onClick={() => handleEmailLink("login")}
                type="button"
              >
                {isSubmitting ? "Sending..." : "Send login link"}
              </button>
            </div>
            <button onClick={() => { setStep(1); setMessage(""); }} className="mt-6 text-sm font-semibold text-accent hover:underline" type="button">
              Use a different email
            </button>
          </div>
        )}

        {step === 6 && (
          <div className="mt-8 space-y-6 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-red-50 mb-4">
              <svg className="h-8 w-8 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
            </div>
            <h2 className="text-2xl font-semibold">Account already exists</h2>
            <p className="text-sm text-neutral-600">
              An account with this email ({conflictEmail}) already exists using an email and password. Would you like to log in with your email instead, or link them?
            </p>
            <button
              className="mt-8 w-full rounded-md bg-ink px-4 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-70"
              onClick={() => { setStep(2); setEmail(conflictEmail); }}
              type="button"
            >
              Log in with email
            </button>
            <button onClick={() => { setStep(1); setMessage(""); }} className="mt-6 text-sm font-semibold text-accent hover:underline" type="button">
              Use a different email
            </button>
          </div>
        )}

        {step !== 4 && step !== 5 && step !== 6 && (
          <>
            {message && <p className="mt-4 text-sm text-neutral-600">{message}</p>}
            <p className="mt-5 text-sm text-neutral-600">
              New to Centralee?{" "}
              <Link className="font-semibold text-accent" to="/signup">
                Create an account
              </Link>
            </p>
          </>
        )}
      </section>
    </AuthLayout>
    </>
  );
}
