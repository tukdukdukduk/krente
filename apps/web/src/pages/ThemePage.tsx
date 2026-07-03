import { useState, useEffect } from "react";
import { Palette, CheckCircle2, MonitorSmartphone } from "lucide-react";
import { useTheme } from "../components/ThemeProvider";
import { predefinedThemes, hexToHslString, hslStringToHex } from "../lib/theme";

export function ThemePage() {
  const { theme, setTheme, updateVariable } = useTheme();
  
  // Local state for the color pickers (in hex)
  const [colors, setColors] = useState({
    background: "#ffffff",
    primary: "#000000",
    card: "#ffffff",
    accent: "#ff0000"
  });

  useEffect(() => {
    // Sync local hex state with the current theme's HSL variables
    setColors({
      background: hslStringToHex(theme.variables.background),
      primary: hslStringToHex(theme.variables.primary),
      card: hslStringToHex(theme.variables.card),
      accent: hslStringToHex(theme.variables.accent)
    });
  }, [theme.id, theme.variables]); // only re-sync if the theme id or variables fundamentally change

  const handleColorChange = (key: keyof typeof colors, hexValue: string) => {
    setColors((prev) => ({ ...prev, [key]: hexValue }));
    const hslValue = hexToHslString(hexValue);
    // Cast to any to map key correctly since we only edit a subset
    updateVariable(key as any, hslValue);
  };

  return (
    <section className="space-y-8 pb-16">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-border/60 pb-6">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-primary bg-primary/10 px-2.5 py-0.5 rounded-full">
              <Palette className="h-3 w-3" /> Appearance
            </span>
          </div>
          <h2 className="mt-2 text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">Theme & Branding</h2>
          <p className="mt-1 text-sm text-muted-foreground max-w-2xl">
            Customize the colors and styling of your workspace. Changes are applied instantly.
          </p>
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-12">
        {/* Left Column: Settings */}
        <div className="lg:col-span-7 space-y-8">
          
          {/* Predefined Themes */}
          <div className="rounded-2xl border border-border/80 bg-card p-6 shadow-sm">
            <h3 className="font-bold text-base text-foreground mb-4">Curated Themes</h3>
            <div className="grid grid-cols-2 gap-4">
              {predefinedThemes.map((preset) => {
                const isActive = theme.id === preset.id;
                return (
                  <button
                    key={preset.id}
                    onClick={() => setTheme(preset)}
                    className={`relative flex flex-col items-start p-4 rounded-xl border text-left transition-all ${
                      isActive 
                        ? "border-primary bg-primary/5 ring-1 ring-primary/20" 
                        : "border-border/60 hover:border-primary/40 bg-background"
                    }`}
                  >
                    <div className="flex items-center gap-2 w-full mb-3">
                      <div className="flex -space-x-1">
                        <div 
                          className="w-6 h-6 rounded-full border shadow-sm" 
                          style={{ backgroundColor: `hsl(${preset.variables.primary})` }}
                        />
                        <div 
                          className="w-6 h-6 rounded-full border shadow-sm" 
                          style={{ backgroundColor: `hsl(${preset.variables.background})` }}
                        />
                        <div 
                          className="w-6 h-6 rounded-full border shadow-sm" 
                          style={{ backgroundColor: `hsl(${preset.variables.accent})` }}
                        />
                      </div>
                      {isActive && <CheckCircle2 className="h-5 w-5 text-primary ml-auto" />}
                    </div>
                    <span className="font-semibold text-sm text-foreground">{preset.name}</span>
                    <span className="text-xs text-muted-foreground capitalize">{preset.mode} mode</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Custom Builder */}
          <div className="rounded-2xl border border-border/80 bg-card p-6 shadow-sm">
            <h3 className="font-bold text-base text-foreground mb-1">Advanced Customization</h3>
            <p className="text-xs text-muted-foreground mb-5">Fine-tune individual colors. This will switch you to a Custom Theme.</p>
            
            <div className="space-y-4">
              <div className="flex items-center justify-between p-3 rounded-xl border border-border/60 bg-background">
                <div>
                  <div className="text-sm font-semibold text-foreground">Primary Brand Color</div>
                  <div className="text-xs text-muted-foreground">Used for buttons, active links, and highlights.</div>
                </div>
                <input 
                  type="color" 
                  value={colors.primary}
                  onChange={(e) => handleColorChange("primary", e.target.value)}
                  className="h-10 w-10 cursor-pointer rounded bg-transparent border-0 p-0" 
                />
              </div>

              <div className="flex items-center justify-between p-3 rounded-xl border border-border/60 bg-background">
                <div>
                  <div className="text-sm font-semibold text-foreground">Background Color</div>
                  <div className="text-xs text-muted-foreground">Main app background behind cards.</div>
                </div>
                <input 
                  type="color" 
                  value={colors.background}
                  onChange={(e) => handleColorChange("background", e.target.value)}
                  className="h-10 w-10 cursor-pointer rounded bg-transparent border-0 p-0" 
                />
              </div>

              <div className="flex items-center justify-between p-3 rounded-xl border border-border/60 bg-background">
                <div>
                  <div className="text-sm font-semibold text-foreground">Card & Panel Color</div>
                  <div className="text-xs text-muted-foreground">Background color for elevated surfaces.</div>
                </div>
                <input 
                  type="color" 
                  value={colors.card}
                  onChange={(e) => handleColorChange("card", e.target.value)}
                  className="h-10 w-10 cursor-pointer rounded bg-transparent border-0 p-0" 
                />
              </div>

              <div className="flex items-center justify-between p-3 rounded-xl border border-border/60 bg-background">
                <div>
                  <div className="text-sm font-semibold text-foreground">Accent Color</div>
                  <div className="text-xs text-muted-foreground">Used for secondary highlights and notifications.</div>
                </div>
                <input 
                  type="color" 
                  value={colors.accent}
                  onChange={(e) => handleColorChange("accent", e.target.value)}
                  className="h-10 w-10 cursor-pointer rounded bg-transparent border-0 p-0" 
                />
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Live Preview */}
        <div className="lg:col-span-5">
          <div className="sticky top-24 rounded-2xl border border-border/80 bg-muted/30 p-6 shadow-inner">
            <h3 className="font-bold text-xs uppercase tracking-wider text-muted-foreground mb-4 flex items-center gap-2">
              <MonitorSmartphone className="h-4 w-4" /> Live Preview
            </h3>
            
            {/* Mock App Interface using actual theme variables */}
            <div className="rounded-xl border border-border bg-background shadow-md overflow-hidden">
              {/* Header */}
              <div className="h-12 border-b border-border/60 bg-background/50 flex items-center px-4 gap-4">
                <div className="h-6 w-6 rounded bg-primary/20 flex items-center justify-center">
                  <div className="h-3 w-3 rounded-sm bg-primary" />
                </div>
                <div className="h-3 w-20 rounded bg-muted" />
                <div className="ml-auto h-6 w-6 rounded-full bg-accent/20 border border-accent/30" />
              </div>
              
              {/* Content */}
              <div className="p-4 space-y-4">
                {/* Stats */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-lg border border-border/80 bg-card p-3 shadow-sm">
                    <div className="h-2 w-12 rounded bg-muted-foreground/30 mb-2" />
                    <div className="h-5 w-16 rounded bg-foreground/90" />
                  </div>
                  <div className="rounded-lg border border-primary/20 bg-primary/5 p-3 shadow-sm">
                    <div className="h-2 w-12 rounded bg-primary/40 mb-2" />
                    <div className="h-5 w-16 rounded bg-primary" />
                  </div>
                </div>

                {/* List */}
                <div className="rounded-lg border border-border/80 bg-card shadow-sm p-3 space-y-3">
                  <div className="flex items-center gap-3">
                    <div className="h-8 w-8 rounded-full bg-muted flex-shrink-0" />
                    <div className="flex-1 space-y-1.5">
                      <div className="h-2.5 w-24 rounded bg-foreground/80" />
                      <div className="h-2 w-16 rounded bg-muted-foreground/50" />
                    </div>
                    <div className="px-2 py-1 rounded text-[9px] font-bold bg-primary text-primary-foreground">
                      Active
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="h-8 w-8 rounded-full bg-muted flex-shrink-0" />
                    <div className="flex-1 space-y-1.5">
                      <div className="h-2.5 w-20 rounded bg-foreground/80" />
                      <div className="h-2 w-12 rounded bg-muted-foreground/50" />
                    </div>
                    <div className="px-2 py-1 rounded text-[9px] font-bold bg-secondary text-secondary-foreground">
                      Draft
                    </div>
                  </div>
                </div>

                {/* Button */}
                <button className="w-full py-2 rounded-lg bg-primary text-primary-foreground text-xs font-semibold shadow hover:bg-primary/90 transition-colors">
                  Create New Project
                </button>
              </div>
            </div>
            
            <p className="text-center text-[10px] text-muted-foreground mt-4">
              Your changes are saved automatically and applied everywhere.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
