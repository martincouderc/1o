"use client";

import { useState } from "react";
import type { CastMember } from "@/lib/cast";

const SIZES = {
  sm: "h-7 w-7",
  md: "h-11 w-11",
  lg: "h-14 w-14 sm:h-16 sm:w-16",
  xl: "h-20 w-20 sm:h-24 sm:w-24",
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
    <span className={`inline-flex flex-col items-center gap-1`}>
      {!broken ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={person.src}
          alt={person.name}
          title={`${person.name} · ${person.title}`}
          className={`${dim} shrink-0 rounded-full object-cover object-[center_18%] shadow-sm ${className}`}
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
