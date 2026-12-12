"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  { href: "/", label: "Ledger" },
  { href: "/people", label: "People" },
  { href: "/orders", label: "Orders" },
  { href: "/clients", label: "Clients" },
  { href: "/catalog", label: "Catalog" },
];

export function Nav() {
  const pathname = usePathname();

  return (
    <nav className="flex flex-wrap gap-x-5 gap-y-2 border-b border-line pb-3">
      {links.map((link) => {
        const active = pathname === link.href;
        return (
          <Link
            key={link.href}
            href={link.href}
            className={
              active
                ? "text-pine underline decoration-pine decoration-2 underline-offset-8"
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
