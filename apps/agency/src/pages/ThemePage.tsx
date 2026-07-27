import { Check, Moon, MonitorSmartphone, Palette, RotateCcw, Sun } from "lucide-react";
import { useTheme } from "../components/ThemeProvider";
import { hslStringToHex, predefinedThemes } from "../lib/theme";

const themeDetails: Record<string, string> = {
  "default-light": "Warm paper surfaces with a grounded forest anchor for long working days.",
  "mineral-desk": "A cooler, mint-tinted canvas that keeps dense records crisp and calm.",
  "default-dark": "A high-contrast forest workspace with lime reserved for forward motion.",
  "deep-moss": "A softer dark palette for focused work without losing structure or detail."
};

export function ThemePage() {
  const { theme, setTheme } = useTheme();
  const isDefault = theme.id === predefinedThemes[0].id;

  return (
    <section className="space-y-8 pb-16">
      <header className="border-b border-border/70 pb-6">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm">
              <Palette aria-hidden="true" className="h-5 w-5" strokeWidth={1.8} />
            </div>
            <h2 className="text-2xl font-bold tracking-[-0.03em] text-foreground sm:text-3xl">
              Appearance
            </h2>
            <p className="mt-2 max-w-xl text-sm leading-6 text-muted-foreground">
              Choose a coordinated workspace palette. Every option keeps the forest frame, readable surfaces, and one clear signal color.
            </p>
          </div>

          <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
            <span className="flex h-6 w-6 items-center justify-center rounded-md bg-accent text-accent-foreground">
              <Check aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={2.2} />
            </span>
            Changes save automatically
          </div>
        </div>
      </header>

      <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
        <div className="space-y-5 lg:col-span-7">
          <div>
            <h3 className="text-lg font-semibold tracking-[-0.02em] text-foreground">Workspace themes</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Four work-safe palettes, all unmistakably Centralee.
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {predefinedThemes.map((preset) => {
              const isActive = theme.id === preset.id;
              const ModeIcon = preset.mode === "dark" ? Moon : Sun;

              return (
                <button
                  aria-pressed={isActive}
                  className={`group relative min-h-[11.5rem] rounded-xl border p-4 text-left transition duration-200 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background motion-reduce:transform-none motion-reduce:transition-none sm:p-5 ${
                    isActive
                      ? "border-primary bg-card shadow-sm"
                      : "border-border bg-card/60 hover:-translate-y-0.5 hover:border-primary/50 hover:bg-card active:translate-y-px"
                  }`}
                  key={preset.id}
                  onClick={() => setTheme(preset)}
                  type="button"
                >
                  <span
                    aria-hidden="true"
                    className="grid h-12 w-full grid-cols-[1.45fr_1fr_0.65fr] overflow-hidden rounded-lg border border-black/10 shadow-sm"
                  >
                    <span style={{ backgroundColor: `hsl(${preset.variables.background})` }} />
                    <span style={{ backgroundColor: `hsl(${preset.variables.primary})` }} />
                    <span style={{ backgroundColor: `hsl(${preset.variables.accent})` }} />
                  </span>

                  <span className="mt-4 flex items-center justify-between gap-3">
                    <span className="font-semibold text-foreground">{preset.name}</span>
                    {isActive ? (
                      <span className="flex items-center gap-1 text-xs font-semibold text-primary">
                        <Check aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={2.2} />
                        Selected
                      </span>
                    ) : (
                      <span className="flex items-center gap-1 text-xs font-medium text-muted-foreground">
                        <ModeIcon aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={1.8} />
                        {preset.mode === "dark" ? "Dark" : "Light"}
                      </span>
                    )}
                  </span>

                  <span className="mt-2 block text-xs leading-5 text-muted-foreground">
                    {themeDetails[preset.id]}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="rounded-xl border border-border bg-muted/50 p-4 sm:p-5">
            <h3 className="text-sm font-semibold text-foreground">Designed as one family</h3>
            <p className="mt-1 max-w-2xl text-sm leading-6 text-muted-foreground">
              The navigation frame stays forest-dark while canvas, surface, and contrast levels change together. This keeps every theme familiar and dependable.
            </p>
          </div>
        </div>

        <aside className="lg:sticky lg:top-24 lg:col-span-5">
          <div className="overflow-hidden rounded-[14px] border border-border bg-card shadow-sm">
            <div className="flex flex-col gap-3 border-b border-border px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
              <div>
                <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                  <MonitorSmartphone aria-hidden="true" className="h-4 w-4" strokeWidth={1.8} />
                  Workspace preview
                </div>
                <p className="mt-1 font-semibold text-foreground">{theme.name}</p>
              </div>

              <button
                className="inline-flex h-11 items-center justify-center gap-2 self-start rounded-lg border border-border bg-background px-3 text-sm font-semibold text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:transition-none sm:h-10"
                disabled={isDefault}
                onClick={() => setTheme(predefinedThemes[0])}
                type="button"
              >
                <RotateCcw aria-hidden="true" className="h-4 w-4" strokeWidth={1.8} />
                Reset
              </button>
            </div>

            <figure className="p-3 sm:p-5">
              <div
                aria-label={`Preview of the ${theme.name} workspace theme`}
                className="overflow-hidden rounded-xl border border-border bg-background"
                role="img"
              >
                <div
                  aria-hidden="true"
                  className="grid min-h-[25rem] grid-cols-[5.5rem_minmax(0,1fr)] sm:grid-cols-[7rem_minmax(0,1fr)]"
                >
                  <div className="flex flex-col bg-[#031713] p-2.5 text-[#A8D9BF] sm:p-3">
                    <div className="mb-6 flex h-8 w-8 items-center justify-center rounded-lg border border-[#A8D9BF]/30 bg-[#15513F] text-sm font-bold text-[#F4F2EA]">
                      C
                    </div>
                    <div className="space-y-1 text-[11px] font-medium">
                      <div className="rounded-md bg-accent px-2 py-2 text-accent-foreground">Today</div>
                      {["Find", "Win", "Do", "Paid"].map((label) => (
                        <div className="rounded-md px-2 py-2" key={label}>
                          {label}
                        </div>
                      ))}
                    </div>
                    <div className="mt-auto border-t border-[#A8D9BF]/20 pt-3 text-[10px] text-[#A8D9BF]/80">
                      System
                    </div>
                  </div>

                  <div className="min-w-0 bg-background p-3 sm:p-5">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-[10px] font-medium text-muted-foreground">Sample workspace</p>
                        <p className="mt-1 text-lg font-bold tracking-[-0.03em] text-foreground">Today</p>
                      </div>
                      <span className="rounded-md bg-accent px-2.5 py-2 text-[10px] font-semibold text-accent-foreground">
                        New invoice
                      </span>
                    </div>

                    <div className="mt-5 grid gap-2 sm:grid-cols-2">
                      <div className="rounded-lg border border-border bg-card p-3">
                        <p className="text-[10px] text-muted-foreground">Open work</p>
                        <p className="mt-1 text-xl font-bold tabular-nums text-card-foreground">6</p>
                      </div>
                      <div className="rounded-lg border border-border bg-card p-3">
                        <p className="text-[10px] text-muted-foreground">Awaiting payment</p>
                        <p className="mt-1 text-xl font-bold tabular-nums text-card-foreground">2</p>
                      </div>
                    </div>

                    <div className="mt-3 overflow-hidden rounded-lg border border-border bg-card">
                      <div className="border-b border-border px-3 py-2.5">
                        <p className="text-[10px] font-semibold text-card-foreground">Next actions</p>
                      </div>
                      <div className="space-y-1 p-2">
                        <div className="rounded-md bg-muted px-2.5 py-2">
                          <p className="text-[11px] font-semibold text-foreground">Send proposal</p>
                          <p className="mt-0.5 text-[10px] text-muted-foreground">Harbor House</p>
                        </div>
                        <div className="rounded-md px-2.5 py-2">
                          <p className="text-[11px] font-semibold text-foreground">Review invoice</p>
                          <p className="mt-0.5 text-[10px] text-muted-foreground">Oak &amp; Finch</p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
              <figcaption className="sr-only">
                A sample Centralee workspace showing navigation, actions, metrics, and records in the selected theme.
              </figcaption>
            </figure>

            <div className="grid grid-cols-3 divide-x divide-border border-t border-border bg-muted/30">
              {[
                ["Canvas", theme.variables.background],
                ["Surface", theme.variables.card],
                ["Signal", theme.variables.accent]
              ].map(([label, value]) => (
                <div className="min-w-0 px-3 py-3" key={label}>
                  <div className="flex items-center gap-2">
                    <span
                      aria-hidden="true"
                      className="h-3 w-3 shrink-0 rounded-sm border border-black/10"
                      style={{ backgroundColor: `hsl(${value})` }}
                    />
                    <span className="truncate text-[10px] font-medium text-muted-foreground">{label}</span>
                  </div>
                  <p className="mt-1 truncate text-[10px] font-semibold tabular-nums text-foreground">
                    {hslStringToHex(value).toUpperCase()}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </aside>
      </div>
    </section>
  );
}
