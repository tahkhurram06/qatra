"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import Icon from "./Icon";
import { TABS } from "./tabs";
import ThemeButton from "./ThemeButton";

export default function Header() {
  const pathname = usePathname();
  const link = (href: string) =>
    `flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition-colors ${
      pathname === href ? "bg-white/15 text-white" : "text-white/75 hover:text-white"
    }`;

  return (
    <header className="flex shrink-0 items-center justify-between bg-navy px-4 py-2.5 text-white lg:px-6">
      <Link href="/" className="flex items-center gap-2.5" aria-label="Qatra, home">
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
              {tab.label}
            </Link>
          ))}
        </div>
        <ThemeButton />
        <Link
          href="/staff"
          aria-current={pathname === "/staff" ? "page" : undefined}
          className={`${link("/staff")} lg:ml-3 lg:border lg:border-white/25`}
        >
          <Icon name="staff" className="size-4.5" />
          Staff
        </Link>
      </nav>
    </header>
  );
}
