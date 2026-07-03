import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { AppTheme, predefinedThemes } from "../lib/theme";

type ThemeContextType = {
  theme: AppTheme;
  setTheme: (theme: AppTheme) => void;
  updateVariable: (key: keyof AppTheme["variables"], hslValue: string) => void;
};

const defaultTheme = predefinedThemes[0];
const ThemeContext = createContext<ThemeContextType>({
  theme: defaultTheme,
  setTheme: () => {},
  updateVariable: () => {}
});

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<AppTheme>(() => {
    try {
      const saved = localStorage.getItem("centralee-theme");
      if (saved) {
        return JSON.parse(saved) as AppTheme;
      }
    } catch (e) {
      // ignore
    }
    return defaultTheme;
  });

  const setTheme = (newTheme: AppTheme) => {
    setThemeState(newTheme);
    localStorage.setItem("centralee-theme", JSON.stringify(newTheme));
  };

  const updateVariable = (key: keyof AppTheme["variables"], hslValue: string) => {
    setThemeState((current) => {
      const updated = {
        ...current,
        id: "custom",
        name: "Custom Theme",
        variables: { ...current.variables, [key]: hslValue }
      };
      localStorage.setItem("centralee-theme", JSON.stringify(updated));
      return updated;
    });
  };

  useEffect(() => {
    const root = document.documentElement;
    
    // Set color mode (dark/light)
    if (theme.mode === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }

    // Inject CSS variables
    Object.entries(theme.variables).forEach(([key, value]) => {
      root.style.setProperty(`--${key}`, value as string);
    });
  }, [theme]);

  return (
    <ThemeContext.Provider value={{ theme, setTheme, updateVariable }}>
      {children}
    </ThemeContext.Provider>
  );
}

export const useTheme = () => useContext(ThemeContext);
