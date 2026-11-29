"use client";
import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";

const key = "horizon-appearance";
export default function ThemeSwitch() {
  const [dark, setDark] = useState(false);
  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    function sync() {
      let theme = media.matches ? "dark" : "light";
      try { theme = localStorage.getItem(key) || theme; } catch {}
      document.documentElement.dataset.appearance = theme;
      setDark(theme === "dark");
    }
    sync();
    media.addEventListener("change", sync);
    window.addEventListener("storage", sync);
    return () => {
      media.removeEventListener("change", sync);
      window.removeEventListener("storage", sync);
    };
  }, []);
  function toggle() {
    const next = document.documentElement.dataset.appearance === "dark" ? "light" : "dark";
    document.documentElement.dataset.appearance = next;
    setDark(next === "dark");
    try { localStorage.setItem(key, next); } catch {}
  }
  return <button type="button" className="appearance-switch" aria-label="Dark mode" aria-pressed={dark} title={dark ? "Use light mode" : "Use dark mode"} onClick={toggle}>{dark ? <Sun size={18}/> : <Moon size={18}/>}</button>;
}
