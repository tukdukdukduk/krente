import { createContext, useContext, useLayoutEffect, useState, type ReactNode } from "react";
import { predefinedThemes, type AppTheme } from "../lib/theme";

type ThemeContextType = {
  theme: AppTheme;
  setTheme: (theme: AppTheme) => void;
  updateVariable: (key: keyof AppTheme["variables"], hslValue: string) => void;
};

const defaultTheme = predefinedThemes[0];
const themeStorageKey = "centralee-theme";
const themeVariableKeys = Object.keys(defaultTheme.variables) as Array<keyof AppTheme["variables"]>;
const ThemeContext = createContext<ThemeContextType>({
  theme: defaultTheme,
  setTheme: () => {},
  updateVariable: () => {}
});

function persistTheme(theme: AppTheme) {
  try {
    localStorage.setItem(themeStorageKey, JSON.stringify(theme));
  } catch {
    // The active in-memory theme still works when storage is unavailable.
  }
}

function loadStoredTheme() {
  try {
    const saved = localStorage.getItem(themeStorageKey);
    if (!saved) return defaultTheme;

    const parsed = JSON.parse(saved) as Partial<AppTheme>;
    const currentPreset = predefinedThemes.find((preset) => preset.id === parsed.id);
    if (currentPreset) {
      persistTheme(currentPreset);
      return currentPreset;
    }

    const isValidCustomTheme =
      parsed.id === "custom" &&
      parsed.name === "Custom Theme" &&
      (parsed.mode === "light" || parsed.mode === "dark") &&
      parsed.variables != null &&
      themeVariableKeys.every((key) => typeof parsed.variables?.[key] === "string");

    if (isValidCustomTheme) return parsed as AppTheme;

    persistTheme(defaultTheme);
    return defaultTheme;
  } catch {
    return defaultTheme;
  }
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<AppTheme>(loadStoredTheme);

  const setTheme = (newTheme: AppTheme) => {
    setThemeState(newTheme);
    persistTheme(newTheme);
  };

  const updateVariable = (key: keyof AppTheme["variables"], hslValue: string) => {
    setThemeState((current) => {
      const updated = {
        ...current,
        id: "custom",
        name: "Custom Theme",
        variables: { ...current.variables, [key]: hslValue }
      };
      persistTheme(updated);
      return updated;
    });
  };

  useLayoutEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("dark", theme.mode === "dark");

    Object.entries(theme.variables).forEach(([key, value]) => {
      root.style.setProperty(`--${key}`, value);
    });

    return () => {
      root.classList.remove("dark");
      themeVariableKeys.forEach((key) => root.style.removeProperty(`--${key}`));
    };
  }, [theme]);

  return (
    <ThemeContext.Provider value={{ theme, setTheme, updateVariable }}>
      {children}
    </ThemeContext.Provider>
  );
}

export const useTheme = () => useContext(ThemeContext);
