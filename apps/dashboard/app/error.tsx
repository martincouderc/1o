"use client";

export default function Error({ error }: { error: Error }) {
  return (
    <p className="max-w-xl text-rust">
      The ledger could not be loaded. {error.message}
    </p>
  );
}
