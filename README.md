# Sportmonks — Ferramenta de Análise Pré-Jogo

Ferramenta de análise estatística pré-jogo construída incrementalmente (6 estágios) sobre a
**Sportmonks Football API 3.0**. Fluxo principal: **"Jogos de Hoje"** → selecionar partida →
**"Análise da Partida"** (comparação objetiva do histórico recente de mandante em casa vs.
visitante fora, com tendência, variabilidade, distribuição e histórico jogo-a-jogo). O sistema
mostra **o que aconteceu e como os dados variaram** — nunca o que vai acontecer. Sem IA, odds,
previsão, probabilidade ou recomendação de aposta em nenhum estágio.

Auditado no Estágio 6 e validado como pronto para deploy em GitHub → Vercel (ver
[seção de deploy](#deploy-github--vercel) mais abaixo).

## Stack

- **Next.js 16.3.1** (App Router, Turbopack, React Server Components onde aplicável)
- **React 19.2.8** + **TypeScript 5** (modo `strict`)
- **Tailwind CSS v4**
- Sem banco de dados, sem Redis, sem biblioteca de gráficos externa (gráficos são SVG próprios,
  em `components/charts/`) — dependências mínimas de propósito (ver "Dependências" no relatório
  do Estágio 6, mais abaixo).
- Node.js **>= 20.9.0** (exigido pelo Next.js 16; declarado em `package.json` → `engines`).

## Páginas

- **`/` — "Jogos de Hoje"** (home atual): escolhe uma data, lista os jogos cobertos pelo plano
  Sportmonks com badge de cobertura de dados (🟢🟡🔴) e botão "Analisar".
- **`/match/[fixtureId]` — "Análise da Partida"**: identifica mandante/visitante automaticamente,
  busca o histórico de cada um (mandante em casa, visitante fora), compara gols/escanteios/
  cartões/posse, mostra tabela de comparação, frequências históricas e resumo estatístico
  objetivo. Seletor 5/10/15 jogos.
- **`/team-analysis` — "Análise da Equipe"** (estágio 2): busca qualquer equipe por nome e mostra
  seu histórico recente (geral/mandante/visitante) com médias e frequências.
- **`/sportmonks-test` — "Teste de Integração Sportmonks"** (estágio 1): tela de diagnóstico bruto
  — busca jogos por data, mostra a resposta completa da Sportmonks e quais estatísticas do
  catálogo do projeto vieram preenchidas ou não. Útil para depurar a integração em si.

## Configuração local

1. Copie `.env.example` para `.env.local`:

   ```bash
   cp .env.example .env.local
   ```

2. Preencha `SPORTMONKS_API_TOKEN` no `.env.local` com o seu token (disponível em
   https://my.sportmonks.com/). Esse arquivo nunca deve ser commitado (já está no `.gitignore`).
   `.env.example` não contém nenhum valor real — é só o molde da variável.

3. Instale as dependências (Node >= 20.9.0):

   ```bash
   npm install
   ```

4. Rode o servidor de desenvolvimento:

   ```bash
   npm run dev
   ```

5. Abra http://localhost:3000.

### Build de produção local

```bash
npm run build   # gera o build de produção (falha se houver erro de TypeScript)
npm run start   # serve o build gerado, em http://localhost:3000
```

## Deploy (GitHub → Vercel)

1. **Suba o repositório para o GitHub** (se ainda não estiver lá):

   ```bash
   git remote add origin <URL_DO_SEU_REPOSITORIO_GITHUB>
   git push -u origin main
   ```

   `.env.local` nunca é enviado — está no `.gitignore` desde o commit inicial.

2. **Importe o repositório na Vercel** (https://vercel.com/new): a Vercel detecta
   automaticamente que é um projeto Next.js — nenhum `vercel.json` é necessário.

3. **Cadastre a Environment Variable** em Project Settings → Environment Variables, para os
   ambientes Production, Preview e Development:

   | Nome | Valor |
   |---|---|
   | `SPORTMONKS_API_TOKEN` | o seu token real da Sportmonks (nunca o commite em nenhum arquivo) |

4. **Comando de build**: o padrão da Vercel para Next.js (`next build`, já configurado
   automaticamente pelo preset — não é preciso sobrescrever). Comando de output/instalação
   também ficam no padrão (`npm install` / detecção automática do diretório `.next`).

5. **Versão do Node**: a Vercel usa a versão configurada em Project Settings → General → Node.js
   Version (recomendado: 20.x ou mais recente — o projeto declara `"engines": {"node": ">=20.9.0"}`
   em `package.json`).

6. **Deploy**: clique em "Deploy". A Vercel builda e publica automaticamente; cada push subsequente
   para a branch principal gera um novo deploy de produção, e cada PR gera uma Preview URL.

7. **Nenhuma configuração especial adicional é necessária** — sem banco de dados, sem serviços
   externos além da própria Sportmonks, sem variáveis de ambiente além de `SPORTMONKS_API_TOKEN`,
   sem `next.config.ts` customizado (imagens são `<img>` simples apontando para o CDN da
   Sportmonks, não `next/image`, então não é preciso configurar `images.remotePatterns`).

**Limitação a ter em mente pós-deploy**: o cache em memória (`lib/cache/memoryCache.ts`) é
por-processo. Em funções serverless da Vercel, isso significa que o cache pode não ser
compartilhado entre invocações/instâncias diferentes — na prática, o sistema continua funcionando
corretamente (só busca mais vezes na Sportmonks do que buscaria num servidor único de longa
duração). Ver a seção "Cache" no relatório do Estágio 6 para os detalhes.

## Arquitetura

```
Frontend (app/page.tsx, componentes em components/)
        ↓  fetch("/api/fixtures...")
Backend / API Routes do Next.js (app/api/fixtures/route.ts e app/api/fixtures/[id]/route.ts)
        ↓  fetch com header Authorization: <token>
Sportmonks Football API 3.0
```

O `SPORTMONKS_API_TOKEN` só é lido em `lib/sportmonks/client.ts`, que importa `"server-only"` —
isso faz o build falhar caso algum componente de frontend tente importar esse módulo por engano.
O token nunca trafega para o navegador: o frontend só fala com as nossas próprias API routes.

## Estrutura de código relevante (Estágio 1 — Teste de Integração)

- `lib/sportmonks/client.ts` — cliente HTTP para a Sportmonks (autenticação, tratamento de
  erros, remoção automática de includes bloqueados pelo plano).
- `lib/sportmonks/types.ts` — tipos "soltos" para as respostas da Sportmonks (propositalmente
  flexíveis, já que o objetivo deste estágio é descobrir o que a API retorna de verdade).
- `lib/sportmonks/statCatalog.ts` — catálogo das estatísticas que o projeto final precisa, com
  os `type_id` correspondentes na Sportmonks.
- `lib/sportmonks/fixtureStates.ts` — lista oficial de `state_id` da Sportmonks, categorizados em
  finalizado/não iniciado/ao vivo/anormal (postponed, cancelled, abandoned...).
- `lib/sportmonks/transform.ts` — organiza a resposta bruta da Sportmonks nos campos que a UI
  usa, sem inventar nenhum dado ausente.
- `app/api/fixtures/route.ts` e `app/api/fixtures/[id]/route.ts` — as duas API routes (backend).
- `app/page.tsx` e `components/*` — a tela "Teste de Integração Sportmonks".

## Estrutura de código relevante (Estágio 2 — Motor Histórico de Equipes)

- `lib/history/historicalMatch.ts` — o tipo `HistoricalMatch` (a estrutura própria do sistema)
  e `filterMatchesByVenue` (filtro geral/mandante/visitante, reutilizável).
- `lib/history/normalizer.ts` — converte um fixture bruto da Sportmonks em `HistoricalMatch` da
  perspectiva de uma equipe (isHome, resultado, estatísticas for/against/total). Nunca inventa:
  campo sem dado vira `null`.
- `lib/history/aggregations.ts` — `computeAverages` (médias só sobre partidas com dado
  disponível, sempre reportando "N/total") e `computeFrequencies` (as 12 linhas de frequência
  histórica: gols/escanteios/cartões amarelos).
- `lib/history/teamSearchService.ts` — busca de equipe por nome (genérica, nenhum time fixo).
- `lib/history/teamHistoryService.ts` — busca as partidas recentes de uma equipe (1 requisição
  HTTP via `GET /teams/{id}?include=latest.*`), filtra só finalizadas, normaliza e ordena.
- `lib/cache/memoryCache.ts` — cache TTL em memória, com o design já pensado para trocar por
  Redis depois (ver comentários no arquivo).
- `app/api/teams/search/route.ts` e `app/api/teams/[id]/history/route.ts` — as API routes.
- `app/team-analysis/page.tsx` e `components/history/*` — a tela "Análise da Equipe".

Fluxo de dados do estágio 2:

```
Sportmonks API (GET /teams/{id}?include=latest.*)
        ↓
teamHistoryService (cache + filtro de estado finalizado)
        ↓
normalizer (fixture bruto → HistoricalMatch)
        ↓
aggregations (médias + frequências)
        ↓
API route (/api/teams/[id]/history)
        ↓
Frontend (app/team-analysis/page.tsx)
```

## Estrutura de código relevante (Estágio 3 — Análise Pré-Jogo)

- `lib/history/coverageService.ts` — classifica cada equipe em `none`/`partial`/`full` com base
  em quantos jogos finalizados e quanta riqueza de estatísticas (escanteios+cartões) a Sportmonks
  devolveu; combina os dois times de um fixture no badge 🟢/🟡/🔴. Limiares documentados no
  próprio arquivo (`COVERAGE_BASELINE_MATCHES`, `RICH_STATS_MIN_RATIO`).
- `lib/history/fixtureMetaService.ts` — busca leve de 1 fixture (participantes, liga, temporada,
  rodada, venue, status) para identificar mandante/visitante automaticamente, com cache de 2 min.
- `lib/history/matchdayService.ts` — orquestra "Jogos de Hoje": lista os fixtures do dia +
  checagem de cobertura por equipe única (deduplicada e em paralelo), reaproveitando o mesmo
  cache por `teamId` do estágio 2.
- `lib/history/matchAnalysisService.ts` — orquestra "Análise da Partida": metadados do fixture +
  histórico casa/fora dos dois times em paralelo + médias/frequências de cada lado + tabela de
  comparação + frases-resumo objetivas (nunca interpretativas).
- `app/api/matchday/route.ts` e `app/api/matches/[fixtureId]/analysis/route.ts` — as API routes.
- `app/page.tsx` (Jogos de Hoje) e `app/match/[fixtureId]/page.tsx` (Análise da Partida) +
  `components/matchday/*` e `components/analysis/*`.

Fluxo do estágio 3:

```
JOGOS DO DIA (GET /fixtures/date/{date})
        ↓
para cada equipe única do dia → getTeamHistory (cache por teamId, já do estágio 2)
        ↓
badge de cobertura 🟢🟡🔴 por partida
        ↓
usuário clica "Analisar"
        ↓
fixtureMetaService (GET /fixtures/{id}) → identifica mandante/visitante automaticamente
        ↓
getTeamHistory(mandante, limit, "home") + getTeamHistory(visitante, limit, "away") EM PARALELO
   (reaproveita cache se a equipe já foi consultada em "Jogos de Hoje" ou "Análise da Equipe")
        ↓
aggregations (médias + frequências) para cada lado
        ↓
comparação lado a lado + tabela + resumo objetivo
```

### Dimensão temporal (1º/2º tempo) — só para gols

`lib/history/timingAggregations.ts` calcula, por equipe, gols marcados/sofridos no 1º e no 2º
tempo (total, média por partida, % de distribuição), usando exclusivamente o include `scores`
com as descrições `"1ST_HALF"` e `"2ND_HALF_ONLY"`.

**Armadilha real verificada empiricamente e documentada em `lib/history/normalizer.ts`**: a
descrição `"2ND_HALF"` (sem `_ONLY`) da Sportmonks **não** é "gols do 2º tempo" — testamos 7
partidas reais e, em todas, seu valor foi idêntico ao de `"CURRENT"` (o placar final). Quem
representa exclusivamente os gols do 2º tempo é `"2ND_HALF_ONLY"`. Confirmamos em todas as
amostras que `"1ST_HALF" + "2ND_HALF_ONLY" = "CURRENT"`. Usar `"2ND_HALF"` por engano teria
reportado o placar final da partida como se fosse "só o 2º tempo" — um bug silencioso.

Nenhuma outra estatística (escanteios, cartões, faltas, finalizações, posse) tem quebra por
tempo disponível na Sportmonks para o plano atual — o include `statistics` entrega só um total
por partida, sem período. Por isso a quebra temporal só existe para gols; não estimamos as
demais.

## Estrutura de código relevante (Estágio 4 — Tendência + Variabilidade)

- `lib/stats/statistics.ts` — módulo estatístico puro (sem chamadas de rede): média, mediana,
  desvio padrão amostral, coeficiente de variação, regressão linear (mínimos quadrados) e
  `classifyTrend` (teste t de significância do coeficiente angular, com tabela t documentada no
  próprio arquivo). Cada fórmula tem a dedução comentada ao lado.
- `lib/stats/timeSeries.ts` — `STAT_SERIES_DEFINITIONS` (catálogo das 8 séries: gols
  marcados/sofridos/totais, escanteios a favor/contra/totais, cartões amarelos totais, posse) e
  `buildStatTimeSeries`, que transforma `HistoricalMatch[]` (já em memória) em pontos
  cronológicos, sem nenhuma chamada nova à Sportmonks.
- `lib/stats/chartColors.ts` — paleta categórica fixa (mandante = azul, visitante = laranja),
  validada com o script `validate_palette.js` da skill de dataviz contra o fundo real do app.
- `components/charts/TrendChart.tsx`, `StatisticsSummary.tsx`, `DistributionChart.tsx`,
  `HistoricalComparisonChart.tsx` — os 4 componentes reutilizáveis pedidos, todos recebendo só
  dados normalizados (nunca a resposta bruta da Sportmonks).
- `components/analysis/TrendVariabilitySection.tsx` — orquestra os gráficos de tendência por
  estatística (mandante em casa vs. visitante fora, lado a lado).
- `components/analysis/EvolutionSection.tsx` — "Evolução Recente" (Últimos 5/10/15 lado a lado).
- `lib/history/matchAnalysisService.ts` ganhou o campo `evolution` em `TeamAnalysisBlock`,
  calculado a partir de `allFinishedMatches` (já buscado) — zero requisições novas.

### Relatório técnico — Estágio 4

**1. Como a série temporal foi construída.** `buildStatTimeSeries` (lib/stats/timeSeries.ts) parte
de `TeamAnalysisBlock.matches` — a mesma lista de `HistoricalMatch` já usada pelas demais seções da
página, que chega da API mais-recente-primeiro. A função inverte essa lista (mais antiga →
mais recente) e, para cada partida, aplica o `getValue` da definição da estatística (ex:
`m.cornersTotal`). Partidas em que o valor é `null` são **omitidas** da série (nunca viram 0,
nunca são interpoladas) — por isso cada gráfico relata "dados disponíveis: X/Y" comparando o
número de pontos plotados com o tamanho da amostra selecionada (5/10/15).

**2. Como a ordem temporal é garantida.** Em três camadas: (a) `teamHistoryService.ts` já ordena
`allFinishedMatches` da mais recente para a mais antiga, com um `.sort()` defensivo mesmo que a
Sportmonks já devolva assim; (b) `buildStatTimeSeries` inverte essa lista uma única vez, no início,
para cronológica; (c) o eixo X do `TrendChart` usa o índice sequencial dos pontos nessa ordem
(0, 1, 2, ...) — nunca reordenado depois disso. As datas reais de cada partida continuam sendo
exibidas nos rótulos do eixo e no tooltip, mesmo que o espaçamento visual entre pontos seja
uniforme (ver item 3).

**3. Como a linha de tendência é calculada.** Regressão linear simples por mínimos quadrados
ordinários (OLS), com x = índice sequencial das partidas **com dado disponível** (não a data de
calendário — partidas de uma equipe não têm intervalo regular, então usar a data como escala
distorceria a leitura sem agregar informação) e y = valor da estatística. Fórmulas
(`lib/stats/statistics.ts`, função `linearRegression`):
`slope = Σ((x-x̄)(y-ȳ)) / Σ((x-x̄)²)` e `intercept = ȳ - slope·x̄`. A reta desenhada no gráfico vai
exatamente do primeiro ao último índice observado — **nunca é extrapolada** para fora da amostra,
e o rótulo é sempre "tendência observada", nunca uma previsão.

**4. Regra de classificação crescente/decrescente/estável.** Teste t de significância do
coeficiente angular, com 95% de confiança (α = 0,05, bicaudal) — a mesma regra usada em qualquer
livro-texto de estatística para saber se um slope de regressão é "real" ou só ruído amostral:
erro padrão do slope `SE = √[(Σresíduo²/(n-2)) / Σ(x-x̄)²]`, estatística de teste `t = slope/SE`,
comparada a um valor crítico da tabela t de Student para `df = n-2` (tabela completa no código).
Se `|t| ≥ crítico` → "crescente" (slope > 0) ou "decrescente" (slope < 0); caso contrário →
"estável" (a variação observada não é estatisticamente distinguível de zero). Tendência só é
calculada com pelo menos 5 valores válidos (`TREND_MIN_VALID_POINTS`) — o menor recorte que o
próprio seletor 5/10/15 permite escolher; abaixo disso, o gráfico mostra explicitamente "Dados
insuficientes para tendência." Nenhuma cor "boa/ruim" (verde/vermelho) é usada nessa classificação
— é só texto neutro, para não insinuar interpretação.

**5. Como a variabilidade é calculada.** `computeVariabilitySummary` (mesmo arquivo): média,
mediana, mínimo, máximo, amplitude (máx-mín), desvio padrão **amostral** (divisor n-1, por
tratarmos os jogos disponíveis como amostra do desempenho real da equipe) e coeficiente de
variação (desvio padrão / média × 100, só reportado quando a média é diferente de zero). Tudo
calculado exclusivamente sobre os valores não-nulos da amostra selecionada.

**6. Como dados ausentes são tratados.** Em nenhum ponto do Estágio 4 um valor ausente vira 0:
`buildStatTimeSeries` omite o ponto da série; `computeVariabilitySummary`/`classifyTrend` operam só
sobre a lista já filtrada; e cada componente (`TrendChart`, `StatisticsSummary`,
`HistoricalComparisonChart`) recebe também o tamanho total da amostra para exibir "X/Y disponível"
lado a lado com o resultado — nunca silenciosamente.

**7. Como o gráfico de 1º/2º tempo é calculado.** Reaproveita 100% o `GoalTimingBreakdown` já
calculado no Estágio 3 (`computeGoalTimingBreakdown`, que só considera partidas com os 4 valores de
tempo simultaneamente disponíveis). O novo `DistributionChart` só recebe `{total, percentageOfGoals}`
já prontos e desenha duas barras (1º/2º tempo) por categoria (marcados/sofridos) — nenhum cálculo
estatístico novo acontece no componente visual, ele é puramente uma representação gráfica de um
número que a seção de texto já mostrava.

**8. Requisições adicionais feitas à Sportmonks.** Zero. Toda a camada de tendência/variabilidade
(gráficos de linha, painéis de estatística, comparação mandante-vs-visitante, evolução 5/10/15,
distribuição por tempo) é derivada, no cliente e no servidor, de dados que a página "Análise da
Partida" já buscava antes do Estágio 4 (`TeamAnalysisBlock.matches` e `allFinishedMatches`). O
único campo novo no backend é `TeamAnalysisBlock.evolution`, calculado fatiando
`allFinishedMatches` (já em memória) em janelas de 5/10/15 — sem nenhum `fetch` adicional.

**9. Como o cache foi reaproveitado.** Da mesma forma que no Estágio 3: `getTeamHistory` já busca
e cacheia (10 min de TTL) até 40 partidas finalizadas por `teamId`; o Estágio 4 não introduz
nenhuma nova chave de cache nem nova consulta — ele só lê campos que a resposta de
`/api/matches/[fixtureId]/analysis` já carregava (`matches`) ou adiciona um cálculo em memória
sobre um campo que o serviço já tinha (`allFinishedMatches`) antes de ele ser serializado na
resposta.

**10. Limitações remanescentes do plano Free.** As mesmas do Estágio 1–3: cobertura restrita a 4
ligas (Superliga dinamarquesa + playoffs, Premiership escocesa + playoffs); faltas, finalizações,
finalizações no alvo, cartões vermelhos (parcial) e xG não disponíveis para a maioria dos jogos;
quebra por tempo disponível só para gols. Consequência direta para o Estágio 4: gráficos de
tendência/variabilidade de faltas, finalizações e xG não foram incluídos no catálogo
(`STAT_SERIES_DEFINITIONS`) porque não haveria dado real para plotar — adicioná-los é só uma
questão de acrescentar uma entrada no catálogo no dia em que o plano/liga cobrir esses campos.

### Validação ao vivo (Estágio 4)

Validado com Celtic (mandante, jogo 19722818 vs. Dundee) sob os últimos 10 jogos em casa/fora:
gráfico de tendência gerado para as 8 séries (gols marcados/sofridos/totais, escanteios a
favor/contra/totais, cartões amarelos, posse), painel de variabilidade conferido manualmente
contra o cálculo em Python a partir do mesmo JSON da API (escanteios totais do Celedo: média 11,9,
mediana 13, desvio padrão amostral 3,35, slope de regressão ≈ -0,018, t ≈ -0,047, classificado
"estável" — bate com o valor mostrado na tela). Distribuição de gols por tempo conferida contra os
totais já exibidos em texto no Estágio 3 (ex: Celtic — 1º tempo 11 gols/47,8%, 2º tempo 12
gols/52,2%). Testado também no limite mínimo de tendência (`Últimos 5`, n=5) e em mobile (390px) —
sem erros de console além de falhas de carregamento de imagem do CDN da Sportmonks (restrição de
rede do sandbox de teste, já documentada nos estágios anteriores, não é um bug de código).

## Estrutura de código relevante (Estágio 5 — Distribuição + Histórico Detalhado)

- `lib/stats/statistics.ts` ganhou `percentile()` (interpolação linear, método "linear" do
  numpy/PERCENTILE.INC do Excel) — `median()` passou a ser um atalho de `percentile(values, 0.5)`
  para nunca divergir do P50 exibido no painel. `VariabilitySummary` ganhou `p25`/`p50`/`p75`.
- `lib/stats/distribution.ts` — novo módulo: `computeDistribution(values, totalSampleSize)`,
  o histograma de faixas (Blocos D e o item "frequência por faixas", que são a mesma
  visualização — ver comentário no arquivo). Regra de faixas determinística e documentada, igual
  para as 7 estatísticas do catálogo.
- `components/charts/StatisticsSummary.tsx` — chips de P25/P75 adicionados (Mediana já dobra como
  P50); grid de chips ajustado para não quebrar em contêineres estreitos (Bloco F).
- `components/charts/DistributionChart.tsx` — generalizado (já existia desde o Estágio 3/4 para a
  quebra de gols por tempo); ganhou prop opcional `available`/`total` para "dados disponíveis".
- `components/history/MatchHistoryTable.tsx` — nova tabela jogo-a-jogo (Bloco E), com exatamente as
  colunas pedidas (Data, Competição, Adversário, Mando, Resultado, Placar, Gols
  marcados/sofridos/totais, Escanteios a favor/contra/totais, Cartões amarelos, Posse, Árbitro).
  Recebe diretamente `TeamAnalysisBlock.matches` — a MESMA lista usada pelos gráficos.
- `components/analysis/MatchHistorySection.tsx`, `DistributionSection.tsx`,
  `HomeAwaySplitSection.tsx` — novos, Blocos E, D e F respectivamente.
- `lib/history/matchAnalysisService.ts` ganhou o campo `matchesOtherVenue` em `TeamAnalysisBlock`
  (a mesma equipe, no contexto de mando OPOSTO ao desta partida — calculado a partir de
  `allFinishedMatches`, já em memória, sem chamada nova).
- `app/match/[fixtureId]/page.tsx` reorganizado em blocos rotulados A–F, sem alterar a lógica
  estatística do Estágio 4 (Tendência/Variabilidade continuam calculadas exatamente como antes).

### Relatório técnico — Estágio 5

**1. Como a distribuição foi calculada.** `computeDistribution` (lib/stats/distribution.ts) recebe
os valores válidos (sem null) de uma estatística e o tamanho total da amostra. Cada partida cai em
exatamente uma faixa; a contagem e o percentual de cada faixa são calculados sobre `values.length`
(dados disponíveis), nunca sobre o tamanho total da amostra selecionada — os dois números aparecem
lado a lado ("Dados disponíveis: X/Y") para deixar a diferença explícita quando há dado ausente.

**2. Como os percentis foram calculados.** `percentile(values, p)` (lib/stats/statistics.ts) usa
interpolação linear entre os valores ordenados — `posto = p × (n-1)`; se o posto cair entre dois
índices, interpola linearmente entre eles. É o método "linear" do `numpy.percentile` e o
`PERCENTILE.INC` do Excel — a convenção mais comum entre as várias definições de percentil
existentes, não uma escolha arbitrária. P50 é sempre idêntico à mediana porque `median()` chama a
mesma função (`percentile(values, 0.5)`) — as duas nunca podem divergir, pois vêm da mesma fonte de
cálculo.

**3. Como as faixas foram definidas.** Regra determinística, igual para as 7 estatísticas do
catálogo (gols marcados/sofridos/totais, escanteios a favor/contra/totais, cartões amarelos):
sejam `min` e `max` os valores observados na amostra. Se a amplitude (`max - min`) for menor que 4,
cada valor inteiro no intervalo vira sua própria faixa (amplitude pequena não precisa agrupar). Caso
contrário, os primeiros 4 valores a partir do mínimo observado recebem faixas individuais, e tudo a
partir daí cai numa única faixa final aberta ("N+") — o histograma nunca passa de 5 faixas,
independente da estatística. O percentual de cada faixa é sempre rotulado como frequência
**observada** na amostra — em nenhum lugar do código ou da UI esse número é chamado de
probabilidade.

**4. Como dados ausentes foram tratados.** Em nenhum ponto do Estágio 5 um valor ausente vira 0:
`computeDistribution` e `computeVariabilitySummary`/`percentile` operam só sobre listas já
filtradas (sem null); a tabela jogo-a-jogo (`MatchHistoryTable`) mostra "—" em qualquer célula cujo
valor seja `null` ou `undefined` (função `Cell`); e cada painel reporta "dados disponíveis: X/Y"
comparando o que veio preenchido com o tamanho da amostra selecionada.

**5. Como a tabela histórica usa a mesma fonte dos gráficos.** `MatchHistoryTable` recebe
diretamente `TeamAnalysisBlock.matches` — a idêntica lista de `HistoricalMatch[]` que
`buildStatTimeSeries` (Estágio 4) usa para montar os pontos dos gráficos de tendência, e que
`computeAverages`/`computeFrequencies` (Estágio 2/3) usam para os resumos. Nenhum valor é
recalculado numa fonte paralela — cada linha da tabela é uma partida que também aparece como ponto
em algum gráfico acima, então qualquer número da página pode ser auditado conferindo a linha
correspondente.

**6. Requisições adicionais feitas à Sportmonks.** Zero. Toda a camada do Estágio 5 (tabela
jogo-a-jogo, histogramas de distribuição, percentis, comparação casa x fora) é derivada de dados
que a "Análise da Partida" já buscava (`TeamAnalysisBlock.matches` e `allFinishedMatches`). O único
campo novo no backend é `matchesOtherVenue`, calculado fatiando `allFinishedMatches` (já em
memória) pelo contexto de mando oposto — sem nenhum `fetch` adicional.

**7. Como o cache foi reaproveitado.** Igual aos Estágios 3 e 4: `getTeamHistory` já busca e
cacheia (10 min de TTL) até 40 partidas finalizadas por `teamId`, incluindo AMBOS os contextos de
mando (casa e fora) na mesma resposta. O Estágio 5 só lê/filtra esse mesmo dado já em memória —
nenhuma nova chave de cache, nenhuma nova consulta.

**8. Dados que continuam indisponíveis no plano atual.** As mesmas lacunas dos estágios anteriores:
faltas, finalizações, finalizações no alvo, cartões vermelhos (parcial) e xG não disponíveis para a
maioria dos jogos; quebra por tempo só para gols. Por isso a distribuição (Bloco D) cobre só as 7
estatísticas realmente disponíveis (gols e escanteios for/against/total, cartões amarelos) — não
inclui faltas/finalizações/xG pelo mesmo motivo do Estágio 4.

**9. Limitações.** A tabela jogo-a-jogo (Bloco E) é larga (15 colunas) e depende de scroll
horizontal em telas pequenas — mesma solução já usada pela tabela do Estágio 2. A comparação Casa x
Fora (Bloco F) usa o tamanho de amostra ATUAL (5/10/15) aplicado a cada contexto de mando
separadamente — se uma equipe tiver poucas partidas históricas num dos contextos (ex: um time
recém-promovido com poucos jogos fora), o painel mostra "dados disponíveis" menor sem completar com
0. Como as faixas de distribuição são recalculadas por partida analisada (não fixas), duas equipes
diferentes podem ter faixas com limites diferentes para a mesma estatística — isso é intencional
(faixas "coerentes com os valores observados" de cada amostra), mas significa que os rótulos das
faixas não são diretamente comparáveis entre mandante e visitante sem olhar os valores min/max de
cada um.

**10. Arquivos/componentes criados ou alterados.** Criados: `lib/stats/distribution.ts`,
`components/history/MatchHistoryTable.tsx`, `components/analysis/MatchHistorySection.tsx`,
`components/analysis/DistributionSection.tsx`, `components/analysis/HomeAwaySplitSection.tsx`.
Alterados: `lib/stats/statistics.ts` (percentil + P25/P50/P75), `lib/history/matchAnalysisService.ts`
(`matchesOtherVenue`), `components/charts/StatisticsSummary.tsx` (chips de percentil + grid mais
resiliente), `components/charts/DistributionChart.tsx` (prop `available`/`total`),
`app/match/[fixtureId]/page.tsx` (reorganizado em Blocos A–F). Nenhuma lógica estatística do
Estágio 4 (regressão, classificação de tendência, desvio padrão, faixa de dispersão) foi alterada
ou removida.

### Validação ao vivo (Estágio 5)

Validado novamente com Celtic (mandante) x Dundee (visitante), fixture 19722818, últimos 10 jogos.
Conferido manualmente contra um cálculo independente em Python a partir do mesmo JSON da API:
escanteios totais do Celtic em casa — valores cronológicos `[14,13,13,12,5,10,16,8,15,13]`, P25 =
10,5, P50 = 13, P75 = 13,75 (arredondado para 13,8 na UI) — os três bateram exatamente com os chips
exibidos no painel (extraídos via DOM, não só visualmente). Histograma de distribuição de gols
marcados do Celtic conferido contagem a contagem contra os mesmos 10 valores. Tabela jogo-a-jogo
conferida linha a linha contra `matches` no JSON bruto (datas, placares, adversários, "Casa"/"Fora"
batendo exatamente). Testado em `Últimos 5` (amostra mínima) e em mobile (390px) sem erros de
console. Requisições confirmadas: 3 na primeira carga (fixture + 2 times), 0 em cargas subsequentes
do mesmo fixture — nenhuma requisição adicional atribuível ao Estágio 5.

## Estágio 6 — Auditoria Técnica e Preparação para Deploy

Estágio exclusivamente de auditoria: nenhuma funcionalidade nova foi adicionada. Objetivo:
confirmar que os Estágios 1–5 estão tecnicamente prontos para sair do ambiente de desenvolvimento
e virar um deploy real em GitHub → Vercel. Nenhuma lógica estatística, nenhum cálculo e nenhuma
regra de negócio validados nos Estágios 2–5 foi alterada — só correções de robustez de
infraestrutura (tratamento de erro, timeout, status HTTP), descritas abaixo.

### A. Arquitetura atual

```
Frontend (app/page.tsx, app/match/[fixtureId]/page.tsx, app/team-analysis/page.tsx,
          app/sportmonks-test/page.tsx, components/**)
        │  fetch("/api/...") — mesma origem, sem CORS, sem URL da Sportmonks exposta
        ▼
API Routes do Next.js (app/api/fixtures, app/api/fixtures/[id], app/api/matchday,
                        app/api/matches/[fixtureId]/analysis, app/api/teams/[id]/history,
                        app/api/teams/search)
        │  chamam módulos de negócio em lib/history/*
        ▼
lib/history/*.ts  (matchdayService, matchAnalysisService, teamHistoryService,
                    teamSearchService, fixtureMetaService, coverageService)
        │  normalizam a resposta bruta da Sportmonks em tipos internos
        │  (lib/history/types.ts) e delegam estatística a lib/stats/*
        ├─▶ lib/cache/memoryCache.ts  (cache em memória, TTL por chave — ver seção F)
        ▼
lib/sportmonks/client.ts  (`sportmonksGet`, `sportmonksGetWithResilientIncludes`)
        │  único ponto que lê SPORTMONKS_API_TOKEN (via process.env) e monta a URL/headers
        ▼
Sportmonks Football API 3.0 (api.sportmonks.com/v3/football)
```

Módulo estatístico (`lib/stats/statistics.ts`, `lib/stats/distribution.ts`, `lib/stats/timeSeries.ts`,
`lib/stats/format.ts`, `lib/stats/chartColors.ts`) e módulo de distribuição (`lib/stats/distribution.ts`)
são consumidos pelos componentes de `components/charts/` e `components/analysis/`, que recebem
sempre dados já normalizados (nunca chamam a Sportmonks nem o cache diretamente) — mantendo o
frontend inteiramente "burro" em relação à origem dos dados, conforme exigido desde o Estágio 4.
Variáveis de ambiente: uma única, `SPORTMONKS_API_TOKEN` (ver seção E).

Fluxo resumido: **Frontend → API própria (Next.js Route Handler) → módulo de negócio (`lib/history`)
→ cache em memória (hit/miss) → cliente Sportmonks (`lib/sportmonks/client.ts`) → normalização →
módulo estatístico (`lib/stats`) → JSON de volta para o frontend**. Nenhuma camada pula outra: o
frontend nunca chama `lib/sportmonks` diretamente (impedido estruturalmente pelo `import
"server-only"` em `lib/sportmonks/client.ts`, que faz o build falhar se um componente cliente tentar
importar esse módulo, mesmo que só um tipo).

### B. Dependências

`package.json` (produção):

| Pacote | Versão | Uso |
|---|---|---|
| `next` | 16.3.1 | framework |
| `react` / `react-dom` | 19.2.8 | UI |
| `server-only` | ^0.0.1 | trava de build contra vazamento do token para o cliente |

`package.json` (desenvolvimento):

| Pacote | Versão | Uso |
|---|---|---|
| `typescript` | ^5 | tipagem estática |
| `@types/node`, `@types/react`, `@types/react-dom` | ^20 / ^19 | tipos |
| `eslint`, `eslint-config-next` | ^9 / 16.3.1 | lint |
| `tailwindcss`, `@tailwindcss/postcss` | ^4 | estilos |

Não há biblioteca de gráficos (Chart.js, Recharts, D3, etc.) nem biblioteca estatística externa
(simple-statistics, jstat, etc.) — todos os gráficos (`components/charts/*.tsx`) são SVG
desenhados à mão, e toda a estatística (`lib/stats/*.ts`) é implementada diretamente (média,
mediana, percentil, desvio padrão amostral, coeficiente de variação, regressão linear OLS, teste
t). Isso foi uma escolha deliberada desde o Estágio 4, mantida aqui: menos dependências para
auditar e menos superfície para o build quebrar.

Confirmado: `npm ci` (instalação limpa, só a partir de `package-lock.json`, sem tocar em nada já
instalado) funciona sem erros a partir de um clone simulado do zero (ver seção J) — ou seja, não
há nenhum pacote que só existia "instalado localmente" no ambiente de desenvolvimento sem estar
declarado em `package.json`/`package-lock.json`.

### C. Endpoints Sportmonks

| # | Método/URL | Parâmetros | Includes | Finalidade | Local no código |
|---|---|---|---|---|---|
| 1 | `GET /fixtures/date/{date}` | `per_page=50` | `participants;league;state` | Diagnóstico bruto da integração (tela `/sportmonks-test`, Estágio 1) — chamada direta, sem cache, uso manual pelo desenvolvedor | `app/api/fixtures/route.ts` |
| 2 | `GET /fixtures/date/{date}` | `per_page=50` | `participants;league;state` | Lista "Jogos de Hoje" em produção — cacheada 120s por data | `lib/history/matchdayService.ts` (via `app/api/matchday/route.ts`) |
| 3 | `GET /fixtures/{id}` | — | `participants;league;season;round;venue;state;scores` (resiliente — includes bloqueados pelo plano são removidos automaticamente) | Metadados da partida analisada (mandante/visitante/competição/temporada/rodada/estádio/árbitro se disponível) | `lib/history/fixtureMetaService.ts` (via `app/api/fixtures/[id]/route.ts` e `app/api/matches/[fixtureId]/analysis/route.ts`) |
| 4 | `GET /teams/{id}` | — | `country;activeseasons.league;latest.participants;latest.league;latest.season;latest.round;latest.venue;latest.state;latest.scores;latest.statistics.type;latest.referees.referee;latest.referees.type` (resiliente, mesmo mecanismo) | Histórico de até 40 partidas finalizadas da equipe, usado por TODAS as análises (Estágios 2–5): médias, tendência, variabilidade, distribuição, tabela jogo-a-jogo, comparação casa x fora | `lib/history/teamHistoryService.ts` (via `app/api/teams/[id]/history/route.ts`, `app/api/matches/[fixtureId]/analysis/route.ts`, `app/team-analysis`) |
| 5 | `GET /teams/search/{query}` | — | — | Busca de equipe por nome (tela `/team-analysis`) | `lib/history/teamSearchService.ts` (via `app/api/teams/search/route.ts`) |

**Item #1 vs #2 — duplicidade aparente, não real.** Os dois usam literalmente o mesmo endpoint
Sportmonks (`/fixtures/date/{date}`) com os mesmos includes. Isso é intencional, não uma
duplicação desnecessária: o item #1 é a tela de diagnóstico do Estágio 1
(`/sportmonks-test`), mantida deliberadamente como ferramenta de depuração bruta e não-cacheada
para inspecionar a resposta crua da Sportmonks quando algo parece errado; o item #2 é o caminho de
produção real ("Jogos de Hoje"), cacheado por 120s. Nenhuma tela de produção passa pelo caminho do
item #1. Não há nenhum outro endpoint antigo, descontinuado ou chamado sem necessidade — cada
endpoint acima é referenciado por exatamente um módulo de negócio (`lib/history/*Service.ts`), e
`getMatchAnalysis` (item 3+4) e `getMatchday` (item 2) reaproveitam o cache de `getTeamHistory`
(item 4) em vez de duplicar a lógica de busca por equipe.

Todas as chamadas usam `sportmonksGetWithResilientIncludes` (exceto a busca por nome, que não usa
includes) — se um include específico não estiver disponível no plano contratado (HTTP 403/400), só
aquele include é removido e a chamada é refeita sem ele, em vez de a página inteira falhar.

### D. Segurança do token

Auditoria linha a linha confirmando todos os pontos pedidos:

- **Só existe uma leitura de `SPORTMONKS_API_TOKEN`** em todo o projeto: `getToken()` em
  `lib/sportmonks/client.ts`, via `process.env.SPORTMONKS_API_TOKEN`. Nenhum outro arquivo lê essa
  variável (`grep -rn "SPORTMONKS_API_TOKEN" --include="*.ts" --include="*.tsx"` retorna só essa
  leitura + o `.env.example` + o `README.md`, ambos sem valor real).
- **`lib/sportmonks/client.ts` importa `"server-only"` na primeira linha** — isso é uma trava de
  *build*, não só uma convenção: se qualquer componente marcado `"use client"` importar esse
  módulo (mesmo que só para um tipo TypeScript), o `next build` falha explicitamente em vez de
  arriscar vazar o token para o bundle do navegador.
- **Nenhum componente cliente (`"use client"`) importa `lib/sportmonks/client.ts`** — os
  componentes de frontend só recebem dados já normalizados via `props`, vindos das API routes.
  Confirmado via grep: nenhum arquivo com `"use client"` no topo contém `from "@/lib/sportmonks`.
- **O token nunca é devolvido em nenhuma resposta de API**: as API routes devolvem `err.message` e
  `err.body` (o corpo de erro da Sportmonks) em caso de falha, mas o token é enviado só no header
  `Authorization` da requisição *saindo* para a Sportmonks — nunca ecoado de volta. Testado
  manualmente forçando um erro (token inválido) e conferindo que a resposta JSON da nossa API não
  contém a string do token.
- **O token nunca aparece em log algum**: `sportmonksGet` não faz `console.log` da URL completa nem
  dos headers; os únicos `console.*` do projeto (verificado via grep) são avisos de desenvolvimento
  sem dados sensíveis.
- **`.env.local` está no `.gitignore`** (herdado do template padrão do `create-next-app`,
  confirmado presente) e **nunca foi commitado** — confirmado com
  `git log --all --full-history -- .env.local` retornando vazio.
- **`.env.example` não contém nenhum valor real**, só o nome da variável vazio (ver seção E).
- **Nenhum token aparece hardcoded em nenhum arquivo `.ts`/`.tsx`** — confirmado via busca por
  padrões de string longa/token nos arquivos de código; a única ocorrência da string
  `SPORTMONKS_API_TOKEN` fora de `client.ts` é o nome da variável em `.env.example` e no `README.md`,
  sem valor.

Conclusão: o token só existe em `process.env` no servidor, é lido em um único lugar, protegido por
`server-only`, nunca é devolvido ao navegador nem logado, e o arquivo com o valor real nunca entra
no controle de versão.

### E. Variáveis de ambiente

Única variável necessária, documentada em `.env.example` (sem valor real):

```bash
# Copie este arquivo para .env.local e preencha com o seu token real.
# NUNCA faça commit do arquivo .env.local (ele já está no .gitignore).
#
# Token de API da Sportmonks (Football API 3.0).
# Obtido em: https://my.sportmonks.com/
SPORTMONKS_API_TOKEN=
```

Para rodar localmente: copiar para `.env.local` e preencher. Para a Vercel: cadastrar o mesmo
nome/valor em Project Settings → Environment Variables (ver seção "Deploy" acima) — nenhuma outra
variável é lida pelo projeto.

### F. Cache

Implementação: `lib/cache/memoryCache.ts` — um `Map<string, {value, expiresAt}>` em memória de
processo, com TTL por entrada (`get`/`set`/`getOrSet`). Sem dependência externa (não é Redis).

| Chave | TTL | Onde | O que guarda |
|---|---|---|---|
| `fixture-meta:{fixtureId}` | 120s | `lib/history/fixtureMetaService.ts` | Metadados de uma partida (mandante/visitante/competição/etc.) |
| `matchday-list:{date}` | 120s | `lib/history/matchdayService.ts` | Lista de jogos de um dia |
| `team-history:{teamId}` | 600s | `lib/history/teamHistoryService.ts` | Até 40 partidas finalizadas da equipe (ambos os contextos de mando na mesma entrada — não é por venue/limit) |
| `team-search:{query normalizada}` | 300s | `lib/history/teamSearchService.ts` | Resultado de busca de equipe por nome |

`coverageService.ts` não tem chave própria — ele chama `getTeamHistory` internamente e reaproveita
o cache de `team-history:{teamId}`.

**Comportamento após reinício**: o cache é perdido por completo (é só um `Map` em memória do
processo Node) — a próxima requisição busca de novo na Sportmonks e repovoa. Não há persistência
em disco nem em serviço externo.

**Comportamento em múltiplas instâncias** (relevante para Vercel serverless): cada instância/lambda
tem seu próprio processo Node e, portanto, seu próprio `Map` — não há cache compartilhado entre
instâncias diferentes. Na prática isso significa que, sob tráfego distribuído entre várias
instâncias, o sistema pode bater na Sportmonks mais vezes do que bateria num servidor único de
longa duração — mas nunca quebra por causa disso: `getOrSet` sempre recalcula corretamente quando
não há entrada válida, o cache é uma otimização, nunca uma fonte de verdade obrigatória. Isso está
documentado diretamente no código-fonte (comentário no topo de `memoryCache.ts`) junto com a rota
de migração futura para Redis (troca do `Map` por um cliente Redis, mantendo a mesma assinatura
pública `getOrSet`), caso o volume de tráfego venha a justificar. **Nenhuma mudança de cache foi
feita neste estágio** — a implementação já era segura para um MVP de instância única/baixo tráfego,
e essa avaliação continua válida; só a documentação acima foi formalizada.

### G. Dados mockados

Busca dedicada em todo o projeto (`grep` recursivo em `app/`, `components/`, `lib/`, por nomes de
equipe de teste, IDs fixos, resultados fictícios, datas fixas hardcoded fora de comentários/exemplos
de documentação):

- **Nenhum ID de equipe, fixture ou resultado hardcoded no caminho de execução** — os únicos
  lugares onde `Celtic`, `Dundee`, `Kilmarnock`, `19722818` etc. aparecem no projeto são dentro de
  comentários de `README.md` descrevendo *como uma validação manual foi feita* (documentação de
  processo, não lógica de produto) — nunca dentro de um arquivo `.ts`/`.tsx` como valor usado pelo
  código.
  Confirmado via `grep -rn "Celtic\|Dundee\|Kilmarnock\|19722818" --include="*.ts" --include="*.tsx"`
  retornando **zero ocorrências**.
- **Nenhuma lógica condicional por nome/ID de equipe** — nenhum `if (teamId === ...)` ou
  `if (name === "...")` em nenhum lugar do código; toda equipe passa pelo mesmo caminho
  (`teamHistoryService.getTeamHistory(teamId)`) independentemente de quem seja.
- **Nenhuma data fixa hardcoded** fora do seletor de data controlado pelo usuário na tela "Jogos de
  Hoje" (que usa a data atual do navegador como padrão, não uma data fixa).
- **Nenhum valor estatístico fixo/fictício** — todo número exibido na interface vem de
  `HistoricalMatch[]` normalizado a partir da resposta real da Sportmonks; não há nenhum array
  literal de "dados de exemplo" usado como fallback.

Conclusão: **nenhum dado mockado encontrado**. O sistema funciona dinamicamente para qualquer
equipe dentro da cobertura do plano contratado, sem tratamento especial para nenhuma equipe
específica.

### H. Problemas encontrados

Simulando um clone limpo do zero (`npm ci` num diretório isolado, removendo `node_modules`, `.next`,
`tsconfig.tsbuildinfo`, `next-env.d.ts` para garantir que nada do ambiente de desenvolvimento
"vazasse" na validação — conforme exigido explicitamente pelo Estágio 6) e testando fluxos de borda
que os estágios anteriores não haviam exercitado (IDs inexistentes, timeouts), foram encontrados 3
problemas reais, todos de robustez de infraestrutura — nenhum na lógica estatística/de negócio já
validada:

1. **Crash não tratado em recursos inexistentes na Sportmonks.** Requisitar
   `/api/matches/999999999/analysis` (fixtureId inexistente) ou `/api/teams/999999999/history`
   (teamId inexistente) retornava um `TypeError` cru como HTTP 500 (`"Cannot read properties of
   undefined (reading 'participants')"` / `"...reading 'id'"`). Causa raiz: para um recurso
   individual inexistente, a Sportmonks responde **HTTP 200** com um corpo que **não tem a chave
   `data`** (não é `data: null` — a chave simplesmente não existe), diferente de uma lista vazia
   válida (`data: []`, chave presente). `sportmonksGet()` só verificava `!response.ok`, então
   tratava essa resposta como sucesso, e o código seguinte fazia `fixture.participants`/`team.id`
   sobre `undefined`.
2. **Mapeamento de status HTTP incorreto.** As 6 API routes mapeavam qualquer erro Sportmonks
   diferente de 401 para HTTP 502, incluindo um 404 legítimo de "não encontrado" — semanticamente
   errado (o frontend recebia "Bad Gateway" para um caso que é, na verdade, "não encontrado").
3. **Sem timeout na chamada à Sportmonks.** `fetch()` em `sportmonksGet()` não tinha limite de
   tempo — se a Sportmonks ficasse sem responder, a nossa função ficaria pendurada indefinidamente,
   só terminando quando o provedor (Vercel) matasse a execução por conta própria, com um erro
   genérico e pouco útil para o usuário.

Nenhum problema encontrado em: lógica estatística (seção I do relatório), dados mockados (seção G),
responsividade (seção K), dependências faltando (seção B), ou uso de `window`/`document` no
servidor (verificado via build — ver seção J).

### I. Problemas corrigidos

Todos os 3 problemas da seção H foram corrigidos:

1. Adicionada checagem explícita em `sportmonksGet()` (`lib/sportmonks/client.ts`, linhas ~132–146):
   se o corpo da resposta não tiver a chave `"data"`, lança `SportmonksApiError(mensagem, 404,
   body)`. Verificado que isso NÃO afeta listas vazias legítimas (`data: []` continua passando
   normalmente, pois a chave está presente) — testado ao vivo contra `/fixtures/date/{data sem
   jogos}` (retorna `count: 0` corretamente) e busca de equipe sem resultado.
2. Criada `sportmonksErrorHttpStatus(status)` (mesma função exportada de `client.ts`), usada pelas 6
   API routes, propagando corretamente 401/404/504 e só caindo em 502 para qualquer outro status.
3. Adicionado `AbortSignal.timeout(15_000)` no `fetch()`, com `try/catch` convertendo timeout/erro
   de rede em `SportmonksApiError` com status 504 (em vez de deixar a exceção crua propagar).

Após cada correção: `npx tsc --noEmit`, `npm run lint` e `npm run build` rodados novamente, sempre
limpos. Re-validado ao vivo contra um servidor de produção reconstruído (`npm start`): fixture/time
inexistente agora retorna 404 limpo (não mais crash 500); fluxos válidos continuam idênticos aos
Estágios 1–5; resultados vazios legítimos (busca de equipe sem match, data sem jogos) continuam
retornando 200 com lista vazia, sem serem capturados incorretamente pela nova checagem de 404.

Também confirmado nesta auditoria (itens 9–11 do escopo do Estágio 6), sem necessidade de correção:
o frontend já tratava corretamente estados de carregamento, vazio e estatística `null` (exibindo
"—"/"Dados insuficientes") desde os Estágios 2–5; nenhuma divisão por zero ou cálculo inválido foi
encontrada em `lib/stats/*.ts` para amostras pequenas (todas as funções checam `length === 0` /
`n < mínimo exigido` antes de dividir); nenhum uso de `window`/`document` fora de componentes
`"use client"` foi encontrado; responsividade em 390px (mobile), tablet e desktop testada
novamente nos Blocos A–F da "Análise da Partida" sem necessidade de mudança de layout.

### J. Resultado do build

Simulação de clone limpo (`/tmp/deploy-verify`, apagando `node_modules`, `.next`,
`tsconfig.tsbuildinfo`, `next-env.d.ts`):

```
npm ci                    → OK, sem erros, sem warnings de peer dependency
npx tsc --noEmit          → OK, 0 erros
npm run lint               → OK, 0 erros, 0 warnings
npm run build               → OK — build de produção completo, todas as rotas
                             geradas com sucesso (estáticas e dinâmicas), sem
                             erros de SSR/CSR, sem página falhando na geração
npm start                   → servidor de produção sobe normalmente na porta 3000
```

Testado ao vivo contra o servidor de produção (`npm start`, fora do modo dev): "Jogos de Hoje",
"Análise da Partida" (múltiplos fixtures reais), "Análise da Equipe" e os casos de borda da seção H
(fixture/time inexistente, busca sem resultado, data sem jogos) — todos funcionando como esperado,
incluindo os 3 comportamentos corrigidos.

### K. Status de prontidão para GitHub/Vercel

**Pronto.** Todos os 16 itens do escopo do Estágio 6 foram auditados; os 3 problemas reais
encontrados foram corrigidos e revalidados; build de produção limpo a partir de um clone simulado
do zero (não só dentro do ambiente de desenvolvimento atual); nenhum dado mockado; token
estruturalmente protegido; variáveis de ambiente documentadas em `.env.example`; cache documentado
e seguro para um MVP de instância única; nenhuma dependência presa localmente fora de
`package.json`. Único trabalho de repositório pendente: o histórico git local só tinha o commit
inicial do `create-next-app` — todo o código dos Estágios 1–6 foi adicionado num novo commit como
parte deste estágio (ver `git log`), para que o repositório possa ser enviado a um `origin` do
GitHub e importado na Vercel imediatamente.

### L. Passo a passo exato do deploy

1. `npm install` (ou `npm ci`, usando o `package-lock.json` já commitado).
2. `cp .env.example .env.local` e preencher `SPORTMONKS_API_TOKEN` com o token real.
3. Rodar localmente: `npm run dev` (http://localhost:3000).
4. Build de produção: `npm run build`, depois `npm start` para testar localmente antes do deploy.
5. Cadastrar na Vercel (Project Settings → Environment Variables, para Production/Preview/Development):
   `SPORTMONKS_API_TOKEN` = token real.
6. Comando de build na Vercel: o padrão do preset Next.js (`next build`) — nenhum comando customizado necessário.
7. Versão do Node recomendada na Vercel: 20.x ou mais recente (`engines.node: ">=20.9.0"` já declarado em `package.json`).
8. Nenhuma configuração especial adicional (sem `vercel.json`, sem banco de dados, sem serviços além da Sportmonks).
9. `git remote add origin <URL_DO_REPOSITORIO>` e `git push -u origin main`, depois importar o repositório em https://vercel.com/new.

## Estágio 7 — Experiência Mobile Dedicada

Estágio exclusivamente de UI/UX/responsividade: nenhuma lógica estatística, cálculo, endpoint
Sportmonks, cache ou modelo de dados foi alterado — só a camada de apresentação. Todas as telas
(`/`, `/match/[fixtureId]`, `/team-analysis`, `/sportmonks-test`) passam a ter uma composição
visual pensada especificamente para celular, e não apenas uma versão "encolhida" do desktop.

### Relatório técnico — Estágio 7

**1. Estratégia de responsividade.** Prioridade a CSS puro (media queries do Tailwind), com
detecção client-side reservada só para os dois casos em que CSS sozinho não resolve:

- **Gráfico de tendência (`TrendChart`)**: um SVG com `viewBox` fixo escala TODO o seu conteúdo
  (incluindo texto) proporcionalmente à largura do container — um `fontSize=9` que renderiza bem
  em 640px vira ilegível (~5px) num container de 340px. `ResizeObserver` mede a largura real do
  container e ajusta um fator de escala aplicado a fonte/margens/raio dos pontos, para o texto
  permanecer legível independente do tamanho. Isto **não** é detecção de dispositivo — é medição
  do container real, então funciona igual em qualquer contexto de nesting, não só "mobile vs
  desktop".
- **Accordions do mobile (`CollapsibleSection`)**: decidir se uma seção começa aberta ou fechada é
  uma diferença ESTRUTURAL (não só visual), que CSS sozinho não expressa sem duplicar o conteúdo
  (o que geraria gráficos duplicados — ver item 13 abaixo). Usa `window.matchMedia("(max-width:
  767px)")` uma única vez, dentro de um `useEffect` (só depois de montado).

Em ambos os casos, a primeira renderização (servidor E primeira pintura no cliente) é sempre
idêntica — o valor "assumido" antes da medição/detecção real é o mesmo dos dois lados — então não
há hydration mismatch: o ajuste acontece como uma atualização de estado normal, pós-montagem, não
uma divergência servidor/cliente. Fora esses dois casos, toda a reorganização visual (cards,
navegação inferior, grids, tabela→cards) usa só classes responsivas do Tailwind (`hidden md:block`,
`md:flex-row`, `md:hidden` etc.) — o mesmo padrão que já existia desde o Estágio 3 em
`MatchdayList`.

**2. Breakpoints utilizados.** Os padrão do Tailwind v4: `sm` 640px, `md` 768px, `lg` 1024px,
`xl` 1280px. A divisão mobile/desktop mais importante da aplicação (navegação inferior, accordions,
cards vs. tabela) usa `md` (768px) como corte — abaixo disso é tratado como "celular" (portrait
390–430px e a maioria dos celulares em landscape mais estreitos), 768px+ como "tablet/desktop".
Isto é deliberadamente baseado em LARGURA real do viewport, não em tipo de dispositivo: um celular
grande em landscape que ultrapasse 768px de largura recebe a apresentação de tablet (ex: a tabela
de "Jogos de Hoje" em vez dos cards) — comportamento consciente, documentado no item 15 abaixo, não
um bug.

**3. Componentes que receberam adaptação mobile.**

- `components/nav/MobileBottomNav.tsx` (novo) — navegação inferior fixa, só `<md`.
- `app/layout.tsx` — passa a renderizar a nav + reserva `padding-bottom` (só `<md`) para o
  conteúdo nunca ficar atrás dela; adiciona `viewport` explícito (`viewportFit: "cover"`) para
  suportar `env(safe-area-inset-bottom)` em celulares com "notch"/barra de gestos.
- `components/matchday/MatchdayList.tsx` — cards verticais no mobile já existiam desde o Estágio 3;
  reorganizados nesta ordem: competição+cobertura, mandante, horário em destaque, visitante,
  status, botão "Analisar" full-width — a ordem literal pedida no Estágio 7 (mandante / horário /
  visitante / botão). Nomes de equipe longos agora truncam (`truncate`) em vez de arriscar overflow.
- `components/analysis/QuickStatsMobile.tsx` (novo) — cards grandes (Gols/Escanteios/Cartões/Posse)
  só `<md`, no topo do Bloco A, reaproveitando os mesmos `block.averages` já calculados (nenhum
  cálculo novo). A versão em texto detalhado (marcados/sofridos/total, frequências, avisos de
  amostra) continua abaixo, para todos os breakpoints — nenhuma informação foi removida.
- `components/mobile/CollapsibleSection.tsx` (novo) — accordion usado nos Blocos B+C, D, E e F da
  Análise da Partida; sempre aberto e não-clicável em `md+` (ver item 1).
- `components/history/MatchHistoryTable.tsx` — versão mobile em cards expansíveis (`MatchCard`,
  novo), uma por partida; tabela desktop original inalterada (`hidden md:block`).
- `components/charts/TrendChart.tsx` — reescrito para escala consciente do container + interação
  por toque (ver itens 4 e 8).
- Botões de filtro (`Últimos 5/10/15`, `Casa/Fora/Geral`) em `app/match/[fixtureId]/page.tsx` e
  `app/team-analysis/page.tsx`, botão "Buscar jogos" e input de data em `app/page.tsx` — área de
  toque mínima de 44×44px (`min-h-[44px] min-w-[44px]`), com anel de foco visível.
- Cabeçalhos de `app/page.tsx`, `app/match/[fixtureId]/page.tsx`, `app/team-analysis/page.tsx` e
  `app/sportmonks-test/page.tsx` — `flex-wrap` adicionado para nunca forçar overflow horizontal em
  telas estreitas com título + links.
- `app/globals.css` — regra global de `focus-visible` (contorno azul) para qualquer elemento
  interativo sem estilo de foco próprio.

Componentes de gráfico simples baseados em HTML/CSS (`DistributionChart`, `HistoricalComparisonChart`)
já usavam `text-[Npx]` (pixels CSS reais, não unidades de `viewBox` SVG) e classes responsivas —
não tinham o problema de escala do `TrendChart` e não precisaram de mudança estrutural, só
revisão visual (confirmada sem overflow nos testes do item 8 do relatório).

**4. Como os gráficos foram adaptados.** Only `TrendChart` precisou de mudança estrutural (é o
único gráfico puramente SVG com texto em unidades de `viewBox`). Mudanças: (a) fator de escala
calculado a partir da largura real do container (`ResizeObserver`), aplicado a fonte dos eixos,
margens, raio dos pontos e caixa do tooltip — texto permanece legível (~10-11px reais) em qualquer
largura; (b) menos rótulos no eixo X em telas estreitas (3 rótulos abaixo de 380px, 4 abaixo de
480px, 6 acima disso) para não sobrepor texto; (c) altura do gráfico (`VIEW_H`) aumenta em telas
estreitas (300 em vez de 260 unidades) para dar mais espaço vertical à fonte maior; (d) interação
por toque: `onPointerDown` seleciona o ponto mais próximo imediatamente (um simples toque não
dispara `pointermove` de forma confiável em todos os navegadores), e `onPointerLeave` só limpa a
seleção para mouse (`pointerType !== "touch"`) — no toque, o tooltip permanece visível até o
próximo toque, já que não existe "hover" em touch; (e) raio dos pontos maior em telas estreitas
(até 1.35×), tanto para legibilidade quanto como alvo de toque mais fácil de acertar; (f) posição
do tooltip com limites (`clamp`) para nunca sair da área visível do SVG. Nenhum cálculo estatístico
(regressão, classificação de tendência, desvio padrão) foi tocado — só a apresentação.

**5. Como a tabela histórica foi adaptada.** `MatchHistoryTable` ganhou uma segunda apresentação
(`MatchCard`, visível só `<md`) que transforma cada partida num `<details>` nativo: cabeçalho
sempre visível com data, mando (Casa/Fora), adversário, placar e resultado; expandido mostra
competição, gols marcados/sofridos/totais, escanteios a favor/contra/totais, cartões amarelos,
posse e árbitro — os mesmos 15 campos da tabela desktop, sem remover nenhum. A tabela desktop
original (`min-w-[1180px]`, `overflow-x-auto`) continua inalterada, visível só `md+`
(`hidden md:block`). Os dois consomem o mesmo array `HistoricalMatch[]` recebido via props —
nenhuma duplicação de fonte de dado, só de apresentação.

**6. Como a navegação mobile funciona.** `MobileBottomNav` (fixa, `md:hidden`) com 3 destinos —
Hoje (`/`), Análise (`/team-analysis`, também destacado em `/match/*`) e Diagnóstico
(`/sportmonks-test`) — os mesmos 3 links de texto que já existiam nos cabeçalhos de cada página
desde estágios anteriores, sem nenhuma rota nova. No desktop a navegação continua sendo só os links
de texto do cabeçalho, como antes do Estágio 7.

**7. Como foi evitado overflow horizontal.** Todas as tabelas largas (`ComparisonTable`,
`MatchHistoryTable` desktop, `MatchesTable`) já usavam `overflow-x-auto` num container próprio —
scroll contido, não vaza para a página. Durante os testes automatizados (item 8), foi encontrado um
overflow real de 5px em 768px de largura: `TeamSplit`/`TeamStatCard`/`TeamTimingCard`/`TeamEvolution`
(Blocos A, B/C e F) usam `flex-1` dentro de um `flex md:flex-row` — por padrão, um item flex tem
`min-width: auto`, ou seja, o conteúdo (o grid de chips do `StatisticsSummary`) podia forçar o
container a ficar mais largo que sua fatia de 50% disponível. Corrigido adicionando `min-w-0` aos
quatro containers `flex-1` — permite que encolham corretamente, e o `grid-cols-N` do Tailwind
(`minmax(0, 1fr)` por padrão) comprime as colunas internas sem quebrar texto de forma ilegível.
Confirmado via varredura automatizada (script Playwright que compara
`document.documentElement.scrollWidth` com `window.innerWidth`) que nenhuma página tem overflow
horizontal em nenhum dos breakpoints testados, antes e depois da correção.

**8. Testes realizados.** Testado via Playwright (Chromium) contra um build de produção
(`npm run build && npm start`), com dados reais (fixture Nordsjælland x Silkeborg IF, Superliga) —
não só visualmente, mas programaticamente (comparação `scrollWidth`/`innerWidth` para overflow, sem
erros no console) em: **390×844** (celular pequeno/médio), **412×915** (celular grande), **768×1024**
(tablet retrato), **1024×768** (tablet paisagem/desktop pequeno), **1280×800** (desktop) e
**844×390** (celular em paisagem). Testado em cada breakpoint: "Jogos de Hoje" (cards vs. tabela),
abertura da "Análise da Partida", seletor de amostra (5/10/15), gráficos de tendência com toque no
tooltip (confirmado via `page.touchscreen.tap`, tooltip aparece com data/adversário/valor),
accordions dos Blocos B–F (fechar/abrir), cards do histórico jogo-a-jogo (expandir/colapsar),
distribuição e comparação casa x fora. Em 768px foi onde o bug do item 7 apareceu (só ali — a
combinação exata de `flex-1` + grid de 5 colunas do `StatisticsSummary` só ultrapassava o espaço
disponível nessa largura específica); corrigido e reconfirmado limpo nos 6 breakpoints. Zero erros
de console em qualquer teste.

**9. Alterações na lógica de negócio.** Nenhuma. Não foi tocado nenhum arquivo em `lib/stats/`,
`lib/history/` (exceto leitura, sem alteração) ou `lib/sportmonks/` — só `components/` e `app/`
(camada de apresentação) mais uma regra de CSS em `app/globals.css`. Os dados exibidos, os cálculos
e a lógica de tendência/distribuição/variabilidade são idênticos entre desktop e mobile — o que
muda é exclusivamente a apresentação (cards vs. tabela, accordion vs. sempre aberto, cards
compactos vs. prosa), exatamente como pedido.

**10. Chamadas adicionais à Sportmonks.** Zero. Nenhum componente novo ou alterado faz `fetch`
próprio — todos recebem dados já carregados via `props`, a partir do mesmo `fetch` único que cada
página já fazia antes do Estágio 7 (`/api/matchday`, `/api/matches/{id}/analysis`,
`/api/teams/{id}/history`, `/api/teams/search`). A navegação inferior usa `next/link` (roteamento
client-side, sem requisição adicional de dados). O `ResizeObserver` do `TrendChart` só mede
dimensões no DOM local — não faz nenhuma chamada de rede. O accordion (`CollapsibleSection`) só
alterna a visibilidade de conteúdo já renderizado — não busca nada. Confirmado: comparando o número
de requisições de rede antes/depois do Estágio 7 para o mesmo fluxo (abrir "Jogos de Hoje" → abrir
uma análise), o total é idêntico.

### Comparação visual desktop x mobile — decisões de UX

Capturas reais (Playwright, mesmo fixture, mesmo build de produção) confirmaram as diferenças
pretendidas entre desktop e mobile — não é a mesma interface "encolhida":

- **Resumo estatístico**: desktop mostra só a prosa detalhada lado a lado (mandante | visitante);
  mobile mostra primeiro 8 cards grandes (Gols/Escanteios/Cartões/Posse × mandante/visitante) para
  leitura instantânea sem zoom, com a prosa detalhada abaixo — decisão explícita do Estágio 7 para
  priorizar "o número mais importante primeiro" sem perder o detalhe.
- **Blocos B–F**: desktop sempre mostra tudo aberto (mesma experiência de sempre); mobile abre só
  Resumo + Tendência/Variabilidade por padrão e recolhe Distribuição/Histórico/Casa-Fora em
  accordions — decisão para não obrigar um scroll gigante numa tela pequena antes de chegar a
  qualquer conteúdo, mantendo tudo acessível a um toque de distância (nada foi escondido
  permanentemente).
- **Jogos de Hoje**: desktop usa tabela (7 colunas cabem confortavelmente numa tela larga); mobile
  usa cards verticais com o horário em destaque visual (badge), porque numa tabela de 900px+
  espremida em 390px cada coluna ficaria ilegível — a informação é reorganizada, não comprimida.
- **Histórico jogo-a-jogo**: desktop usa uma tabela densa de 15 colunas (apropriada para varredura
  rápida em tela larga); mobile usa cards expansíveis com hierarquia clara (o essencial sempre
  visível, o resto a um toque) — a mesma informação, mas a leitura em tabela de 15 colunas não
  funciona em 390px sem zoom ou scroll horizontal constante, então a reorganização vertical é uma
  mudança de estrutura, não só de tamanho.
- **Gráfico de tendência**: desktop e mobile mostram o mesmo SVG, mas com fonte/margens/raio dos
  pontos escalados para permanecerem legíveis em qualquer largura real (não just "o mesmo desenho
  menor") — e mobile ganha interação por toque explícita (tap-to-reveal) em vez de depender de
  hover, que não existe em touch.

Nenhuma informação disponível no desktop foi removida no mobile — em todos os casos acima, a mesma
informação está presente, só reorganizada (cards, accordions, cards expansíveis) em vez de apenas
reduzida em tamanho.

### Limitações e decisões conscientes (Estágio 7)

- Breakpoints são baseados em LARGURA (CSS), não em tipo de dispositivo: um celular em landscape
  com largura ≥768px recebe a apresentação de tablet/desktop (tabela em vez de cards, navegação
  inferior oculta) — continua funcional (scroll horizontal contido, sem overflow de página,
  confirmado nos testes), mas não é a experiência "mobile dedicada" completa nessa orientação
  específica. Essa é uma consequência direta de priorizar CSS/media queries sobre detecção de
  dispositivo, conforme pedido explicitamente no Estágio 7.
- `/team-analysis` e `/sportmonks-test` (Estágios 1 e 2, ferramentas secundárias/diagnóstico)
  receberam ajustes pontuais (toque, `flex-wrap`, sem overflow) mas não o redesenho profundo dado a
  "Jogos de Hoje" e "Análise da Partida" — que são os dois fluxos explicitamente detalhados item a
  item no pedido do Estágio 7 (itens 5 a 12). `MatchesTable` (em `/team-analysis`) mantém sua tabela
  com scroll horizontal contido, já com um padrão de expandir/colapsar por linha desde o Estágio 2.

## Estágio 8A — Preparação Final para GitHub

Estágio exclusivamente de higienização/empacotamento: nenhuma linha de lógica, cálculo ou interface
foi alterada — só auditoria de arquivos e documentação. Confirma que a árvore de arquivos atual é
suficiente para clonar, instalar, buildar e rodar o projeto como uma aplicação Next.js independente
fora deste ambiente, sem depender de nada específico da sessão de desenvolvimento.

**Verificações feitas**: `npm ci --dry-run` confirma que `package-lock.json` está em sincronia com
`package.json` (nenhuma dependência usada no código está ausente do `package.json`, nenhuma foi
instalada só localmente); `npx tsc --noEmit`, `npm run lint` e `npm run build` limpos; busca
recursiva por padrões de token/segredo (`grep` por `SPORTMONKS_API_TOKEN=<valor>` e por
`token`/`secret`/`password`/`api_key` seguidos de string longa) não encontrou nenhuma ocorrência
fora de `.env.example` (sem valor real); busca por arquivos temporários (`*.log`, `*.zip`, capturas
de tela, `.DS_Store`, arquivos de swap de editor) não encontrou nenhum dentro da árvore do projeto.

**Arquivos gerados por scaffolding, não pela sessão de desenvolvimento** — `AGENTS.md` e
`CLAUDE.md` foram criados automaticamente pelo próprio `create-next-app` (Next.js 16) no commit
inicial do projeto — não são artefatos desta sessão do Claude nem contêm nada sensível; são um
arquivo de instruções sobre as mudanças da versão 16 do Next.js, direcionado a assistentes de
código em geral (`AGENTS.md`, convenção adotada por múltiplas ferramentas) com um apontador
(`CLAUDE.md`) para quem usa Claude Code especificamente. Mantidos no ZIP por serem inofensivos e
potencialmente úteis para quem continuar o desenvolvimento com um assistente de IA — mas, por
serem opcionais e não afetarem o funcionamento da aplicação, podem ser removidos livremente antes
do commit se preferir não os manter no repositório.

Ver o relatório completo — estrutura de pastas, lista exata do que vai/não vai para o GitHub,
variáveis de ambiente, comandos e configuração da Vercel — na mensagem de resposta enviada junto
com o ZIP final deste estágio.
