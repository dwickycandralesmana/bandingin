import { UNITS, type Unit } from "./calculator";

export type Theme = "light" | "dark" | "system";
export type ComparisonMode = "quick" | "advanced";
export interface Preferences {
  theme: Theme;
  mode: ComparisonMode;
  unit: Unit;
}
export const PREFERENCES_KEY = "bandingin-preferences";
export const DEFAULT_PREFERENCES: Preferences = {
  theme: "system",
  mode: "quick",
  unit: "g",
};
const EVENT = "bandingin:preferences";
let current = DEFAULT_PREFERENCES;
let initialized = false;

export function parsePreferences(raw: string | null): Preferences {
  try {
    const value = JSON.parse(raw ?? "null");
    if (!value || typeof value !== "object") return DEFAULT_PREFERENCES;
    return {
      theme: ["light", "dark", "system"].includes(value.theme)
        ? value.theme
        : "system",
      mode: value.mode === "advanced" ? "advanced" : "quick",
      unit:
        typeof value.unit === "string" && Object.hasOwn(UNITS, value.unit)
          ? value.unit
          : "g",
    };
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

export function getPreferences(): Preferences {
  if (!initialized && typeof window !== "undefined") {
    try {
      current = parsePreferences(localStorage.getItem(PREFERENCES_KEY));
    } catch {
      /* Use in-memory defaults when storage is restricted. */
    }
    initialized = true;
  }
  return current;
}
export function updatePreferences(patch: Partial<Preferences>) {
  current = { ...getPreferences(), ...patch };
  try {
    localStorage.setItem(PREFERENCES_KEY, JSON.stringify(current));
  } catch {
    /* The setting still works for this visit. */
  }
  window.dispatchEvent(new Event(EVENT));
}
export function subscribePreferences(callback: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key !== PREFERENCES_KEY && event.key !== null) return;
    current = parsePreferences(event.newValue);
    callback();
  };
  window.addEventListener(EVENT, callback);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(EVENT, callback);
    window.removeEventListener("storage", onStorage);
  };
}

// Runs in <head> before any content can paint. Keep this synchronous and self-contained.
export const THEME_BOOTSTRAP = `(function(){var p="system";try{var v=JSON.parse(localStorage.getItem("${PREFERENCES_KEY}")||"null");if(v&&["light","dark","system"].includes(v.theme))p=v.theme}catch(e){}var d=p==="dark"||(p==="system"&&matchMedia("(prefers-color-scheme: dark)").matches);document.documentElement.dataset.theme=d?"dark":"light";document.documentElement.style.colorScheme=d?"dark":"light"})()`;
