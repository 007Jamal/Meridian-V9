"use client";

import { useEffect, useRef, useState } from "react";

type Theme = "light" | "dark" | "system";

const STORAGE_KEY = "meridian-theme";
const options: { value: Theme; label: string; icon: string }[] = [
  { value: "light", label: "Light", icon: "M12 3v2M12 19v2M3 12h2M19 12h2M5.64 5.64l1.42 1.42M16.94 16.94l1.42 1.42M18.36 5.64l-1.42 1.42M7.06 16.94l-1.42 1.42M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z" },
  { value: "dark", label: "Dark", icon: "M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5 8.5 8.5 0 1 0 20.5 14.5Z" },
  { value: "system", label: "System", icon: "M4 5h16v11H4zM8 20h8M12 16v4" },
];

function applyTheme(theme: Theme) {
  const root = document.documentElement;
  root.dataset.theme = theme;
  root.style.colorScheme = theme === "system" ? "light dark" : theme;
}

function Icon({ path }: { path: string }) {
  return <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4 fill-none stroke-current" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d={path} /></svg>;
}

export default function ThemeControl({ compact = false }: { compact?: boolean }) {
  const [theme, setTheme] = useState<Theme>("system");
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      const next: Theme = saved === "light" || saved === "dark" || saved === "system" ? saved : "system";
      setTheme(next);
      applyTheme(next);
    } catch {
      applyTheme("system");
    }
  }, []);

  useEffect(() => {
    function onPointerDown(event: MouseEvent) {
      if (ref.current && !ref.current.contains(event.target as Node)) setOpen(false);
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  const current = options.find((option) => option.value === theme) ?? options[2];

  function changeTheme(next: Theme) {
    setTheme(next);
    applyTheme(next);
    try { window.localStorage.setItem(STORAGE_KEY, next); } catch { /* ignore */ }
    setOpen(false);
  }

  return (
    <div ref={ref} className="relative">
      <button type="button" aria-label="Choose appearance" aria-expanded={open} onClick={() => setOpen((value) => !value)} className={`inline-flex items-center justify-center gap-2 rounded-xl border border-line text-gray transition hover:bg-pale hover:text-navy ${compact ? "h-9 w-9" : "min-h-10 px-3"}`}>
        <Icon path={current.icon} />
        {!compact && <span className="text-xs font-medium">{current.label}</span>}
      </button>
      {open && (
        <div className="theme-menu absolute right-0 top-[calc(100%+8px)] z-50 w-36 rounded-2xl border border-line bg-white p-1.5 shadow-xl">
          {options.map((option) => (
            <button key={option.value} type="button" onClick={() => changeTheme(option.value)} className={`flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-left text-xs font-medium transition ${theme === option.value ? "bg-pale text-navy" : "text-gray hover:bg-pale hover:text-navy"}`}>
              <Icon path={option.icon} />
              {option.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
