import { freelancerTypeLabels, freelancerTypes, type AuthSession, type FreelancerType } from "@centralee/shared";
import { useState } from "react";
import { useNavigate, Navigate } from "react-router-dom";
import { AuthLayout } from "../../components/AuthLayout";
import { useAuth } from "../../auth/AuthProvider";
import { apiPost } from "../../lib/apiClient";
import { firebaseAuth } from "../../lib/firebase";

import { shouldRedirectOnboarding } from "../../routes/onboardingOrder";

export function FreelancerTypePage() {
  const navigate = useNavigate();
  const { token, refreshSession, session } = useAuth();
  const [submittingType, setSubmittingType] = useState<string | null>(null);

  if (session && shouldRedirectOnboarding("/onboarding/freelancer-type", session.nextRoute)) {
    return <Navigate to={session.nextRoute!} replace />;
  }

  async function choose(freelancerType: FreelancerType) {
    const currentToken = await firebaseAuth.currentUser?.getIdToken();
    if (!currentToken || submittingType) {
      return;
    }

    setSubmittingType(freelancerType);
    try {
      const res = await apiPost<AuthSession>("/v1/auth/onboarding/freelancer-type", { freelancerType }, currentToken);
      await refreshSession();
      navigate(res.nextRoute, { replace: true });
    } catch (e) {
      setSubmittingType(null);
    }
  }

  return (
    <AuthLayout 
      heroImage="/emails/welcome-hero.png" 
      quote={<>Choose your expertise.<br/>We'll handle the rest.</>}
      onBack={() => navigate("/onboarding/profile")}
    >
      <section className="w-full">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent mb-2">Step 2 of 3</p>
        <h1 className="text-2xl sm:text-3xl font-semibold">What kind of freelancer are you?</h1>
        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          {freelancerTypes.map((type) => {
            const isSelected = session?.profile?.freelancerType === type;
            const isSubmitting = submittingType === type;
            
            return (
              <button 
                className={`flex items-center justify-between rounded-md border px-4 py-3 text-left text-sm font-semibold transition-colors ${isSelected ? "border-accent bg-accent/5 text-accent" : "border-line text-ink hover:border-neutral-300"} disabled:opacity-70 disabled:cursor-not-allowed`} 
                key={type} 
                disabled={submittingType !== null}
                onClick={() => choose(type)} 
                type="button"
              >
                <span>{freelancerTypeLabels[type]}</span>
                {isSubmitting && (
                  <svg className="h-4 w-4 animate-spin text-accent" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" fill="currentColor" />
                  </svg>
                )}
              </button>
            );
          })}
        </div>
      </section>
    </AuthLayout>
  );
}
