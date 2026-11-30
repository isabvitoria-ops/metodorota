/**
 * Os nutrientes que o app mostra e as referências de ingestão (DRIs) para
 * adultos, por sexo e faixa de idade (análise MARVIA × Amplinutri, R11,
 * aprovada em 30/11/2026).
 *
 * FONTE DOS VALORES: aba "Nutrientes e DRIs" da planilha
 * Analise_MARVIA_x_Amplinutri.xlsx, que cita National Academies (NASEM),
 * Dietary Reference Intakes — tabelas-resumo; sódio e potássio revisados em
 * 2019; cálcio e vitamina D em 2011. RDA = ingestão recomendada; AI =
 * ingestão adequada; UL = limite superior tolerável; CDRR = ingestão para
 * redução de risco de doença crônica. Gestantes e lactantes têm valores
 * próprios e NÃO estão aqui. Abaixo de 19 anos, também não.
 *
 * Unidades = as das tabelas (TACO, USDA): minerais, vitaminas do complexo
 * B, vitamina C e colesterol em mg; vitamina A e retinol em µg.
 */

export interface Nutriente {
  chave: string;
  nome: string;
  unidade: string;
  casas: number;
}

/** Os micronutrientes que as tabelas trazem (IBGE só traz os macros). */
export const MICROS: Nutriente[] = [
  { chave: "sodio", nome: "Sódio", unidade: "mg", casas: 0 },
  { chave: "potassio", nome: "Potássio", unidade: "mg", casas: 0 },
  { chave: "calcio", nome: "Cálcio", unidade: "mg", casas: 0 },
  { chave: "fosforo", nome: "Fósforo", unidade: "mg", casas: 0 },
  { chave: "magnesio", nome: "Magnésio", unidade: "mg", casas: 0 },
  { chave: "ferro", nome: "Ferro", unidade: "mg", casas: 1 },
  { chave: "zinco", nome: "Zinco", unidade: "mg", casas: 1 },
  { chave: "cobre", nome: "Cobre", unidade: "mg", casas: 2 },
  { chave: "manganes", nome: "Manganês", unidade: "mg", casas: 2 },
  { chave: "vitamina_c", nome: "Vitamina C", unidade: "mg", casas: 1 },
  { chave: "vitamina_a_rae", nome: "Vitamina A (RAE)", unidade: "µg", casas: 0 },
  { chave: "retinol", nome: "Retinol", unidade: "µg", casas: 0 },
  { chave: "tiamina", nome: "Tiamina (B1)", unidade: "mg", casas: 2 },
  { chave: "riboflavina", nome: "Riboflavina (B2)", unidade: "mg", casas: 2 },
  { chave: "niacina", nome: "Niacina (B3)", unidade: "mg", casas: 1 },
  { chave: "piridoxina", nome: "Piridoxina (B6)", unidade: "mg", casas: 2 },
  // Só na TBCA (a TACO não traz): aparecem com a TBCA carregada.
  { chave: "selenio", nome: "Selênio", unidade: "µg", casas: 0 },
  { chave: "folato", nome: "Folato (DFE)", unidade: "µg", casas: 0 },
  { chave: "vitamina_b12", nome: "Vitamina B12", unidade: "µg", casas: 1 },
  { chave: "vitamina_d", nome: "Vitamina D", unidade: "µg", casas: 1 },
  { chave: "vitamina_e", nome: "Vitamina E (α-tocoferol)", unidade: "mg", casas: 1 },
  { chave: "colesterol", nome: "Colesterol", unidade: "mg", casas: 0 },
  { chave: "ag_saturados", nome: "Gordura saturada", unidade: "g", casas: 1 },
  { chave: "ag_monoinsaturados", nome: "Gordura monoinsaturada", unidade: "g", casas: 1 },
  { chave: "ag_poliinsaturados", nome: "Gordura poli-insaturada", unidade: "g", casas: 1 },
];

/** Os macros, na ordem em que aparecem no "Ver nutrientes". */
export const MACROS_DETALHE: Nutriente[] = [
  { chave: "energia_kcal", nome: "Energia (padronizada)", unidade: "kcal", casas: 0 },
  { chave: "energia_tabela", nome: "Energia pela tabela", unidade: "kcal", casas: 0 },
  { chave: "proteina", nome: "Proteína", unidade: "g", casas: 1 },
  { chave: "lipideos", nome: "Gordura", unidade: "g", casas: 1 },
  { chave: "carboidrato_disponivel", nome: "Carboidrato disponível", unidade: "g", casas: 1 },
  { chave: "carboidrato", nome: "Carboidrato total", unidade: "g", casas: 1 },
  { chave: "fibra_alimentar", nome: "Fibra", unidade: "g", casas: 1 },
];

export type Sexo = "feminino" | "masculino";
/** 0 = 19–30, 1 = 31–50, 2 = 51–70, 3 = mais de 70. */
type Faixa = 0 | 1 | 2 | 3;

export function faixaDeIdade(idade: number | null | undefined): Faixa | null {
  if (!idade || !Number.isFinite(idade) || idade < 19) return null;
  if (idade <= 30) return 0;
  if (idade <= 50) return 1;
  if (idade <= 70) return 2;
  return 3;
}

interface Linha {
  tipo: "RDA" | "AI";
  /** [mulher por faixa, homem por faixa] */
  valor: [[number, number, number, number], [number, number, number, number]];
  /** UL por faixa de idade (null = não há); `soSuplemento` = não vale para comida. */
  ul?: [number | null, number | null, number | null, number | null];
  ulRotulo?: string;
  soSuplemento?: boolean;
}

const todas = (v: number): [number, number, number, number] => [v, v, v, v];

const DRIS: Record<string, Linha> = {
  proteina: { tipo: "RDA", valor: [todas(46), todas(56)] },
  carboidrato: { tipo: "RDA", valor: [todas(130), todas(130)] },
  fibra_alimentar: { tipo: "AI", valor: [[25, 25, 21, 21], [38, 38, 30, 30]] },
  calcio: { tipo: "RDA", valor: [[1000, 1000, 1200, 1200], [1000, 1000, 1000, 1200]], ul: [2500, 2500, 2000, 2000] },
  ferro: { tipo: "RDA", valor: [[18, 18, 8, 8], todas(8)], ul: todas(45) },
  magnesio: { tipo: "RDA", valor: [[310, 320, 320, 320], [400, 420, 420, 420]], ul: todas(350), ulRotulo: "350 (só suplemento)", soSuplemento: true },
  fosforo: { tipo: "RDA", valor: [todas(700), todas(700)], ul: [4000, 4000, 4000, 3000] },
  potassio: { tipo: "AI", valor: [todas(2600), todas(3400)] },
  sodio: { tipo: "AI", valor: [todas(1500), todas(1500)], ul: todas(2300), ulRotulo: "2.300 (CDRR: acima disso, reduzir)" },
  zinco: { tipo: "RDA", valor: [todas(8), todas(11)], ul: todas(40) },
  cobre: { tipo: "RDA", valor: [todas(0.9), todas(0.9)], ul: todas(10) },
  manganes: { tipo: "AI", valor: [todas(1.8), todas(2.3)], ul: todas(11) },
  vitamina_a_rae: { tipo: "RDA", valor: [todas(700), todas(900)] },
  retinol: { tipo: "RDA", valor: [todas(700), todas(900)], ul: todas(3000), ulRotulo: "3.000 (retinol pré-formado)" },
  tiamina: { tipo: "RDA", valor: [todas(1.1), todas(1.2)] },
  riboflavina: { tipo: "RDA", valor: [todas(1.1), todas(1.3)] },
  niacina: { tipo: "RDA", valor: [todas(14), todas(16)], ul: todas(35), ulRotulo: "35 (só suplemento ou fortificado)", soSuplemento: true },
  piridoxina: { tipo: "RDA", valor: [[1.3, 1.3, 1.5, 1.5], [1.3, 1.3, 1.7, 1.7]], ul: todas(100) },
  vitamina_c: { tipo: "RDA", valor: [todas(75), todas(90)], ul: todas(2000) },
  selenio: { tipo: "RDA", valor: [todas(55), todas(55)], ul: todas(400) },
  folato: { tipo: "RDA", valor: [todas(400), todas(400)], ul: todas(1000), ulRotulo: "1.000 (ácido fólico sintético)", soSuplemento: true },
  vitamina_b12: { tipo: "RDA", valor: [todas(2.4), todas(2.4)] },
  vitamina_d: { tipo: "RDA", valor: [[15, 15, 15, 20], [15, 15, 15, 20]], ul: todas(100) },
  vitamina_e: { tipo: "RDA", valor: [todas(15), todas(15)], ul: todas(1000), ulRotulo: "1.000 (só suplemento)", soSuplemento: true },
};

/** O retinol não tem RDA própria: a de vitamina A vale para o RAE. Aqui ele só serve para o limite. */
const SO_LIMITE = new Set(["retinol"]);

export interface Referencia {
  tipo: "RDA" | "AI" | null;
  recomendado: number | null;
  limite: number | null;
  limiteRotulo: string | null;
  soSuplemento: boolean;
}

export function referenciaDe(chave: string, sexo: Sexo | null, idade: number | null): Referencia | null {
  const linha = DRIS[chave];
  const faixa = faixaDeIdade(idade);
  if (!linha || faixa === null || !sexo) return null;
  const limite = linha.ul?.[faixa] ?? null;
  return {
    tipo: SO_LIMITE.has(chave) ? null : linha.tipo,
    recomendado: SO_LIMITE.has(chave) ? null : linha.valor[sexo === "masculino" ? 1 : 0][faixa],
    limite,
    limiteRotulo: limite === null ? null : (linha.ulRotulo ?? limite.toLocaleString("pt-BR")),
    soSuplemento: linha.soSuplemento === true,
  };
}

export type Situacao = "abaixo" | "perto" | "atingido" | "acima-do-limite" | null;

/**
 * Abaixo de 70% do recomendado, entre 70 e 100%, atingido, ou acima do
 * limite (UL). O UL "só de suplemento" não acusa comida.
 */
export function situacao(total: number | null, ref: Referencia | null): Situacao {
  if (total === null || !ref) return null;
  if (ref.limite !== null && !ref.soSuplemento && total > ref.limite) return "acima-do-limite";
  if (ref.recomendado === null) return null;
  const pct = (total / ref.recomendado) * 100;
  if (pct < 70) return "abaixo";
  if (pct < 100) return "perto";
  return "atingido";
}

export const ROTULO_DA_SITUACAO: Record<Exclude<Situacao, null>, string> = {
  abaixo: "abaixo de 70%",
  perto: "70 a 99%",
  atingido: "atingido",
  "acima-do-limite": "acima do limite",
};
