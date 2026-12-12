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
    <nav className="flex flex-wrap justify-end gap-x-3 gap-y-1 text-xs sm:text-sm">
      {links.map((link) => {
        const active = link.href === "/" ? pathname === "/" : pathname.startsWith(link.href);
        return (
          <Link
            key={link.href}
            href={link.href}
            className={
              active
                ? "font-medium text-marker underline decoration-2 underline-offset-4"
                : "text-muted hover:text-ink"
            }
          >
            {link.label}
          </Link>
        );
      })}
    </nav>
  );
}
