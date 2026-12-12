import type { Metadata } from "next";
import { Fraunces, IBM_Plex_Sans } from "next/font/google";
import { Nav } from "@/components/nav";
import "./globals.css";

const sans = IBM_Plex_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

const serif = Fraunces({
  subsets: ["latin"],
  axes: ["SOFT", "WONK", "opsz"],
  variable: "--font-serif",
});

export const metadata: Metadata = {
  title: "Dunder Mifflin · Scranton",
  description: "Conference-room order board for the Scranton branch.",
};

function TreeMark() {
  return (
    <svg
      aria-hidden
      viewBox="0 0 40 40"
      className="h-7 w-7 text-marker"
      fill="currentColor"
    >
      <path d="M20 4c-1.2 4.5-5.5 8-9.5 10.2 3.2.4 5.8 1.2 7.8 2.4C15.8 20 12 23.2 10 27c3.6-.6 6.4-.2 8.4 1.2-1.8 2.4-3.2 5-3.8 7.8h11c-.6-2.8-2-5.4-3.8-7.8 2-.1 4.8-1.8 8.4-1.2-2-3.8-5.8-7-8.3-10.4 2-1.2 4.6-2 7.8-2.4C25.5 12 21.2 8.5 20 4z" />
      <rect x="18.2" y="30" width="3.6" height="7" rx="0.6" />
    </svg>
  );
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="h-full">
      <body className={`${sans.className} ${serif.variable} min-h-full antialiased`}>
        <div className="mx-auto flex h-dvh max-w-[1600px] flex-col overflow-hidden px-2 py-2 sm:px-3 sm:py-2.5">
          <header className="mb-1.5 flex shrink-0 items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <TreeMark />
              <div>
                <p className={`${serif.className} text-xl leading-none text-marker sm:text-2xl`}>
                  Dunder Mifflin
                </p>
                <p className="text-[10px] text-muted">Scranton · live order floor</p>
              </div>
            </div>
            <Nav />
          </header>
          <main className="flex min-h-0 flex-1 flex-col">{children}</main>
        </div>
      </body>
    </html>
  );
}
