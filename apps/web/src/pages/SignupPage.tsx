import { FormEvent, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { requestAuthEmailLink, signInWithGoogle } from "../auth/authActions";
import { useAuth } from "../auth/AuthProvider";

export function SignupPage() {
  const navigate = useNavigate();
  const { refreshSession } = useAuth();
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");

  async function handleGoogle() {
    setMessage("");
    await signInWithGoogle();
    const session = await refreshSession();
    navigate(session?.nextRoute ?? "/onboarding/profile", { replace: true });
  }

  async function handleEmailSignup(event: FormEvent) {
    event.preventDefault();
    setMessage("");
    await requestAuthEmailLink(email, "signup");
    setMessage("Check your email to finish creating your account.");
  }

  return (
    <main className="grid min-h-screen place-items-center bg-paper px-5 text-ink">
      <section className="w-full max-w-sm">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">Centralee</p>
        <h1 className="mt-3 text-3xl font-semibold">Create your workspace</h1>
        <button className="mt-8 w-full rounded-md border border-line px-4 py-2.5 text-sm font-semibold" onClick={handleGoogle} type="button">
          Continue with Google
        </button>
        <form className="mt-5 space-y-4" onSubmit={handleEmailSignup}>
          <label className="block text-sm font-medium">
            Email
            <input className="mt-2 w-full rounded-md border border-line px-3 py-2" onChange={(event) => setEmail(event.target.value)} type="email" value={email} />
          </label>
          <button className="w-full rounded-md bg-ink px-4 py-2.5 text-sm font-semibold text-white" type="submit">
            Send signup link
          </button>
        </form>
        {message ? <p className="mt-4 text-sm text-neutral-600">{message}</p> : null}
        <p className="mt-5 text-sm text-neutral-600">
          Already have an account? <Link className="font-semibold text-accent" to="/login">Log in</Link>
        </p>
      </section>
    </main>
  );
}
