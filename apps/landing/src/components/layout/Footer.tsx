import { appLinks } from "../../lib/constants";

export function Footer() {
  return (
    <footer className="border-t border-border/80 bg-card px-4 py-14 sm:px-6 lg:px-8">
      <div className="mx-auto grid max-w-7xl gap-10 lg:grid-cols-[1.1fr_0.9fr]">
        <div>
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-foreground shadow-sm">
              <img src="/logo.png" alt="" className="h-7 w-7 object-contain" />
            </span>
            <span className="text-lg font-semibold tracking-[-0.02em] text-foreground">Centralee</span>
          </div>
          <p className="mt-4 max-w-md text-sm leading-6 text-foreground/64">
            A calm, connected operating layer for client work that needs one record of demand,
            delivery, agreements, invoicing, and follow-through.
          </p>
          <p className="mt-6 text-xs uppercase tracking-[0.16em] text-foreground/42">
            Software only. Professional judgment remains with the user.
          </p>
        </div>
        <div className="grid gap-8 sm:grid-cols-2">
          <nav className="flex flex-col gap-3 text-sm font-medium text-foreground/68" aria-label="Footer access">
            <a className="transition-colors hover:text-foreground" href="/product/">Product</a>
            <a className="transition-colors hover:text-foreground" href="/solutions/">Solutions</a>
            <a className="transition-colors hover:text-foreground" href="/compare/">Compare</a>
            <a className="transition-colors hover:text-foreground" href="/pricing/">Pricing</a>
            <a className="transition-colors hover:text-foreground" href={appLinks.login}>Log in</a>
            <a className="transition-colors hover:text-foreground" href={appLinks.signup}>Start 15-day trial</a>
          </nav>
          <nav className="flex flex-col gap-3 text-sm font-medium text-foreground/68" aria-label="Footer legal">
            <a className="transition-colors hover:text-foreground" href="/about/">About</a>
            <a className="transition-colors hover:text-foreground" href="/founder/">Founder</a>
            <a className="transition-colors hover:text-foreground" href="/contact/">Contact</a>
            <a className="transition-colors hover:text-foreground" href="/privacy/">Privacy Policy</a>
            <a className="transition-colors hover:text-foreground" href="/terms/">Terms and Conditions</a>
            <a className="transition-colors hover:text-foreground" href="/shipping/">Shipping Policy</a>
            <a className="transition-colors hover:text-foreground" href="/cancellation-and-refunds/">Cancellation and Refunds</a>
            <a className="transition-colors hover:text-foreground" href="/security">Security</a>
            <a className="transition-colors hover:text-foreground" href="mailto:hello@centralee.com">Contact</a>
          </nav>
        </div>
      </div>
    </footer>
  );
}
