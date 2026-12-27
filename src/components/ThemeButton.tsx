"use client";

import { useSyncExternalStore } from "react";
import { useT } from "@/lib/i18n";
import Icon from "./Icon";

// The theme lives on <html>, set before the first paint by the layout.
function subscribe(listener: () => void) {
  const watcher = new MutationObserver(listener);
  watcher.observe(document.documentElement, { attributeFilter: ["data-theme"] });
  return () => watcher.disconnect();
}

const isDark = () => document.documentElement.dataset.theme === "dark";

export default function ThemeButton() {
  const dark = useSyncExternalStore(subscribe, isDark, () => false);

  const t = useT();

  function toggle(event: React.MouseEvent<HTMLButtonElement>) {
    const next = dark ? "light" : "dark";
    const apply = () => {
      document.documentElement.dataset.theme = next;
    };
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (calm || !document.startViewTransition) apply();
    else {
      // The new colours spread in a circle from the middle of the button.
      const button = event.currentTarget.getBoundingClientRect();
      const x = button.left + button.width / 2;
      const y = button.top + button.height / 2;
      const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
      document
        .startViewTransition(apply)
        .ready.then(() =>
          document.documentElement.animate(
            { clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
            { duration: 700, easing: "cubic-bezier(0.4, 0, 0.2, 1)", pseudoElement: "::view-transition-new(root)" },
          ),
        )
        // Tapped again before it started: the theme has still changed.
        .catch(() => {});
    }
    try {
      localStorage.setItem("qatra-theme", next);
    } catch {
      // Storage is blocked: the choice lasts until the page is closed.
    }
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={t("Dark mode")}
      aria-pressed={dark}
      title={t(dark ? "Switch to light mode" : "Switch to dark mode")}
      className="rounded-lg p-2 text-white/75 transition-colors hover:bg-white/15 hover:text-white"
    >
      <Icon key={dark ? "sun" : "moon"} name={dark ? "sun" : "moon"} className="size-5 animate-turn" />
    </button>
  );
}
