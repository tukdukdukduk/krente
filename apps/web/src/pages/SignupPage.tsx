import { FormEvent, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AuthLayout } from "../components/AuthLayout";
import { fetchAuthMethods, requestAuthEmailLink, signInWithGoogle } from "../auth/authActions";
import { useAuth } from "../auth/AuthProvider";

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

  async function handleGoogle() {
    try {
      setMessage("");
      setIsSubmitting(true);
      await signInWithGoogle();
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
      setMessage("");
      setIsCheckingEmail(true);
      const methods = await fetchAuthMethods(email);
      const exists = methods.length > 0;
      
      if (exists) {
        if (methods.includes("google.com") && !methods.includes("password")) {
          setStep(3); // Google only account
        } else {
          setEmailExists(true);
        }
      } else {
        setEmailExists(false);
        setIsSubmitting(true);
        await requestAuthEmailLink(email, "signup");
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

  return (
    <AuthLayout 
      heroImage="/emails/signup-hero.png" 
      quote={<>Build your freelance business on<br/>a foundation of glass and steel.</>}
    >
      <section className="w-full">
        <h1 className="text-2xl sm:text-3xl font-semibold">Create your workspace</h1>
        {step === 2 && (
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
                signup: {
                  title: "Signup link sent",
                  desc: "We've sent a secure link to create your workspace to:",
                }
              }[successIntent || "signup"];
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
                onClick={successIntent === "login" ? handleLoginLink : handleEmailSignup}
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
        )}

        {step === 1 && (
          <>
            <button className="mt-8 w-full rounded-md border border-line px-4 py-2.5 text-sm font-semibold" disabled={isSubmitting} onClick={handleGoogle} type="button">
              {isSubmitting ? "Working..." : "Continue with Google"}
            </button>
            {emailExists ? (
              <div className="mt-5 space-y-4">
                <div className="flex items-center justify-between text-sm mb-4 px-1">
                  <span className="font-medium text-neutral-600 truncate mr-2">{email}</span>
                  <button type="button" onClick={() => { setEmailExists(false); setMessage(""); }} className="text-accent font-semibold hover:underline shrink-0">Edit</button>
                </div>
                
                <div className="rounded-md bg-neutral-50 p-4 border border-neutral-200 mb-4">
                  <p className="text-sm text-neutral-700">Oh, this email is already registered! Would you like to log in instead?</p>
                </div>

                <button
                  className="flex w-full items-center justify-center gap-2 rounded-md bg-ink px-4 py-2.5 text-sm font-semibold text-white transition-opacity disabled:opacity-60"
                  disabled={isSubmitting}
                  onClick={handleLoginLink}
                  type="button"
                >
                  {isSubmitting ? "Sending..." : "Send login link"}
                </button>
              </div>
            ) : (
              <form className="mt-5 space-y-4" onSubmit={handleEmailSignup}>
                <label className="block text-sm font-medium">
                  Email
                  <input className="mt-2 w-full rounded-md border border-line bg-paper px-3 py-2 outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/20" onChange={(event) => { setEmail(event.target.value); setMessage(""); }} required type="email" value={email} />
                </label>
                <button className="flex w-full items-center justify-center gap-2 rounded-md bg-ink px-4 py-2.5 text-sm font-semibold text-white transition-opacity disabled:opacity-60" disabled={isCheckingEmail || isSubmitting} type="submit">
                  {isCheckingEmail ? (
                    <>
                      <span style={{ width: 16, height: 16, border: "2px solid rgba(255,255,255,0.3)", borderTopColor: "#fff", borderRadius: "50%", display: "inline-block", animation: "spin 0.8s linear infinite" }} />
                      Checking...
                    </>
                  ) : isSubmitting ? (
                    "Sending..."
                  ) : (
                    "Continue with Email"
                  )}
                </button>
              </form>
            )}
            {message ? <p className="mt-4 text-sm text-neutral-600">{message}</p> : null}
            <p className="mt-5 text-sm text-neutral-600">
              Already have an account? <Link className="font-semibold text-accent" to="/login">Log in</Link>
            </p>
          </>
        )}

        {step === 3 && (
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
                onClick={handleLoginLink}
                type="button"
              >
                {isSubmitting ? "Sending..." : "Send login link"}
              </button>
            </div>
            <button onClick={() => { setStep(1); setMessage(""); setEmailExists(false); }} className="mt-6 text-sm font-semibold text-accent hover:underline" type="button">
              Use a different email
            </button>
          </div>
        )}

        {step === 4 && (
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
              onClick={() => { setStep(1); setEmailExists(true); setEmail(conflictEmail); }}
              type="button"
            >
              Log in with email
            </button>
            <button onClick={() => { setStep(1); setMessage(""); }} className="mt-6 text-sm font-semibold text-accent hover:underline" type="button">
              Use a different email
            </button>
          </div>
        )}
      </section>
    </AuthLayout>
  );
}
