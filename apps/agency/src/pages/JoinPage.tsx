import { FormEvent, useEffect, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../auth/AuthProvider";
import { touchActivity } from "../auth/sessionActivity";
import {
  AuthLayout,
  AuthSpinner,
  authInputClassName,
  authLabelClassName,
  authPrimaryActionClassName,
  authStateTransitionClassName
} from "../components/AuthLayout";
import { apiPost } from "../lib/apiClient";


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

function LoadingOverlay() {
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-background/95 px-4 text-foreground" role="status" aria-live="polite">
      <div className="flex flex-col items-center text-center">
        <AuthSpinner className="h-8 w-8 text-primary" />
        <p className="mt-4 text-sm font-semibold">Creating account…</p>
        <p className="mt-1 text-xs text-muted-foreground">Setting up your workspace access</p>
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

export function JoinPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token");
  
  const navigate = useNavigate();
  const { session } = useAuth();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const maskTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (session?.authenticated) {
      navigate("/dashboard", { replace: true });
    }
  }, [session, navigate]);

  function handlePasswordChange(value: string) {
    setPassword(value);
    setShowPassword(true);
    if (maskTimerRef.current) clearTimeout(maskTimerRef.current);
    maskTimerRef.current = setTimeout(() => setShowPassword(false), 3000);
  }

  useEffect(() => () => {
    if (maskTimerRef.current) clearTimeout(maskTimerRef.current);
  }, []);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!token) return;
    
    if (password !== confirmPassword) {
      setMessage("Passwords do not match.");
      return;
    }
    
    if (password.length < 8) {
      setMessage("Password must be at least 8 characters.");
      return;
    }

    try {
      setMessage("");
      setIsSubmitting(true);
      
      await apiPost("/v1/auth/join", { token, username, password });
      
      setIsSuccess(true);

      touchActivity();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Registration failed. Try again.");
      setIsSubmitting(false);
    }
  }

  if (!token) {
    return (
      <AuthLayout heroImage="/emails/login-hero.png" quote="Missing invitation link.">
        <section className="w-full">
          <AuthHeading title="Invalid Invitation" description="This invitation link is missing a token or is malformed." />
          <Link className={`${authPrimaryActionClassName} mt-7 text-center`} to="/login">Go to login</Link>
        </section>
      </AuthLayout>
    );
  }

  if (isSuccess) {
    return (
      <AuthLayout heroImage="/emails/login-hero.png" quote="Welcome aboard.">
        <section className="w-full text-center">
          <AuthHeading title="Account created!" description="Your account has been set up successfully." />
          <Link className={`${authPrimaryActionClassName} mt-7 text-center block`} to="/login">Log in to continue</Link>
        </section>
      </AuthLayout>
    );
  }

  return (
    <>
      {isSubmitting ? <LoadingOverlay /> : null}
      <AuthLayout heroImage="/emails/login-hero.png" quote={<>Welcome aboard.<br />Let's get your account set up.</>}>
        <section className="w-full">
          <div className={authStateTransitionClassName}>
            <AuthHeading title="Accept Invitation" description="Create a username and password to access the workspace." />
            
            <form className="mt-7 space-y-4" onSubmit={handleSubmit}>
              <div>
                <label className={authLabelClassName} htmlFor="join-username">Username</label>
                <input
                  className={authInputClassName}
                  id="join-username"
                  autoComplete="username"
                  onChange={(event) => {
                    setUsername(event.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''));
                    setMessage("");
                  }}
                  placeholder="your-username"
                  required
                  type="text"
                  value={username}
                />
                <p className="mt-1.5 text-xs text-muted-foreground">Lowercase letters, numbers, and hyphens only.</p>
              </div>

              <div>
                <label className={authLabelClassName} htmlFor="join-password">Password</label>
                <div className="relative">
                  <input
                    autoComplete="new-password"
                    className={`${authInputClassName} pr-12`}
                    id="join-password"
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

              <div>
                <label className={authLabelClassName} htmlFor="join-confirm-password">Confirm Password</label>
                <input
                  autoComplete="new-password"
                  className={authInputClassName}
                  id="join-confirm-password"
                  onChange={(event) => {
                    setConfirmPassword(event.target.value);
                    setMessage("");
                  }}
                  required
                  type="password"
                  value={confirmPassword}
                />
              </div>

              {message ? (
                <p className="mt-4 rounded-lg bg-destructive/10 px-3 py-2.5 text-sm leading-5 text-destructive" role="alert" aria-live="assertive">
                  {message}
                </p>
              ) : null}

              <button className={authPrimaryActionClassName} disabled={isSubmitting || !username || !password || !confirmPassword} type="submit">
                {isSubmitting ? <AuthSpinner /> : null}
                {isSubmitting ? "Creating account…" : "Create Account"}
              </button>
            </form>
          </div>
        </section>
      </AuthLayout>
    </>
  );
}
