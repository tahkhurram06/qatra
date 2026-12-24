import Link from "next/link";

export default function Header() {
  return (
    <header className="flex shrink-0 items-center justify-between bg-navy px-4 py-3 text-white">
      <Link href="/" className="flex items-center gap-2 text-lg font-bold">
        <svg viewBox="0 0 24 24" className="size-6 fill-water" aria-hidden="true">
          <path d="M12 2c4 4.8 7 8.8 7 12.500a7 7 0 0 1-14 0C5 10.800 8 6.800 12 2Z" />
        </svg>
        Qatra
      </Link>
      <Link href="/staff" className="text-sm text-white/80 hover:text-white">
        Staff
      </Link>
    </header>
  );
}
