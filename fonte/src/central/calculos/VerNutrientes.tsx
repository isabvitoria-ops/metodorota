import { MACROS_DETALHE, MICROS } from "./nutrientes";
import { mostrar, somaDoNutriente, type ItemDaDieta } from "./tabela";

/**
 * "Ver nutrientes" de uma opção ou de um alimento (análise MARVIA ×
 * Amplinutri, R11): energia padronizada e a da tabela, macros, fibra e os
 * micronutrientes que as tabelas trazem. Total parcial honesto (R5): ao lado
 * de cada um, quantos alimentos têm o dado; o que falta não vira zero.
 */
export function VerNutrientes({ titulo, itens }: { titulo: string; itens: ItemDaDieta[] }) {
  const linhas = [...MACROS_DETALHE, ...MICROS].map((n) => ({ ...n, ...somaDoNutriente(itens, n.chave) }));
  return (
    <div className="c-ver-nutrientes">
      <p className="c-ver-nutrientes-titulo">{titulo}</p>
      <div className="c-calc-rolagem">
        <table className="c-calc-macros-tabela c-cx-micros">
          <thead>
            <tr>
              <th scope="col">Nutriente</th>
              <th scope="col">Quantidade</th>
              {itens.length > 1 && <th scope="col">Com o dado</th>}
            </tr>
          </thead>
          <tbody>
            {linhas.map((l) => (
              <tr key={l.chave}>
                <th scope="row">{l.nome}</th>
                <td>
                  {l.total === null ? (l.tracos ? "Tr" : "—") : `${mostrar(l.total, l.casas)} ${l.unidade}`}
                  {l.faltando && itens.length > 1 ? " *" : ""}
                </td>
                {itens.length > 1 && <td>{`${itens.length - l.faltando - l.tracos} de ${itens.length}`}</td>}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
