import { FormEvent, useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { fetchAuthMethods, requestAuthEmailLink, signInWithGoogle, signInWithPassword } from "../auth/authActions";
import { useAuth } from "../auth/AuthProvider";
import { touchActivity } from "../auth/sessionActivity";
import { getHostMode } from "../routes/hostMode";
import {
  AuthLayout,
  AuthSpinner,
  authInputClassName,
  authLabelClassName,
  authPrimaryActionClassName,
  authSecondaryActionClassName,
  authStateTransitionClassName,
  authTextActionClassName
} from "../components/AuthLayout";

function EyeIcon({ open }: { open: boolean }) {
  return open ? (
    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  ) : (
    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
      <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
      <line x1="1" y1="1" x2="23" y2="23" />
    </svg>
  );
}

function GoogleIcon() {
  return (
    <svg aria-hidden="true" className="h-[18px] w-[18px]" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
      <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
      <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
      <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
      <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-5.38 6.16-5.38z" fill="#EA4335" />
    </svg>
  );
}

function MailIcon() {
  return (
    <svg aria-hidden="true" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
      <path strokeLinecap="round" strokeLinejoin="round" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
    </svg>
  );
}

function LoadingOverlay() {
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-background/95 px-4 text-foreground" role="status" aria-live="polite">
      <div className="flex flex-col items-center text-center">
        <AuthSpinner className="h-8 w-8 text-primary" />
        <p className="mt-4 text-sm font-semibold">Signing you in…</p>
        <p className="mt-1 text-xs text-muted-foreground">Opening your workspace securely</p>
      </div>
    </div>
  );
}

function AuthHeading({ title, description }: { title: string; description: string }) {
  return (
    <div>
      <h1 className="text-balance text-[30px] font-bold leading-[1.1] tracking-[-0.03em] text-foreground">{title}</h1>
      <p className="mt-3 max-w-[62ch] text-sm leading-6 text-muted-foreground">{description}</p>
    </div>
  );
}

export function LoginPage() {
  const isAgencyMode = getHostMode(window.location.hostname) === "agency" || import.meta.env.VITE_APP_MODE === "agency";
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
  const [successIntent, setSuccessIntent] = useState<"login" | "password_help" | null>(null);
  const [isResendSuccess, setIsResendSuccess] = useState(false);
  const maskTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  function handlePasswordChange(value: string) {
    setPassword(value);
    setShowPassword(true);
    if (maskTimerRef.current) clearTimeout(maskTimerRef.current);
    maskTimerRef.current = setTimeout(() => setShowPassword(false), 3000);
  }

  useEffect(() => () => {
    if (maskTimerRef.current) clearTimeout(maskTimerRef.current);
  }, []);

  async function finishAuth() {
    setIsNavigating(true);
    touchActivity();
    const session = await refreshSession();
    const next = new URLSearchParams(window.location.search).get("next");
    navigate(next?.startsWith("/") ? next : session?.nextRoute ?? "/dashboard", { replace: true });
  }

  async function handleGoogle() {
    if (isAgencyMode) return;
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

  async function handleContinue(event: FormEvent) {
    event.preventDefault();
    if (!email || !email.includes("@")) return;

    if (isAgencyMode) {
      if (!password) {
        setStep(2);
        return;
      }
      return handlePassword(event);
    }

    const domain = email.split("@")[1]?.toLowerCase();
    const allowed = [
      "gmail.com", "google.com", "googlemail.com",
      "outlook.com", "hotmail.com", "live.com", "msn.com",
      "protonmail.com", "proton.me",
      "yahoo.com", "icloud.com", "me.com", "mac.com", "centralee.com"
    ];

    if (!domain || !allowed.includes(domain)) {
      setMessage("Please use a supported email provider (Gmail, Outlook, ProtonMail, Yahoo, iCloud, Centralee).");
      return;
    }

    try {
      setIsCheckingEmail(true);
      setMessage("");
      const methods = await fetchAuthMethods(email);
      if (methods.length === 0) {
        setStep(3);
      } else if (methods.includes("google.com") && !methods.includes("password")) {
        setStep(5);
      } else {
        setStep(2);
      }
    } catch {
      setStep(2);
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

  async function handleEmailLink(intent: "login" | "password_help") {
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

  function resetEmail() {
    setStep(1);
    setMessage("");
    setPassword("");
  }

  const sentCopy = {
    login: {
      title: "Login link sent",
      description: "Use the secure link we sent to"
    },
    password_help: {
      title: "Password reset link sent",
      description: "Use the secure reset link we sent to"
    }
  }[successIntent || "login"];

  return (
    <>
      {isNavigating ? <LoadingOverlay /> : null}
      <AuthLayout
        heroImage="/emails/login-hero.png"
        quote={<>Your work is already in motion.<br />Pick up exactly where you left it.</>}
      >
        <section className="w-full">
          {step === 1 ? (
            <div className={authStateTransitionClassName}>
              <AuthHeading 
                title="Log in to your workspace" 
                description={isAgencyMode ? "Sign in using your email address and password." : "Continue with Google or use the email connected to your Centralee account."} 
              />
              {!isAgencyMode ? (
                <>
                  <button className={`${authSecondaryActionClassName} mt-7`} disabled={isSubmitting} onClick={handleGoogle} type="button">
                    {isSubmitting ? <AuthSpinner /> : <GoogleIcon />}
                    {isSubmitting ? "Connecting…" : "Continue with Google"}
                  </button>

                  <div className="my-5 flex items-center gap-3 text-xs text-muted-foreground" aria-hidden="true">
                    <span className="h-px flex-1 bg-border" />
                    <span>or continue with email</span>
                    <span className="h-px flex-1 bg-border" />
                  </div>
                </>
              ) : (
                <div className="mt-4" />
              )}
            </div>
          ) : null}

          {step >= 1 && step <= 3 ? (
            <form className={`${step === 1 ? "" : authStateTransitionClassName} space-y-4`} onSubmit={isAgencyMode ? handlePassword : (step === 1 ? handleContinue : handlePassword)}>
              {step === 1 ? (
                <>
                  <div>
                    <label className={authLabelClassName} htmlFor="login-email">Email address</label>
                    <input
                      aria-describedby={message ? "login-message" : undefined}
                      aria-invalid={message ? true : undefined}
                      autoComplete="email"
                      className={authInputClassName}
                      id="login-email"
                      inputMode="email"
                      onChange={(event) => {
                        setEmail(event.target.value);
                        setMessage("");
                      }}
                      placeholder="you@example.com"
                      required
                      type="email"
                      value={email}
                    />
                  </div>
                  {isAgencyMode ? (
                    <div>
                      <label className={authLabelClassName} htmlFor="login-password">Password</label>
                      <div className="relative">
                        <input
                          aria-describedby={message ? "login-message" : undefined}
                          aria-invalid={message ? true : undefined}
                          autoComplete="current-password"
                          className={`${authInputClassName} pr-12`}
                          id="login-password"
                          onChange={(event) => handlePasswordChange(event.target.value)}
                          required
                          type={showPassword ? "text" : "password"}
                          value={password}
                        />
                        <button
                          aria-label={showPassword ? "Hide password" : "Show password"}
                          aria-pressed={showPassword}
                          className="absolute inset-y-0 right-0 grid w-11 place-items-center rounded-r-lg text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-ring/20 motion-reduce:transition-none"
                          onClick={() => {
                            if (maskTimerRef.current) clearTimeout(maskTimerRef.current);
                            setShowPassword((visible) => !visible);
                          }}
                          type="button"
                        >
                          <EyeIcon open={showPassword} />
                        </button>
                      </div>
                    </div>
                  ) : null}
                  <button className={authPrimaryActionClassName} disabled={isCheckingEmail || isSubmitting} type="submit">
                    {isCheckingEmail || isSubmitting ? <AuthSpinner /> : null}
                    {isCheckingEmail || isSubmitting ? "Signing in…" : isAgencyMode ? "Log in" : "Continue with email"}
                  </button>
                </>
              ) : step === 2 ? (
                <>
                  <AuthHeading title="Enter your password" description="Your account is ready. Use your password or request a secure login link." />
                  <div className="flex min-h-11 items-center justify-between gap-3 rounded-lg bg-muted/60 px-3 text-sm">
                    <span className="min-w-0 truncate font-medium text-foreground">{email}</span>
                    <button className="shrink-0 rounded-md px-2 py-2 text-xs font-semibold text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/20" onClick={resetEmail} type="button">
                      Edit
                    </button>
                  </div>
                  <div>
                    <label className={authLabelClassName} htmlFor="login-password">Password</label>
                    <div className="relative">
                      <input
                        aria-describedby={message ? "login-message" : undefined}
                        aria-invalid={message ? true : undefined}
                        autoComplete="current-password"
                        autoFocus
                        className={`${authInputClassName} pr-12`}
                        id="login-password"
                        onChange={(event) => handlePasswordChange(event.target.value)}
                        required
                        type={showPassword ? "text" : "password"}
                        value={password}
                      />
                      <button
                        aria-label={showPassword ? "Hide password" : "Show password"}
                        aria-pressed={showPassword}
                        className="absolute inset-y-0 right-0 grid w-11 place-items-center rounded-r-lg text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-ring/20 motion-reduce:transition-none"
                        onClick={() => {
                          if (maskTimerRef.current) clearTimeout(maskTimerRef.current);
                          setShowPassword((visible) => !visible);
                        }}
                        type="button"
                      >
                        <EyeIcon open={showPassword} />
                      </button>
                    </div>
                  </div>
                  <button className={authPrimaryActionClassName} disabled={isSubmitting} type="submit">
                    {isSubmitting ? <AuthSpinner /> : null}
                    {isSubmitting ? "Signing in…" : "Log in"}
                  </button>
                  <button className={authSecondaryActionClassName} disabled={isSubmitting} onClick={() => handleEmailLink("login")} type="button">
                    {isSubmitting ? <AuthSpinner /> : null}
                    {isSubmitting ? "Sending…" : "Send a login link"}
                  </button>
                  <div className="text-center">
                    <button className={authTextActionClassName} disabled={isSubmitting} onClick={() => handleEmailLink("password_help")} type="button">
                      Forgot password?
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <AuthHeading title={isAgencyMode ? "Account not provisioned" : "No workspace found"} description={isAgencyMode ? "This email address is not registered yet. Please contact your agency administrator to provision your account." : "This email is not registered yet. You can create a new Centralee workspace with it."} />
                  <div className="flex min-h-11 items-center justify-between gap-3 rounded-lg bg-muted/60 px-3 text-sm">
                    <span className="min-w-0 truncate font-medium text-foreground">{email}</span>
                    <button className="shrink-0 rounded-md px-2 py-2 text-xs font-semibold text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/20" onClick={resetEmail} type="button">
                      Edit
                    </button>
                  </div>
                  {!isAgencyMode ? (
                    <button className={authPrimaryActionClassName} onClick={() => navigate("/signup")} type="button">
                      Review policies and sign up
                    </button>
                  ) : null}
                </>
              )}
            </form>
          ) : null}

          {step === 4 ? (
            <div className={`${authStateTransitionClassName} text-center`} role="status" aria-live="polite">
              <div className="mx-auto grid size-12 place-items-center rounded-xl bg-primary/15 text-foreground">
                <MailIcon />
              </div>
              <h1 className="mt-5 text-balance text-[30px] font-bold leading-[1.1] tracking-[-0.03em]">{sentCopy.title}</h1>
              <p className="mt-3 text-sm leading-6 text-muted-foreground">
                {sentCopy.description}<br />
                <span className="font-semibold text-foreground">{email}</span>
              </p>
              <div className="mt-7 space-y-3">
                <button className={authSecondaryActionClassName} disabled={isSubmitting || isResendSuccess} onClick={() => handleEmailLink(successIntent || "login")} type="button">
                  {isSubmitting ? <AuthSpinner /> : null}
                  {isSubmitting ? "Sending…" : isResendSuccess ? "Link sent" : "Send again"}
                </button>
                <a className={authPrimaryActionClassName} href="https://app.centralee.com">Return to login</a>
              </div>
            </div>
          ) : null}

          {step === 5 ? (
            <div className={`${authStateTransitionClassName} text-center`}>
              <div className="mx-auto grid size-12 place-items-center rounded-xl bg-muted text-foreground">
                <GoogleIcon />
              </div>
              <h1 className="mt-5 text-balance text-[30px] font-bold leading-[1.1] tracking-[-0.03em]">Continue with Google</h1>
              <p className="mt-3 text-sm leading-6 text-muted-foreground">This workspace uses Google sign-in for <span className="font-semibold text-foreground">{email}</span>.</p>
              <div className="mt-7 space-y-3">
                <button className={authPrimaryActionClassName} disabled={isSubmitting} onClick={handleGoogle} type="button">
                  {isSubmitting ? <AuthSpinner /> : <GoogleIcon />}
                  {isSubmitting ? "Connecting…" : "Continue with Google"}
                </button>
                <button className={authSecondaryActionClassName} disabled={isSubmitting} onClick={() => handleEmailLink("login")} type="button">
                  {isSubmitting ? <AuthSpinner /> : null}
                  {isSubmitting ? "Sending…" : "Send a login link"}
                </button>
              </div>
              <button className={`${authTextActionClassName} mt-3`} onClick={resetEmail} type="button">Use a different email</button>
            </div>
          ) : null}

          {step === 6 ? (
            <div className={`${authStateTransitionClassName} text-center`}>
              <div className="mx-auto grid size-12 place-items-center rounded-xl bg-destructive/10 text-destructive">
                <svg aria-hidden="true" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
              </div>
              <h1 className="mt-5 text-balance text-[30px] font-bold leading-[1.1] tracking-[-0.03em]">Account already exists</h1>
              <p className="mt-3 text-sm leading-6 text-muted-foreground">The account for <span className="font-semibold text-foreground">{conflictEmail}</span> uses email and password. Log in that way to continue.</p>
              <button className={`${authPrimaryActionClassName} mt-7`} onClick={() => { setStep(2); setEmail(conflictEmail); }} type="button">Log in with email</button>
              <button className={`${authTextActionClassName} mt-3`} onClick={resetEmail} type="button">Use a different email</button>
            </div>
          ) : null}

          {message && step !== 4 ? (
            <p className="mt-4 rounded-lg bg-destructive/10 px-3 py-2.5 text-sm leading-5 text-destructive" id="login-message" role="alert" aria-live="assertive">
              {message}
            </p>
          ) : null}

          {!isAgencyMode && step >= 1 && step <= 3 ? (
            <p className="mt-5 text-sm text-muted-foreground">
              New to Centralee? <Link className="font-semibold text-foreground underline decoration-primary decoration-2 underline-offset-4" to="/signup">Create an account</Link>
            </p>
          ) : null}
        </section>
      </AuthLayout>
    </>
  );
}
