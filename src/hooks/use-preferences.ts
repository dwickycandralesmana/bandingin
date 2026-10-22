"use client";

import { useEffect, useSyncExternalStore } from "react";
import {
  DEFAULT_PREFERENCES,
  getPreferences,
  subscribePreferences,
  updatePreferences,
} from "@/lib/preferences";

export function usePreferences() {
  const preferences = useSyncExternalStore(
    subscribePreferences,
    getPreferences,
    () => DEFAULT_PREFERENCES,
  );
  useEffect(() => {
    const deviceTheme = window.matchMedia("(prefers-color-scheme: dark)");
    const apply = () => {
      const dark =
        preferences.theme === "dark" ||
        (preferences.theme === "system" && deviceTheme.matches);
      document.documentElement.dataset.theme = dark ? "dark" : "light";
      document.documentElement.style.colorScheme = dark ? "dark" : "light";
      document
        .querySelector('meta[name="theme-color"]')
        ?.setAttribute("content", dark ? "#151a23" : "#faf9f6");
    };
    apply();
    const frame = requestAnimationFrame(() =>
      document.documentElement.classList.add("theme-ready"),
    );
    deviceTheme.addEventListener("change", apply);
    return () => {
      cancelAnimationFrame(frame);
      deviceTheme.removeEventListener("change", apply);
    };
  }, [preferences.theme]);
  return { preferences, updatePreferences };
}
