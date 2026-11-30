/**
 * Qual ficha do Cálculos confere o protocolo de cada paciente (aviso de
 * divergência, 30/11/2026).
 *
 * As fichas do Cálculos moram no navegador dela (`localStorage`), não no
 * banco. Então a escolha também mora aqui: funciona no aparelho onde a ficha
 * está, e em outro aparelho simplesmente não aparece aviso nenhum.
 */
import { lerFicha, listarFichas } from "@/central/calculos/motor/fichas.mjs";
import { gramasDoItem, normalizarRefeicao } from "@/central/calculos/motor/dieta.mjs";
import type { RefeicaoDaFicha } from "@/central/utils/divergenciaDoCalculo";
import type { ItemProtocolo, RefeicaoProtocolo } from "@/central/types/protocolo";
import { comMedida, itemDaTabela, substituicoesDoItem, type ValorPorCem } from "@/central/utils/calculoDoProtocolo";

const chave = (pacienteId: string) => `marvia-ficha-do-protocolo:${pacienteId}`;

export interface FichaParaConferir {
  id: string;
  nome: string;
  atualizadoEm: string | null;
}

export function fichasParaConferir(): FichaParaConferir[] {
  try {
    return (listarFichas() as { id: string; nome?: string; atualizadoEm?: string; dieta?: { refeicoes?: unknown[] } }[])
      .filter((f) => Array.isArray(f.dieta?.refeicoes) && f.dieta!.refeicoes!.length > 0)
      .map((f) => ({ id: f.id, nome: (f.nome ?? "").trim() || "Ficha sem nome", atualizadoEm: f.atualizadoEm ?? null }));
  } catch {
    return [];
  }
}

const semAcento = (t: string) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/\s+/g, " ").trim();

/**
 * A ficha que ela escolheu para esta paciente; sem escolha, a única ficha
 * com o mesmo nome dela. "" = não conferir.
 */
export function fichaDaPaciente(pacienteId: string, nomeDaPaciente: string, fichas: FichaParaConferir[]): string {
  try {
    const guardada = localStorage.getItem(chave(pacienteId));
    if (guardada !== null) return fichas.some((f) => f.id === guardada) || guardada === "" ? guardada : "";
  } catch {
    /* sem armazenamento: cai na sugestão pelo nome */
  }
  const iguais = fichas.filter((f) => semAcento(f.nome) === semAcento(nomeDaPaciente));
  return iguais.length === 1 ? iguais[0]!.id : "";
}

export function guardarFichaDaPaciente(pacienteId: string, fichaId: string) {
  try {
    localStorage.setItem(chave(pacienteId), fichaId);
  } catch {
    /* sem armazenamento, vale só enquanto a tela está aberta */
  }
}

/** As refeições da ficha, com os gramas de cada alimento já em conta. */
export function refeicoesDaFicha(fichaId: string): RefeicaoDaFicha[] | null {
  if (!fichaId) return null;
  try {
    const ficha = lerFicha(fichaId) as { dieta?: { refeicoes?: unknown[] } } | null;
    const refeicoes = ficha?.dieta?.refeicoes;
    if (!Array.isArray(refeicoes)) return null;
    return refeicoes.map((bruta) => {
      const r = normalizarRefeicao(bruta) as { nome: string; opcoes: { itens: ({ nome: string } | null)[] }[] };
      return {
        nome: r.nome,
        opcoes: r.opcoes.map((o) => ({
          itens: o.itens.map((i) => (i ? { nome: i.nome, gramas: gramasDoItem(i) as number } : null)),
        })),
      };
    });
  } catch {
    return null;
  }
}

/**
 * A ficha do Cálculos virando refeições do protocolo (etapa 3): cada
 * refeição, cada opção, cada alimento com os gramas (ou a medida caseira)
 * e os substitutos como trocas calculadas, pelo mesmo critério da ficha.
 * O nome que ela vê começa igual ao da tabela; a nutri ajusta. Alimento
 * vazio da ficha fica de fora. Vai para o RASCUNHO: nada é publicado aqui.
 */
export function protocoloDaFicha(fichaId: string, valor: ValorPorCem): RefeicaoProtocolo[] | null {
  if (!fichaId) return null;
  let refeicoes: unknown[] | undefined;
  try {
    refeicoes = (lerFicha(fichaId) as { dieta?: { refeicoes?: unknown[] } } | null)?.dieta?.refeicoes;
  } catch {
    return null;
  }
  if (!Array.isArray(refeicoes)) return null;
  return refeicoesDaFichaBruta(refeicoes, valor);
}

interface ItemDaFichaBruto {
  codigo: string;
  nome: string;
  quantidade: number;
  medida: { nome: string; gramas: number };
  substitutos?: { codigo: string; nome: string }[];
  igualarPor?: string;
}

/** A conversão em si, sem ler o navegador (para o teste). */
export function refeicoesDaFichaBruta(refeicoes: unknown[], valor: ValorPorCem): RefeicaoProtocolo[] {
  return refeicoes.map((bruta) => {
    const r = normalizarRefeicao(bruta) as {
      nome: string;
      horario: string;
      opcoes: { rotulo: string; itens: (ItemDaFichaBruto | null)[] }[];
    };
    const varias = r.opcoes.length > 1;
    return {
      nome: r.nome,
      ...(r.horario ? { horario: r.horario } : {}),
      opcoes: r.opcoes.map((o) => ({
        rotulo: varias ? o.rotulo : "",
        notas: [],
        itens: o.itens.filter((i): i is ItemDaFichaBruto => !!i && i.codigo !== undefined && i.codigo !== null).map((i) => itemDaFicha(i, valor)),
      })),
    };
  });
}

function itemDaFicha(i: ItemDaFichaBruto, valor: ValorPorCem): ItemProtocolo {
  const codigo = String(i.codigo);
  const nome = i.nome.trim() || codigo;
  const base = itemDaTabela(codigo, nome, gramasDoItem(i) as number);
  const comQuantidade = i.medida.nome !== "g" && i.medida.gramas !== 1 ? comMedida(base, i.quantidade, i.medida) : base;
  const trocas = (i.substitutos ?? []).map((s) => ({ codigo: String(s.codigo), nomeTabela: s.nome || String(s.codigo), nome: s.nome || String(s.codigo) }));
  if (trocas.length === 0) return comQuantidade;
  const comTrocas: ItemProtocolo = {
    ...comQuantidade,
    calculo: { ...comQuantidade.calculo!, trocas, trocasEscritas: [], ...(i.igualarPor ? { igualarPor: i.igualarPor } : {}) },
  };
  return { ...comTrocas, substituicoes: substituicoesDoItem(comTrocas, valor) };
}
