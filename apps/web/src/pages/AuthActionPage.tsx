import type { AuthSession } from "@centralee/shared";
import { FormEvent, useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { changeCurrentPassword, completeEmailLinkSignIn } from "../auth/authActions";
import { useAuth } from "../auth/AuthProvider";

type ActionStage = "finishing" | "signup_password" | "password_help" | "error";

export function AuthActionPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { refreshSession } = useAuth();
  const [stage, setStage] = useState<ActionStage>("finishing");
  const [session, setSession] = useState<AuthSession | null>(null);
  const [message, setMessage] = useState("Finishing secure sign-in...");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  async function continueToNext(nextSession = session) {
    navigate(nextSession?.nextRoute ?? "/dashboard", { replace: true });
  }

  async function handlePasswordSubmit(event: FormEvent) {
    event.preventDefault();

    if (password !== confirmPassword) {
      setMessage("Passwords do not match.");
      return;
    }

    await changeCurrentPassword(password);
    await continueToNext();
  }

  useEffect(() => {
    async function finish() {
      try {
        await completeEmailLinkSignIn(window.location.href);
        const nextSession = await refreshSession();
        setSession(nextSession);

        if (params.get("intent") === "signup") {
          setMessage("Set a password for your Centralee account.");
          setStage("signup_password");
          return;
        }

        if (params.get("intent") === "password_help") {
          setMessage("Choose how you want to continue.");
          setStage("password_help");
          return;
        }

        await continueToNext(nextSession);
      } catch (error) {
        setMessage(error instanceof Error ? error.message : "This link could not be used.");
        setStage("error");
      }
    }

    void finish();
  }, [params, refreshSession]);

  if (stage === "signup_password") {
    return (
      <main className="grid min-h-screen place-items-center bg-paper px-5 text-ink">
        <form className="w-full max-w-sm space-y-4" onSubmit={handlePasswordSubmit}>
          <h1 className="text-3xl font-semibold">Set your password</h1>
          <p className="text-sm text-neutral-600">{message}</p>
          <input
            className="w-full rounded-md border border-line px-3 py-2"
            onChange={(event) => setPassword(event.target.value)}
            placeholder="Password"
            type="password"
            value={password}
          />
          <input
            className="w-full rounded-md border border-line px-3 py-2"
            onChange={(event) => setConfirmPassword(event.target.value)}
            placeholder="Confirm password"
            type="password"
            value={confirmPassword}
          />
          <button className="w-full rounded-md bg-ink px-4 py-2.5 text-sm font-semibold text-white" type="submit">
            Continue
          </button>
        </form>
      </main>
    );
  }

  if (stage === "password_help") {
    return (
      <main className="grid min-h-screen place-items-center bg-paper px-5 text-ink">
        <section className="w-full max-w-sm space-y-4">
          <h1 className="text-3xl font-semibold">Account access</h1>
          <p className="text-sm text-neutral-600">{message}</p>
          <button className="w-full rounded-md bg-ink px-4 py-2.5 text-sm font-semibold text-white" onClick={() => continueToNext()} type="button">
            Just log me in
          </button>
          <button className="w-full rounded-md border border-line px-4 py-2.5 text-sm font-semibold" onClick={() => setStage("signup_password")} type="button">
            Change my password
          </button>
        </section>
      </main>
    );
  }

  return <main className="grid min-h-screen place-items-center bg-paper px-5 text-ink">{message}</main>;
}
