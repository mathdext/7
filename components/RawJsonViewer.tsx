"use client";

export function RawJsonViewer({ title, data }: { title: string; data: unknown }) {
  return (
    <details className="rounded-lg border border-white/10 bg-black/30 open:pb-3">
      <summary className="cursor-pointer select-none px-4 py-3 text-sm font-medium text-slate-200 hover:text-white">
        {title}
      </summary>
      <pre className="max-h-[32rem] overflow-auto px-4 text-xs leading-relaxed text-emerald-300/90 whitespace-pre-wrap break-words">
        {JSON.stringify(data, null, 2)}
      </pre>
    </details>
  );
}
