"use client";

import { useEffect, useId, useState } from "react";

/**
 * Seção colapsável — usada em `/match/[fixtureId]` (Estágio 7) para permitir
 * leitura vertical em blocos no mobile, sem obrigar o usuário a rolar por
 * uma página gigante para achar Distribuição/Histórico/Casa-Fora.
 *
 * REGRA DE COMPATIBILIDADE COM DESKTOP (item 16 do Estágio 7 — "desktop não
 * deve ser prejudicado"): em telas >= 768px (`md`), o conteúdo fica SEMPRE
 * visível e o cabeçalho não é clicável — exatamente o comportamento anterior
 * ao Estágio 7. Isso é garantido por CSS puro (classe `md:block` no
 * wrapper do conteúdo, com a mesma técnica `hidden` + `md:block` já usada
 * em `MatchdayList`), então mesmo que o estado interno `open` esteja
 * `false`, o desktop nunca esconde nada — não depende de JavaScript ter
 * rodado corretamente.
 *
 * SEM HYDRATION MISMATCH: a primeira renderização (servidor E primeira
 * pintura no cliente) sempre começa com `open = true` — idêntico nos dois
 * lados, então não há nenhuma divergência para o React reclamar. Só DEPOIS
 * de montado (`useEffect`) é que, se a tela for estreita (<768px, verificado
 * via `window.matchMedia`, não via user-agent) e a seção não for marcada
 * como prioritária (`defaultOpenMobile=false`), o estado muda para fechado
 * — uma melhoria progressiva aplicada depois da hidratação, não uma decisão
 * tomada durante o SSR.
 *
 * NÃO duplica gráficos: os `children` são renderizados uma ÚNICA vez (nunca
 * há uma cópia "mobile" e outra "desktop" do mesmo gráfico) — só a
 * visibilidade do wrapper muda.
 */
export function CollapsibleSection({
  title,
  badge,
  defaultOpenMobile = true,
  children,
}: {
  title: React.ReactNode;
  badge?: React.ReactNode;
  defaultOpenMobile?: boolean;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(true);
  const contentId = useId();

  useEffect(() => {
    if (defaultOpenMobile) return;
    if (typeof window === "undefined" || !window.matchMedia) return;
    // Ajuste único de estado inicial pós-montagem (ver docstring do
    // componente), mesmo padrão já usado em app/page.tsx e
    // app/match/[fixtureId]/page.tsx.
    const isMobile = window.matchMedia("(max-width: 767px)").matches;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (isMobile) setOpen(false);
    // Só decide o estado inicial uma vez, ao montar — depois disso o
    // controle é inteiramente do usuário (clique no cabeçalho).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-controls={contentId}
        className="flex min-h-[44px] w-full items-center justify-between gap-2 py-1 text-left md:pointer-events-none md:cursor-default"
      >
        <span className="flex items-center gap-2">{badge}{title}</span>
        <svg
          viewBox="0 0 20 20"
          fill="none"
          className={`h-4 w-4 shrink-0 text-slate-400 transition-transform md:hidden ${open ? "rotate-180" : ""}`}
          aria-hidden="true"
        >
          <path d="M5 7.5L10 12.5L15 7.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      <div id={contentId} className={open ? "mt-3 block" : "mt-3 hidden md:block"}>
        {children}
      </div>
    </div>
  );
}
