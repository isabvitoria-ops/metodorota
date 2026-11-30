/**
 * As contas do protocolo que calcula (juntar Cálculos e Protocolo, etapa 1).
 *
 * NADA DE FÓRMULA NOVA: valor por 100 g da tabela × gramas ÷ 100, a mesma
 * conta da aba Dieta do Cálculos. Os valores por 100 g vêm de fora
 * (`porCem`), para esta parte não depender de a tabela estar carregada e
 * poder ser testada sozinha.
 */
import type { ConteudoProtocolo, ItemProtocolo } from "@/central/types/protocolo";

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
