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
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function finishAuth() {
    const session = await refreshSession();
    navigate(session?.nextRoute ?? "/dashboard", { replace: true });
  }

  async function handleGoogle() {
    try {
      setMessage("");
      setIsSubmitting(true);
      await signInWithGoogle();
      await finishAuth();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Google login failed. Try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handlePassword(event: FormEvent) {
    event.preventDefault();
    try {
      setMessage("");
      setIsSubmitting(true);
      await signInWithPassword(email, password);
      await finishAuth();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Login failed. Check your email and password.");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleEmailLink(intent: "login" | "password_help") {
    try {
      setMessage("");
      setIsSubmitting(true);
      await requestAuthEmailLink(email, intent);
      setMessage("Secure link sent. Check your inbox and spam folder.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "We could not send that email. Try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="grid min-h-screen place-items-center bg-paper px-5 text-ink">
      <section className="w-full max-w-sm">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">Centralee</p>
        <h1 className="mt-3 text-3xl font-semibold">Log in to your workspace</h1>
        <button className="mt-8 w-full rounded-md border border-line px-4 py-2.5 text-sm font-semibold" disabled={isSubmitting} onClick={handleGoogle} type="button">
          {isSubmitting ? "Working..." : "Continue with Google"}
        </button>
        <form className="mt-5 space-y-4" onSubmit={handlePassword}>
          <label className="block text-sm font-medium">
            Email
            <input className="mt-2 w-full rounded-md border border-line px-3 py-2" onChange={(event) => setEmail(event.target.value)} required type="email" value={email} />
          </label>
          <label className="block text-sm font-medium">
            Password
            <input className="mt-2 w-full rounded-md border border-line px-3 py-2" onChange={(event) => setPassword(event.target.value)} required type="password" value={password} />
          </label>
          <button className="w-full rounded-md bg-ink px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60" disabled={isSubmitting} type="submit">
            {isSubmitting ? "Working..." : "Log in with password"}
          </button>
        </form>
        <button className="mt-3 w-full rounded-md border border-line px-4 py-2.5 text-sm font-semibold" disabled={isSubmitting || !email} onClick={() => handleEmailLink("login")} type="button">
          {isSubmitting ? "Sending..." : "Send login link"}
        </button>
        <button className="mt-3 w-full text-sm font-semibold text-accent disabled:opacity-60" disabled={isSubmitting || !email} onClick={() => handleEmailLink("password_help")} type="button">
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
