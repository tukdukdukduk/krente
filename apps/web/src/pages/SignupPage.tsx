import { Link } from "react-router-dom";

export function SignupPage() {
  return (
    <main className="grid min-h-screen place-items-center bg-paper px-5 text-ink">
      <section className="w-full max-w-sm">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">Centralee</p>
        <h1 className="mt-3 text-3xl font-semibold">Create your workspace</h1>
        <form className="mt-8 space-y-4">
          <label className="block text-sm font-medium">
            Name
            <input className="mt-2 w-full rounded-md border border-line px-3 py-2" type="text" />
          </label>
          <label className="block text-sm font-medium">
            Email
            <input className="mt-2 w-full rounded-md border border-line px-3 py-2" type="email" />
          </label>
          <label className="block text-sm font-medium">
            Password
            <input className="mt-2 w-full rounded-md border border-line px-3 py-2" type="password" />
          </label>
          <button className="w-full rounded-md bg-ink px-4 py-2.5 text-sm font-semibold text-white" type="button">
            Sign up
          </button>
        </form>
        <p className="mt-5 text-sm text-neutral-600">
          Already have an account? <Link className="font-semibold text-accent" to="/login">Log in</Link>
        </p>
      </section>
    </main>
  );
}
