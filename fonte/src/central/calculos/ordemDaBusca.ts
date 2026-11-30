/**
 * Na busca, a TACO vem sempre primeiro (pedido da nutri em 30/11/2026: o
 * "ovo" da TACO ficava lá embaixo, atrás de vários do IBGE). Dentro de cada
 * grupo, a ordem que já vinha (nome que começa com o que ela digitou, depois
 * o mais curto) continua igual.
 */
export function tacoPrimeiro<T extends { fonte: string }>(lista: readonly T[]): T[] {
  return [...lista.filter((a) => a.fonte === "taco"), ...lista.filter((a) => a.fonte !== "taco")];
}
