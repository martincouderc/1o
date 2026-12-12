"use client";

export function PageShell({
  kicker,
  title,
  count,
  actions,
  children,
}: {
  kicker: string;
  title: string;
  count?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="page-shell whiteboard flex min-h-0 flex-1 flex-col overflow-hidden rounded-sm">
      <header className="page-shell-header">
        <div className="min-w-0">
          <p className="text-[10px] tracking-[0.16em] text-muted uppercase">{kicker}</p>
          <div className="mt-0.5 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
            <h1 className="font-[family-name:var(--font-serif)] text-2xl leading-none text-marker sm:text-3xl">
              {title}
            </h1>
            {count ? <span className="num text-sm text-muted">{count}</span> : null}
          </div>
        </div>
        {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
      </header>
      <div className="page-shell-body">{children}</div>
    </div>
  );
}
