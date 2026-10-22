"use client";

import { Monitor, Moon, Sun } from "lucide-react";
import type { Theme } from "@/lib/preferences";
import { Button } from "@/components/ui/button";

const themes = {
  light: { label: "Terang", next: "dark", nextLabel: "Gelap", Icon: Sun },
  dark: { label: "Gelap", next: "system", nextLabel: "Sistem", Icon: Moon },
  system: {
    label: "Sistem",
    next: "light",
    nextLabel: "Terang",
    Icon: Monitor,
  },
} as const;

export function ThemeSwitcher({
  theme,
  onChange,
}: {
  theme: Theme;
  onChange: (theme: Theme) => void;
}) {
  const { label, next, nextLabel, Icon } = themes[theme];
  return (
    <Button
      variant="ghost"
      size="icon"
      data-testid="theme-toggle"
      aria-label={`Tema: ${label}. Ubah ke ${nextLabel}`}
      title={`Tema ${label} · Ubah ke ${nextLabel}`}
      onClick={() => onChange(next)}
    >
      <Icon />
      <span className="sr-only">{label}</span>
    </Button>
  );
}
