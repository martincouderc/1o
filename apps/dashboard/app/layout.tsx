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
});

export const metadata: Metadata = {
  title: "Dunder Mifflin",
  description: "Internal ledger for the Dunder Mifflin paper company.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={`${sans.className} min-h-screen antialiased`}>
        <div className="mx-auto flex min-h-screen max-w-5xl flex-col px-6 py-8 sm:px-10">
          <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-[11px] font-medium tracking-[0.22em] text-pine uppercase">
                Paper company
              </p>
              <h1 className={`${serif.className} text-4xl tracking-tight text-ink`}>
                Dunder Mifflin
              </h1>
            </div>
            <p className="text-sm text-muted">Scranton branch · internal ledger</p>
          </header>
          <Nav />
          <main className="flex-1 py-8">{children}</main>
        </div>
      </body>
    </html>
  );
}
