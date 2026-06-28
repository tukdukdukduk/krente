import type { AuthSession } from "@centralee/shared";
import { FormEvent, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../auth/AuthProvider";
import { apiGet, apiPost } from "../../lib/apiClient";

type UsernameAvailability = {
  username: string;
  available: boolean;
};

export function UsernamePage() {
  const navigate = useNavigate();
  const { token, refreshSession } = useAuth();
  const [username, setUsername] = useState("");
  const [message, setMessage] = useState("");

  async function check() {
    if (!token || !username) {
      return;
    }

    const result = await apiGet<UsernameAvailability>(`/v1/auth/usernames/${encodeURIComponent(username)}`, token);
    setMessage(result.available ? "Username is available." : "Username is not available.");
  }

  async function complete(event: FormEvent) {
    event.preventDefault();

    if (!token) {
      return;
    }

    const session = await apiPost<AuthSession>("/v1/auth/onboarding/complete", { username }, token);
    await refreshSession();
    navigate(session.nextRoute, { replace: true });
  }

  return (
    <main className="grid min-h-screen place-items-center bg-paper px-5 text-ink">
      <form className="w-full max-w-sm space-y-4" onSubmit={complete}>
        <h1 className="text-3xl font-semibold">Choose your username</h1>
        <input
          className="w-full rounded-md border border-line px-3 py-2"
          onChange={(event) => setUsername(event.target.value)}
          placeholder="apoorvdesigns"
          value={username}
        />
        <button className="w-full rounded-md border border-line px-4 py-2.5 text-sm font-semibold" onClick={check} type="button">
          Check availability
        </button>
        <button className="w-full rounded-md bg-ink px-4 py-2.5 text-sm font-semibold text-white" type="submit">
          Finish setup
        </button>
        {message ? <p className="text-sm text-neutral-600">{message}</p> : null}
      </form>
    </main>
  );
}
