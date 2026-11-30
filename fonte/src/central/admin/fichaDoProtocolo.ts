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
