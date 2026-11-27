"use client";

import { useSyncExternalStore } from "react";
import { cn } from "@/components/ui";

function subscribe(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  return () => observer.disconnect();
}

export function ThemeToggle() {
  const dark = useSyncExternalStore(subscribe, () => document.documentElement.classList.contains("dark"), () => false);

  function toggle() {
    const next = !dark;
    document.documentElement.classList.toggle("dark", next);
    try {
      localStorage.setItem("theme", next ? "dark" : "light");
    } catch {}
  }

  return (
    <button
      role="switch"
      aria-checked={dark}
      aria-label="Modo oscuro"
      onClick={toggle}
      className={cn("relative h-8 w-[52px] rounded-full transition-colors", dark ? "bg-ink" : "bg-line")}
    >
      <span
        className={cn(
          "absolute top-[3px] h-[26px] w-[26px] rounded-full shadow-[0_1px_3px_rgba(0,0,0,.18)] transition-[left] duration-250 ease-soft",
          dark ? "left-[23px] bg-inverse" : "left-[3px] bg-white",
        )}
      />
    </button>
  );
}
