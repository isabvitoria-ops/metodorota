/**
 * "Nutrientes do dia × recomendações (DRIs)": a mesma tabela no Cálculos e
 * no Plano alimentar (juntar Cálculos e Protocolo, aprovado em 30/11/2026).
 * Uma peça só para as duas telas nunca darem números diferentes.
 *
 * Regras de soma iguais às do Cálculos: o que a tabela não traz não entra
 * como zero (marca *), o traço da TACO (Tr) não soma, e "com o dado" diz
 * em quantos alimentos o valor existe.
 */
import type { ReactNode } from "react";
import { ROTULO_DA_SITUACAO, situacao, type Sexo } from "./nutrientes";
import { nutrientesDoDia } from "./nutrientesDoDia";
import { mostrar, somaDoNutriente, type ItemDaDieta } from "./tabela";

export function TabelaDeNutrientes({
  itens,
  sexo,
  idade,
  energiaKcal,
  semPerfil,
  nota,
  aberta,
  id,
}: {
  itens: ItemDaDieta[];
  sexo: Sexo | null;
  idade: number | null;
  /** Energia do dia, para a gordura saturada em % da energia. */
  energiaKcal: number | null;
  /** O que dizer quando falta sexo ou idade (19 anos ou mais). */
  semPerfil: ReactNode;
  nota?: ReactNode;
  aberta?: boolean;
  id?: string;
}) {
  const micros = nutrientesDoDia(itens, sexo, idade);
  const saturadaPct = energiaKcal ? (((somaDoNutriente(itens, "ag_saturados").total ?? 0) * 9) / energiaKcal) * 100 : null;
  const algumMicro = micros.some((m) => m.total !== null);
  return (
    <details className="c-cx-detalhe" open={aberta ?? algumMicro} id={id}>
      <summary>Nutrientes do dia × recomendações (DRIs)</summary>
      {idade === null || idade < 19 ? (
        <p className="c-calc-dica">{semPerfil}</p>
      ) : (
        <p className="c-calc-dica">
          Referências para {sexo === "masculino" ? "homem" : "mulher"} de {idade} anos (NASEM; sódio e potássio 2019; cálcio e vitamina D 2011).
          Gestantes e lactantes têm valores próprios, que não estão aqui.
        </p>
      )}
      {itens.length === 0 ? (
        <p className="c-calc-dica">Monte as refeições para ver os micronutrientes.</p>
      ) : (
        <>
          <div className="c-calc-rolagem">
            <table className="c-calc-macros-tabela c-cx-micros">
              <thead>
                <tr>
                  <th scope="col">Nutriente</th>
                  <th scope="col">No dia</th>
                  <th scope="col">Recomendado</th>
                  <th scope="col">Limite (UL)</th>
                  <th scope="col">% atingido</th>
                  <th scope="col">Com o dado</th>
                </tr>
              </thead>
              <tbody>
                {micros.map((m) => {
                  const st = situacao(m.total, m.ref);
                  const comDado = itens.length - m.faltando - m.tracos;
                  return (
                    <tr key={m.chave} className={st ? `c-dri-${st}` : undefined}>
                      <th scope="row">{m.nome}</th>
                      <td>
                        {m.total === null ? (m.tracos ? "Tr" : "—") : `${mostrar(m.total, m.casas)} ${m.unidade}`}
                        {m.faltando ? " *" : ""}
                      </td>
                      <td>{m.ref?.recomendado != null ? `${mostrar(m.ref.recomendado, m.ref.recomendado % 1 ? 1 : 0)} ${m.unidade} (${m.ref.tipo})` : "—"}</td>
                      <td>{m.ref?.limiteRotulo ?? (m.chave === "ag_saturados" ? "< 10% da energia" : m.chave === "colesterol" ? "o menor possível" : "—")}</td>
                      <td>
                        {m.chave === "ag_saturados" && saturadaPct !== null
                          ? `${mostrar(saturadaPct, 0)}% da energia${saturadaPct >= 10 ? " · acima" : ""}`
                          : m.total !== null && m.ref?.recomendado
                            ? `${mostrar((m.total / m.ref.recomendado) * 100, 0)}%${st ? ` · ${ROTULO_DA_SITUACAO[st]}` : ""}`
                            : st === "acima-do-limite"
                              ? ROTULO_DA_SITUACAO[st]
                              : "—"}
                      </td>
                      <td>{itens.length ? `${comDado} de ${itens.length}` : "—"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {nota && (
            <p className="c-calc-dica" style={{ marginTop: 8 }}>
              {nota}
            </p>
          )}
        </>
      )}
    </details>
  );
}
