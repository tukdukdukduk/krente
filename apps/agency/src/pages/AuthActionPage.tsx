import type { AuthSession } from "@centralee/shared";
import { FormEvent, useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { changeCurrentPassword, completeEmailLinkSignIn, requestAuthEmailLink } from "../auth/authActions";
import { useAuth } from "../auth/AuthProvider";
import { touchActivity } from "../auth/sessionActivity";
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

type ActionStage = "finishing" | "password_help" | "signup_password" | "error";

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

type PasswordFieldProps = {
  autoComplete: "new-password";
  describedBy?: string;
  id: string;
  invalid: boolean;
  label: string;
  onChange: (value: string) => void;
  onToggle: () => void;
  showPassword: boolean;
  value: string;
};

function PasswordField({
  autoComplete,
  describedBy,
  id,
  invalid,
  label,
  onChange,
  onToggle,
  showPassword,
  value
}: PasswordFieldProps) {
  return (
    <div>
      <label className={authLabelClassName} htmlFor={id}>{label}</label>
      <div className="relative">
        <input
          aria-describedby={describedBy}
          aria-invalid={invalid || undefined}
          autoComplete={autoComplete}
          className={`${authInputClassName} pr-12`}
          id={id}
          minLength={8}
          onChange={(event) => onChange(event.target.value)}
          required
          type={showPassword ? "text" : "password"}
          value={value}
        />
        <button
          aria-label={showPassword ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
          aria-pressed={showPassword}
          className="absolute inset-y-0 right-0 grid w-11 place-items-center rounded-r-lg text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-ring/20 motion-reduce:transition-none"
          onClick={onToggle}
          type="button"
        >
          <EyeIcon open={showPassword} />
        </button>
      </div>
    </div>
  );
}

function ActionHeading({ title, description }: { title: string; description: string }) {
  return (
    <div>
      <h1 className="text-balance text-[30px] font-bold leading-[1.1] tracking-[-0.03em] text-foreground">{title}</h1>
      <p className="mt-3 text-sm leading-6 text-muted-foreground">{description}</p>
    </div>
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

  function handlePasswordChange(value: string) {
    setPassword(value);
    setPasswordError("");
    setShowPassword(true);
    if (maskTimerRef.current) clearTimeout(maskTimerRef.current);
    maskTimerRef.current = setTimeout(() => setShowPassword(false), 3000);
  }

  function togglePasswordVisibility() {
    if (maskTimerRef.current) clearTimeout(maskTimerRef.current);
    setShowPassword((visible) => !visible);
  }

  useEffect(() => () => {
    if (maskTimerRef.current) clearTimeout(maskTimerRef.current);
  }, []);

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
    } catch (error) {
      setPasswordError(error instanceof Error ? error.message : "Could not set password. Try again.");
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

  const passwordFields = (prefix: string) => (
    <>
      <PasswordField
        autoComplete="new-password"
        describedBy={passwordError ? `${prefix}-password-error` : undefined}
        id={`${prefix}-password`}
        invalid={Boolean(passwordError)}
        label="New password"
        onChange={handlePasswordChange}
        onToggle={togglePasswordVisibility}
        showPassword={showPassword}
        value={password}
      />
      <PasswordField
        autoComplete="new-password"
        describedBy={passwordError ? `${prefix}-password-error` : undefined}
        id={`${prefix}-confirm-password`}
        invalid={Boolean(passwordError)}
        label="Confirm password"
        onChange={(value) => {
          setConfirmPassword(value);
          setPasswordError("");
        }}
        onToggle={togglePasswordVisibility}
        showPassword={showPassword}
        value={confirmPassword}
      />
      {passwordError ? (
        <p className="rounded-lg bg-destructive/10 px-3 py-2.5 text-sm text-destructive" id={`${prefix}-password-error`} role="alert" aria-live="assertive">
          {passwordError}
        </p>
      ) : null}
    </>
  );

  if (stage === "signup_password") {
    return (
      <AuthLayout heroImage="/emails/signup-hero.png" quote={<>Your workspace is ready.<br />Give it a secure front door.</>}>
        <section className={`${authStateTransitionClassName} w-full`}>
          <ActionHeading title="Set a password" description="Create a password with at least eight characters so you can return quickly next time." />
          <form className="mt-7 space-y-4" onSubmit={handlePasswordSubmit}>
            {passwordFields("signup")}
            <button className={authPrimaryActionClassName} disabled={isSubmitting || !password} type="submit">
              {isSubmitting ? <AuthSpinner /> : null}
              {isSubmitting ? "Saving…" : "Save and continue"}
            </button>
          </form>
        </section>
      </AuthLayout>
    );
  }

  if (stage === "password_help") {
    return (
      <AuthLayout heroImage="/emails/password-help-hero.png" quote={<>Access restored.<br />Choose how you want to return next time.</>}>
        <section className={`${authStateTransitionClassName} w-full`}>
          <ActionHeading title="Account access restored" description={message} />
          <form className="mt-7 space-y-4" onSubmit={handlePasswordSubmit}>
            {passwordFields("recovery")}
            <button className={authSecondaryActionClassName} disabled={isSubmitting || !password} type="submit">
              {isSubmitting ? <AuthSpinner /> : null}
              {isSubmitting ? "Saving…" : "Set new password"}
            </button>
            <button className={authPrimaryActionClassName} onClick={() => continueToNext()} type="button">Skip and continue</button>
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
      if (intent === "signup") {
        navigate("/signup");
        return;
      }

      setIsResending(true);
      try {
        await requestAuthEmailLink(email, intent as any);
        setResendSuccess(true);

        const [local, domain] = email.split("@");
        const maskedEmail = domain ? `******${local.slice(-3)}@${domain}` : email;
        setMessage(`Sent to your registered email ${maskedEmail}`);
      } catch {
        setMessage("Failed to send a new link. Please go back to login.");
      } finally {
        setIsResending(false);
      }
    };

    return (
      <AuthLayout heroImage="/emails/login-hero.png" quote={<>The link stopped here.<br />Your workspace is still safe.</>}>
        <section className={`${authStateTransitionClassName} w-full text-center`} aria-live="polite">
          <div className={`mx-auto grid size-12 place-items-center rounded-xl ${resendSuccess ? "bg-primary/15 text-foreground" : "bg-destructive/10 text-destructive"}`}>
            {resendSuccess ? (
              <svg aria-hidden="true" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
            ) : (
              <svg aria-hidden="true" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
            )}
          </div>
          <h1 className="mt-5 text-balance text-[30px] font-bold leading-[1.1] tracking-[-0.03em]">{resendSuccess ? "New link sent" : "This link cannot be used"}</h1>
          <p className="mt-3 text-sm leading-6 text-muted-foreground">{message}</p>
          {!resendSuccess ? (
            <button className={`${authPrimaryActionClassName} mt-7`} disabled={isResending} onClick={handleResend} type="button">
              {isResending ? <AuthSpinner /> : null}
              {isResending ? "Sending…" : "Get a new link"}
            </button>
          ) : null}
          <a className={`${authTextActionClassName} mt-3`} href="/login">Back to login</a>
        </section>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout heroImage="/emails/login-hero.png" quote={<>Just a moment.<br />Your workspace is being secured.</>}>
      <section className="w-full text-center" role="status" aria-live="polite">
        <AuthSpinner className="mx-auto h-8 w-8 text-primary" />
        <h1 className="mt-5 text-[20px] font-semibold tracking-[-0.02em] text-foreground">Confirming your secure link</h1>
        <p className="mt-2 text-sm text-muted-foreground">{message}</p>
      </section>
    </AuthLayout>
  );
}
