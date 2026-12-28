import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Geist, Noto_Nastaliq_Urdu } from "next/font/google";
import Header from "@/components/Header";
import BottomNav from "@/components/BottomNav";
import OfflineBar from "@/components/OfflineBar";
import TankerWatch from "@/components/TankerWatch";
import "./globals.css";

const geist = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const bricolage = Bricolage_Grotesque({ variable: "--font-bricolage", subsets: ["latin"] });
// Only for the name in Urdu, so it is not worth delaying the page for.
const nastaliq = Noto_Nastaliq_Urdu({ variable: "--font-nastaliq", subsets: ["arabic"], preload: false });

export const metadata: Metadata = {
  title: "Qatra",
  description: "Report water problems in Karachi and track the fix.",
};

export const viewport: Viewport = { themeColor: "#072b3f" };

// Runs before the first paint, so a dark page never flashes white and an
// Urdu page never starts left to right.
const SET_THEME = `(function(){try{var t=localStorage.getItem("qatra-theme");if(t?t==="dark":matchMedia("(prefers-color-scheme: dark)").matches)document.documentElement.setAttribute("data-theme","dark");if(localStorage.getItem("qatra-lang")==="ur"){document.documentElement.lang="ur";document.documentElement.dir="rtl"}}catch(e){}})()`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geist.variable} ${bricolage.variable} ${nastaliq.variable} antialiased`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: SET_THEME }} />
      </head>
      <body className="flex h-dvh flex-col font-sans">
        <Header />
        <OfflineBar />
        <TankerWatch />
        {/* relative: keeps hidden inputs inside the scroll area, or the whole page scrolls too. */}
        <main className="relative min-h-0 flex-1 overflow-y-auto">{children}</main>
        <BottomNav />
      </body>
    </html>
  );
}
