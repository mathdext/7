"use client";

import type { IncludeUnavailable } from "@/lib/sportmonks/apiContracts";

export function IncludesWarning({ items }: { items: IncludeUnavailable[] }) {
  if (items.length === 0) return null;

  return (
    <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-200">
      <p className="font-medium">
        Alguns dados adicionais não puderam ser buscados (provavelmente por restrição do
        plano/token atual):
      </p>
      <ul className="mt-2 list-disc space-y-1 pl-5">
        {items.map((item) => (
          <li key={item.include}>
            <code className="rounded bg-black/30 px-1 py-0.5">{item.include}</code> — {item.reason}
          </li>
        ))}
      </ul>
    </div>
  );
}
