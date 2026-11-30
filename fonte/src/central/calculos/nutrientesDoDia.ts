import { MICROS, referenciaDe, type Sexo } from "./nutrientes";
import { somaDoNutriente, type ItemDaDieta } from "./tabela";

const MACROS_COM_DRI = [
  { chave: "proteina", nome: "Proteína", unidade: "g", casas: 1 },
  { chave: "carboidrato", nome: "Carboidrato total", unidade: "g", casas: 1 },
  { chave: "fibra_alimentar", nome: "Fibra", unidade: "g", casas: 1 },
];

/** Os nutrientes do dia, cada um com a soma e a referência da DRI (mesma regra no Cálculos e no Plano alimentar). */
export function nutrientesDoDia(itens: ItemDaDieta[], sexo: Sexo | null, idade: number | null) {
  return [...MACROS_COM_DRI, ...MICROS].map((m) => ({ ...m, ...somaDoNutriente(itens, m.chave), ref: referenciaDe(m.chave, sexo, idade) }));
}
