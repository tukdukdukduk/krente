import type { AuthSession } from "@centralee/shared";
import { FormEvent, useEffect, useRef, useState } from "react";
import { useNavigate, Navigate } from "react-router-dom";
import { AuthLayout } from "../../components/AuthLayout";
import { useAuth } from "../../auth/AuthProvider";
import { apiPost } from "../../lib/apiClient";
import { firebaseAuth } from "../../lib/firebase";

// ── Name compliments ──────────────────────────────────────────────────────────
const compliments = [
  "What a beautiful name ✨",
  "Love that name! 🌟",
  "That's a great name 😊",
  "Nice to meet you,",
  "Wonderful name! 🎉",
  "That name suits you perfectly ✨",
];

function pickCompliment(name: string) {
  const idx = name.charCodeAt(0) % compliments.length;
  const base = compliments[idx];
  // For "Nice to meet you," style, append the name
  if (base.endsWith(",")) return `${base} ${name}!`;
  return base;
}

// ── Gender options ────────────────────────────────────────────────────────────
const genderOptions = [
  { value: "male", label: "Male", icon: "♂" },
  { value: "female", label: "Female", icon: "♀" },
  { value: "other", label: "Other", icon: "⚧" },
  { value: "prefer_not_to_say", label: "Rather not say", icon: "🤐" },
];

// ── Masked DOB Input ──────────────────────────────────────────────────────────
function DobInput({ value, onChange }: { value: string; onChange: (dob: string) => void }) {
  const [displayValue, setDisplayValue] = useState("");

  useEffect(() => {
    if (value && !displayValue) {
      const [y, m, d] = value.split("-");
      if (y && m && d) setDisplayValue(`${d} / ${m} / ${y}`);
    }
  }, [value]);

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    let raw = e.target.value.replace(/[^\d]/g, "");
    if (raw.length > 8) raw = raw.slice(0, 8);

    let formatted = raw;
    if (raw.length > 2) formatted = `${raw.slice(0, 2)} / ${raw.slice(2)}`;
    if (raw.length > 4) formatted = `${raw.slice(0, 2)} / ${raw.slice(2, 4)} / ${raw.slice(4)}`;
    
    setDisplayValue(formatted);

    if (raw.length === 8) {
      const d = parseInt(raw.slice(0, 2), 10);
      const m = parseInt(raw.slice(2, 4), 10);
      const y = parseInt(raw.slice(4), 10);
      
      const currentYear = new Date().getFullYear();
      if (m >= 1 && m <= 12 && d >= 1 && d <= 31 && y > 1900 && y <= currentYear) {
        const dateObj = new Date(y, m - 1, d);
        if (dateObj.getFullYear() === y && dateObj.getMonth() === m - 1 && dateObj.getDate() === d) {
          onChange(`${String(y)}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`);
        } else {
          onChange("");
          setDisplayValue("");
        }
      } else {
        onChange("");
        setDisplayValue("");
      }
    } else {
      onChange("");
    }
  }

  return (
    <input
      type="tel"
      placeholder="DD / MM / YYYY"
      value={displayValue}
      onChange={handleChange}
      className="w-full rounded-md border border-line bg-white px-3 py-2.5 text-sm outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/20"
    />
  );
}



function getAgeComment(dob: string) {
  if (!dob) return "";
  const birthYear = new Date(dob + "T00:00:00").getFullYear();
  const age = new Date().getFullYear() - birthYear;
  
  // Pick deterministically so it doesn't flicker randomly when scrolling within the same bracket
  const pick = (arr: string[]) => arr[birthYear % arr.length];

  if (age < 18) {
    return pick([
      "Starting early! The future is yours. 🚀",
      "Young prodigy in the making! 🌟",
      "Building your empire before 18? Respect. 👑",
      "Fresh perspective, endless potential. 🌱"
    ]);
  }
  if (age < 25) {
    return pick([
      "Welcome to the hustle years! 💼",
      "Quarter-life crisis? No, quarter-life conquer! ✨",
      "The perfect age to build something huge. 🔨",
      "Full of energy, ready to take over! ⚡️"
    ]);
  }
  if (age < 35) {
    return pick([
      "In your absolute prime! 🚀",
      "The golden era of getting things done. 🏆",
      "Wisdom meets unmatched execution. 🧠",
      "A fantastic age to scale up! 📈"
    ]);
  }
  if (age < 50) {
    return pick([
      "Master of your craft! 🎨",
      "Experience is your biggest unfair advantage. ♟️",
      "Peak performance mode! 🏎️",
      "The seasoned pro has arrived. 💼"
    ]);
  }
  if (age < 65) {
    return pick([
      "A true veteran of the game. 🏅",
      "Unmatched wisdom and unstoppable drive! 🔥",
      "Age is just a number; the hustle is eternal. ⏳",
      "Setting the gold standard for the rest of us! 👑"
    ]);
  }
  return pick([
    "Absolute legend status! 👑",
    "Old but never giving up! 💪",
    "The wisdom of a sage, the energy of a founder. 🧙‍♂️",
    "Writing a legacy every single day. 📜"
  ]);
}

// ── Optional label style ──────────────────────────────────────────────────────
function OptionalLabel({ children }: { children: React.ReactNode }) {
  return (
    <span className="text-sm font-medium text-ink">
      {children}
      <span style={{ fontSize: 11, fontWeight: 400, color: "#999", marginLeft: 5 }}>(optional)</span>
    </span>
  );
}

import { shouldRedirectOnboarding } from "../../routes/onboardingOrder";

// ── Main page ─────────────────────────────────────────────────────────────────
export function ProfileOnboardingPage() {
  const navigate = useNavigate();
  const { token, refreshSession, session } = useAuth();
  const [name, setName] = useState(session?.profile?.name || firebaseAuth.currentUser?.displayName || "");
  const [gender, setGender] = useState(session?.profile?.gender || "");
  const [dob, setDob] = useState(session?.profile?.dob || "");
  const [debouncedDob, setDebouncedDob] = useState(session?.profile?.dob || "");
  const [compliment, setCompliment] = useState((session?.profile?.name || firebaseAuth.currentUser?.displayName) ? pickCompliment(session?.profile?.name || firebaseAuth.currentUser?.displayName || "") : "");
  const [showCompliment, setShowCompliment] = useState(!!(session?.profile?.name || firebaseAuth.currentUser?.displayName));
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const complimentTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const dobTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  if (session && shouldRedirectOnboarding("/onboarding/profile", session.nextRoute)) {
    return <Navigate to={session.nextRoute!} replace />;
  }

  function handleDobChange(newDob: string) {
    setDob(newDob);
    setDebouncedDob(""); // Hide comment immediately while scrolling
    if (dobTimerRef.current) clearTimeout(dobTimerRef.current);
    dobTimerRef.current = setTimeout(() => {
      setDebouncedDob(newDob);
    }, 1000);
  }

  function handleNameBlur() {
    const trimmed = name.trim();
    if (trimmed.length < 2) return;
    setCompliment(pickCompliment(trimmed));
    setShowCompliment(true);
    if (complimentTimerRef.current) clearTimeout(complimentTimerRef.current);
    complimentTimerRef.current = setTimeout(() => setShowCompliment(false), 4000);
  }

  useEffect(() => {
    return () => {
      if (complimentTimerRef.current) clearTimeout(complimentTimerRef.current);
      if (dobTimerRef.current) clearTimeout(dobTimerRef.current);
    };
  }, []);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const currentToken = await firebaseAuth.currentUser?.getIdToken();
    if (!currentToken) return;
    setIsSubmitting(true);
    setError("");

    try {
      const session = await apiPost<AuthSession>(
        "/v1/auth/onboarding/profile",
        {
          name: name.trim(),
          ...(gender ? { gender } : {}),
          ...(dob ? { dob } : {}),
        },
        currentToken
      );
      await refreshSession();
      navigate(session.nextRoute, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
      setIsSubmitting(false);
    }
  }

  return (
    <AuthLayout 
      heroImage="/emails/welcome-hero.png" 
      quote={<>Your workspace is just a few steps away.</>}
    >
      <form className="w-full space-y-8" onSubmit={handleSubmit}>

        {/* Header */}
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">Step 1 of 3</p>
          <h1 className="mt-2 text-2xl sm:text-3xl font-semibold">Tell us about you</h1>
          <p className="mt-1 text-sm text-neutral-500">This helps us personalise your experience.</p>
        </div>

        {/* Name */}
        <div>
          <div className="flex justify-between items-baseline mb-1.5">
            <label className="text-sm font-medium whitespace-nowrap" htmlFor="profile-name">Your name</label>
            <p className={`text-xs font-medium text-accent text-right transition-opacity duration-300 ml-4 line-clamp-1 ${showCompliment ? "opacity-100" : "opacity-0"}`}>
              {compliment}
            </p>
          </div>
          <input
            id="profile-name"
            className="w-full rounded-md border border-line bg-white px-3 py-2.5 text-sm outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/20"
            onChange={(e) => { 
              const val = e.target.value.replace(/[^a-zA-Z\s]/g, "");
              setName(val); 
              setShowCompliment(false); 
            }}
            onBlur={handleNameBlur}
            placeholder="e.g. Aarav Sharma"
            required
            value={name}
          />
        </div>

        {/* Gender */}
        <div>
          <p className="mb-2">
            <OptionalLabel>Gender</OptionalLabel>
          </p>
          <div className="grid grid-cols-2 gap-2">
            {genderOptions.map((opt) => {
              const selected = gender === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setGender(selected ? "" : opt.value)}
                  style={{
                    display: "flex", alignItems: "center", gap: 8,
                    padding: "10px 12px", borderRadius: 10, fontSize: 13, fontWeight: 500,
                    border: selected ? "2px solid #165c4a" : "1px solid #ded9cd",
                    background: selected ? "#165c4a" : "#fff",
                    color: selected ? "#fff" : "#141414",
                    cursor: "pointer", transition: "all 0.15s", outline: "none"
                  }}
                >
                  <span style={{ fontSize: 16 }}>{opt.icon}</span>
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Date of birth */}
        <div>
          <div className="flex justify-between items-baseline mb-1">
            <p className="text-sm font-medium whitespace-nowrap">
              What's your date of birth?{" "}
              <span className="text-[11px] font-normal text-neutral-400">(optional)</span>
            </p>
            <p className={`text-xs font-medium text-accent text-right transition-opacity duration-300 ml-4 line-clamp-1 ${debouncedDob ? "opacity-100" : "opacity-0"}`}>
              {getAgeComment(debouncedDob)}
            </p>
          </div>
          <p className="mb-3 text-xs text-neutral-400">We use this to serve you better — it stays private.</p>
          
          <DobInput value={dob} onChange={handleDobChange} />
        </div>

        {/* Error */}
        {error && <p className="text-sm text-red-600">{error}</p>}

        {/* Submit */}
        <button
          className="flex w-full items-center justify-center gap-2 rounded-md bg-ink px-4 py-3 text-sm font-semibold text-white transition-opacity disabled:opacity-60"
          disabled={isSubmitting || !name.trim()}
          type="submit"
        >
          {isSubmitting ? (
            <>
              <span style={{ width: 16, height: 16, border: "2px solid rgba(255,255,255,0.3)", borderTopColor: "#fff", borderRadius: "50%", display: "inline-block", animation: "spin 0.8s linear infinite" }} />
              Saving…
              <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
            </>
          ) : (
            <>Continue <span style={{ fontSize: 16 }}>→</span></>
          )}
        </button>

      </form>
    </AuthLayout>
  );
}
