"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  { href: "/", label: "Board" },
  { href: "/people", label: "People" },
  { href: "/orders", label: "Orders" },
  { href: "/clients", label: "Clients" },
  { href: "/catalog", label: "Catalog" },
];

export function Nav() {
  const pathname = usePathname();

  return (
    <nav className="inline-flex flex-wrap gap-0.5 rounded-sm border border-line bg-sheet p-0.5 text-xs sm:text-sm">
      {links.map((link) => {
        const active = link.href === "/" ? pathname === "/" : pathname.startsWith(link.href);
        return (
          <Link
            key={link.href}
            href={link.href}
            className={
              active
                ? "rounded-sm bg-marker px-2.5 py-1 font-medium text-sheet"
                : "rounded-sm px-2.5 py-1 text-muted hover:text-ink"
            }
          >
            {link.label}
          </Link>
        );
      })}
    </nav>
  );
}
