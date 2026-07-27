import { Link } from "react-router-dom";
import { ArrowRight, Compass } from "lucide-react";
import { BrandMark } from "../components/BrandMark";

export function NotFoundPage() {
  return (
    <main className="grid min-h-[100dvh] place-items-center bg-[#031713] px-4 py-8 font-sans text-[#10231D]">
      <section className="w-full max-w-xl overflow-hidden rounded-xl border border-white/10 bg-[#FFFEF8]">
        <header className="flex items-center gap-3 bg-[#0B3429] px-5 py-4 text-[#FFFEF8] sm:px-6">
          <span className="grid h-9 w-9 place-items-center rounded-lg bg-[#15513F]">
            <BrandMark className="h-6 w-6 text-[#FFFEF8]" />
          </span>
          <div>
            <p className="text-sm font-semibold">Centralee</p>
            <p className="text-xs text-[#A8D9BF]">Workspace navigation</p>
          </div>
        </header>

        <div className="p-6 sm:p-10">
          <span className="grid h-11 w-11 place-items-center rounded-lg bg-[#E6F3EA] text-[#0B3429]">
            <Compass className="h-5 w-5" aria-hidden="true" />
          </span>
          <p className="mt-6 font-mono text-sm font-semibold tabular-nums text-[#617069]">404</p>
          <h1 className="mt-2 text-balance text-3xl font-bold leading-[1.1] tracking-[-0.03em] text-[#10231D] sm:text-4xl">
            This page is not part of your workspace
          </h1>
          <p className="mt-4 max-w-[55ch] text-sm leading-6 text-[#617069]">
            The address may be incomplete, expired, or no longer available. Return to your dashboard to keep working.
          </p>
          <Link
            className="mt-7 inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-[#D8F06F] px-5 py-2 text-sm font-semibold text-[#031713] transition-[background-color,transform] duration-200 hover:-translate-y-px hover:bg-[#E8F89A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D8F06F] focus-visible:ring-offset-2 active:translate-y-px"
            to="/dashboard"
          >
            Go to dashboard
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </section>
    </main>
  );
}
