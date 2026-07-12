import type { ReactNode } from "react";
import { ArrowLeft } from "lucide-react";
import { BrandMark } from "./BrandMark";

export const authInputClassName =
  "h-11 w-full rounded-lg border border-input bg-card px-3 text-base text-foreground outline-none transition-[border-color,box-shadow,background-color] duration-200 placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-4 focus-visible:ring-ring/20 disabled:cursor-not-allowed disabled:bg-muted disabled:text-muted-foreground aria-invalid:border-destructive aria-invalid:ring-destructive/15 sm:h-10 sm:text-sm motion-reduce:transition-none";

export const authLabelClassName = "mb-2 block text-xs font-semibold leading-5 text-foreground";

export const authPrimaryActionClassName =
  "inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-[var(--brand-lime)] px-4 py-2.5 text-sm font-semibold text-[var(--brand-void)] transition-[transform,background-color,box-shadow] duration-200 hover:-translate-y-px hover:bg-[var(--brand-lime-hover)] hover:shadow-[0_4px_8px_rgba(3,23,19,0.08)] active:translate-y-px active:shadow-none focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/25 focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:bg-muted disabled:text-muted-foreground disabled:opacity-100 motion-reduce:transform-none motion-reduce:transition-none";

export const authSecondaryActionClassName =
  "inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg border border-border bg-card px-4 py-2.5 text-sm font-semibold text-foreground transition-[transform,background-color,border-color] duration-200 hover:-translate-y-px hover:border-foreground/25 hover:bg-muted/60 active:translate-y-px focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/20 focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-55 motion-reduce:transform-none motion-reduce:transition-none";

export const authTextActionClassName =
  "inline-flex min-h-11 items-center justify-center rounded-lg px-2 text-sm font-semibold text-foreground underline-offset-4 transition-colors duration-200 hover:text-primary hover:underline focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/20 motion-reduce:transition-none";

export const authStateTransitionClassName =
  "animate-in fade-in slide-in-from-bottom-1 duration-200 motion-reduce:animate-none";

export function AuthSpinner({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`${className} shrink-0 animate-spin rounded-full border-2 border-current border-r-transparent motion-reduce:animate-none`}
    />
  );
}

type AuthProgress = {
  current: number;
  total: number;
};

type AuthLayoutProps = {
  children: ReactNode;
  heroImage: string;
  heroAlt?: string;
  quote?: ReactNode;
  onBack?: () => void;
  progress?: AuthProgress;
};

export function AuthLayout({
  children,
  heroImage,
  heroAlt = "",
  quote,
  onBack,
  progress
}: AuthLayoutProps) {
  return (
    <main className="min-h-dvh bg-background text-foreground lg:grid lg:grid-cols-[minmax(0,1.08fr)_minmax(30rem,0.92fr)]">
      <aside className="sticky top-0 hidden h-dvh overflow-hidden bg-[#031713] text-[#F4F2EA] lg:flex lg:flex-col" aria-label="About Centralee">
        <img
          alt={heroAlt}
          aria-hidden={heroAlt ? undefined : true}
          className="absolute inset-0 h-full w-full object-cover opacity-25 saturate-50"
          decoding="async"
          loading="eager"
          src={heroImage}
        />
        <div className="absolute inset-0 bg-[#031713]/80" />
        <div className="absolute inset-y-0 left-[18%] border-l border-[#A8D9BF]/10" aria-hidden="true" />
        <div className="absolute inset-y-0 right-[18%] border-r border-[#A8D9BF]/10" aria-hidden="true" />

        <div className="relative flex h-full flex-col px-10 py-9 xl:px-14 xl:py-12">
          <div className="flex items-center gap-3">
            <span className="grid size-10 place-items-center rounded-lg border border-white/15 bg-white/10">
              <BrandMark className="size-6 text-[#FFFEF8]" />
            </span>
            <span className="text-base font-semibold tracking-[-0.02em] text-[#FFFEF8]">Centralee</span>
          </div>

          <div className="my-auto max-w-xl py-12">
            <p className="mb-5 text-sm font-medium text-[#A8D9BF]">The operating home for independent work</p>
            {quote ? (
              <div className="max-w-lg text-balance text-[30px] font-semibold leading-[1.12] tracking-[-0.03em] text-[#F4F2EA] xl:text-[36px]">
                {quote}
              </div>
            ) : null}
          </div>

          <div className="border-t border-white/15 pt-6">
            <p className="text-sm font-medium text-[#F4F2EA]">One record, kept in motion.</p>
            <ol className="mt-4 flex items-center gap-2 text-xs font-medium text-[#A8D9BF]" aria-label="Centralee workflow">
              {["Find", "Win", "Do", "Paid"].map((stage, index) => (
                <li className="flex items-center gap-2" key={stage}>
                  <span>{stage}</span>
                  {index < 3 ? <span aria-hidden="true" className="text-white/30">→</span> : null}
                </li>
              ))}
            </ol>
          </div>
        </div>
      </aside>

      <section className="flex min-h-dvh min-w-0 flex-col bg-background">
        <header className="flex h-16 shrink-0 items-center border-b border-white/10 bg-[#031713] px-4 text-[#FFFEF8] sm:px-6 lg:hidden">
          <div className="flex items-center gap-2.5">
            <BrandMark className="size-7 text-[#FFFEF8]" />
            <span className="text-sm font-semibold tracking-[-0.02em]">Centralee</span>
          </div>
        </header>

        <div className="flex flex-1 px-4 py-8 sm:px-8 sm:py-12 lg:px-12 xl:px-20">
          <div className="mx-auto my-auto w-full max-w-[30rem]">
            {onBack ? (
              <button
                className="mb-6 inline-flex min-h-11 items-center gap-2 rounded-lg px-2 text-sm font-semibold text-muted-foreground transition-colors duration-200 hover:text-foreground focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/20 motion-reduce:transition-none"
                onClick={onBack}
                type="button"
              >
                <ArrowLeft aria-hidden="true" className="h-4 w-4" />
                Back
              </button>
            ) : null}

            {progress ? (
              <div className="mb-7" aria-label={`Workspace setup step ${progress.current} of ${progress.total}`}>
                <div className="mb-2 flex items-center justify-between text-xs font-semibold text-muted-foreground">
                  <span>Workspace setup</span>
                  <span className="tabular-nums">{progress.current} of {progress.total}</span>
                </div>
                <div className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${progress.total}, minmax(0, 1fr))` }} aria-hidden="true">
                  {Array.from({ length: progress.total }, (_, index) => (
                    <span
                      className={`h-1 rounded-full ${index < progress.current ? "bg-primary" : "bg-muted"}`}
                      key={index}
                    />
                  ))}
                </div>
              </div>
            ) : null}

            {children}

            <p className="mt-8 border-t border-border pt-5 text-xs leading-5 text-muted-foreground">
              Secure workspace access · Centralee
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}
