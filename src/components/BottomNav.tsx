"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLang, useT } from "@/lib/i18n";
import Icon from "./Icon";
import { TABS } from "./tabs";

/** Phones only; larger screens have these links in the header. */
export default function BottomNav() {
  const pathname = usePathname();
  const t = useT();
  const dir = useLang() === "ur" ? "rtl" : "ltr";

  return (
    <nav
      aria-label="Main"
      dir={dir}
      className="grid shrink-0 grid-cols-4 border-t border-ink/10 bg-surface pb-[env(safe-area-inset-bottom)] lg:hidden"
    >
      {TABS.map((tab) => {
        const active = pathname === tab.href;
        return (
          <Link
            key={tab.href}
            href={tab.href}
            aria-current={active ? "page" : undefined}
            className={`flex flex-col items-center gap-0.5 py-2 text-xs font-medium ${
              active ? "text-accent" : "text-ink/60"
            }`}
          >
            <span className={`rounded-full px-5 py-1 ${active ? "bg-foam" : ""}`}>
              <Icon name={tab.icon} />
            </span>
            {t(tab.label)}
          </Link>
        );
      })}
    </nav>
  );
}
