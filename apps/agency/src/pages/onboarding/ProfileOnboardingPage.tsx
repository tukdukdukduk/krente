import type { AuthSession } from "@centralee/shared";
import { FormEvent, useEffect, useRef, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { useAuth } from "../../auth/AuthProvider";
import {
  AuthLayout,
  AuthSpinner,
  authInputClassName,
  authLabelClassName,
  authPrimaryActionClassName,
  authStateTransitionClassName
} from "../../components/AuthLayout";
import { apiPost } from "../../lib/apiClient";
import { firebaseAuth } from "../../lib/firebase";
import { shouldRedirectOnboarding } from "../../routes/onboardingOrder";
import { sanitizePersonNameInput } from "../../lib/inputValidation";
import { Check } from "lucide-react";

const compliments = [
  "Good to meet you.",
  "Welcome to your workspace.",
  "That looks good.",
  "Nice to have you here."
];

function pickCompliment(name: string) {
  return compliments[name.charCodeAt(0) % compliments.length];
}

const genderOptions = [
  { value: "male", label: "Male" },
  { value: "female", label: "Female" },
  { value: "other", label: "Other" },
  { value: "prefer_not_to_say", label: "Rather not say" }
];

function DobInput({ value, onChange }: { value: string; onChange: (dob: string) => void }) {
  const [displayValue, setDisplayValue] = useState("");

  useEffect(() => {
    if (!value) return;
    const [year, month, day] = value.split("-");
    if (year && month && day) setDisplayValue(`${day} / ${month} / ${year}`);
  }, [value]);

  function handleChange(event: React.ChangeEvent<HTMLInputElement>) {
    let raw = event.target.value.replace(/[^\d]/g, "");
    if (raw.length > 8) raw = raw.slice(0, 8);

    let formatted = raw;
    if (raw.length > 2) formatted = `${raw.slice(0, 2)} / ${raw.slice(2)}`;
    if (raw.length > 4) formatted = `${raw.slice(0, 2)} / ${raw.slice(2, 4)} / ${raw.slice(4)}`;
    setDisplayValue(formatted);

    if (raw.length !== 8) {
      onChange("");
      return;
    }

    const day = parseInt(raw.slice(0, 2), 10);
    const month = parseInt(raw.slice(2, 4), 10);
    const year = parseInt(raw.slice(4), 10);
    const currentYear = new Date().getFullYear();

    if (month < 1 || month > 12 || day < 1 || day > 31 || year <= 1900 || year > currentYear) {
      onChange("");
      setDisplayValue("");
      return;
    }

    const date = new Date(year, month - 1, day);
    if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) {
      onChange("");
      setDisplayValue("");
      return;
    }

    onChange(`${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`);
  }

  return (
    <input
      autoComplete="bday"
      className={authInputClassName}
      id="profile-dob"
      inputMode="numeric"
      onChange={handleChange}
      placeholder="DD / MM / YYYY"
      type="text"
      value={displayValue}
    />
  );
}

export function ProfileOnboardingPage() {
  const navigate = useNavigate();
  const { refreshSession, session } = useAuth();
  const [name, setName] = useState(session?.profile?.name || firebaseAuth.currentUser?.displayName || "");
  const [gender, setGender] = useState(session?.profile?.gender || "");
  const [dob, setDob] = useState(session?.profile?.dob || "");
  const [compliment, setCompliment] = useState(
    session?.profile?.name || firebaseAuth.currentUser?.displayName
      ? pickCompliment(session?.profile?.name || firebaseAuth.currentUser?.displayName || "")
      : ""
  );
  const [showCompliment, setShowCompliment] = useState(Boolean(session?.profile?.name || firebaseAuth.currentUser?.displayName));
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const complimentTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (complimentTimerRef.current) clearTimeout(complimentTimerRef.current);
  }, []);

  const redirectTo = session && shouldRedirectOnboarding("/onboarding/profile", session.nextRoute)
    ? session.nextRoute
    : null;

  if (redirectTo) {
    return <Navigate to={redirectTo} replace />;
  }

  function handleNameBlur() {
    const trimmed = name.trim();
    if (trimmed.length < 2) return;
    setCompliment(pickCompliment(trimmed));
    setShowCompliment(true);
    if (complimentTimerRef.current) clearTimeout(complimentTimerRef.current);
    complimentTimerRef.current = setTimeout(() => setShowCompliment(false), 4000);
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const currentToken = await firebaseAuth.currentUser?.getIdToken();
    if (!currentToken) return;
    setIsSubmitting(true);
    setError("");

    try {
      const nextSession = await apiPost<AuthSession>(
        "/v1/auth/onboarding/profile",
        {
          name: name.trim(),
          ...(gender ? { gender } : {}),
          ...(dob ? { dob } : {})
        },
        currentToken
      );
      await refreshSession();
      navigate(nextSession.nextRoute, { replace: true });
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Something went wrong. Please try again.");
      setIsSubmitting(false);
    }
  }

  return (
    <AuthLayout
      heroImage="/emails/welcome-hero.png"
      progress={{ current: 1, total: 4 }}
      quote={<>Set the identity once.<br />Centralee carries it through the work.</>}
    >
      <form className={`${authStateTransitionClassName} w-full space-y-6`} onSubmit={handleSubmit}>
        <div>
          <h1 className="text-balance text-[30px] font-bold leading-[1.1] tracking-[-0.03em]">Tell us about you</h1>
          <p className="mt-3 text-sm leading-6 text-muted-foreground">We use these details to shape your workspace and client-facing records.</p>
        </div>

        <div>
          <div className="flex min-h-6 items-start justify-between gap-4">
            <label className={authLabelClassName} htmlFor="profile-name">Your name</label>
            <p className={`text-right text-xs font-medium text-muted-foreground transition-opacity duration-200 motion-reduce:transition-none ${showCompliment ? "opacity-100" : "opacity-0"}`} aria-live="polite">
              {compliment}
            </p>
          </div>
          <input
            aria-describedby={error ? "profile-error" : undefined}
            aria-invalid={error ? true : undefined}
            autoComplete="name"
            className={authInputClassName}
            id="profile-name"
            onBlur={handleNameBlur}
            onChange={(event) => {
              setName(sanitizePersonNameInput(event.target.value));
              setShowCompliment(false);
              setError("");
            }}
            minLength={2}
            placeholder="Aarav Sharma"
            required
            value={name}
          />
        </div>

        <fieldset>
          <legend className={authLabelClassName}>Gender <span className="font-normal text-muted-foreground">(optional)</span></legend>
          <div className="grid grid-cols-2 gap-2">
            {genderOptions.map((option) => {
              const selected = gender === option.value;
              return (
                <button
                  aria-pressed={selected}
                  className={`flex min-h-11 items-center justify-between rounded-lg border px-3 text-left text-sm font-semibold transition-[background-color,border-color,color] duration-200 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/20 motion-reduce:transition-none ${
                    selected
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-card text-foreground hover:border-foreground/25 hover:bg-muted/60"
                  }`}
                  key={option.value}
                  onClick={() => setGender(selected ? "" : option.value)}
                  type="button"
                >
                  <span>{option.label}</span>
                  <Check aria-hidden="true" className={`h-4 w-4 ${selected ? "opacity-100" : "opacity-0"}`} />
                </button>
              );
            })}
          </div>
        </fieldset>

        <div>
          <label className={authLabelClassName} htmlFor="profile-dob">Date of birth <span className="font-normal text-muted-foreground">(optional)</span></label>
          <DobInput onChange={setDob} value={dob} />
          <p className="mt-2 text-xs leading-5 text-muted-foreground">This stays private and is never shown to clients.</p>
        </div>

        {error ? (
          <p className="rounded-lg bg-destructive/10 px-3 py-2.5 text-sm text-destructive" id="profile-error" role="alert" aria-live="assertive">{error}</p>
        ) : null}

        <button className={authPrimaryActionClassName} disabled={isSubmitting || !name.trim()} type="submit">
          {isSubmitting ? <AuthSpinner /> : null}
          {isSubmitting ? "Saving…" : "Continue"}
        </button>
      </form>
    </AuthLayout>
  );
}
