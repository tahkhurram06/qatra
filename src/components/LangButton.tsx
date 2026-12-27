"use client";

import { setLang, useChosenLang } from "@/lib/i18n";

export default function LangButton() {
  const lang = useChosenLang();
  const other = lang === "ur" ? "en" : "ur";

  return (
    <button
      type="button"
      onClick={() => setLang(other)}
      lang={other}
      className="rounded-lg px-2.5 py-1.5 text-sm font-semibold text-white/85 transition-colors hover:bg-white/15 hover:text-white"
    >
      {/* Each language is written in its own letters. */}
      <span key={other} className={`inline-block animate-fade ${other === "ur" ? "font-urdu" : ""}`}>
        {other === "ur" ? "اردو" : "English"}
      </span>
    </button>
  );
}
