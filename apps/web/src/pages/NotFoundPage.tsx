import { Link } from "react-router-dom";

export function NotFoundPage() {
  return (
    <main className="grid min-h-screen place-items-center bg-paper px-5 text-ink">
      <section className="max-w-sm text-center">
        <h1 className="text-3xl font-semibold">Page not found</h1>
        <p className="mt-3 text-neutral-600">This route is not part of the Centralee app shell yet.</p>
        <Link className="mt-6 inline-flex rounded-md bg-ink px-4 py-2 text-sm font-semibold text-white" to="/dashboard">
          Go to dashboard
        </Link>
      </section>
    </main>
  );
}
