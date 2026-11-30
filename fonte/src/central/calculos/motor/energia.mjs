/**
 * Energia padronizada (análise MARVIA × Amplinutri, regras R1, R2 e R4,
 * aprovadas por ela em 30/11/2026).
 *
 *   energia = 4 × proteína + 9 × lipídio + 4 × carboidrato disponível
 *           + 2 × fibra + 7 × álcool
 *
 * O mesmo número vale no alimento, na refeição, no total do dia e na base
 * da distribuição em %. A caloria que a tabela traz fica só como
 * informação ("energia da tabela").
 *
 * POR QUE: cada tabela usa fatores próprios por alimento (a TACO, inclusive).
 * Misturando TACO, TBCA, IBGE e rótulo, a mesma conta saía com regras
 * diferentes, e a % de macros não fechava com o total.
 *
 * CARBOIDRATO DISPONÍVEL (R2): carboidrato total − fibra, nunca menor que
 * zero (pequi, jurubeba, tremoço e caldo de galinha têm mais fibra que
 * carboidrato na própria TACO). Sem fibra na tabela, o disponível fica igual
 * ao total e a energia sai marcada como ESTIMADA. Na TBCA carregada por ela
 * e nos alimentos dela, o campo de carboidrato já é o disponível
 * (`choJaDisponivel`).
 *
 * VAZIO (R5): valor que a tabela não traz conta 0 na energia — é o "NA"
 * (não se aplica) da TACO na maioria dos casos (fibra em carne, por
 * exemplo). Só quando a tabela não traz NENHUM macro (proteína, lipídio e
 * carboidrato) a energia é "sem dado": aí não há conta a fazer.
 */

export const FATORES = { proteina: 4, lipideos: 9, carboidratoDisponivel: 4, fibra: 2, alcool: 7 };

/**
 * @param {{ proteina?: number|null, lipideos?: number|null, carboidrato?: number|null,
 *           fibra?: number|null, alcool?: number|null, choJaDisponivel?: boolean }} v  valores por 100 g
 */
export function energiaPadronizada(v) {
  const semMacro = v.proteina == null && v.lipideos == null && v.carboidrato == null;
  if (semMacro) return { kcal: null, carboidratoDisponivel: null, estimada: false };
  let disponivel;
  let estimada = false;
  if (v.carboidrato == null) disponivel = 0;
  else if (v.choJaDisponivel) disponivel = v.carboidrato;
  else if (v.fibra == null) {
    disponivel = v.carboidrato;
    estimada = v.carboidrato > 0;
  } else disponivel = Math.max(v.carboidrato - v.fibra, 0);
  const kcal =
    FATORES.proteina * (v.proteina ?? 0) +
    FATORES.lipideos * (v.lipideos ?? 0) +
    FATORES.carboidratoDisponivel * disponivel +
    FATORES.fibra * (v.fibra ?? 0) +
    FATORES.alcool * (v.alcool ?? 0);
  return { kcal, carboidratoDisponivel: disponivel, estimada };
}

/**
 * Distribuição da energia (R4): proteína, lipídio, carboidrato disponível,
 * fibra e álcool, em kcal e em % do MESMO total — a soma dá 100%.
 * Faltando proteína, lipídio ou carboidrato do dia, não há divisão a mostrar.
 */
export function distribuicaoPadronizada({ proteina, lipideos, carboidratoDisponivel, fibra, alcool }) {
  if (proteina == null || lipideos == null || carboidratoDisponivel == null) return null;
  const partes = {
    proteina: FATORES.proteina * proteina,
    lipideo: FATORES.lipideos * lipideos,
    carboidrato: FATORES.carboidratoDisponivel * carboidratoDisponivel,
    fibra: FATORES.fibra * (fibra ?? 0),
    alcool: FATORES.alcool * (alcool ?? 0),
  };
  const kcal = Object.values(partes).reduce((a, b) => a + b, 0);
  if (!kcal) return null;
  const pct = {};
  for (const [k, v] of Object.entries(partes)) pct[k] = (v / kcal) * 100;
  return { kcal, partes, ...pct };
}
