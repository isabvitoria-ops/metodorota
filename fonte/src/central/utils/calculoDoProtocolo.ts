/**
 * As contas do protocolo que calcula (juntar Cálculos e Protocolo, etapa 1).
 *
 * NADA DE FÓRMULA NOVA: valor por 100 g da tabela × gramas ÷ 100, a mesma
 * conta da aba Dieta do Cálculos. Os valores por 100 g vêm de fora
 * (`porCem`), para esta parte não depender de a tabela estar carregada e
 * poder ser testada sozinha.
 */
import type { ConteudoProtocolo, DadosAvaliacao, ItemProtocolo, MedidaCaseira, TrocaDaTabela, Utensilio } from "@/central/types/protocolo";
import { energiaEMacros } from "@/central/utils/calculoEnergia";
import { MEDIDA_GRAMA, porcaoEquivalente } from "@/central/calculos/motor/dieta.mjs";
import { medidaDoTexto } from "@/central/utils/medidaDoTexto";

export interface Macros {
  kcal: number | null;
  proteina: number | null;
  carboidrato: number | null;
  gordura: number | null;
}

/** Os valores por 100 g daquele código, ou null se o alimento não está na tabela carregada. */
export type PorCem = (codigo: string) => Macros | null;

/** "150g", "12,5g" — o que a paciente lê na quantidade. */
export function quantidadeDosGramas(gramas: number): string {
  const n = Math.round(gramas * 10) / 10;
  return `${String(n).replace(".", ",")}g`;
}

export function macrosDoItem(item: ItemProtocolo, porCem: PorCem): Macros | null {
  if (!item.calculo) return null;
  const base = porCem(item.calculo.codigo);
  if (!base) return null;
  const g = item.calculo.gramas;
  const conta = (v: number | null) => (v === null ? null : (v * g) / 100);
  return {
    kcal: conta(base.kcal),
    proteina: conta(base.proteina),
    carboidrato: conta(base.carboidrato),
    gordura: conta(base.gordura),
  };
}

/** Soma o que tem valor; um nutriente sem valor em nenhum item fica null. */
export function somarMacros(lista: (Macros | null)[]): Macros {
  const soma = (chave: keyof Macros) => {
    const valores = lista.map((m) => m?.[chave]).filter((v): v is number => typeof v === "number");
    return valores.length ? valores.reduce((a, b) => a + b, 0) : null;
  };
  return { kcal: soma("kcal"), proteina: soma("proteina"), carboidrato: soma("carboidrato"), gordura: soma("gordura") };
}

export function temCalculo(conteudo: ConteudoProtocolo): boolean {
  return conteudo.refeicoes.some((r) => r.opcoes.some((o) => o.itens.some((i) => !!i.calculo)));
}

/**
 * O total do dia: a PRIMEIRA opção de cada refeição. Somar as versões
 * ("Padrão" + "Hambúrguer") daria dois jantares no mesmo dia.
 */
export function totalDoDia(conteudo: ConteudoProtocolo, porCem: PorCem): Macros {
  return somarMacros(conteudo.refeicoes.flatMap((r) => (r.opcoes[0]?.itens ?? []).map((i) => macrosDoItem(i, porCem))));
}

/** Novo item da tabela: o nome que ela vê começa igual ao da tabela; 100 g para começar. */
export function itemDaTabela(codigo: string, nomeTabela: string, gramas = 100): ItemProtocolo {
  return {
    alimento: nomeTabela,
    quantidade: quantidadeDosGramas(gramas),
    substituicoes: [],
    calculo: { codigo, nomeTabela, gramas },
  };
}

/** Mudou os gramas: a quantidade que ela lê acompanha. */
export function comGramas(item: ItemProtocolo, gramas: number): ItemProtocolo {
  if (!item.calculo) return item;
  return { ...item, quantidade: quantidadeDosGramas(gramas), calculo: { ...item.calculo, gramas } };
}

// ---------------------------------------------------------------- etapa 2

/** Valor por 100 g de um código, por chave da tabela (energia_kcal, proteina…). */
export type ValorPorCem = (codigo: string, chave: string) => number | null;

const PLURAL: Record<string, string> = {
  colher: "colheres",
  concha: "conchas",
  escumadeira: "escumadeiras",
  xícara: "xícaras",
  fatia: "fatias",
  unidade: "unidades",
  filé: "filés",
  pedaço: "pedaços",
  copo: "copos",
  pegador: "pegadores",
  cheia: "cheias",
  cheio: "cheios",
  rasa: "rasas",
  raso: "rasos",
  média: "médias",
  médio: "médios",
  grande: "grandes",
  pequena: "pequenas",
  pequeno: "pequenos",
};

/**
 * "3 colheres de servir cheias": a medida no plural quando passa de 1. Só
 * as palavras conhecidas mudam; a que vem logo depois de "de" ("de sopa",
 * "de servir") fica como está.
 */
export function textoDaMedida(quantidade: number, nomeDaMedida: string, pluralEscrito?: string): string {
  const q = Math.round(quantidade * 100) / 100;
  const numero = String(q).replace(".", ",");
  if (q <= 1) return `${numero} ${nomeDaMedida}`;
  // Medida que ela criou: o plural é o que ela escreveu ("pães").
  if (pluralEscrito?.trim()) return `${numero} ${pluralEscrito.trim()}`;
  const palavras = nomeDaMedida.split(" ");
  const plural = palavras.map((p, i) => (palavras[i - 1] === "de" ? p : (PLURAL[p.toLowerCase()] ?? p)));
  return `${numero} ${plural.join(" ")}`;
}

/** Quantidade em medida caseira (ou em gramas, se `medida` for g): gramas, texto e o desenho. */
export function comMedida(
  item: ItemProtocolo,
  quantidade: number,
  medida: { nome: string; gramas: number; plural?: string; personalizada?: boolean },
): ItemProtocolo {
  if (!item.calculo) return item;
  if (medida.nome === "g" || medida.gramas === 1) {
    const resto = { ...item.calculo, gramas: quantidade };
    delete resto.medida;
    delete resto.quantidade;
    return { ...item, medida: undefined, quantidade: quantidadeDosGramas(quantidade), calculo: resto };
  }
  const gramas = Math.round(quantidade * medida.gramas * 10) / 10;
  const texto = textoDaMedida(quantidade, medida.nome, medida.plural);
  const desenho = medidaDoTexto(texto) ?? desenhoDaPeca(texto);
  return {
    ...item,
    quantidade: `${texto} (${quantidadeDosGramas(gramas).replace("g", " g")})`,
    medida: desenho ?? undefined,
    calculo: { ...item.calculo, gramas, medida: { ...medida }, quantidade },
  };
}

// Fatia, unidade, filé e pedaço também têm desenho. No texto livre eles
// não viram desenho (medidaDoTexto), mas aqui a medida veio da tabela de
// medidas, então não há dúvida do que é.
const PECAS: [RegExp, Utensilio][] = [
  [/^fatias?$/, "fatia"],
  [/^unidades?$/, "unidade"],
  [/^fil[eé]s?$/, "file"],
  [/^peda[cç]os?$/, "pedaco"],
];
function desenhoDaPeca(texto: string): MedidaCaseira | null {
  const palavra = (texto.split(" ")[1] ?? "").toLowerCase();
  const achado = PECAS.find(([re]) => re.test(palavra));
  return achado ? { utensilio: achado[1], texto } : null;
}

/** As trocas escritas à mão: as antigas do item viram "escritas" na primeira vez. */
export function trocasEscritasDe(item: ItemProtocolo): string[] {
  if (!item.calculo) return item.substituicoes;
  return item.calculo.trocasEscritas ?? (item.calculo.trocas ? [] : item.substituicoes);
}

/** Quanto da troca equivale ao item, pelo critério (mesma conta das trocas do Cálculos). */
export function gramasDaTrocaPelaConta(item: ItemProtocolo, troca: TrocaDaTabela, valor: ValorPorCem): number | null {
  if (!item.calculo) return null;
  const criterio = item.calculo.igualarPor ?? "energia_kcal";
  const doPrincipal = valor(item.calculo.codigo, criterio);
  if (doPrincipal === null) return null;
  const r = porcaoEquivalente((doPrincipal * item.calculo.gramas) / 100, valor(troca.codigo, criterio), MEDIDA_GRAMA) as
    | { quantidade: number; gramas: number }
    | null;
  return r ? r.gramas : null;
}

const positivo = (n: unknown): n is number => typeof n === "number" && Number.isFinite(n) && n > 0;

/** Gramas virando medida caseira, de meia em meia: 175 g de kiwi de 76 g = 2,5 unidades. */
export function meiaEmMeia(gramas: number, medida: { gramas: number }): number {
  return Math.max(0.5, Math.round((gramas / medida.gramas) * 2) / 2);
}

export interface QuantidadeDaTroca {
  gramas: number;
  /** Na medida caseira; null quando a troca é em gramas. */
  quantidade: number | null;
  medida: NonNullable<TrocaDaTabela["medida"]> | null;
}

/**
 * A quantidade que vale na troca. Com medida caseira: a que a nutri escreveu
 * ("2 unidades") ou a conta convertida para a medida. Em gramas: a que ela
 * escreveu ou a da conta.
 */
export function quantidadeDaTroca(item: ItemProtocolo, troca: TrocaDaTabela, valor: ValorPorCem): QuantidadeDaTroca | null {
  if (!item.calculo) return null;
  const m = troca.medida && troca.medida.nome !== "g" && positivo(troca.medida.gramas) ? troca.medida : null;
  if (m) {
    let q: number | null = positivo(troca.quantidade) ? troca.quantidade : null;
    if (q === null) {
      const conta = gramasDaTrocaPelaConta(item, troca, valor);
      if (conta === null) return null;
      q = meiaEmMeia(conta, m);
    }
    return { gramas: Math.round(q * m.gramas * 10) / 10, quantidade: q, medida: m };
  }
  if (positivo(troca.gramas)) return { gramas: troca.gramas, quantidade: null, medida: null };
  const conta = gramasDaTrocaPelaConta(item, troca, valor);
  return conta === null ? null : { gramas: conta, quantidade: null, medida: null };
}

/**
 * A troca vira a principal e a principal vira troca ("agora ela prefere
 * batata a arroz"). A nova principal fica com a quantidade que a troca tinha
 * (na mesma medida); a antiga entra como primeira troca e passa a seguir a
 * conta. As outras trocas continuam, recalculadas pela nova principal.
 * Null quando a troca não tem quantidade (alimento sem dado na tabela).
 */
export function trocaViraPrincipal(item: ItemProtocolo, indice: number, valor: ValorPorCem): ItemProtocolo | null {
  const c = item.calculo;
  const troca = c?.trocas?.[indice];
  if (!c || !troca) return null;
  const q = quantidadeDaTroca(item, troca, valor);
  if (!q) return null;
  const antiga: TrocaDaTabela = {
    codigo: c.codigo,
    nomeTabela: c.nomeTabela,
    nome: item.alimento,
    ...(c.medida ? { medida: { ...c.medida } } : {}),
  };
  const outras = (c.trocas ?? []).filter((_, j) => j !== indice);
  const base: ItemProtocolo = {
    ...item,
    alimento: troca.nome,
    calculo: { ...c, codigo: troca.codigo, nomeTabela: troca.nomeTabela, trocas: [antiga, ...outras] },
  };
  return q.medida && q.quantidade !== null
    ? comMedida(base, q.quantidade, q.medida)
    : comMedida(base, q.gramas, { nome: "g", gramas: 1 });
}

/** Os gramas que valem na troca (para kcal e macros). */
export function gramasDaTroca(item: ItemProtocolo, troca: TrocaDaTabela, valor: ValorPorCem): number | null {
  return quantidadeDaTroca(item, troca, valor)?.gramas ?? null;
}

/** O que a paciente lê em "pode trocar por": as calculadas, depois as escritas. */
export function substituicoesDoItem(item: ItemProtocolo, valor: ValorPorCem): string[] {
  if (!item.calculo) return item.substituicoes;
  const calculadas = (item.calculo.trocas ?? []).map((t) => {
    const q = quantidadeDaTroca(item, t, valor);
    if (!q) return t.nome;
    if (q.medida && q.quantidade !== null) {
      const texto = textoDaMedida(q.quantidade, q.medida.nome, q.medida.plural);
      return `${t.nome} - ${texto} (${quantidadeDosGramas(q.gramas).replace("g", " g")})`;
    }
    return `${t.nome} - ${quantidadeDosGramas(q.gramas)}`;
  });
  return [...calculadas, ...trocasEscritasDe(item)];
}

// ---------------------------------------------------------------- etapa 3

/** A meta do dia: a prescrição da avaliação física mais recente que tem energia. */
export interface MetaDoDia {
  data: string;
  kcal: number;
  proteina: number | null;
  carboidrato: number | null;
  gordura: number | null;
  /** g/kg e o peso da avaliação, quando ela prescreveu assim. */
  ptnGKg: number | null;
  peso: number | null;
  /** Quanto cada macro é da energia (%), da mesma conta da avaliação. */
  percentual: { proteina: number | null; carboidrato: number | null; gordura: number | null };
}

/**
 * Não refaz conta nenhuma: usa a mesma `energiaEMacros` da tela da
 * avaliação, com os números que ela deixou lá. Sem energia (VET) na
 * avaliação, não há meta.
 */
export function metaDaAvaliacao(avaliacoes: { data: string; dados: DadosAvaliacao }[]): MetaDoDia | null {
  const ordem = [...avaliacoes].sort((a, b) => b.data.localeCompare(a.data));
  for (const a of ordem) {
    const d = a.dados;
    const e = energiaEMacros({
      peso: d.peso,
      tmb: d.tmb,
      fatorAtividade: d.fatorAtividade,
      ajusteEnergetico: d.ajusteEnergetico,
      vet: d.vet,
      ptnGKg: d.ptnGKg,
      lipGKg: d.lipGKg,
      ptnG: d.ptnG,
      lipG: d.lipG,
      choG: d.choG,
    });
    if (e.vetUsado === null || !(e.vetUsado > 0)) continue;
    const pct = (sigla: string) => e.macros.find((m) => m.sigla === sigla)?.percentual ?? null;
    return {
      data: a.data,
      kcal: e.vetUsado,
      proteina: e.ptnG,
      carboidrato: e.estourou ? null : e.choG,
      gordura: e.lipG,
      ptnGKg: d.ptnGKg !== null && d.peso !== null ? d.ptnGKg : null,
      peso: d.peso,
      percentual: { proteina: pct("PTN"), carboidrato: e.estourou ? null : pct("CHO"), gordura: pct("LIP") },
    };
  }
  return null;
}


/** Sexo, idade e peso da avaliação mais recente que os tem (para as DRIs e o g/kg). */
export interface PerfilDaPaciente {
  sexo: "feminino" | "masculino" | null;
  idade: number | null;
  peso: number | null;
}

export function perfilDaAvaliacao(avaliacoes: { data: string; dados: DadosAvaliacao }[]): PerfilDaPaciente {
  const ordem = [...avaliacoes].sort((a, b) => b.data.localeCompare(a.data));
  const primeiro = <T,>(f: (d: DadosAvaliacao) => T | null): T | null => {
    for (const a of ordem) {
      const v = f(a.dados);
      if (v !== null && v !== undefined) return v;
    }
    return null;
  };
  return { sexo: primeiro((d) => d.sexo), idade: primeiro((d) => d.idade), peso: primeiro((d) => d.peso) };
}

/**
 * Os alimentos da tabela que entram no dia, no formato do Cálculos (código +
 * gramas): a primeira opção de cada refeição, exatamente como o total do
 * dia (`totalDoDia`). Texto livre fica de fora: não tem alimento da tabela.
 */
export function itensDoPlano(conteudo: ConteudoProtocolo): { codigo: string; quantidade: number; medida: { nome: string; gramas: number } }[] {
  return conteudo.refeicoes.flatMap((r) =>
    (r.opcoes[0]?.itens ?? [])
      .filter((i) => i.calculo)
      .map((i) => ({ codigo: i.calculo!.codigo, quantidade: i.calculo!.gramas, medida: { nome: "g", gramas: 1 } })),
  );
}
