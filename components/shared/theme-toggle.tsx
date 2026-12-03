"use client";

import { Monitor, Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";

export function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const next = theme === "light" ? "dark" : theme === "dark" ? "system" : "light";
  const label = !mounted || theme === "system" ? "System theme" : theme === "dark" ? "Dark theme" : "Light theme";
  const Icon = !mounted || theme === "system" ? Monitor : theme === "dark" ? Moon : Sun;

  return (
    <button
      aria-label={`${label}. Change theme`}
      className="grid size-11 place-items-center rounded-control text-muted transition-colors hover:bg-surface hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
      onClick={() => setTheme(next)}
      type="button"
    >
      <Icon aria-hidden="true" className="size-5" />
    </button>
  );
}
