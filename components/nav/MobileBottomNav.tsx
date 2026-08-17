"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

/**
 * Navegação inferior fixa — Estágio 7 (mobile).
 *
 * Puramente uma forma mais rápida de alcançar páginas que JÁ EXISTEM desde
 * estágios anteriores (nenhuma rota nova foi criada para este componente):
 *   - "/" — Jogos de Hoje (Estágio 3)
 *   - "/team-analysis" — Análise da Equipe (Estágio 2)
 *   - "/sportmonks-test" — Diagnóstico bruto da integração (Estágio 1)
 *
 * Visível só abaixo do breakpoint `md` (classe `md:hidden`) — no desktop a
 * navegação continua sendo os links de texto já existentes no cabeçalho de
 * cada página, exatamente como antes do Estágio 7. Não há detecção de
 * user-agent nem JavaScript decidindo se a barra aparece: é só CSS
 * (`display` controlado por media query do Tailwind), então não há
 * nenhum risco de "hydration mismatch" — o marcado é idêntico no
 * servidor e no cliente, só a media query decide o que fica visível.
 *
 * `pathname` (via `usePathname`) só é usado para destacar visualmente qual
 * item está ativo — não afeta o que é buscado nem re-busca nenhum dado.
 */
const NAV_ITEMS = [
  {
    href: "/",
    label: "Hoje",
    match: (path: string) => path === "/",
    icon: (active: boolean) => (
      <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5" aria-hidden="true">
        <rect
          x="3.5"
          y="5.5"
          width="17"
          height="15"
          rx="2"
          stroke={active ? "#60a5fa" : "#94a3b8"}
          strokeWidth="1.6"
        />
        <path d="M3.5 9.5H20.5" stroke={active ? "#60a5fa" : "#94a3b8"} strokeWidth="1.6" />
        <path d="M8 3.5V7" stroke={active ? "#60a5fa" : "#94a3b8"} strokeWidth="1.6" strokeLinecap="round" />
        <path d="M16 3.5V7" stroke={active ? "#60a5fa" : "#94a3b8"} strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    href: "/team-analysis",
    label: "Análise",
    match: (path: string) => path.startsWith("/team-analysis") || path.startsWith("/match"),
    icon: (active: boolean) => (
      <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5" aria-hidden="true">
        <path
          d="M4 19.5V13M9.5 19.5V8M15 19.5V11M20 19.5V5"
          stroke={active ? "#60a5fa" : "#94a3b8"}
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      </svg>
    ),
  },
  {
    href: "/sportmonks-test",
    label: "Diagnóstico",
    match: (path: string) => path.startsWith("/sportmonks-test"),
    icon: (active: boolean) => (
      <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5" aria-hidden="true">
        <circle cx="12" cy="12" r="8" stroke={active ? "#60a5fa" : "#94a3b8"} strokeWidth="1.6" />
        <path d="M12 8.5V12.5L15 14.5" stroke={active ? "#60a5fa" : "#94a3b8"} strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    ),
  },
] as const;

export function MobileBottomNav() {
  const pathname = usePathname() ?? "/";

  return (
    <nav
      aria-label="Navegação principal"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-[#0b0f14]/95 backdrop-blur md:hidden"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <ul className="mx-auto flex max-w-md items-stretch justify-around">
        {NAV_ITEMS.map((item) => {
          const active = item.match(pathname);
          return (
            <li key={item.href} className="flex-1">
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`flex min-h-[56px] flex-col items-center justify-center gap-1 px-2 py-1.5 text-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-500 ${
                  active ? "text-blue-400" : "text-slate-400 active:text-slate-200"
                }`}
              >
                {item.icon(active)}
                <span>{item.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
