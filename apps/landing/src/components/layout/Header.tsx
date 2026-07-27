import { appLinks } from "../../lib/constants";
import { Button } from "../ui/button";

export function Header() {
  return (
    <header className="sticky top-0 z-50 border-b border-border/80 bg-background/88 backdrop-blur-md">
      <div className="mx-auto flex h-[72px] max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <a className="flex items-center gap-3 transition-opacity hover:opacity-80" href="#top" aria-label="Centralee home">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-foreground shadow-sm">
            <img src="/logo.png" alt="" className="h-7 w-7 object-contain" />
          </span>
          <span className="text-lg font-semibold tracking-[-0.02em] text-foreground">Centralee</span>
        </a>
        <div className="flex items-center gap-4">
          <a className="hidden text-sm font-semibold text-foreground/62 transition-colors hover:text-foreground sm:inline-flex" href={appLinks.login}>
            Log in
          </a>
          <Button asChild className="h-10 rounded-xl border border-primary bg-primary px-5 text-sm text-primary-foreground hover:bg-primary/92">
            <a href={appLinks.signup}>Start 15-day trial</a>
          </Button>
        </div>
      </div>
    </header>
  );
}
