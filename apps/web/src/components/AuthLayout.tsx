import React from "react";

type AuthLayoutProps = {
  children: React.ReactNode;
  heroImage: string;
  heroAlt?: string;
  quote?: React.ReactNode;
  onBack?: () => void;
};

export function AuthLayout({ children, heroImage, heroAlt = "Centralee", quote, onBack }: AuthLayoutProps) {
  return (
    <main className="flex min-h-screen bg-paper text-ink">
      {/* Left Panel (Visual) - Hidden on smaller screens */}
      <div className="relative hidden w-1/2 overflow-hidden bg-neutral-900 lg:block">
        <img
          alt={heroAlt}
          fetchPriority="high"
          decoding="sync"
          className="absolute inset-0 h-full w-full object-cover opacity-90 transition-opacity duration-1000"
          src={heroImage}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
        <div className="absolute inset-0 flex flex-col justify-between p-12">
          <div className="flex items-center">
            <img fetchPriority="high" src="/logo.png" alt="Centralee" className="h-10 w-auto object-contain drop-shadow-md brightness-0 dark:invert" />
          </div>
          {quote && (
            <div className="max-w-md text-2xl font-medium leading-relaxed text-white drop-shadow-lg">
              {quote}
            </div>
          )}
        </div>
      </div>

      {/* Right Panel (Form) */}
      <div className="flex w-full flex-col justify-center px-4 py-8 sm:px-6 sm:py-12 lg:w-1/2 lg:px-16 xl:px-24">
        <div className="mx-auto w-full max-w-md relative">
          <div className="mb-8 flex items-center lg:hidden">
            <img src="/logo.png" alt="Centralee Logo" className="h-10 w-auto object-contain drop-shadow-sm brightness-0 dark:invert" />
          </div>
          {onBack && (
            <button
              onClick={onBack}
              className="mb-8 flex items-center gap-2 text-sm font-semibold text-neutral-500 hover:text-ink transition-colors"
              type="button"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M19 12H5M12 19l-7-7 7-7" />
              </svg>
              Back
            </button>
          )}
          {children}
        </div>
      </div>
    </main>
  );
}
