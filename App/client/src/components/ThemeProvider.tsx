import { createContext, useContext, useEffect, useState } from "react";

type Theme = "light" | "dark";
type ColorTheme = "indigo" | "purple" | "emerald" | "rose";

interface ThemeContextType {
  theme: Theme;
  colorTheme: ColorTheme;
  setTheme: (theme: Theme) => void;
  setColorTheme: (colorTheme: ColorTheme) => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<Theme>(() => {
    const stored = localStorage.getItem("theme");
    return (stored as Theme) || "light";
  });

  const [colorTheme, setColorTheme] = useState<ColorTheme>(() => {
    const stored = localStorage.getItem("colorTheme");
    return (stored as ColorTheme) || "indigo";
  });

  useEffect(() => {
    localStorage.setItem("theme", theme);
    document.documentElement.classList.toggle("dark", theme === "dark");
  }, [theme]);

  useEffect(() => {
    localStorage.setItem("colorTheme", colorTheme);
    
    // Apply color theme CSS variables
    const root = document.documentElement;
    const colorMaps = {
      indigo: {
        primary: "hsl(243 75% 59%)",
        primaryForeground: "hsl(0 0% 100%)",
        secondary: "hsl(270 75% 59%)",
      },
      purple: {
        primary: "hsl(270 75% 59%)",
        primaryForeground: "hsl(0 0% 100%)",
        secondary: "hsl(300 75% 59%)",
      },
      emerald: {
        primary: "hsl(160 84% 39%)",
        primaryForeground: "hsl(0 0% 100%)",
        secondary: "hsl(140 84% 39%)",
      },
      rose: {
        primary: "hsl(330 81% 60%)",
        primaryForeground: "hsl(0 0% 100%)",
        secondary: "hsl(350 81% 60%)",
      },
    };

    const colors = colorMaps[colorTheme];
    root.style.setProperty("--primary", colors.primary);
    root.style.setProperty("--primary-foreground", colors.primaryForeground);
    root.style.setProperty("--secondary", colors.secondary);
  }, [colorTheme]);

  return (
    <ThemeContext.Provider value={{ theme, colorTheme, setTheme, setColorTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }
  return context;
}
