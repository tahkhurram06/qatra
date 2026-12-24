"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/", label: "Map", icon: "M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2Zm0 0v14m6-12v14" },
  { href: "/report", label: "Report", icon: "M4 8h3l2-3h6l2 3h3v11H4V8Zm8 8a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z" },
  { href: "/tanker", label: "Tanker", icon: "M2 7h12v9H2V7Zm12 3h4l3 3v3h-7m-8 3a2 2 0 1 0 0-4 2 2 0 0 0 0 4Zm11 0a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z" },
];

export default function BottomNav() {
  const pathname = usePathname();

  return (
    <nav className="grid shrink-0 grid-cols-3 border-t border-navy/10 bg-white pb-[env(safe-area-inset-bottom)]">
      {TABS.map((tab) => {
        const active = pathname === tab.href;
        return (
          <Link
            key={tab.href}
            href={tab.href}
            aria-current={active ? "page" : undefined}
            className={`flex flex-col items-center gap-1 py-2 text-xs font-medium ${
              active ? "text-navy" : "text-navy/50"
            }`}
          >
            <span className={`rounded-full px-4 py-1 ${active ? "bg-water/20" : ""}`}>
              <svg
                viewBox="0 0 24 24"
                className="size-5"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinejoin="round"
                strokeLinecap="round"
                aria-hidden="true"
              >
                <path d={tab.icon} />
              </svg>
            </span>
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}
