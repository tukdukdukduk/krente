import { appLinks } from "../../lib/constants";

export function Footer() {
  return (
    <footer className="border-t border-line bg-surface px-4 py-12 sm:px-6 lg:px-8">
      <div className="mx-auto flex max-w-7xl flex-col gap-8 md:flex-row md:items-center md:justify-between">
        <div>
          <div className="flex items-center gap-3">
            <img src="/logo.png" alt="" className="h-7 w-auto object-contain invert brightness-0" />
            <span className="text-lg font-bold tracking-tight text-foreground">Centralee</span>
          </div>
          <p className="mt-3 text-sm text-foreground/50 max-w-xs">The premium freelancer operating system for high-end client work.</p>
        </div>
        <nav className="flex flex-wrap gap-x-8 gap-y-4 text-sm font-medium text-foreground/70" aria-label="Footer">
          <a className="transition-colors hover:text-primary" href={appLinks.login}>Login</a>
          <a className="transition-colors hover:text-primary" href={appLinks.signup}>Start free trial</a>
          <a className="transition-colors hover:text-primary" href="/privacy">Privacy</a>
          <a className="transition-colors hover:text-primary" href="/terms">Terms</a>
          <a className="transition-colors hover:text-primary" href="/security">Security</a>
          <a className="transition-colors hover:text-primary" href="mailto:support@centralee.com">Contact</a>
        </nav>
      </div>
    </footer>
  );
}
