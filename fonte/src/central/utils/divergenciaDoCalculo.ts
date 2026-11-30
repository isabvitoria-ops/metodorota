/**
 * O aviso de quando o texto do protocolo e a ficha do Cálculos não batem
 * (pedido dela em 30/11/2026, da auditoria Amplinutri; 15% veio de lá e
 * ela manteve).
 *
 * O protocolo é texto livre ("Arroz cozido · 150g") e a ficha do Cálculos é
 * conta (quantidade × gramas da medida). Ela passa de um para o outro à
 * mão, e um 150 no lugar de 120 chegava à paciente sem ninguém ver.
 *
 * COMPARA SÓ O QUE DÁ PARA COMPARAR COM CERTEZA:
 *   * refeição com o MESMO nome nas duas;
 *   * alimento cujo nome casa (todas as palavras de um estão no outro:
 *     "Arroz cozido" casa com "Arroz, tipo 1, cozido");
 *   * quantidade com gramas escritos no protocolo ("150g", "2 fatias - 50g").
 * O resto fica quieto: um aviso errado ensinaria a ignorar os certos.
 * Nada aqui muda o protocolo nem a ficha; o aviso é só para ela.
 */
export const LIMITE_DE_DIVERGENCIA = 0.15;

/** Os gramas escritos no texto: "150g", "2 fatias - 50 g", "0,2 kg". */
export function gramasDoTexto(texto: string | null | undefined): number | null {
  const m = /(\d+(?:[.,]\d+)?)\s*(kg|g|gr|gramas?)(?![a-zà-ú])/i.exec(texto ?? "");
  if (!m) return null;
  const n = Number(m[1]!.replace(",", "."));
  if (!Number.isFinite(n) || n <= 0) return null;
  return m[2]!.toLowerCase() === "kg" ? n * 1000 : n;
}

const VAZIAS = new Set(["de", "do", "da", "dos", "das", "com", "sem", "e", "em", "ao", "na", "no", "tipo", "para"]);

function semAcento(t: string): string {
  return t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
}

/** As palavras que importam do nome, no singular simples. */
export function palavrasDoNome(nome: string): string[] {
  return semAcento(nome)
    .split(/[^a-z]+/)
    .filter((p) => p.length >= 2 && !VAZIAS.has(p))
    .map((p) => (p.length > 3 && p.endsWith("s") ? p.slice(0, -1) : p));
}

export function nomesCasam(a: string, b: string): boolean {
  const pa = palavrasDoNome(a);
  const pb = palavrasDoNome(b);
  if (pa.length === 0 || pb.length === 0) return false;
  const contido = (x: string[], y: string[]) => x.every((p) => y.includes(p));
  return contido(pa, pb) || contido(pb, pa);
}

export interface ItemDoTexto {
  alimento: string;
  quantidade: string;
  escolhaUm?: boolean;
}
export interface RefeicaoDoTexto {
  nome: string;
  opcoes: { itens: ItemDoTexto[] }[];
}
export interface RefeicaoDaFicha {
  nome: string;
  opcoes: { itens: ({ nome: string; gramas: number } | null)[] }[];
}

export interface Divergencia {
  refeicao: number;
  opcao: number;
  item: number;
  refeicaoNome: string;
  alimento: string;
  noTexto: number;
  naFicha: number;
  /** 0,25 = 25% de diferença, em relação à ficha. */
  diferenca: number;
}

/** As gramas da ficha que casam com o alimento, na opção de mesmo número primeiro. */
function gramasNaFicha(refeicao: RefeicaoDaFicha, iOpcao: number, alimento: string): number | null {
  const achar = (itens: ({ nome: string; gramas: number } | null)[]) => {
    const valores = [
      ...new Set(itens.filter((x): x is { nome: string; gramas: number } => !!x && x.gramas > 0 && nomesCasam(alimento, x.nome)).map((x) => x.gramas)),
    ];
    // Dois alimentos que casam com gramas diferentes: não dá para saber qual é.
    return valores.length === 1 ? valores[0]! : valores.length > 1 ? NaN : null;
  };
  const mesma = refeicao.opcoes[iOpcao];
  if (mesma) {
    const g = achar(mesma.itens);
    if (g !== null) return Number.isNaN(g) ? null : g;
  }
  const g = achar(refeicao.opcoes.flatMap((o) => o.itens));
  return g === null || Number.isNaN(g) ? null : g;
}

export function divergencias(
  protocolo: RefeicaoDoTexto[],
  ficha: RefeicaoDaFicha[],
  limite = LIMITE_DE_DIVERGENCIA,
): Divergencia[] {
  const saida: Divergencia[] = [];
  protocolo.forEach((refeicao, iR) => {
    const daFicha = ficha.find((r) => semAcento(r.nome).trim() === semAcento(refeicao.nome).trim());
    if (!daFicha) return;
    refeicao.opcoes.forEach((opcao, iO) => {
      opcao.itens.forEach((item, iI) => {
        if (item.escolhaUm) return;
        const noTexto = gramasDoTexto(item.quantidade);
        if (noTexto === null) return;
        const naFicha = gramasNaFicha(daFicha, iO, item.alimento);
        if (naFicha === null) return;
        const diferenca = Math.abs(noTexto - naFicha) / naFicha;
        if (diferenca > limite + 1e-9) {
          saida.push({ refeicao: iR, opcao: iO, item: iI, refeicaoNome: refeicao.nome, alimento: item.alimento, noTexto, naFicha, diferenca });
        }
      });
    });
  });
  return saida;
}

/** "25%" — arredondado, sem casa decimal. */
export function porcentagem(d: number): string {
  return `${Math.round(d * 100)}%`;
}

/** Arredonda as gramas da ficha (90,00000001 g vira 90). */
export function gramasEmTexto(g: number): string {
  return `${Math.round(g * 10) / 10}`.replace(".", ",") + "g";
}
