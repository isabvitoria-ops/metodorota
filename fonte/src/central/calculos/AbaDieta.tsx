/**
 * A dieta: refeições, total do dia (macros) e — novo — os micronutrientes
 * do dia, com os dados que as tabelas já trazem. Regras de soma iguais às de
 * nutri/: valor que a tabela não traz não entra como zero (marca *), e o
 * traço da TACO (Tr) não soma nem deixa o total incompleto.
 */
import { useEffect, useState } from "react";
import { FolhaDeDocumento } from "@/central/components/FolhaDeDocumento";
import { porGramas, porQuilo } from "./motor/calculos.mjs";
import { distribuicaoPadronizada } from "./motor/energia.mjs";
import { MICROS, ROTULO_DA_SITUACAO, referenciaDe, situacao, type Sexo } from "./nutrientes";
import { MEDIDA_GRAMA, gramasDoItem, itensDoDia, normalizarRefeicao, refeicaoNova } from "./motor/dieta.mjs";
import type { Dieta, Refeicao } from "./estado";
import { CartaoRefeicao, MACROS, type SugestaoAberta } from "./Refeicao";
import { MeusAlimentos } from "./MeusAlimentos";
import {
  alimentoPorId,
  base,
  medidasComAGuardada,
  mostrar,
  num,
  porcaoDoSubstituto,
  porcaoEmTexto,
  somaDoNutriente,
  valorDe,
  type ItemDaDieta,
  type Medida,
} from "./tabela";
import { Avisos, BotaoConfirmar, CampoTexto, Grade, Pares, Secao } from "./ui";

/** A dieta em texto, para colar no WhatsApp — com TODAS as opções. */
function textoDaDieta(nome: string, dieta: Dieta): string {
  const linhas: string[] = [];
  if (nome.trim()) linhas.push(nome.trim(), "");
  for (const r of dieta.refeicoes) {
    if (!r.opcoes.some((o) => o.itens.length)) continue;
    linhas.push(`${r.horario ? `${r.horario} · ` : ""}${r.nome.toUpperCase()}`);
    r.opcoes.forEach((opcao, i) => {
      if (!opcao.itens.length) return;
      if (r.opcoes.length > 1) linhas.push(`  [${opcao.rotulo}]`);
      for (const item of opcao.itens) {
        const a = alimentoPorId(item.codigo);
        const g = gramasDoItem(item);
        const kcal = a ? (porGramas(valorDe(a, "energia_kcal"), g) as number | null) : null;
        linhas.push(`    ${a ? a.nome : item.nome} — ${porcaoEmTexto(item.quantidade, item.medida, g)}${kcal !== null ? ` · ${mostrar(kcal, 0)} kcal` : ""}`);
        for (const sub of item.substitutos ?? []) {
          const porcao = porcaoDoSubstituto(item, sub);
          if (!porcao) continue;
          const troca = alimentoPorId(sub.codigo);
          linhas.push(`      ou ${troca ? troca.nome : sub.nome} — ${porcaoEmTexto(porcao.quantidade, sub.medida, porcao.gramas)}`);
        }
      }
      if (i < r.opcoes.length - 1 && r.opcoes[i + 1]!.itens.length) linhas.push("    — ou —");
    });
    linhas.push("");
  }
  return linhas.join("\n");
}

/**
 * O rascunho para imprimir: todas as refeições e TODAS as opções, com a
 * porção, os gramas, os macros e as trocas — do jeito que ela passa depois
 * para o Protocolo. A ferramenta antiga tinha "Imprimir / PDF"; esta voltou
 * a ter. Fica escondido na tela e é a única coisa que sai na impressão.
 */
function RascunhoParaImprimir({
  nome,
  dieta,
  totais,
}: {
  nome: string;
  dieta: Dieta;
  totais: [string, string][];
}) {
  const cel = (codigo: string, chave: string, g: number, casas: number) => {
    const a = alimentoPorId(codigo);
    const v = a ? (porGramas(valorDe(a, chave), g) as number | null) : null;
    return mostrar(v, casas);
  };
  return (
    // A folha que o app já usa para os PDFs: fica fora da tela e é a única
    // coisa que vai para o papel.
    <FolhaDeDocumento
      titulo={`Rascunho da dieta${nome.trim() ? ` — ${nome.trim()}` : ""}`}
    >
      <div className="c-calc-impressao">
        <h1>Rascunho da dieta{nome.trim() ? ` · ${nome.trim()}` : ""}</h1>
        <p className="c-calc-impressao-sub">
          {new Date().toLocaleDateString("pt-BR")} · rascunho de trabalho, não é
          o protocolo da paciente
        </p>
        {dieta.refeicoes
          .filter((r) => r.opcoes.some((o) => o.itens.length))
          .map((r, iR) => (
            <section key={iR}>
              <h2>
                {r.horario ? `${r.horario} · ` : ""}
                {r.nome}
              </h2>
              {r.opcoes
                .filter((o) => o.itens.length)
                .map((o, iO) => (
                  <table key={iO}>
                    <thead>
                      <tr>
                        <th>
                          {r.opcoes.filter((x) => x.itens.length).length > 1
                            ? o.rotulo
                            : "Alimento"}
                        </th>
                        <th>Porção</th>
                        <th>kcal</th>
                        <th>CHO</th>
                        <th>PTN</th>
                        <th>LIP</th>
                      </tr>
                    </thead>
                    <tbody>
                      {o.itens.map((item, iI) => {
                        const a = alimentoPorId(item.codigo);
                        const g = gramasDoItem(item);
                        return [
                          <tr key={`i${iI}`}>
                            <td>{a ? a.nome : item.nome}</td>
                            <td>
                              {porcaoEmTexto(item.quantidade, item.medida, g)}
                            </td>
                            <td>{cel(item.codigo, "energia_kcal", g, 0)}</td>
                            <td>{cel(item.codigo, "carboidrato", g, 1)}</td>
                            <td>{cel(item.codigo, "proteina", g, 1)}</td>
                            <td>{cel(item.codigo, "lipideos", g, 1)}</td>
                          </tr>,
                          ...(item.substitutos ?? []).map((sub, iS) => {
                            const porcao = porcaoDoSubstituto(item, sub);
                            if (!porcao) return null;
                            const troca = alimentoPorId(sub.codigo);
                            return (
                              <tr
                                key={`s${iI}-${iS}`}
                                className="c-calc-impressao-troca"
                              >
                                <td>ou {troca ? troca.nome : sub.nome}</td>
                                <td>
                                  {porcaoEmTexto(
                                    porcao.quantidade,
                                    sub.medida,
                                    porcao.gramas,
                                  )}
                                </td>
                                <td colSpan={4} />
                              </tr>
                            );
                          }),
                        ];
                      })}
                    </tbody>
                  </table>
                ))}
            </section>
          ))}
        <h2>Total do dia (opção aberta de cada refeição)</h2>
        <p>{totais.map(([k, v]) => `${k}: ${v}`).join(" · ")}</p>
      </div>
    </FolhaDeDocumento>
  );
}

/**
 * A medida guardada é reencontrada pelo nome e acompanha a lista atual (se
 * ela mudou o scoop de 30 para 32 g, vale 32). A ferramenta antiga fazia isto
 * ao desenhar; aqui é feito uma vez, ao abrir, e gravado.
 */
function comMedidasAtuais(d: Dieta): Dieta {
  const ajustar = (codigo: string, medida: { nome: string; gramas: number }) => {
    const lista = medidasComAGuardada(codigo, medida);
    const achada: Medida = lista.find((m) => m.nome.toLowerCase() === String(medida?.nome ?? "").toLowerCase()) ?? lista[0] ?? (MEDIDA_GRAMA as Medida);
    return { nome: achada.nome, gramas: achada.gramas, ...(achada.ref ? { ref: achada.ref } : {}) };
  };
  const copia: Dieta = JSON.parse(JSON.stringify(d));
  for (const r of copia.refeicoes)
    for (const o of r.opcoes)
      for (const it of o.itens as ItemDaDieta[]) {
        const m = ajustar(it.codigo, it.medida);
        if (m.nome !== it.medida?.nome || m.gramas !== it.medida?.gramas) it.medida = m;
        for (const sub of it.substitutos ?? []) sub.medida = ajustar(sub.codigo, sub.medida);
      }
  return copia;
}

export function AbaDieta({
  nome,
  dieta,
  mudarDieta,
  corpo = {},
}: {
  nome: string;
  dieta: Dieta;
  mudarDieta: (f: (d: Dieta) => Dieta) => void;
  /** A composição corporal da ficha: sexo e idade escolhem as DRIs (R11). */
  corpo?: Record<string, string>;
}) {
  const [pronta, definirPronta] = useState(base.alimentos.length > 0);
  const [erro, definirErro] = useState<string | null>(null);
  const [versao, definirVersao] = useState(0);
  const [sugestao, definirSugestao] = useState<SugestaoAberta | null>(null);
  const [copiado, definirCopiado] = useState(false);

  useEffect(() => {
    let vivo = true;
    base
      .carregar()
      .then(() => vivo && definirPronta(true))
      .catch(() => vivo && definirErro("Não consegui carregar a tabela de alimentos. Recarregue a página; se continuar, me avise."));
    return () => {
      vivo = false;
    };
  }, []);

  // Medidas atualizadas: ao carregar a base, ao trocar de ficha e quando ela cria ou edita medida.
  const chaveDaDieta = JSON.stringify(dieta.refeicoes.map((r) => r.opcoes.map((o) => o.itens.map((i) => [i.codigo, i.medida?.nome, i.medida?.gramas]))));
  useEffect(() => {
    if (!pronta) return;
    const nova = comMedidasAtuais(dieta);
    if (JSON.stringify(nova) !== JSON.stringify(dieta)) mudarDieta(() => nova);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pronta, versao, chaveDaDieta]);

  const editar = (f: (d: Dieta) => void) =>
    mudarDieta((d) => {
      const copia: Dieta = JSON.parse(JSON.stringify(d));
      f(copia);
      return copia;
    });

  if (erro) return <Avisos linhas={[erro]} tom="erro" />;
  if (!pronta) return <p className="c-calc-espera">Carregando as tabelas de alimentos…</p>;

  // ---- total do dia: só a opção aberta de cada refeição ----
  const todos = itensDoDia(dieta.refeicoes) as ItemDaDieta[];
  const soma: Record<string, number | null> = {};
  const incompleto: Record<string, boolean> = {};
  let faltouAlgo = 0;
  let tracosNoDia = 0;
  for (const [chave] of MACROS) {
    const { total, faltando, tracos } = somaDoNutriente(todos, chave);
    soma[chave] = total;
    incompleto[chave] = faltando > 0;
    faltouAlgo += faltando;
    tracosNoDia += tracos;
  }
  const marca = (chave: string) => (incompleto[chave] ? " *" : "");
  const peso = Math.max(0, num(dieta.peso));
  const meta = Math.max(0, num(dieta.meta));
  // R4: a % é sobre o MESMO total da energia padronizada (soma = 100%).
  const dist = distribuicaoPadronizada({
    proteina: soma.proteina ?? null,
    lipideos: soma.lipideos ?? null,
    carboidratoDisponivel: soma.carboidrato_disponivel ?? null,
    fibra: soma.fibra_alimentar ?? null,
    alcool: 0,
  }) as Record<string, number> | null;
  const gramas = (v: number | null, chave: string) => (v === null ? "—" : `${mostrar(v, 1)} g${marca(chave)}`);
  const apoio = (chave: string, valor: number | null) =>
    dist ? `${mostrar(dist[chave], 0)}%` + (peso ? ` · ${mostrar(porQuilo(valor, peso) as number | null, 1)} g/kg` : "") : "";

  // R11: os nutrientes do dia × DRIs, pelo sexo e idade da ficha.
  const sexo: Sexo | null = corpo["c-sexo"] === "masculino" ? "masculino" : corpo["c-sexo"] === "feminino" || !corpo["c-sexo"] ? "feminino" : null;
  const idade = num(corpo["c-idade"]) || null;
  const comDri = (chave: string) => referenciaDe(chave, sexo, idade);
  const macrosComDri = [
    { chave: "proteina", nome: "Proteína", unidade: "g", casas: 1 },
    { chave: "carboidrato", nome: "Carboidrato total", unidade: "g", casas: 1 },
    { chave: "fibra_alimentar", nome: "Fibra", unidade: "g", casas: 1 },
  ];
  const micros = [...macrosComDri, ...MICROS].map((m) => ({ ...m, ...somaDoNutriente(todos, m.chave), ref: comDri(m.chave) }));
  const saturadaPct =
    dist && soma.energia_kcal ? (((somaDoNutriente(todos, "ag_saturados").total ?? 0) * 9) / (soma.energia_kcal as number)) * 100 : null;
  const algumMicro = micros.some((m) => m.total !== null);
  const r = base.resumo;

  return (
    <div className="c-calc">
      <AvisoDaEnergiaPadronizada />
      <Secao numero={1} titulo="Paciente">
        <Grade>
          <CampoTexto rotulo="Peso (kg) — para o g/kg" valor={dieta.peso} placeholder="65" aoMudar={(v) => mudarDieta((d) => ({ ...d, peso: v }))} invalido={num(dieta.peso) < 0} />
          <CampoTexto rotulo="Meta de calorias (opcional)" valor={dieta.meta} placeholder="1600" aoMudar={(v) => mudarDieta((d) => ({ ...d, meta: v }))} invalido={num(dieta.meta) < 0} />
        </Grade>
      </Secao>

      <Secao
        numero={2}
        titulo="Refeições"
        dica="Busque o alimento e aperte Enter. A opção aberta de cada refeição é a que entra no total do dia."
        acoes={
          <BotaoConfirmar
            rotulo="Limpar dieta"
            pergunta="Limpar mesmo?"
            titulo="A avaliação física desta ficha continua."
            aoConfirmar={() => {
              mudarDieta(() => ({ peso: "", meta: "", refeicoes: [normalizarRefeicao(refeicaoNova("Café da manhã", "07:00")) as Refeicao] }));
              definirSugestao(null);
            }}
          />
        }
      >
        <div className="c-cx-refeicoes">
          {dieta.refeicoes.map((refeicao, iR) => (
            <CartaoRefeicao
              key={iR}
              refeicao={refeicao}
              iR={iR}
              editar={editar}
              sugestao={sugestao}
              definirSugestao={definirSugestao}
              aoMudarMedidas={() => definirVersao((v) => v + 1)}
            />
          ))}
        </div>
        <button type="button" className="c-botao c-botao-secundario c-calc-preencher" onClick={() => editar((d) => void d.refeicoes.push(refeicaoNova() as Refeicao))}>
          + Nova refeição
        </button>
      </Secao>

      <Secao numero={3} titulo="Total do dia">
        <Pares
          itens={[
            [
              "Calorias",
              mostrar(soma.energia_kcal, 0) + marca("energia_kcal"),
              meta && soma.energia_kcal !== null && soma.energia_kcal !== undefined
                ? `meta ${mostrar(meta, 0)} · ${mostrar(Math.abs(soma.energia_kcal - meta), 0)} ${soma.energia_kcal >= meta ? "acima" : "abaixo"}`
                : "",
            ],
            ["Carboidrato disponível", gramas(soma.carboidrato_disponivel ?? null, "carboidrato_disponivel"), apoio("carboidrato", soma.carboidrato_disponivel ?? null)],
            ["Carboidrato total", gramas(soma.carboidrato ?? null, "carboidrato"), "disponível + fibra"],
            ["Proteína", gramas(soma.proteina ?? null, "proteina"), apoio("proteina", soma.proteina ?? null)],
            ["Gordura", gramas(soma.lipideos ?? null, "lipideos"), apoio("lipideo", soma.lipideos ?? null)],
            ["Fibra", gramas(soma.fibra_alimentar ?? null, "fibra_alimentar"), dist ? `${mostrar(dist.fibra, 0)}% (2 kcal/g)` : ""],
          ]}
        />
        <p className="c-calc-dica" style={{ marginTop: 8 }}>
          Energia = 4 × proteína + 9 × gordura + 4 × carboidrato disponível + 2 × fibra, em todo alimento e em todas as tabelas. A % é sobre esse
          mesmo total. Passe o dedo ou o mouse na caloria de um alimento para ver a energia que a tabela traz.
        </p>
        {faltouAlgo > 0 && (
          <Avisos
            linhas={[
              `${faltouAlgo} ${faltouAlgo === 1 ? "valor não existe" : "valores não existem"} na tabela para os alimentos escolhidos (marcados com *). Eles não entraram como zero — o total está incompleto nesses nutrientes, e é bom saber disso antes de fechar a prescrição.`,
            ]}
          />
        )}
        {tracosNoDia > 0 && (
          <p className="c-calc-dica" style={{ marginTop: 10 }}>
            {tracosNoDia} {tracosNoDia === 1 ? "valor é" : "valores são"} <strong>Tr</strong> (traço, na TACO): presente em quantidade
            mínima, sem número para somar. Não entram no total e não o deixam incompleto.
          </p>
        )}

        <details className="c-cx-detalhe" open={algumMicro}>
          <summary>Nutrientes do dia × recomendações (DRIs)</summary>
          {idade === null || idade < 19 ? (
            <p className="c-calc-dica">
              Para comparar com as recomendações, preencha o <strong>sexo</strong> e a <strong>idade</strong> (19 anos ou mais) na aba Composição
              corporal desta ficha.
            </p>
          ) : (
            <p className="c-calc-dica">
              Referências para {sexo === "masculino" ? "homem" : "mulher"} de {idade} anos (NASEM; sódio e potássio 2019; cálcio e vitamina D 2011).
              Gestantes e lactantes têm valores próprios, que não estão aqui.
            </p>
          )}
          {todos.length === 0 ? (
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
                      const comDado = todos.length - m.faltando - m.tracos;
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
                          <td>{todos.length ? `${comDado} de ${todos.length}` : "—"}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <p className="c-calc-dica" style={{ marginTop: 8 }}>
                Os mesmos dados das tabelas, somados com a mesma regra: o que a tabela não traz não entra como zero (*), e “com o
                dado” diz em quantos alimentos ele existe. O IBGE só traz os macros; a USDA traz sódio, potássio, cálcio, ferro,
                magnésio, zinco, vitamina C e colesterol. Selênio, folato, B12 e vitaminas D e E a TACO não tem: aparecem com a TBCA
                carregada (seção 5).
              </p>
            </>
          )}
        </details>

        <div className="c-cx-linha" style={{ marginTop: 14 }}>
          <button
            type="button"
            className="c-botao c-botao-secundario c-botao-pequeno"
            onClick={async () => {
              const texto = textoDaDieta(nome, dieta);
              try {
                await navigator.clipboard.writeText(texto);
                definirCopiado(true);
                window.setTimeout(() => definirCopiado(false), 1600);
              } catch {
                window.prompt("Copie daqui:", texto);
              }
            }}
          >
            {copiado ? "Copiado" : "Copiar como texto"}
          </button>
          <button type="button" className="c-botao c-botao-secundario c-botao-pequeno" onClick={() => window.print()}>
            Imprimir rascunho
          </button>
        </div>
        <RascunhoParaImprimir
          nome={nome}
          dieta={dieta}
          totais={[
            ["Calorias", mostrar(soma.energia_kcal, 0) + marca("energia_kcal")],
            ["Carboidrato disponível", gramas(soma.carboidrato_disponivel ?? null, "carboidrato_disponivel")],
            ["Carboidrato total", gramas(soma.carboidrato ?? null, "carboidrato")],
            ["Proteína", gramas(soma.proteina ?? null, "proteina")],
            ["Gordura", gramas(soma.lipideos ?? null, "lipideos")],
            ["Fibra", gramas(soma.fibra_alimentar ?? null, "fibra_alimentar")],
          ]}
        />
        {r && (
          <p className="c-calc-dica" style={{ marginTop: 12 }}>
            Tabelas carregadas (valores por 100 g): <strong>TACO</strong> {r.taco.quantos} alimentos ({r.taco.nome}, {r.taco.instituicao})
            {r.ibge && (
              <>
                {" "}
                · <strong>IBGE</strong> {r.ibge.quantos} ({r.ibge.nome})
              </>
            )}
            {r.usda && (
              <>
                {" "}
                · <strong>USDA</strong> {r.usda.quantos} ({r.usda.fonte}) — com o nome em inglês, como vieram; procurar por
                “manteiga” acha “butter”
              </>
            )}
            . Cada alimento mostra de qual tabela veio. Valor que a tabela não traz aparece como “—” e não entra como zero na soma.
          </p>
        )}
      </Secao>

      <MeusAlimentos dieta={dieta} aoMudar={() => definirVersao((v) => v + 1)} />
    </div>
  );
}

/**
 * R12: uma vez só, avisa que o cálculo de energia mudou. As fichas não são
 * alteradas (guardam código e gramas); o número novo aparece ao abrir.
 */
const CHAVE_AVISO_ENERGIA = "marvia-aviso-energia-padronizada";
function AvisoDaEnergiaPadronizada() {
  const [visto, definirVisto] = useState(() => {
    try {
      return localStorage.getItem(CHAVE_AVISO_ENERGIA) === "1";
    } catch {
      return true;
    }
  });
  if (visto) return null;
  return (
    <div className="c-aviso" role="status" style={{ marginBottom: 12 }}>
      <span>
        <strong>O cálculo de energia foi padronizado.</strong> Agora toda caloria é 4 × proteína + 9 × gordura + 4 × carboidrato disponível + 2 ×
        fibra, em qualquer tabela. Os totais das fichas podem mudar um pouco; os alimentos e os gramas não mudaram.
      </span>
      <button
        type="button"
        className="c-botao c-botao-pequeno"
        onClick={() => {
          try {
            localStorage.setItem(CHAVE_AVISO_ENERGIA, "1");
          } catch {
            /* sem armazenamento: some só nesta visita */
          }
          definirVisto(true);
        }}
      >
        Entendi
      </button>
    </div>
  );
}
