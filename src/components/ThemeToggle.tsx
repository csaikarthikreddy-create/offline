"use client";

import { useEffect, useState } from "react";

/** After-dark control — lives in settings only. Auto follows the clock
 *  (8pm–6am = night, same rule as the pre-paint script); day/night pin it. */
type Mode = "auto" | "light" | "dark";

const clockTheme = () => {
  const h = new Date().getHours();
  return h >= 20 || h < 6 ? "dark" : "light";
};

export default function ThemeToggle() {
  const [mode, setMode] = useState<Mode | null>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("offline-theme");
      setMode(saved === "dark" || saved === "light" ? saved : "auto");
    } catch {
      setMode("auto");
    }
  }, []);

  const pick = (m: Mode) => {
    setMode(m);
    try {
      localStorage.setItem("offline-theme", m);
    } catch {}
    const theme = m === "auto" ? clockTheme() : m;
    document.documentElement.dataset.theme = theme;
    // keep the browser chrome the same color as the paper
    document
      .querySelectorAll('meta[name="theme-color"]')
      .forEach((el) =>
        el.setAttribute("content", theme === "dark" ? "#16130e" : "#faf8f2"),
      );
  };

  const chip = (active: boolean) =>
    `border-2 px-2.5 py-1 font-mono text-[10px] transition-transform active:scale-95 ${
      active ? "border-ink bg-butter text-night" : "border-ink/30 hover:border-ink"
    }`;

  return (
    <div className="flex flex-col gap-1.5">
      <span className="font-mono text-[10px] tracking-widest text-smoke">
        after dark
      </span>
      <div className="flex gap-2">
        {(["auto", "light", "dark"] as const).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => pick(m)}
            className={chip(mode === m)}
          >
            {m === "auto" ? "✶ auto" : m === "light" ? "☀ day" : "☾ night"}
          </button>
        ))}
      </div>
      <span className="font-quote text-xs italic text-smoke">
        auto goes dark 8pm–6am, like the rest of us.
      </span>
    </div>
  );
}
