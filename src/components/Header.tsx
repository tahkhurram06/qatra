"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLang, useT } from "@/lib/i18n";
import Icon from "./Icon";
import { TABS } from "./tabs";
import ThemeButton from "./ThemeButton";
import LangButton from "./LangButton";

export default function Header() {
  const pathname = usePathname();
  const t = useT();
  const dir = useLang() === "ur" ? "rtl" : "ltr";
  const link = (href: string) =>
    `flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition-colors ${
      pathname === href ? "bg-white/15 text-white" : "text-white/75 hover:text-white"
    }`;

  return (
    <header
      dir={dir}
      className="flex shrink-0 items-center justify-between bg-navy px-4 py-2.5 text-white lg:px-6">
      <Link href="/" className="flex items-center gap-2.5" aria-label={t("Qatra, home")}>
        <svg viewBox="0 0 24 24" className="size-7 fill-water" aria-hidden="true">
          <path d="M12 2c4 4.8 7 8.8 7 12.500a7 7 0 0 1-14 0C5 10.800 8 6.800 12 2Z" />
        </svg>
        <span className="font-display text-xl font-bold tracking-tight">Qatra</span>
        <span lang="ur" dir="rtl" className="font-urdu text-base leading-none text-water">
          قطرہ
        </span>
      </Link>
      <nav aria-label="Main" className="flex items-center gap-1">
        <div className="hidden gap-1 lg:flex">
          {TABS.map((tab) => (
            <Link
              key={tab.href}
              href={tab.href}
              aria-current={pathname === tab.href ? "page" : undefined}
              className={link(tab.href)}
            >
              <Icon name={tab.icon} className="size-4.5" />
              {t(tab.label)}
            </Link>
          ))}
        </div>
        <LangButton />
        <ThemeButton />
        <Link
          href="/staff"
          aria-current={pathname === "/staff" ? "page" : undefined}
          className={`${link("/staff")} lg:ms-3 lg:border lg:border-white/25`}
        >
          <Icon name="staff" className="size-4.5" />
          <span className="max-sm:sr-only">{t("Staff")}</span>
        </Link>
      </nav>
    </header>
  );
}
