import { freelancerTypeLabels, freelancerTypes, type AuthSession, type FreelancerType } from "@centralee/shared";
import { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { useAuth } from "../../auth/AuthProvider";
import { AuthLayout, AuthSpinner, authStateTransitionClassName } from "../../components/AuthLayout";
import { apiPost } from "../../lib/apiClient";
import { firebaseAuth } from "../../lib/firebase";
import { shouldRedirectOnboarding } from "../../routes/onboardingOrder";
import { Check } from "lucide-react";

export function FreelancerTypePage() {
  const navigate = useNavigate();
  const { refreshSession, session } = useAuth();
  const [submittingType, setSubmittingType] = useState<string | null>(null);
  const [error, setError] = useState("");

  if (session && shouldRedirectOnboarding("/onboarding/freelancer-type", session.nextRoute)) {
    return <Navigate to={session.nextRoute!} replace />;
  }

  async function choose(freelancerType: FreelancerType) {
    const currentToken = await firebaseAuth.currentUser?.getIdToken();
    if (!currentToken || submittingType) return;

    setSubmittingType(freelancerType);
    setError("");
    try {
      const nextSession = await apiPost<AuthSession>("/v1/auth/onboarding/freelancer-type", { freelancerType }, currentToken);
      await refreshSession();
      navigate(nextSession.nextRoute, { replace: true });
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "We could not save that choice. Try again.");
      setSubmittingType(null);
    }
  }

  return (
    <AuthLayout
      heroImage="/emails/welcome-hero.png"
      onBack={() => navigate("/onboarding/profile")}
      progress={{ current: 2, total: 4 }}
      quote={<>Choose the work you do.<br />The workspace will meet you there.</>}
    >
      <section className={`${authStateTransitionClassName} w-full`}>
        <h1 className="text-balance text-[30px] font-bold leading-[1.1] tracking-[-0.03em]">What kind of freelancer are you?</h1>
        <p className="mt-3 text-sm leading-6 text-muted-foreground">Choose the closest fit. This helps Centralee shape templates and workspace language around your work.</p>

        <div className="mt-6 grid gap-2 sm:grid-cols-2" role="group" aria-label="Freelancer type">
          {freelancerTypes.map((type) => {
            const selected = session?.profile?.freelancerType === type;
            const submitting = submittingType === type;

            return (
              <button
                aria-pressed={selected}
                className={`flex min-h-12 items-center justify-between gap-3 rounded-lg border px-3.5 py-2.5 text-left text-sm font-semibold transition-[background-color,border-color,color] duration-200 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/20 disabled:cursor-wait disabled:opacity-60 motion-reduce:transition-none ${
                  selected
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-card text-foreground hover:border-foreground/25 hover:bg-muted/60"
                }`}
                disabled={submittingType !== null}
                key={type}
                onClick={() => choose(type)}
                type="button"
              >
                <span>{freelancerTypeLabels[type]}</span>
                {submitting ? <AuthSpinner /> : <Check aria-hidden="true" className={`h-4 w-4 ${selected ? "opacity-100" : "opacity-0"}`} />}
              </button>
            );
          })}
        </div>

        {error ? (
          <p className="mt-4 rounded-lg bg-destructive/10 px-3 py-2.5 text-sm text-destructive" role="alert" aria-live="assertive">{error}</p>
        ) : null}
      </section>
    </AuthLayout>
  );
}
