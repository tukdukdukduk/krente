import { FormEvent, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { requestAuthEmailLink, signInWithGoogle, signInWithPassword } from "../auth/authActions";
import { useAuth } from "../auth/AuthProvider";

export function LoginPage() {
  const navigate = useNavigate();
  const { refreshSession } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");

  async function finishAuth() {
    const session = await refreshSession();
    navigate(session?.nextRoute ?? "/dashboard", { replace: true });
  }

  async function handleGoogle() {
    setMessage("");
    await signInWithGoogle();
    await finishAuth();
  }

  async function handlePassword(event: FormEvent) {
    event.preventDefault();
    setMessage("");
    await signInWithPassword(email, password);
    await finishAuth();
  }

  async function handleEmailLink(intent: "login" | "password_help") {
    setMessage("");
    await requestAuthEmailLink(email, intent);
    setMessage("Check your email for a secure link.");
  }

  return (
    <main className="grid min-h-screen place-items-center bg-paper px-5 text-ink">
      <section className="w-full max-w-sm">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">Centralee</p>
        <h1 className="mt-3 text-3xl font-semibold">Log in to your workspace</h1>
        <button className="mt-8 w-full rounded-md border border-line px-4 py-2.5 text-sm font-semibold" onClick={handleGoogle} type="button">
          Continue with Google
        </button>
        <form className="mt-5 space-y-4" onSubmit={handlePassword}>
          <label className="block text-sm font-medium">
            Email
            <input className="mt-2 w-full rounded-md border border-line px-3 py-2" onChange={(event) => setEmail(event.target.value)} type="email" value={email} />
          </label>
          <label className="block text-sm font-medium">
            Password
            <input className="mt-2 w-full rounded-md border border-line px-3 py-2" onChange={(event) => setPassword(event.target.value)} type="password" value={password} />
          </label>
          <button className="w-full rounded-md bg-ink px-4 py-2.5 text-sm font-semibold text-white" type="submit">
            Log in with password
          </button>
        </form>
        <button className="mt-3 w-full rounded-md border border-line px-4 py-2.5 text-sm font-semibold" onClick={() => handleEmailLink("login")} type="button">
          Send login link
        </button>
        <button className="mt-3 w-full text-sm font-semibold text-accent" onClick={() => handleEmailLink("password_help")} type="button">
          Forgot password
        </button>
        {message ? <p className="mt-4 text-sm text-neutral-600">{message}</p> : null}
        <p className="mt-5 text-sm text-neutral-600">
          New to Centralee? <Link className="font-semibold text-accent" to="/signup">Create an account</Link>
        </p>
      </section>
    </main>
  );
}
