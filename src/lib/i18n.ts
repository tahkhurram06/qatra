"use client";

import { usePathname } from "next/navigation";
import { useCallback, useSyncExternalStore } from "react";
import { URDU } from "./urdu";

export type Lang = "en" | "ur";
export type T = (text: string, values?: Record<string, string | number>) => string;

export function translate(lang: Lang, text: string, values?: Record<string, string | number>) {
  let out = (lang === "ur" && URDU[text]) || text;
  for (const [name, value] of Object.entries(values ?? {})) out = out.replace(`{${name}}`, () => String(value));
  return out;
}

// The choice lives on <html>, set before the first paint by the layout.
function subscribe(listener: () => void) {
  const watcher = new MutationObserver(listener);
  watcher.observe(document.documentElement, { attributeFilter: ["lang"] });
  return () => watcher.disconnect();
}

const chosen = (): Lang => (document.documentElement.lang === "ur" ? "ur" : "en");

export function useChosenLang() {
  return useSyncExternalStore(subscribe, chosen, (): Lang => "en");
}

/** The language of this screen. The staff dashboard is always English. */
export function useLang(): Lang {
  const lang = useChosenLang();
  return usePathname() === "/staff" ? "en" : lang;
}

export function useT(): T {
  const lang = useLang();
  return useCallback<T>((text, values) => translate(lang, text, values), [lang]);
}

export function setLang(lang: Lang) {
  const root = document.documentElement;
  root.lang = lang;
  root.dir = lang === "ur" ? "rtl" : "ltr";
  try {
    localStorage.setItem("qatra-lang", lang);
  } catch {
    // Storage is blocked: the choice lasts until the page is closed.
  }
}
