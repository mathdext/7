/** Formatação compartilhada pelos componentes de gráfico (client-safe, sem "server-only"). */

export function formatNumberPtBr(value: number, maxDecimals = 1): string {
  return value.toLocaleString("pt-BR", { maximumFractionDigits: maxDecimals, minimumFractionDigits: 0 });
}

export function formatDateShort(iso: string | null): string {
  if (!iso) return "—";
  try {
    const d = new Date(iso.replace(" ", "T") + "Z");
    return d.toLocaleDateString("pt-BR", { timeZone: "UTC", day: "2-digit", month: "2-digit" });
  } catch {
    return iso;
  }
}

export function formatDateFull(iso: string | null): string {
  if (!iso) return "—";
  try {
    const d = new Date(iso.replace(" ", "T") + "Z");
    return d.toLocaleDateString("pt-BR", { timeZone: "UTC", day: "2-digit", month: "2-digit", year: "numeric" });
  } catch {
    return iso;
  }
}

export function formatUnitValue(value: number, unit: "count" | "percent", maxDecimals = 1): string {
  const formatted = formatNumberPtBr(value, maxDecimals);
  return unit === "percent" ? `${formatted}%` : formatted;
}
