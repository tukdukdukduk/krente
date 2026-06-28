import type { AuthSession } from "@centralee/shared";
import { FormEvent, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../auth/AuthProvider";
import { apiPost } from "../../lib/apiClient";

export function ProfileOnboardingPage() {
  const navigate = useNavigate();
  const { token, refreshSession } = useAuth();
  const [name, setName] = useState("");
  const [age, setAge] = useState("");
  const [gender, setGender] = useState("");
  const [dob, setDob] = useState("");

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();

    if (!token) {
      return;
    }

    const session = await apiPost<AuthSession>(
      "/v1/auth/onboarding/profile",
      {
        name,
        ...(age ? { age: Number(age) } : {}),
        ...(gender ? { gender } : {}),
        ...(dob ? { dob } : {})
      },
      token
    );
    await refreshSession();
    navigate(session.nextRoute, { replace: true });
  }

  return (
    <main className="grid min-h-screen place-items-center bg-paper px-5 text-ink">
      <form className="w-full max-w-sm space-y-4" onSubmit={handleSubmit}>
        <h1 className="text-3xl font-semibold">Tell us about you</h1>
        <input className="w-full rounded-md border border-line px-3 py-2" onChange={(event) => setName(event.target.value)} placeholder="Name" value={name} />
        <input className="w-full rounded-md border border-line px-3 py-2" onChange={(event) => setAge(event.target.value)} placeholder="Age optional" type="number" value={age} />
        <input className="w-full rounded-md border border-line px-3 py-2" onChange={(event) => setGender(event.target.value)} placeholder="Gender optional" value={gender} />
        <input className="w-full rounded-md border border-line px-3 py-2" onChange={(event) => setDob(event.target.value)} placeholder="Date of birth optional" type="date" value={dob} />
        <button className="w-full rounded-md bg-ink px-4 py-2.5 text-sm font-semibold text-white" type="submit">
          Continue
        </button>
      </form>
    </main>
  );
}
