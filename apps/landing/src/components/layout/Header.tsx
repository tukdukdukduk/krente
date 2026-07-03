import { appLinks } from "../../lib/constants";
import { Button } from "../ui/button";

export function Header() {
  return (
    <header className="sticky top-0 z-50 border-b border-border bg-background/80 backdrop-blur-xl shadow-sm transition-all duration-300">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <a className="flex items-center gap-3 transition-opacity hover:opacity-80" href="#top" aria-label="Centralee home">
          <img src="/logo.png" alt="" className="h-7 w-auto object-contain invert brightness-0" />
          <span className="text-lg font-bold tracking-tight text-foreground">Centralee</span>
        </a>
        <nav className="hidden items-center gap-8 text-sm font-medium text-foreground/80 md:flex" aria-label="Primary">
          <a className="transition-colors hover:text-primary" href="#features">Features</a>
          <a className="transition-colors hover:text-primary" href="/product/">Product</a>
          <a className="transition-colors hover:text-primary" href="/solutions/">Solutions</a>
          <a className="transition-colors hover:text-primary" href="/resources/">Resources</a>
          <a className="transition-colors hover:text-primary" href="#workflow">How it works</a>
          <a className="transition-colors hover:text-primary" href="#faq">FAQ</a>
        </nav>
        <div className="flex items-center gap-4">
          <a className="hidden text-sm font-semibold text-foreground/70 transition-colors hover:text-primary sm:inline-flex" href={appLinks.login}>
            Login
          </a>
          <Button asChild className="px-5 py-2 text-sm rounded-lg">
            <a href={appLinks.signup}>Start free trial</a>
          </Button>
        </div>
      </div>
    </header>
  );
}
