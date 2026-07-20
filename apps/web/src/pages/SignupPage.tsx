import { FormEvent, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { fetchAuthMethods, requestAuthEmailLink, signUpWithGoogleAndConsent } from "../auth/authActions";
import { useAuth } from "../auth/AuthProvider";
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

function GoogleIcon() {
  return (
    <svg aria-hidden="true" className="h-[18px] w-[18px]" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
      <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
      <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
      <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
      <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-3.91 6.16-3.91z" fill="#EA4335" />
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

function AuthHeading({ title, description }: { title: string; description: string }) {
  return (
    <div>
      <h1 className="text-balance text-[30px] font-bold leading-[1.1] tracking-[-0.03em] text-foreground">{title}</h1>
      <p className="mt-3 max-w-[62ch] text-sm leading-6 text-muted-foreground">{description}</p>
    </div>
  );
}

export function SignupPage() {
  const navigate = useNavigate();
  const { refreshSession } = useAuth();
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isCheckingEmail, setIsCheckingEmail] = useState(false);
  const [emailExists, setEmailExists] = useState(false);
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [conflictEmail, setConflictEmail] = useState("");
  const [successIntent, setSuccessIntent] = useState<"login" | "signup" | null>(null);
  const [isResendSuccess, setIsResendSuccess] = useState(false);
  const [acceptedPolicies, setAcceptedPolicies] = useState(false);

  async function handleGoogle() {
    if (!acceptedPolicies) {
      setMessage("Accept the Terms and Conditions and Privacy Policy to create your account.");
      return;
    }

    try {
      setMessage("");
      setIsSubmitting(true);
      await signUpWithGoogleAndConsent();
      const session = await refreshSession();
      navigate(session?.nextRoute ?? "/onboarding/profile", { replace: true });
    } catch (error: any) {
      if (error.code === "auth/account-exists-with-different-credential") {
        setConflictEmail(error.customData?.email || "");
        setStep(4);
      } else {
        setMessage(error instanceof Error ? error.message : "Google signup failed. Try again.");
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleEmailSignup(event: FormEvent) {
    event.preventDefault();
    if (!acceptedPolicies) {
      setMessage("Accept the Terms and Conditions and Privacy Policy to create your account.");
      return;
    }
    if (!email || !email.includes("@")) return;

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
      setMessage("");
      setIsCheckingEmail(true);
      const methods = await fetchAuthMethods(email);
      const exists = methods.length > 0;

      if (exists) {
        if (methods.includes("google.com") && !methods.includes("password")) {
          setStep(3);
        } else {
          setEmailExists(true);
        }
      } else {
        setEmailExists(false);
        setIsSubmitting(true);
        await requestAuthEmailLink(email, "signup", true);
        if (step === 2) {
          setIsResendSuccess(true);
          setTimeout(() => setIsResendSuccess(false), 3000);
        } else {
          setSuccessIntent("signup");
          setStep(2);
        }
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "We could not send that signup link. Try again.");
    } finally {
      setIsCheckingEmail(false);
      setIsSubmitting(false);
    }
  }

  async function handleLoginLink() {
    try {
      setMessage("");
      setIsSubmitting(true);
      await requestAuthEmailLink(email, "login");
      if (step === 2) {
        setIsResendSuccess(true);
        setTimeout(() => setIsResendSuccess(false), 3000);
      } else {
        setSuccessIntent("login");
        setStep(2);
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "We could not send that login link. Try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  function resetEmail() {
    setStep(1);
    setEmailExists(false);
    setMessage("");
  }

  const sentCopy = {
    login: {
      title: "Login link sent",
      description: "Use the secure login link we sent to"
    },
    signup: {
      title: "Workspace link sent",
      description: "Use the secure setup link we sent to"
    }
  }[successIntent || "signup"];

  return (
    <AuthLayout
      heroImage="/emails/signup-hero.png"
      quote={<>Start with one workspace.<br />Keep every client handoff connected.</>}
    >
      <section className="w-full">
        {step === 1 && !emailExists ? (
          <div className={authStateTransitionClassName}>
            <AuthHeading title="Create your workspace" description="Start with Google or use a supported personal email address." />
            <label className="mt-6 flex cursor-pointer items-start gap-3 rounded-lg border border-border bg-muted/30 p-3 text-sm leading-5 text-muted-foreground">
              <input
                checked={acceptedPolicies}
                className="mt-0.5 size-4 shrink-0 accent-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/20"
                onChange={(event) => {
                  setAcceptedPolicies(event.target.checked);
                  setMessage("");
                }}
                required
                type="checkbox"
              />
              <span>
                I have read and agree to the{" "}
                <a className="font-semibold text-foreground underline underline-offset-2" href="https://centralee.com/terms/" rel="noreferrer" target="_blank">Terms and Conditions</a>
                {" "}and{" "}
                <a className="font-semibold text-foreground underline underline-offset-2" href="https://centralee.com/privacy/" rel="noreferrer" target="_blank">Privacy Policy</a>.
              </span>
            </label>
            <button className={`${authSecondaryActionClassName} mt-4`} disabled={isSubmitting || !acceptedPolicies} onClick={handleGoogle} type="button">
              {isSubmitting ? <AuthSpinner /> : <GoogleIcon />}
              {isSubmitting ? "Connecting…" : "Continue with Google"}
            </button>
            <div className="my-5 flex items-center gap-3 text-xs text-muted-foreground" aria-hidden="true">
              <span className="h-px flex-1 bg-border" />
              <span>or continue with email</span>
              <span className="h-px flex-1 bg-border" />
            </div>
            <form className="space-y-4" onSubmit={handleEmailSignup}>
              <div>
                <label className={authLabelClassName} htmlFor="signup-email">Email address</label>
                <input
                  aria-describedby={message ? "signup-message" : undefined}
                  aria-invalid={message ? true : undefined}
                  autoComplete="email"
                  className={authInputClassName}
                  id="signup-email"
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
              <button className={authPrimaryActionClassName} disabled={isCheckingEmail || isSubmitting || !acceptedPolicies} type="submit">
                {isCheckingEmail ? <AuthSpinner /> : null}
                {isCheckingEmail ? "Checking account…" : isSubmitting ? "Sending…" : "Continue with email"}
              </button>
            </form>
          </div>
        ) : null}

        {step === 1 && emailExists ? (
          <div className={authStateTransitionClassName}>
            <AuthHeading title="You already have a workspace" description="Use a secure login link instead of creating another account." />
            <div className="mt-5 flex min-h-11 items-center justify-between gap-3 rounded-lg bg-muted/60 px-3 text-sm">
              <span className="min-w-0 truncate font-medium text-foreground">{email}</span>
              <button className="shrink-0 rounded-md px-2 py-2 text-xs font-semibold text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/20" onClick={resetEmail} type="button">Edit</button>
            </div>
            <button className={`${authPrimaryActionClassName} mt-4`} disabled={isSubmitting} onClick={handleLoginLink} type="button">
              {isSubmitting ? <AuthSpinner /> : null}
              {isSubmitting ? "Sending…" : "Send login link"}
            </button>
          </div>
        ) : null}

        {step === 2 ? (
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
              <button
                className={authSecondaryActionClassName}
                disabled={isSubmitting || isResendSuccess}
                onClick={successIntent === "login" ? handleLoginLink : handleEmailSignup}
                type="button"
              >
                {isSubmitting ? <AuthSpinner /> : null}
                {isSubmitting ? "Sending…" : isResendSuccess ? "Link sent" : "Send again"}
              </button>
              <a className={authPrimaryActionClassName} href="https://app.centralee.com">Return to login</a>
            </div>
          </div>
        ) : null}

        {step === 3 ? (
          <div className={`${authStateTransitionClassName} text-center`}>
            <div className="mx-auto grid size-12 place-items-center rounded-xl bg-muted text-foreground">
              <GoogleIcon />
            </div>
            <h1 className="mt-5 text-balance text-[30px] font-bold leading-[1.1] tracking-[-0.03em]">Continue with Google</h1>
            <p className="mt-3 text-sm leading-6 text-muted-foreground">An account already exists for <span className="font-semibold text-foreground">{email}</span> and uses Google sign-in.</p>
            <div className="mt-7 space-y-3">
              <button className={authPrimaryActionClassName} disabled={isSubmitting} onClick={handleGoogle} type="button">
                {isSubmitting ? <AuthSpinner /> : <GoogleIcon />}
                {isSubmitting ? "Connecting…" : "Continue with Google"}
              </button>
              <button className={authSecondaryActionClassName} disabled={isSubmitting} onClick={handleLoginLink} type="button">
                {isSubmitting ? <AuthSpinner /> : null}
                {isSubmitting ? "Sending…" : "Send login link"}
              </button>
            </div>
            <button className={`${authTextActionClassName} mt-3`} onClick={resetEmail} type="button">Use a different email</button>
          </div>
        ) : null}

        {step === 4 ? (
          <div className={`${authStateTransitionClassName} text-center`}>
            <div className="mx-auto grid size-12 place-items-center rounded-xl bg-destructive/10 text-destructive">
              <svg aria-hidden="true" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
            </div>
            <h1 className="mt-5 text-balance text-[30px] font-bold leading-[1.1] tracking-[-0.03em]">Account already exists</h1>
            <p className="mt-3 text-sm leading-6 text-muted-foreground">The account for <span className="font-semibold text-foreground">{conflictEmail}</span> uses email and password. Log in that way to continue.</p>
            <button className={`${authPrimaryActionClassName} mt-7`} onClick={() => { setStep(1); setEmailExists(true); setEmail(conflictEmail); }} type="button">Log in with email</button>
            <button className={`${authTextActionClassName} mt-3`} onClick={resetEmail} type="button">Use a different email</button>
          </div>
        ) : null}

        {message ? (
          <p className="mt-4 rounded-lg bg-destructive/10 px-3 py-2.5 text-sm leading-5 text-destructive" id="signup-message" role="alert" aria-live="assertive">{message}</p>
        ) : null}

        {step === 1 ? (
          <p className="mt-5 text-sm text-muted-foreground">
            Already have an account? <Link className="font-semibold text-foreground underline decoration-primary decoration-2 underline-offset-4" to="/login">Log in</Link>
          </p>
        ) : null}
      </section>
    </AuthLayout>
  );
}
