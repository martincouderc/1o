"use client";

import { useState } from "react";
import type { CastMember } from "@/lib/cast";

const SIZES = {
  sm: "h-8 w-8",
  md: "h-14 w-14",
  lg: "h-20 w-20",
  xl: "h-28 w-28 sm:h-32 sm:w-32",
} as const;

export function Face({
  person,
  size = "md",
  showName = false,
  className = "",
}: {
  person: CastMember | null;
  size?: keyof typeof SIZES;
  showName?: boolean;
  className?: string;
}) {
  const [broken, setBroken] = useState(false);
  const dim = SIZES[size];

  if (!person) {
    return (
      <span
        className={`${dim} inline-flex shrink-0 items-center justify-center rounded-full bg-wall text-xs text-muted ${className}`}
      >
        ?
      </span>
    );
  }

  return (
    <span className={`inline-flex flex-col items-center gap-1 ${showName ? "" : ""}`}>
      {!broken ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={person.src}
          alt={person.name}
          title={`${person.name} · ${person.title}`}
          className={`${dim} shrink-0 rounded-full object-cover object-top ring-2 ring-sheet shadow-md ${className}`}
          onError={() => setBroken(true)}
        />
      ) : (
        <span
          className={`${dim} inline-flex shrink-0 items-center justify-center rounded-full bg-marker text-sm font-medium text-sheet ${className}`}
        >
          {person.name
            .split(" ")
            .map((p) => p[0])
            .join("")
            .slice(0, 2)}
        </span>
      )}
      {showName ? (
        <span className="max-w-[7rem] text-center">
          <span className="block truncate text-sm font-medium leading-tight">
            {person.name}
          </span>
          <span className="block truncate text-[11px] text-muted">{person.title}</span>
        </span>
      ) : null}
    </span>
  );
}
