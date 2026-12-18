import { create } from "zustand";

export const THEME_STORAGE_KEY = "ruvibe-theme-preference";

export function resolveThemeValue(preference) {
  if (preference === "system") {
    if (typeof window !== "undefined" && typeof window.matchMedia === "function") {
      return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
    }
    return "light";
  }
  return preference === "dark" ? "dark" : "light";
}

export function applyThemeToDom(resolvedTheme) {
  if (typeof document === "undefined") return;
  document.documentElement.setAttribute("data-theme", resolvedTheme);
  document.documentElement.style.colorScheme = resolvedTheme;
}

function readInitialPreference() {
  if (typeof localStorage === "undefined") return "light";
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === "light" || saved === "dark" || saved === "system") return saved;
  } catch {
    // Ignore storage access errors
  }
  return "light";
}

const initialPreference = readInitialPreference();
const initialResolved = resolveThemeValue(initialPreference);
applyThemeToDom(initialResolved);

export const useThemeStore = create((set, get) => ({
  preference: initialPreference,
  resolvedTheme: initialResolved,

  setPreference: (nextPref) => {
    const valid =
      nextPref === "dark" || nextPref === "system" ? nextPref : "light";
    const resolved = resolveThemeValue(valid);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, valid);
    } catch {
      // Ignore storage errors
    }
    applyThemeToDom(resolved);
    set({ preference: valid, resolvedTheme: resolved });
  },

  syncSystemTheme: () => {
    const { preference } = get();
    if (preference !== "system") return;
    const resolved = resolveThemeValue("system");
    applyThemeToDom(resolved);
    set({ resolvedTheme: resolved });
  },
}));
