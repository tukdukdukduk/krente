import { freelancerTypeLabels, freelancerTypes, type AuthSession, type FreelancerType } from "@centralee/shared";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../auth/AuthProvider";
import { apiPost } from "../../lib/apiClient";

export function FreelancerTypePage() {
  const navigate = useNavigate();
  const { token, refreshSession } = useAuth();

  async function choose(freelancerType: FreelancerType) {
    if (!token) {
      return;
    }

    const session = await apiPost<AuthSession>("/v1/auth/onboarding/freelancer-type", { freelancerType }, token);
    await refreshSession();
    navigate(session.nextRoute, { replace: true });
  }

  return (
    <main className="grid min-h-screen place-items-center bg-paper px-5 text-ink">
      <section className="w-full max-w-lg">
        <h1 className="text-3xl font-semibold">What kind of freelancer are you?</h1>
        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          {freelancerTypes.map((type) => (
            <button className="rounded-md border border-line px-4 py-3 text-left text-sm font-semibold" key={type} onClick={() => choose(type)} type="button">
              {freelancerTypeLabels[type]}
            </button>
          ))}
        </div>
      </section>
    </main>
  );
}
