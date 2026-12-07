import { useEffect, useState } from "react";

export type Theme = "dark" | "light";
const KEY = "theme";

/** The initial class is set by an inline script in index.html, before first paint. */
function current(): Theme {
  return document.documentElement.classList.contains("light") ? "light" : "dark";
}

export function useTheme() {
  const [theme, setTheme] = useState<Theme>(current);
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("light", theme === "light");
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", theme === "light" ? "#f8faf8" : "#11130c");
  }, [theme]);
  const toggle = () =>
    setTheme((t) => {
      const next = t === "light" ? "dark" : "light";
      try {
        localStorage.setItem(KEY, next);
      } catch {
        /* private mode: keep the choice for this visit only */
      }
      return next;
    });
  return { theme, toggle };
}

/** Follows html.light, wherever the toggle lives. */
export function useIsLight(): boolean {
  const [light, setLight] = useState(() => document.documentElement.classList.contains("light"));
  useEffect(() => {
    const root = document.documentElement;
    const mo = new MutationObserver(() => setLight(root.classList.contains("light")));
    mo.observe(root, { attributes: true, attributeFilter: ["class"] });
    return () => mo.disconnect();
  }, []);
  return light;
}
