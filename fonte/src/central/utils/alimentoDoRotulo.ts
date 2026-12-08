/**
 * Rótulo para 100 g (criar alimento no Plano alimentar, 08/12/2026).
 *
 * O rótulo traz os valores da porção (30 g, 170 g…); as tabelas, de 100 g.
 * O alimento dela é guardado como as tabelas, então a porção vira 100 g aqui.
 * Em branco continua em branco: desconhecido não é zero.
 */
export function paraCem(valor: number | null, porcao: number): number | null {
  if (valor === null) return null;
  return Math.round(((valor * 100) / porcao) * 100) / 100;
}
