"use client";

import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";

/** Header button that flips the site between dark and light and remembers the choice. */
export function ThemeToggle() {
  const [light, setLight] = useState(false);

  useEffect(() => {
    setLight(document.documentElement.classList.contains("light"));
  }, []);

  function toggle() {
    const next = !light;
    setLight(next);
    document.documentElement.classList.toggle("light", next);
    document.documentElement.classList.toggle("dark", !next);
    try {
      localStorage.setItem("bw-site-theme", next ? "light" : "dark");
    } catch {
      /* storage unavailable */
    }
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={light ? "Switch to dark mode" : "Switch to light mode"}
      title={light ? "Dark mode" : "Light mode"}
      className="h-8 w-8 inline-flex items-center justify-center rounded-lg border border-fg/10 text-muted hover:text-fg hover:border-fg/25 transition-colors cursor-pointer"
    >
      {light ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
    </button>
  );
}
