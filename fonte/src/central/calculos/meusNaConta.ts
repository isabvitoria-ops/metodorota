/**
 * Os alimentos dela na conta (juntar Cálculos e Protocolo, etapa 3; tabela
 * `alimentos_da_nutri`, 0112).
 *
 * O Cálculos continua lendo os alimentos do navegador, como sempre; a conta
 * passa a ser a cópia que não some e que aparece em qualquer aparelho:
 *
 *   * ao abrir, o que está na conta vem para o navegador (mesmo id, então
 *     fichas e protocolos que já usam o alimento continuam achando);
 *   * cadastrar, editar ou apagar no Cálculos faz o mesmo na conta;
 *   * os que existiam só neste navegador vão para a conta com um toque
 *     ("Levar para a minha conta"). Nada é apagado do navegador.
 */
import { repositorio } from "@/central/dados/repositorio";
import { listarAlimentos, salvarAlimento } from "./motor/meusAlimentos.mjs";
import { base } from "./tabela";

type Meu = { id: string } & Record<string, unknown>;

/**
 * Traz os da conta para o navegador. Devolve os ids que estão na conta:
 * quem não está nela está "só neste navegador".
 */
export async function trazerDaConta(): Promise<Set<string>> {
  const remotos = await repositorio.alimentosDaNutri();
  let mudou = false;
  for (const r of remotos) {
    try {
      const local = (listarAlimentos() as Meu[]).find((a) => a.id === r.id);
      const novo = salvarAlimento({ ...r.dados, id: r.id }) as Meu;
      if (!local || JSON.stringify(local) !== JSON.stringify(novo)) mudou = true;
    } catch {
      /* um alimento ilegível na conta não impede os outros */
    }
  }
  if (mudou) base.remontar();
  return new Set(remotos.map((r) => r.id));
}

/** Leva para a conta os que estão só neste navegador. Devolve os ids que foram. */
export async function levarParaAConta(): Promise<string[]> {
  const ids = new Set((await repositorio.alimentosDaNutri()).map((r) => r.id));
  const faltam = (listarAlimentos() as Meu[]).filter((a) => !ids.has(a.id));
  for (const a of faltam) await repositorio.salvarAlimentoDaNutri({ id: a.id, dados: a });
  return faltam.map((a) => a.id);
}

/** Depois de cadastrar ou editar no Cálculos: a mesma coisa na conta. */
export function guardarNaConta(alimento: Meu): Promise<void> {
  return repositorio.salvarAlimentoDaNutri({ id: alimento.id, dados: alimento });
}

/** Depois de apagar no Cálculos: apaga da conta também. */
export function apagarDaConta(id: string): Promise<void> {
  return repositorio.excluirAlimentoDaNutri(id);
}
