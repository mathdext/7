import "server-only";

/**
 * Cliente de baixo nível para a Sportmonks Football API 3.0.
 *
 * Este módulo SÓ deve ser importado por código que roda no servidor
 * (API routes do Next.js). O import "server-only" acima garante que,
 * se algum arquivo de frontend tentar importar isto por engano, o build
 * quebra em vez de vazar o token para o browser.
 *
 * Base URL e autenticação conforme documentação oficial:
 * https://docs.sportmonks.com/football/welcome/authentication
 */

const BASE_URL = "https://api.sportmonks.com/v3/football";

// Achado na auditoria do Estágio 6: a chamada `fetch` não tinha nenhum
// timeout — se a Sportmonks ficasse lenta ou parasse de responder, a nossa
// API route ficaria pendurada indefinidamente (e, numa função serverless da
// Vercel, isso só terminaria quando o provedor matasse a execução por conta
// própria, com um erro genérico). `REQUEST_TIMEOUT_MS` limita cada chamada
// individual à Sportmonks a 15s antes de desistir com um erro tratável.
const REQUEST_TIMEOUT_MS = 15_000;

export class SportmonksApiError extends Error {
  status: number;
  body: unknown;

  constructor(message: string, status: number, body: unknown) {
    super(message);
    this.name = "SportmonksApiError";
    this.status = status;
    this.body = body;
  }
}

/**
 * Mapeia o status de erro vindo da Sportmonks para o status HTTP que a NOSSA
 * API deve responder ao frontend. Usado por TODAS as API routes (uma única
 * fonte da verdade, em vez de repetir a regra em cada arquivo):
 *   - 401 (token inválido/ausente) → 401, propagado como está.
 *   - 404 (recurso não encontrado — ver checagem de "data" ausente em
 *     `sportmonksGet` acima) → 404, propagado como está.
 *   - 504 (timeout/falha de rede ao contatar a Sportmonks — ver
 *     `AbortSignal.timeout` em `sportmonksGet`) → 504, propagado como está.
 *   - qualquer outro status (ex: 500 da própria Sportmonks) → 502 (Bad
 *     Gateway), porque do ponto de vista do nosso frontend o problema está
 *     na dependência externa, não na nossa API.
 */
export function sportmonksErrorHttpStatus(status: number): number {
  if (status === 401 || status === 404 || status === 504) return status;
  return 502;
}

function getToken(): string {
  const token = process.env.SPORTMONKS_API_TOKEN;
  if (!token) {
    throw new Error(
      "SPORTMONKS_API_TOKEN não está definido nas variáveis de ambiente. " +
        "Crie um arquivo .env.local com base no .env.example."
    );
  }
  return token;
}

interface RawSportmonksResponse<T> {
  data: T;
  subscription?: unknown;
  rate_limit?: unknown;
  timezone?: string;
  message?: string;
}

/**
 * Faz uma chamada GET para a Sportmonks API 3.0.
 * O token é enviado via header Authorization, conforme documentado,
 * para não aparecer em logs de URL.
 */
export async function sportmonksGet<T>(
  path: string,
  params: Record<string, string | undefined> = {}
): Promise<RawSportmonksResponse<T>> {
  const url = new URL(`${BASE_URL}${path}`);
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== "") {
      url.searchParams.set(key, value);
    }
  }

  let response: Response;
  try {
    response = await fetch(url.toString(), {
      method: "GET",
      headers: {
        Authorization: getToken(),
        Accept: "application/json",
      },
      // Dados de pré-jogo não devem ficar em cache do Next.js entre requisições de teste.
      cache: "no-store",
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch (err) {
    // AbortSignal.timeout() rejeita com um DOMException "TimeoutError"; erros de
    // rede (DNS, conexão recusada, etc.) também caem aqui. Nos dois casos,
    // convertemos para um SportmonksApiError tratável (504) em vez de deixar o
    // erro cru propagar (o que a API route só saberia relatar como "Erro
    // desconhecido" com status 500 genérico).
    const isTimeout = err instanceof Error && err.name === "TimeoutError";
    throw new SportmonksApiError(
      isTimeout
        ? `A Sportmonks não respondeu em ${REQUEST_TIMEOUT_MS / 1000}s.`
        : `Falha de rede ao contatar a Sportmonks: ${err instanceof Error ? err.message : "erro desconhecido"}.`,
      504,
      null
    );
  }

  let body: unknown = null;
  try {
    body = await response.json();
  } catch {
    // resposta sem corpo JSON válido
  }

  if (!response.ok) {
    const message =
      (body as { message?: string } | null)?.message ??
      `Sportmonks retornou HTTP ${response.status}`;
    throw new SportmonksApiError(message, response.status, body);
  }

  // Achado na auditoria do Estágio 6: para um recurso individual inexistente
  // (ex: fixtureId ou teamId que não existe, ou existe mas está fora do
  // alcance do plano), a Sportmonks responde com HTTP 200 e um corpo SEM a
  // chave "data" (só `message` + `subscription`/`rate_limit`) — não é um
  // erro HTTP, então `!response.ok` acima não pega esse caso. Sem esta
  // checagem, código como `fixture.participants` ou `team.id` mais adiante
  // quebrava com um TypeError cru ("Cannot read properties of undefined").
  // Isso é diferente de uma LISTA vazia e válida (ex: nenhum jogo numa data
  // sem partidas), onde a Sportmonks devolve `data: []` — a chave "data"
  // continua presente, só que vazia, e por isso não cai aqui.
  if (body === null || typeof body !== "object" || !("data" in (body as Record<string, unknown>))) {
    const message =
      (body as { message?: string } | null)?.message ?? "Recurso não encontrado na Sportmonks.";
    throw new SportmonksApiError(message, 404, body);
  }

  return body as RawSportmonksResponse<T>;
}

/**
 * Busca fixtures (partidas) numa lista de includes, removendo automaticamente
 * qualquer include que a API rejeite por restrição de plano (HTTP 403),
 * para que uma única permissão faltante não derrube a resposta inteira.
 *
 * Retorna tanto os dados quanto a lista de includes que foram descartados,
 * para que a interface possa informar claramente "isto depende do seu plano".
 */
export async function sportmonksGetWithResilientIncludes<T>(
  path: string,
  desiredIncludes: string[],
  extraParams: Record<string, string | undefined> = {}
): Promise<{
  data: RawSportmonksResponse<T>;
  includesUsed: string[];
  includesUnavailable: { include: string; reason: string }[];
  /** número real de chamadas HTTP feitas à Sportmonks nesta operação (1 + 1 por include descartado) */
  httpRequestsMade: number;
}> {
  let includes = [...desiredIncludes];
  const includesUnavailable: { include: string; reason: string }[] = [];
  let httpRequestsMade = 0;

  // Cada iteração tenta a chamada; se falhar com 403/erro de include,
  // identificamos o include mais provavelmente responsável e tentamos de novo sem ele.
  // Isso nunca inventa dados: apenas evita que 1 include bloqueado quebre os outros 8.
  // No máximo, tentamos (n+1) vezes, uma por include + 1 chamada final.
  for (let attempt = 0; attempt <= desiredIncludes.length; attempt++) {
    try {
      httpRequestsMade++;
      const data = await sportmonksGet<T>(path, {
        ...extraParams,
        include: includes.join(";"),
      });
      return { data, includesUsed: includes, includesUnavailable, httpRequestsMade };
    } catch (err) {
      if (err instanceof SportmonksApiError && (err.status === 403 || err.status === 400)) {
        if (includes.length === 0) {
          throw err;
        }
        const message = err.message.toLowerCase();
        const bodyText = JSON.stringify(err.body ?? "").toLowerCase();
        const haystack = `${message} ${bodyText}`;

        // Includes aninhados (ex: "latest.referees.referee") compartilham o primeiro
        // segmento ("latest") entre si, então esse segmento sozinho não identifica o
        // culpado. Preferimos o segmento MAIS específico (o último) de cada include,
        // e só caímos para segmentos genéricos ("type", "data") se nada mais bater.
        const GENERIC_SEGMENTS = new Set(["type", "data", "id"]);
        function bestSegmentMatch(inc: string): { segment: string; specificity: number } | null {
          const segments = inc.split(".");
          for (let i = segments.length - 1; i >= 0; i--) {
            const seg = segments[i].toLowerCase();
            if (GENERIC_SEGMENTS.has(seg)) continue;
            if (haystack.includes(seg)) {
              return { segment: seg, specificity: i };
            }
          }
          return null;
        }

        let culprit: string | undefined;
        let bestSpecificity = -1;
        for (const inc of includes) {
          const match = bestSegmentMatch(inc);
          if (match && match.specificity > bestSpecificity) {
            culprit = inc;
            bestSpecificity = match.specificity;
          }
        }

        const toRemove = culprit ?? includes[includes.length - 1];
        includesUnavailable.push({
          include: toRemove,
          reason: err.message || `HTTP ${err.status}`,
        });
        includes = includes.filter((inc) => inc !== toRemove);
        continue;
      }
      throw err;
    }
  }

  throw new Error("Não foi possível obter os dados da Sportmonks após remover includes restritos.");
}
