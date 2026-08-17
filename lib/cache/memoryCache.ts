import "server-only";

/**
 * Cache simples em memória, com TTL, para o MVP.
 *
 * Objetivo: evitar bater na Sportmonks de novo a cada clique quando o usuário
 * revisita a mesma equipe/consulta em um curto intervalo de tempo, sem
 * introduzir a complexidade de Redis/banco de dados ainda.
 *
 * LIMITAÇÕES CONHECIDAS (documentadas de propósito, para a migração futura):
 * - Vive só na memória do processo Node. Em ambientes serverless com múltiplas
 *   instâncias (ex: Vercel com várias lambdas), cada instância tem seu próprio
 *   cache — não há cache compartilhado entre elas.
 * - Se o processo reiniciar (deploy novo, crash), o cache é perdido.
 * - Não tem limite de memória/tamanho (para um MVP com poucas equipes
 *   consultadas isso não é um problema, mas não deve ir para produção assim).
 *
 * MIGRAÇÃO PARA REDIS (quando fizer sentido):
 * - Trocar o `Map` interno por chamadas a um cliente Redis (ex: `ioredis`),
 *   usando `SET chave valor EX ttlSegundos` / `GET chave`.
 * - A assinatura pública (`getOrSet`) pode continuar praticamente idêntica,
 *   já que ela só depende de get/set assíncronos — é por isso que já expomos
 *   `getOrSet` como async aqui, mesmo o Map em si sendo síncrono.
 */

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

class MemoryCache {
  private store = new Map<string, CacheEntry<unknown>>();

  get<T>(key: string): T | undefined {
    const entry = this.store.get(key);
    if (!entry) return undefined;
    if (Date.now() > entry.expiresAt) {
      this.store.delete(key);
      return undefined;
    }
    return entry.value as T;
  }

  set<T>(key: string, value: T, ttlSeconds: number): void {
    this.store.set(key, { value, expiresAt: Date.now() + ttlSeconds * 1000 });
  }

  delete(key: string): void {
    this.store.delete(key);
  }

  /** Retorna { value, hit: true/false } — útil para expor no payload de debug da API. */
  async getOrSet<T>(
    key: string,
    ttlSeconds: number,
    compute: () => Promise<T>
  ): Promise<{ value: T; hit: boolean }> {
    const cached = this.get<T>(key);
    if (cached !== undefined) {
      return { value: cached, hit: true };
    }
    const value = await compute();
    this.set(key, value, ttlSeconds);
    return { value, hit: false };
  }
}

// Instância única por processo (Node mantém módulos em cache entre requisições
// no mesmo processo, então isto funciona como um singleton "global" enquanto
// o servidor Next.js estiver de pé).
export const memoryCache = new MemoryCache();
