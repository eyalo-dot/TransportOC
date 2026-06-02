import { useEffect, useState } from "react";

const STORAGE_KEY = "transport-analyzer:dark-mode";

export function useDarkMode(): [boolean, () => void] {
  const [dark, setDark] = useState<boolean>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored != null) return stored === "1";
      return window.matchMedia("(prefers-color-scheme: dark)").matches;
    } catch {
      return false;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, dark ? "1" : "0");
    } catch {
      /* ignore */
    }
  }, [dark]);

  return [dark, () => setDark((d) => !d)];
}
