import { useCallback, useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import type {
  AlimentoDoMaterial,
  ItemDeReintroducao,
  MarcadorDoAlimento,
  Paciente,
  RegistroDeReintroducao,
  SintomaReintroducao,
  StatusReintroducao,
} from "@/central/types";
import { repositorio } from "@/central/dados/repositorio";
import { useSessao } from "@/central/autenticacao/SessaoContexto";
import { useReintroducao } from "@/central/hooks/useReintroducao";
import {
  BRISTOL,
  CATEGORIAS,
  SINTOMAS,
  STATUS,
  alimentosSemLigacao,
  buscarNoMapa,
  doMapaQueFaltam,
  etapasDoMaterial,
  faixaDaIntensidade,
  inicioParaSemana,
  opcoesDeSemana,
  nivelPorExtenso,
  panoramaDeMarcadores,
  porSemana,
  semanaEm,
  status as infoStatus,
  temSintoma,
  textoDaMarcacao,
  textoDosSintomas,
} from "@/central/utils/reintroducao";
import {
  frequenciaDeSintomas,
  numerosDoRastreio,
  resumoPorAlimento,
  type LinhaPorAlimento,
} from "@/central/utils/resumoDoRastreio";
import { fraseDaConta } from "@/central/utils/rastreio";
import { dataBonita, hojeSaoPaulo } from "@/central/utils/situacao";
import { Campo, Selecao, Texto, AreaTexto } from "./componentes/Campos";
import { Modal } from "./componentes/Modal";
import { RastreioAlimentar } from "@/central/components/RastreioAlimentar";
import { DocumentoRastreio } from "@/central/components/DocumentoRastreio";
import { PadroesDoRastreio } from "@/central/components/PadroesDoRastreio";
import { RastreiosAnteriores } from "./RastreiosAnteriores";
import { Esqueleto } from "@/central/components/Esqueleto";
import { AlimentosDaTroca } from "./AlimentosDaTroca";
import { catalogo } from "@/central/dados/catalogo";
import { normalizar } from "@/central/utils/texto";
import type { GravidadeRestricao, TipoRestricao } from "@/central/types/restricao";

/**
 * Rastreabilidade alimentar — área da nutricionista.
 *
 * Três trabalhos: montar a lista daquela paciente, ler a linha do tempo dela
 * e classificar cada alimento.
 *
 * O painel mostra o que foi registrado e nada além disso. Ele não sugere
 * status, não marca alimento como problema por causa de um sintoma e não
 * calcula "tolerância". A leitura clínica é dela — o aplicativo só organiza o
 * que a paciente escreveu para que essa leitura seja possível.
 */
// A última aba chamava-se "Acompanhamento" e guardava uma coisa só: o recado
// que a paciente lê no alto da tela dela. O nome agora diz o que tem dentro.
const ABAS = ["Resumo", "Linha do tempo", "Lista da paciente", "Recado"] as const;
type Aba = (typeof ABAS)[number];

export function RastreabilidadeAdmin() {
  const { pacienteId = "" } = useParams();
  const [pacientes, definirPacientes] = useState<Paciente[]>([]);
  const [escolhida, definirEscolhida] = useState<string>(pacienteId);
  const [busca, definirBusca] = useState("");
  const [aba, definirAba] = useState<Aba>("Resumo");
  const [ligados, definirLigados] = useState<string[]>([]);
  const [erroLista, definirErroLista] = useState<string | null>(null);

  const carregarLigados = useCallback(async () => {
    definirLigados(await repositorio.rastreiosAtivos().catch(() => []));
  }, []);

  useEffect(() => {
    void repositorio
      .listarPacientes()
      .then(definirPacientes)
      .catch((e: unknown) =>
        definirErroLista(e instanceof Error ? e.message : "Não consegui carregar as pacientes."),
      );
    void carregarLigados();
  }, [carregarLigados]);

  const visiveis = pacientes.filter((p) =>
    p.nome.toLowerCase().includes(busca.trim().toLowerCase()),
  );
  const paciente = pacientes.find((p) => p.id === escolhida) ?? null;

  return (
    <>
      <div style={{ marginBottom: 4 }}>
        <h1 className="c-titulo" style={{ fontSize: 28 }}>
          Rastreabilidade alimentar
        </h1>
        <p className="c-subtitulo">
          A lista é de cada paciente, e o ritmo também. Aqui você monta a lista dela, lê o que ela
          registrou e classifica cada alimento — o aplicativo não conclui nada sozinho.
        </p>
      </div>

      {erroLista && (
        <div className="c-aviso c-aviso-erro" role="alert">
          <span>{erroLista}</span>
        </div>
      )}

      <Campo rotulo="Buscar paciente">
        <Texto valor={busca} aoMudar={definirBusca} placeholder="Nome" />
      </Campo>
      <p className="c-dica" style={{ marginTop: 6 }}>
        {ligados.length === 0
          ? "Nenhuma paciente com rastreio ligado ainda."
          : `${ligados.length} ${
              ligados.length === 1 ? "paciente está" : "pacientes estão"
            } com o rastreio ligado.`}
      </p>

      <Campo rotulo="Paciente">
        <Selecao
          valor={escolhida}
          aoMudar={definirEscolhida}
          opcoes={[
            { valor: "", rotulo: "Escolha a paciente" },
            ...visiveis.map((p) => ({
              valor: p.id,
              rotulo: ligados.includes(p.id) ? `${p.nome} · rastreio ligado` : p.nome,
            })),
          ]}
        />
      </Campo>

      {paciente && (
        <>
          <div className="c-admin-abas" style={{ marginTop: 16 }}>
            {ABAS.map((a) => (
              <button
                key={a}
                type="button"
                className={`c-admin-aba ${a === aba ? "ativo" : ""}`}
                onClick={() => definirAba(a)}
              >
                {a}
              </button>
            ))}
          </div>
          {/* `key` pelo id da paciente, e isso é correção de defeito, não
              enfeite. Sem ela o painel não remonta na troca: o campo de
              orientação continuaria com o texto da paciente anterior, e
              salvar gravaria o recado de uma na ficha da outra. A mesma
              armadilha que já apareceu em "Lançar pontos" — aqui ela
              custaria mais caro, porque a paciente lê esse texto. */}
          <PainelDaPaciente
            key={paciente.id}
            paciente={paciente}
            aba={aba}
            aoMudarRastreio={() => void carregarLigados()}
          />
        </>
      )}
    </>
  );
}

function PainelDaPaciente({
  paciente,
  aba,
  aoMudarRastreio,
}: {
  paciente: Paciente;
  aba: Aba;
  aoMudarRastreio: () => void;
}) {
  const { dados, carregando, erro, ocupado, comRecarga } = useReintroducao(paciente.id);
  const { configuracoes } = useSessao();
  // `null` = fechado. String vazia = aberto sem alimento escolhido. Com
  // "item:<id>" = aberto já naquele alimento, que é o caminho de quem
  // clicou num da lista.
  const [lancando, definirLancando] = useState<string | null>(null);
  // Carregado aqui e emprestado às três telas que precisam dele: a semana
  // (que não pode oferecer etapa que o material não tem), a lista e a
  // ligação ao Mapa.
  const [material, definirMaterial] = useState<AlimentoDoMaterial[]>([]);
  // Com um rastreio antigo aberto, o documento de hoje sai da página: o PDF
  // pega a primeira folha que encontra e trocaria um pelo outro.
  const [vendoAnterior, definirVendoAnterior] = useState(false);

  useEffect(() => {
    void repositorio
      .listarAlimentosDoMaterial()
      .then(definirMaterial)
      .catch(() => definirMaterial([]));
  }, []);

  if (carregando) return <Esqueleto />;

  const ativo = dados?.ativo ?? false;

  return (
    <div style={{ marginTop: 18 }}>
      {erro && (
        <div className="c-aviso c-aviso-erro" role="alert">
          <span>{erro}</span>
        </div>
      )}

      {/* O interruptor fica em cima de tudo e em toda aba: é a primeira coisa
          a conferir quando ela achar que "não apareceu para a paciente". */}
      {/* Ligado, o bloco fica recolhido numa linha: aberto, ele empurrava
          tudo o que ela veio ler uma tela inteira para baixo, em toda aba.
          Desligado, abre sozinho — é quando ela precisa mexer nele. */}
      <details className="c-bloco c-ras-config" open={!ativo} style={{ marginBottom: 14 }}>
        <summary>
          <span className={`c-selo ${ativo ? "melhor" : "neutro"}`}>{ativo ? "Ligado" : "Desligado"}</span>
          <span>
            {ativo
              ? `${paciente.nome.split(" ")[0]} vê a Rastreabilidade · semana ${dados?.semanaAtual ?? 1}`
              : `${paciente.nome.split(" ")[0]} não vê a Rastreabilidade`}
          </span>
          <span className="c-ras-config-abrir">Ajustar</span>
        </summary>
        <div className="c-bloco-topo" style={{ marginTop: 12 }}>
          <strong style={{ fontSize: 14 }}>
            {ativo
              ? `${paciente.nome} vê a Rastreabilidade`
              : `${paciente.nome} não vê a Rastreabilidade`}
          </strong>
          <button
            type="button"
            className={`c-botao c-botao-pequeno ${ativo ? "c-botao-secundario" : ""}`}
            disabled={ocupado}
            onClick={() =>
              void comRecarga(() =>
                repositorio.definirRastreioDoPaciente(paciente.id, !ativo),
              ).then((deuCerto) => {
                if (deuCerto) aoMudarRastreio();
              })
            }
          >
            {ativo ? "Desligar" : "Ligar para ela"}
          </button>
        </div>
        <p className="c-dica">
          {ativo
            ? "O atalho aparece na tela inicial dela e ela pode registrar. Desligar não apaga nada: o histórico fica guardado e volta se você religar."
            : "Nem toda paciente precisa de rastreamento. Desligado, o atalho não aparece para ela e o módulo é como se não existisse. Adicionar alimentos à lista dela liga sozinho."}
        </p>

        {/* A semana fica aqui, junto do interruptor, e não numa aba adentro:
            é no momento de liberar para a paciente que ela sabe em que
            semana a pessoa está. Quem começou no papel chega no aplicativo
            no meio do caminho. */}
        {ativo && (
          <SemanaDaPaciente
            key={paciente.id}
            paciente={paciente}
            inicio={dados?.inicio ?? null}
            orientacao={dados?.orientacao ?? null}
            material={material}
            jaNaLista={(dados?.itens ?? []).map((i) => i.alimentoId).filter((x): x is string => Boolean(x))}
            ocupado={ocupado}
            aoMudar={comRecarga}
          />
        )}
        {ativo && (
          <RastreiosAnteriores
            paciente={paciente}
            ocupado={ocupado}
            comRecarga={comRecarga}
            aoVerAnterior={definirVendoAnterior}
          />
        )}
      </details>

      {(aba === "Resumo" || aba === "Linha do tempo") && (
        <>
          {/* O mesmo rastreio que a paciente vê, com a mesma conta e as
              mesmas palavras. Duas leituras diferentes da mesma coisa seria
              o começo de uma conversa em que as duas estão certas. */}
          <div className="c-admin-topo-linha" style={{ marginBottom: 12 }}>
            <p className="c-dica" style={{ margin: 0 }}>
              {(dados?.registros.length ?? 0) === 0
                ? ""
                : `${dados?.registros.length} ${dados?.registros.length === 1 ? "registro" : "registros"} no diário dela.`}
            </p>
            <button
              type="button"
              className="c-botao c-botao-pequeno"
              onClick={() => definirLancando("")}
            >
              Lançar registro
            </button>
          </div>

          {aba === "Resumo" && (
            <>
              <ResumoDoRastreio itens={dados?.itens ?? []} registros={dados?.registros ?? []} />

              {/* A leitura mais ampla, depois dos números. */}
              <PadroesDoRastreio registros={dados?.registros ?? []} />

              <PanoramaDeMarcadores itens={dados?.itens ?? []} registros={dados?.registros ?? []} />

              {/* O mesmo rastreio que a paciente vê, com a mesma conta e as
                  mesmas palavras — por isso fica rotulado como a tela DELA.
                  Solto no meio do painel, "Meu rastreio" e "se quiser comer,
                  você come" pareciam recado para a nutricionista. */}
              <details className="c-sanfona" style={{ marginTop: 22 }}>
                <summary>Como {paciente.nome.split(" ")[0]} vê o rastreio dela</summary>
                <RastreioAlimentar itens={dados?.itens ?? []} registros={dados?.registros ?? []} />
              </details>
            </>
          )}

          {/* O MESMO documento que a paciente imprime. Uma segunda versão
              para ela divergiria da da paciente na primeira mudança — e a
              que divergisse calada seria a que vai para a mão da pessoa. */}
          {!vendoAnterior && (
            <DocumentoRastreio
              paciente={paciente.nome}
              semana={dados?.semanaAtual ?? 1}
              itens={dados?.itens ?? []}
              registros={dados?.registros ?? []}
              nutricionista={configuracoes.nomeNutricionista}
            />
          )}
          {aba === "Linha do tempo" && <LinhaDoTempo dados={dados} />}
        </>
      )}
      {aba === "Lista da paciente" && (
        <ListaDaPaciente
          paciente={paciente}
          itens={dados?.itens ?? []}
          registros={dados?.registros ?? []}
          material={material}
          ocupado={ocupado}
          aoMudar={comRecarga}
          aoLancar={(alimento = "") => definirLancando(alimento)}
        />
      )}
      {/* Fora das abas: ela chega neste lançamento pela linha do tempo
          ("é aqui que moram os registros") e pela lista da paciente ("é aqui
          que eu adiciono alimentos"). As duas leituras estão certas. */}
      {lancando !== null && (
        <ModalRetroativo
          paciente={paciente}
          itens={dados?.itens ?? []}
          material={material}
          inicial={lancando}
          aoFechar={() => definirLancando(null)}
          aoSalvar={comRecarga}
        />
      )}

      {aba === "Recado" && (
        <Acompanhamento
          paciente={paciente}
          inicio={dados?.inicio ?? null}
          orientacao={dados?.orientacao ?? null}
          ocupado={ocupado}
          aoMudar={comRecarga}
        />
      )}
    </div>
  );
}

// ------------------------------------------------------------------ resumo

/**
 * O resumo do rastreio: os números, uma linha por alimento e os sintomas mais
 * relatados.
 *
 * É a primeira coisa que ela vê ao abrir a paciente. Antes, para saber
 * quantas vezes a pessoa comeu um alimento e o que sentiu em cada vez, era
 * preciso descer a linha do tempo contando registro por registro.
 *
 * A coluna "Pela conta" é a escada de pontos — a mesma que a paciente vê. A
 * coluna "Sua classificação" é a que ela deu na lista. As duas ficam lado a
 * lado de propósito: quando discordam, é ali que vale olhar.
 */
/**
 * "3 testes sem sintoma depois do último sintoma (12 de setembro)".
 *
 * Só o fato. A escada soma os sintomas de todos os testes, e não é a tela
 * que decide quando um sintoma antigo deixa de contar.
 */
function fraseDoDepois(l: Pick<LinhaPorAlimento, "semSintomaDepois" | "ultimoComSintoma">): string {
  const n = l.semSintomaDepois;
  return `${n} ${n === 1 ? "teste" : "testes"} sem sintoma depois do último sintoma (${dataBonita(l.ultimoComSintoma ?? "")})`;
}

function primeiraMaiuscula(texto: string): string {
  return texto.charAt(0).toLocaleUpperCase("pt-BR") + texto.slice(1);
}

function ResumoDoRastreio({
  itens,
  registros,
}: {
  itens: ItemDeReintroducao[];
  registros: RegistroDeReintroducao[];
}) {
  if (registros.length === 0) {
    return (
      <p className="c-contagem">
        Nenhum registro ainda. Quando ela registrar, ou você lançar por ela, o resumo aparece aqui.
      </p>
    );
  }
  const numeros = numerosDoRastreio(registros);
  const linhas = resumoPorAlimento(itens, registros);
  const sintomas = frequenciaDeSintomas(registros);
  const maisRelatado = sintomas[0]?.registros ?? 1;

  return (
    <>
      <div className="c-numeros">
        <div className="c-numero">
          <strong>{numeros.alimentos}</strong>
          <span>{numeros.alimentos === 1 ? "Alimento testado" : "Alimentos testados"}</span>
        </div>
        <div className="c-numero">
          <strong>{numeros.registros}</strong>
          <span>{numeros.registros === 1 ? "Registro" : "Registros"}</span>
        </div>
        <div className="c-numero">
          <strong>{numeros.comSintoma}</strong>
          <span>Com sintoma</span>
        </div>
        <div className="c-numero">
          <strong>{numeros.dias}</strong>
          <span>{numeros.dias === 1 ? "Dia com registro" : "Dias com registro"}</span>
        </div>
      </div>

      <section className="c-secao">
        <h2 className="c-secao-titulo">Por alimento</h2>
        <div className="c-tabela-rolagem">
          <table className="c-ras-tabela">
            <thead>
              <tr>
                <th scope="col">Alimento</th>
                <th scope="col">Testes</th>
                <th scope="col">Com sintoma</th>
                <th scope="col">Sintomas relatados</th>
                <th scope="col">Intens. máx.</th>
                <th scope="col">Último</th>
                <th scope="col">Pela conta</th>
                <th scope="col">Sua classificação</th>
              </tr>
            </thead>
            <tbody>
              {linhas.map((l) => {
                const classificado = l.status !== "nao_iniciado" && l.status !== "em_teste";
                return (
                  <tr key={l.itemId}>
                    <th scope="row">{l.nome}</th>
                    <td>
                      {l.testes}
                      {l.dias !== l.testes && (
                        <small>
                          {" "}
                          em {l.dias} {l.dias === 1 ? "dia" : "dias"}
                        </small>
                      )}
                    </td>
                    <td>{l.comSintoma === 0 ? "—" : `${l.comSintoma} de ${l.testes}`}</td>
                    <td className="c-ras-tabela-texto">
                      {l.sintomas.length === 0
                        ? "—"
                        : l.sintomas.map((x) => (x.vezes > 1 ? `${x.rotulo} (${x.vezes}×)` : x.rotulo)).join(", ")}
                    </td>
                    <td>{l.intensidadeMaxima === null ? "—" : `${l.intensidadeMaxima}/10`}</td>
                    <td>{dataBonita(l.ultimo)}</td>
                    <td>
                      <span
                        className={`c-selo ${l.escada.tom === "bom" ? "melhor" : l.escada.tom === "atencao" ? "boa" : "ocasional"}`}
                      >
                        {l.escada.rotulo}
                      </span>
                      <small className="c-ras-conta">{fraseDaConta(l.escada)}</small>
                      {l.semSintomaDepois > 0 && l.ultimoComSintoma && (
                        <small className="c-ras-conta c-ras-conta-depois">{fraseDoDepois(l)}</small>
                      )}
                    </td>
                    <td>{classificado ? infoStatus(l.status).rotulo : <span className="c-ras-pendente">Ainda não classificou</span>}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="c-dica">
          “Pela conta” é a escada de pontos que a paciente vê: cada sintoma diferente vale 1 ponto, e diarreia,
          urgência, náusea, refluxo e manchas valem 2; até 2 pontos é “Comer com atenção”, 3 ou mais é “Não
          tolerado”. A conta soma todos os testes do alimento, inclusive os antigos. Quando houve sintoma antes e o
          último teste foi tranquilo, a conta não dá veredito: a paciente vê “Rever na consulta”, em amarelo, até
          você classificar. “Sua classificação” é
          a que você deu na aba Lista da paciente — e é ela que vale na tela da paciente quando existe.
        </p>
      </section>

      {sintomas.length > 0 && (
        <section className="c-secao">
          <h2 className="c-secao-titulo">Sintomas mais relatados</h2>
          <ul className="c-ras-sintomas">
            {sintomas.map((x) => (
              <li key={x.chave}>
                <span className="c-ras-sintoma-nome">{x.rotulo}</span>
                <span className="c-ras-sintoma-barra" aria-hidden="true">
                  <span style={{ width: `${Math.max(6, (x.registros / maisRelatado) * 100)}%` }} />
                </span>
                <span className="c-ras-sintoma-conta">
                  {x.registros} {x.registros === 1 ? "registro" : "registros"} · {x.alimentos}{" "}
                  {x.alimentos === 1 ? "alimento" : "alimentos"}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}

// ------------------------------------------------------- panorama de marcadores

/**
 * O que os alimentos que caíram mal têm em comum — só para ela.
 *
 * Ela pediu: "preciso para ajudar a fechar diagnósticos". Até aqui a
 * marcação só aparecia embaixo de um registro com sintoma, espalhada pela
 * linha do tempo semana a semana: dava para ver um alimento de cada vez,
 * nunca o conjunto.
 *
 * Isto conta, e só conta. O denominador vem sempre junto — "4 de 4" e "4 de
 * 20" contam histórias opostas, e mostrar só o "4" esconderia qual das duas.
 * Nenhuma linha aqui conclui nada; quem conclui é ela.
 */
function PanoramaDeMarcadores({
  itens,
  registros,
}: {
  itens: ItemDeReintroducao[];
  registros: RegistroDeReintroducao[];
}) {
  const linhas = panoramaDeMarcadores(itens, registros);
  const semLigacao = alimentosSemLigacao(itens);
  if (linhas.length === 0) return null;

  const comMarcador = linhas.filter((l) => l.marcador !== null);

  return (
    <section className="c-secao">
      <h2 className="c-secao-titulo">O que esses alimentos têm em comum</h2>
      <div className="c-bloco">
        {linhas.map((linha) => (
          <div className="c-item-protocolo" key={linha.marcador ?? "sem"}>
            <div className="c-item-protocolo-linha">
              <span className="c-item-protocolo-nome">
                {linha.marcador ?? "Sem marcação no Mapa"}
              </span>
              <span className="c-item-protocolo-quantidade">
                {linha.registrosComSintoma} de {linha.registros} com sintoma
              </span>
            </div>
            <p className="c-item-protocolo-trocas">
              {linha.nivelMaisAlto ? `até ${nivelPorExtenso(linha.nivelMaisAlto)} · ` : ""}
              {linha.alimentos.join(", ")}
            </p>
          </div>
        ))}
      </div>

      <p className="c-dica" style={{ marginTop: 8 }}>
        Isto é contagem, não conclusão.
        {comMarcador.length > 1
          ? " Um alimento alto em dois marcadores conta nas duas linhas, porque a pergunta é quais marcadores aparecem — não qual é o culpado."
          : ""}{" "}
        Um alimento pode ter caído mal por qualquer outro motivo.
      </p>

      {semLigacao.length > 0 && (
        <p className="c-nota-protocolo">
          {semLigacao.length === 1
            ? "1 alimento desta lista foi digitado à mão"
            : `${semLigacao.length} alimentos desta lista foram digitados à mão`}{" "}
          e por isso não têm marcação de oxalato, histamina ou lectina:{" "}
          {semLigacao.join(", ")}. Adicionando o equivalente pelo Mapa, na aba ao lado, eles
          passam a entrar nesta conta.
        </p>
      )}
    </section>
  );
}

// ------------------------------------------------- a marcação escrita por ela

const NIVEIS: { valor: string; rotulo: string }[] = [
  { valor: "", rotulo: "Não marcar" },
  { valor: "media", rotulo: "Média" },
  { valor: "alta", rotulo: "Alta" },
  { valor: "muito_alta", rotulo: "Muito alta" },
];

/**
 * Ela escreve oxalato, histamina e lectina de um alimento, por conta.
 *
 * PARA QUE SERVE, nas palavras dela: "vamos supor que ela teste uma coisa
 * muito nada a ver, tipo chocolate quente cremoso das Três Corações. Não
 * está na lista, mas é uma coisa que ela pode ter testado. Eu quero depois
 * conseguir editar e colocar lectina alta, oxalato alto, por minha conta.
 * E aí depois aparece para ela também."
 *
 * Nenhuma tabela traz produto de marca, nem a receita que a paciente fez em
 * casa. Sem esta tela esses alimentos ficam para sempre sem marcador e somem
 * do painel que lê o padrão no fim do tratamento — que é justamente onde
 * eles mais importariam, porque foram os testes fora do roteiro.
 *
 * Só média, alta e muito alta. É a mesma régua da Tabela dela: o material
 * responde "o que este alimento tem de ALTO", e listar o que é baixo
 * esconderia isso no meio.
 */
function ModalMarcacao({
  item,
  aoFechar,
  aoSalvar,
}: {
  item: ItemDeReintroducao;
  aoFechar: () => void;
  aoSalvar: (acao: () => Promise<void>) => Promise<boolean>;
}) {
  const nivelAtual = (nome: string) =>
    item.marcacao.find((m) => m.nome === nome)?.nivel ?? "";

  const [oxalato, definirOxalato] = useState<string>(nivelAtual("Oxalato"));
  const [histamina, definirHistamina] = useState<string>(nivelAtual("Histamina"));
  const [lectina, definirLectina] = useState<string>(nivelAtual("Lectina"));
  const [salvando, definirSalvando] = useState(false);

  const escolhidos = [
    { nome: "Oxalato", nivel: oxalato },
    { nome: "Histamina", nivel: histamina },
    { nome: "Lectina", nivel: lectina },
  ].filter((m) => m.nivel) as MarcadorDoAlimento[];

  function gravar(marcacao: MarcadorDoAlimento[] | null) {
    definirSalvando(true);
    void aoSalvar(() => repositorio.definirMarcacaoItem(item.id, marcacao)).then((deuCerto) => {
      definirSalvando(false);
      if (deuCerto) aoFechar();
    });
  }

  return (
    <Modal titulo={`Marcação de "${item.nome}"`} aoFechar={aoFechar}>
      <p className="c-dica" style={{ marginTop: 0 }}>
        Para o que nenhuma tabela traz — produto de marca, receita de casa. O que você marcar
        aqui entra no painel de padrões e na tabela que {item.nome ? "a paciente" : "ela"} recebe
        no fim.
      </p>

      {item.marcacaoDaNutri ? (
        <p className="c-nota-protocolo">Esta marcação foi escrita por você.</p>
      ) : item.marcacao.length > 0 ? (
        <p className="c-nota-protocolo">
          Hoje vale a marcação do Mapa: {textoDaMarcacao(item.marcacao)}. Marcando aqui, a sua
          passa a valer no lugar dela.
        </p>
      ) : null}

      {[
        ["Oxalato", oxalato, definirOxalato],
        ["Histamina", histamina, definirHistamina],
        ["Lectina", lectina, definirLectina],
      ].map(([nome, valor, definir]) => (
        <Campo rotulo={nome as string} key={nome as string}>
          <Selecao
            valor={valor as string}
            aoMudar={definir as (v: string) => void}
            opcoes={NIVEIS}
          />
        </Campo>
      ))}

      <p className="c-dica">
        Só média, alta e muito alta entram — é a régua do seu material, que responde o que o
        alimento tem de alto. "Não marcar" nos três significa que você olhou e não há marcador.
      </p>

      <div className="c-modal-acoes">
        <button type="button" className="c-botao c-botao-secundario" onClick={aoFechar}>
          Cancelar
        </button>
        {item.marcacaoDaNutri && (
          <button
            type="button"
            className="c-botao c-botao-secundario"
            disabled={salvando}
            onClick={() => gravar(null)}
          >
            Apagar a minha marcação
          </button>
        )}
        <button type="button" className="c-botao" disabled={salvando} onClick={() => gravar(escolhidos)}>
          {salvando ? "Gravando…" : "Gravar marcação"}
        </button>
      </div>
    </Modal>
  );
}

// ------------------------------------------------------------ ligar ao Mapa

/**
 * Apontar para o Mapa um alimento que ela digitou à mão.
 *
 * O QUE ISTO CONSERTA, e a descoberta foi olhando os dados da paciente dela:
 * a lista da Daniela tinha seis alimentos e os seis digitados à mão — Carne
 * de porco, Mussarela de búfala e companhia. Alimento digitado não tem
 * ligação com o Mapa, e sem ligação não há oxalato, histamina nem lectina.
 * Era isso, e não a numeração das semanas.
 *
 * A BUSCA AUTOMÁTICA POR NOME NÃO VOLTA. Ela foi tirada porque "champagne"
 * achava "champignon": um marcador errado é pior que marcador nenhum, porque
 * vira pista falsa numa investigação clínica. Quem escolhe é ela, olhando.
 */
function ModalLigarAoMapa({
  item,
  material,
  jaNaLista,
  aoFechar,
  aoSalvar,
}: {
  item: ItemDeReintroducao;
  material: AlimentoDoMaterial[];
  jaNaLista: string[];
  aoFechar: () => void;
  aoSalvar: (acao: () => Promise<void>) => Promise<boolean>;
}) {
  const [busca, definirBusca] = useState(item.nome);
  const [escolhido, definirEscolhido] = useState("");
  const [salvando, definirSalvando] = useState(false);

  // Por palavra, não pela frase inteira: ela escreve "Mussarela de búfala" e
  // o Mapa chama "Queijos de búfala". Ver `buscarNoMapa`.
  const achados = buscarNoMapa(material, busca).slice(0, 40);

  return (
    <Modal titulo={`Ligar "${item.nome}" ao Mapa`} aoFechar={aoFechar}>
      <p className="c-dica" style={{ marginTop: 0 }}>
        Escolha o alimento do Mapa que corresponde a este. Ele passa a trazer a marcação de
        oxalato, histamina e lectina — e o nome que {item.nome.toLowerCase()} tem na lista
        dela não muda.
      </p>

      <Campo rotulo="Buscar no Mapa">
        <Texto valor={busca} aoMudar={definirBusca} placeholder="Nome do alimento" />
      </Campo>

      {achados.length === 0 ? (
        <p className="c-contagem">
          Nenhum alimento do Mapa com essas palavras. Tente uma só — "búfala", "queijo",
          "porco" — ou apague a busca para ver o Mapa inteiro.
        </p>
      ) : (
        <div className="c-chips" style={{ marginTop: 4 }}>
          {achados.map((a) => {
            const jaTemOutro = jaNaLista.includes(a.id);
            return (
              <button
                key={a.id}
                type="button"
                className="c-chip"
                aria-pressed={escolhido === a.id}
                onClick={() => definirEscolhido(a.id)}
              >
                {a.nome}
                {a.semanaSugerida ? ` · etapa ${a.semanaSugerida}` : ""}
                {jaTemOutro ? " · já na lista" : ""}
              </button>
            );
          })}
        </div>
      )}

      {escolhido && jaNaLista.includes(escolhido) && (
        <p className="c-nota-protocolo" style={{ marginTop: 8 }}>
          Esta paciente já tem este alimento na lista. Ao ligar, os registros
          de "{item.nome}" vão para o que já existe e os dois
          viram um só — nenhum registro se perde.
        </p>
      )}

      <div className="c-modal-acoes">
        <button type="button" className="c-botao c-botao-secundario" onClick={aoFechar}>
          Cancelar
        </button>
        <button
          type="button"
          className="c-botao"
          disabled={!escolhido || salvando}
          onClick={() => {
            definirSalvando(true);
            void aoSalvar(() => repositorio.ligarItemAoMapa(item.id, escolhido)).then(
              (deuCerto) => {
                definirSalvando(false);
                if (deuCerto) aoFechar();
              },
            );
          }}
        >
          {salvando ? "Ligando…" : "Ligar"}
        </button>
      </div>
    </Modal>
  );
}

// ------------------------------------------------------- lançar retroativo

/**
 * Lançar no diário da paciente um alimento que ela já testou.
 *
 * Ela pediu: "pelo meu acesso eu quero conseguir lançar os retroativos. Ela
 * já testou uma gama de alimentos, teve um que já testou mais de uma vez."
 *
 * Quem fez rastreio no papel antes de o aplicativo existir tem semanas de
 * diário do lado de fora. A alternativa a esta tela seria pedir à paciente
 * que redigitasse tudo — pedir a quem menos tem obrigação de fazê-lo.
 *
 * "Salvar e lançar outro" existe por causa do "uma gama de alimentos": ela
 * vai transcrever vários de uma vez, e guardar a data entre um e outro é o
 * que separa transcrever de brigar com a tela.
 */
function ModalRetroativo({
  paciente,
  itens,
  material,
  inicial = "",
  aoFechar,
  aoSalvar,
}: {
  paciente: Paciente;
  itens: ItemDeReintroducao[];
  material: AlimentoDoMaterial[];
  /**
   * O alimento já escolhido, quando ela chega aqui clicando num da lista.
   * Mesmo formato do seletor: "item:<id>" ou "mapa:<id>".
   */
  inicial?: string;
  aoFechar: () => void;
  aoSalvar: (acao: () => Promise<void>) => Promise<boolean>;
}) {
  const hoje = hojeSaoPaulo();
  // `escolha` guarda de onde veio o alimento, porque o caminho muda o
  // resultado: "item:" é um que já está na lista dela, "mapa:" entra ligado
  // ao Mapa (e por isso com marcação), e vazio é nome escrito à mão, que
  // entra solto. Um select só, três destinos.
  const [escolha, definirEscolha] = useState(inicial);
  const [nomeNovo, definirNomeNovo] = useState("");
  const [data, definirData] = useState(hoje);
  const [horario, definirHorario] = useState("");
  const [quantidade, definirQuantidade] = useState("");
  const [preparo, definirPreparo] = useState("");
  const [sintomas, definirSintomas] = useState<SintomaReintroducao[]>(["nenhum"]);
  const [intensidade, definirIntensidade] = useState("");
  const [bristol, definirBristol] = useState("");
  const [observacao, definirObservacao] = useState("");
  const [salvando, definirSalvando] = useState(false);
  const [lancados, definirLancados] = useState<string[]>([]);

  const comSintoma = sintomas.length > 0 && sintomas[0] !== "nenhum";
  const itemId = escolha.startsWith("item:") ? escolha.slice(5) : "";
  const alimentoId = escolha.startsWith("mapa:") ? escolha.slice(5) : "";
  const nome =
    itens.find((i) => i.id === itemId)?.nome ??
    material.find((a) => a.id === alimentoId)?.nome ??
    nomeNovo.trim();
  const podeSalvar = Boolean(nome) && Boolean(data) && data <= hoje && !salvando;

  const doMapa = doMapaQueFaltam(material, itens);

  function alternarSintoma(chave: SintomaReintroducao) {
    definirSintomas((atual) => {
      // "Nenhum" e qualquer outro é contradição — a mesma regra do banco,
      // aplicada aqui para ela não montar um registro que será recusado.
      if (chave === "nenhum") return ["nenhum"];
      const sem = atual.filter((c) => c !== "nenhum");
      return sem.includes(chave) ? sem.filter((c) => c !== chave) : [...sem, chave];
    });
  }

  function limparParaOProximo() {
    // Chegando por um alimento específico, "lançar outro" volta PARA ELE:
    // é o caso do "ela testou mais de uma vez", e voltar para o vazio
    // obrigaria a procurá-lo de novo a cada registro.
    definirEscolha(inicial);
    definirNomeNovo("");
    definirHorario("");
    definirQuantidade("");
    definirPreparo("");
    definirSintomas(["nenhum"]);
    definirIntensidade("");
    definirBristol("");
    definirObservacao("");
    // A data FICA: transcrevendo um dia de diário, ela é o que menos muda.
  }

  function lancar(continuar: boolean) {
    definirSalvando(true);
    const rotulo = `${nome} · ${dataBonita(data)}`;
    void aoSalvar(() =>
      repositorio.registrarReintroducaoPorPaciente(paciente.id, {
        itemId: itemId || null,
        alimentoId: alimentoId || null,
        nomeNovo: itemId || alimentoId ? null : nomeNovo.trim() || null,
        data,
        horario: horario || null,
        quantidade: quantidade.trim() || null,
        preparo: preparo.trim() || null,
        sintomas: comSintoma ? sintomas : ["nenhum"],
        intensidade: comSintoma && intensidade ? Number(intensidade) : null,
        bristol: bristol ? Number(bristol) : null,
        observacao: observacao.trim() || null,
      }),
    ).then((deuCerto) => {
      definirSalvando(false);
      if (!deuCerto) return;
      definirLancados((atual) => [...atual, rotulo]);
      if (continuar) limparParaOProximo();
      else aoFechar();
    }).catch(() => {
      definirSalvando(false);
    });
  }

  return (
    <Modal titulo={`Lançar registro de ${paciente.nome}`} aoFechar={aoFechar}>
      <p className="c-dica" style={{ marginTop: 0 }}>
        Para transcrever o que ela já testou fora do aplicativo. Entra no diário dela como
        qualquer outro registro, na data que você puser.
      </p>

      <Campo rotulo="Alimento">
        <select
          className="c-select"
          value={escolha}
          onChange={(e) => definirEscolha(e.target.value)}
        >
          <option value="">Outro — escrever o nome abaixo</option>
          {itens.length > 0 && (
            <optgroup label="Já na lista dela">
              {itens.map((i) => (
                <option key={i.id} value={`item:${i.id}`}>
                  {i.nome}
                </option>
              ))}
            </optgroup>
          )}
          {doMapa.length > 0 && (
            <optgroup label="Do Mapa — entra já com a marcação">
              {doMapa.map((a) => (
                <option key={a.id} value={`mapa:${a.id}`}>
                  {a.nome}
                  {a.semanaSugerida ? ` · etapa ${a.semanaSugerida}` : ""}
                </option>
              ))}
            </optgroup>
          )}
        </select>
      </Campo>
      {!escolha && (
        <Campo
          rotulo="Nome do alimento"
          dica="Escrito à mão o alimento entra SEM marcação de oxalato, histamina ou lectina. Se ele estiver no Mapa, escolha por lá."
        >
          <Texto valor={nomeNovo} aoMudar={definirNomeNovo} placeholder="Iogurte de cabra" />
        </Campo>
      )}

      <div className="c-duas-colunas">
        <Campo rotulo="Data">
          <Texto valor={data} aoMudar={definirData} tipo="date" />
        </Campo>
        <Campo rotulo="Horário (opcional)">
          <Texto valor={horario} aoMudar={definirHorario} tipo="time" />
        </Campo>
      </div>
      {data > hoje && (
        <div className="c-aviso c-aviso-erro" role="alert">
          <span>Esta data está no futuro. Registro retroativo é para trás.</span>
        </div>
      )}

      {/* Os mesmos chips da tela da paciente, de propósito: ela transcreve
          olhando para um diário que a paciente preencheu ali. */}
      <div className="c-campo">
        <span className="c-rotulo">O que ela sentiu</span>
        <div className="c-chips">
          {SINTOMAS.map((s) => (
            <button
              key={s.chave}
              type="button"
              className="c-chip"
              aria-pressed={sintomas.includes(s.chave)}
              onClick={() => alternarSintoma(s.chave)}
            >
              {s.rotulo}
            </button>
          ))}
        </div>
      </div>

      {comSintoma && (
        <div className="c-duas-colunas">
          <Campo rotulo="Intensidade (0 a 10)">
            <Selecao
              valor={intensidade}
              aoMudar={definirIntensidade}
              opcoes={[
                { valor: "", rotulo: "Não anotada" },
                ...Array.from({ length: 11 }, (_, n) => ({
                  valor: String(n),
                  rotulo: `${n} — ${faixaDaIntensidade(n)}`,
                })),
              ]}
            />
          </Campo>
          <Campo rotulo="Bristol (opcional)">
            <Selecao
              valor={bristol}
              aoMudar={definirBristol}
              opcoes={[
                { valor: "", rotulo: "Não anotado" },
                ...BRISTOL.map((b) => ({ valor: String(b.tipo), rotulo: `Tipo ${b.tipo} — ${b.descricao}` })),
              ]}
            />
          </Campo>
        </div>
      )}

      <div className="c-duas-colunas">
        <Campo rotulo="Quantidade (opcional)">
          <Texto valor={quantidade} aoMudar={definirQuantidade} placeholder="1 pote" />
        </Campo>
        <Campo rotulo="Preparo (opcional)">
          <Texto valor={preparo} aoMudar={definirPreparo} placeholder="Cru" />
        </Campo>
      </div>

      <Campo rotulo="Observação (opcional)">
        <AreaTexto valor={observacao} aoMudar={definirObservacao} linhas={2} />
      </Campo>

      {lancados.length > 0 && (
        <div className="c-aviso c-aviso-ok" role="status">
          <span>
            {lancados.length === 1 ? "Lançado: " : `${lancados.length} lançados: `}
            {lancados.join(" · ")}
          </span>
        </div>
      )}

      <div className="c-modal-acoes">
        <button type="button" className="c-botao c-botao-secundario" onClick={aoFechar}>
          {lancados.length > 0 ? "Fechar" : "Cancelar"}
        </button>
        <button
          type="button"
          className="c-botao c-botao-secundario"
          disabled={!podeSalvar}
          onClick={() => lancar(true)}
        >
          Salvar e lançar outro
        </button>
        <button type="button" className="c-botao" disabled={!podeSalvar} onClick={() => lancar(false)}>
          {salvando ? "Salvando…" : "Salvar"}
        </button>
      </div>
    </Modal>
  );
}

// ------------------------------------------------------------ linha do tempo

function LinhaDoTempo({ dados }: { dados: ReturnType<typeof useReintroducao>["dados"] }) {
  // A marcação é do ALIMENTO, não do registro. Quando o registro chegar sem
  // ela, o item ainda sabe — e é o mesmo alimento.
  const marcacaoDoItem = new Map((dados?.itens ?? []).map((i) => [i.id, i.marcacao]));
  const registros = dados?.registros ?? [];
  const itens = dados?.itens ?? [];
  const [semanaVisivel, definirSemanaVisivel] = useState<number | "todas">("todas");

  const semanas = porSemana(registros);
  const visiveis =
    semanaVisivel === "todas" ? semanas : semanas.filter((s) => s.semana === semanaVisivel);

  // Contagens por estado. São descrição do que existe, não cobrança do que
  // falta: "não iniciado" aparece do lado dos outros, sem destaque e sem
  // sugerir ação. Contagem direta, sem memo: são poucas dezenas de itens, e
  // memorizar sobre um array recriado a cada render não pouparia nada.
  const contagem = new Map<StatusReintroducao, number>();
  for (const item of itens) contagem.set(item.status, (contagem.get(item.status) ?? 0) + 1);

  if (itens.length === 0 && registros.length === 0) {
    return (
      <p className="c-contagem">
        Esta paciente ainda não tem lista nem registro. Monte a lista dela na aba ao lado — ou
        deixe como está: ela já pode registrar qualquer alimento que tenha comido.
      </p>
    );
  }

  return (
    <>
      <div className="c-numeros">
        {STATUS.filter((s) => (contagem.get(s.chave) ?? 0) > 0).map((s) => (
          <div key={s.chave} className="c-numero">
            <strong>{contagem.get(s.chave)}</strong>
            <span>{s.rotulo}</span>
          </div>
        ))}
        <div className="c-numero">
          <strong>{registros.length}</strong>
          <span>{registros.length === 1 ? "Registro" : "Registros"}</span>
        </div>
      </div>

      {semanas.length > 1 && (
        <div className="c-chips" style={{ marginTop: 14 }}>
          <button
            type="button"
            className="c-chip"
            aria-pressed={semanaVisivel === "todas"}
            onClick={() => definirSemanaVisivel("todas")}
          >
            Todos os registros
          </button>
          {semanas.map((s) => (
            <button
              key={s.semana}
              type="button"
              className="c-chip"
              aria-pressed={semanaVisivel === s.semana}
              onClick={() => definirSemanaVisivel(s.semana)}
            >
              Semana {s.semana}
            </button>
          ))}
        </div>
      )}

      {registros.length === 0 ? (
        <p className="c-contagem" style={{ marginTop: 14 }}>
          Nenhum registro ainda.
        </p>
      ) : (
        visiveis.map((grupo) => (
          <div key={grupo.semana} style={{ marginTop: 18 }}>
            <strong style={{ fontSize: 14 }}>Semana {grupo.semana}</strong>
            <div className="c-acoes" style={{ marginTop: 8 }}>
              {grupo.registros.map((r) => {
                const semSintoma = !temSintoma(r);
                return (
                  <article className="c-acao" key={r.id}>
                    <div className="c-acao-topo">
                      <span className="c-acao-texto">
                        <strong>{r.itemNome}</strong>
                        <span className="c-acao-descricao">
                          {dataBonita(r.data)}
                          {r.horario ? ` · ${r.horario.slice(0, 5)}` : ""}
                          {r.quantidade ? ` · ${r.quantidade}` : ""}
                          {r.preparo ? ` · ${r.preparo}` : ""}
                        </span>
                      </span>
                      <span className={`c-selo ${semSintoma ? "melhor" : "ocasional"}`}>
                        {semSintoma ? "Sem sintomas" : "Sintomas registrados"}
                      </span>
                    </div>
                    {!semSintoma && <p className="c-dica">{textoDosSintomas(r)}</p>}
                    {r.bristol != null && <p className="c-dica">Bristol tipo {r.bristol}</p>}
                    {r.observacao && <p className="c-dica">"{r.observacao}"</p>}
                    {/* Na tela da paciente a marcação só aparece com sintoma,
                        e continua assim. Aqui não: esconder de quem tem
                        formação que o alimento é alto em histamina não
                        protege ninguém — atrapalha justamente quem precisa
                        comparar um registro com o outro. */}
                    {(() => {
                      const marcacao = r.marcacao.length
                        ? r.marcacao
                        : (marcacaoDoItem.get(r.itemId) ?? []);
                      return marcacao.length > 0 ? (
                        <p className="c-marcacao">{textoDaMarcacao(marcacao)}</p>
                      ) : null;
                    })()}
                  </article>
                );
              })}
            </div>
          </div>
        ))
      )}
    </>
  );
}

// ----------------------------------------------------------- lista e status

type FiltroDaLista = "todos" | "classificar" | "com" | "sem";

function ListaDaPaciente({
  paciente,
  itens,
  registros,
  material,
  ocupado,
  aoMudar,
  aoLancar,
}: {
  paciente: Paciente;
  itens: ItemDeReintroducao[];
  registros: RegistroDeReintroducao[];
  material: AlimentoDoMaterial[];
  ocupado: boolean;
  aoMudar: (acao: () => Promise<void>) => Promise<boolean>;
  aoLancar: (alimento?: string) => void;
}) {
  // O que foi registrado em cada alimento, para ela classificar com o dado
  // na frente — e não de memória, ou indo e voltando da linha do tempo.
  const resumo = new Map(resumoPorAlimento(itens, registros).map((l) => [l.itemId, l]));
  const aClassificar = (i: ItemDeReintroducao) =>
    resumo.has(i.id) && (i.status === "nao_iniciado" || i.status === "em_teste");
  const [filtro, definirFiltro] = useState<FiltroDaLista>("todos");
  const filtros: { chave: FiltroDaLista; rotulo: string; quantos: number }[] = [
    { chave: "todos", rotulo: "Todos", quantos: itens.length },
    { chave: "classificar", rotulo: "A classificar", quantos: itens.filter(aClassificar).length },
    { chave: "com", rotulo: "Com registro", quantos: itens.filter((i) => resumo.has(i.id)).length },
    { chave: "sem", rotulo: "Sem registro", quantos: itens.filter((i) => !resumo.has(i.id)).length },
  ];
  const visiveis = itens.filter((i) =>
    filtro === "todos" ? true : filtro === "classificar" ? aClassificar(i) : filtro === "com" ? resumo.has(i.id) : !resumo.has(i.id),
  );
  const [adicionando, definirAdicionando] = useState(false);
  const [classificando, definirClassificando] = useState<ItemDeReintroducao | null>(null);
  const [ligando, definirLigando] = useState<ItemDeReintroducao | null>(null);
  const [marcando, definirMarcando] = useState<ItemDeReintroducao | null>(null);
  // "Virar restrição" (0105): só com a confirmação dela, num formulário.
  const [virando, definirVirando] = useState<ItemDeReintroducao | null>(null);
  const [jaRestricao, definirJaRestricao] = useState<Set<string>>(new Set());
  const [recadoRestricao, definirRecadoRestricao] = useState<string | null>(null);
  const carregarRestricoes = useCallback(() => {
    repositorio
      .restricoesDoPaciente(paciente.id)
      .then((l) => definirJaRestricao(new Set(l.map((r) => normalizar(r.alimento)))))
      .catch(() => undefined);
  }, [paciente.id]);
  useEffect(() => carregarRestricoes(), [carregarRestricoes]);
  const semLigacao = itens.filter((i) => !i.doCatalogo);

  return (
    <>
      <div className="c-admin-topo-linha" style={{ marginBottom: 10 }}>
        <p className="c-dica" style={{ margin: 0 }}>
          {itens.length === 0
            ? "Nenhum alimento na lista desta paciente."
            : `${itens.length} ${itens.length === 1 ? "alimento" : "alimentos"} na lista dela.`}
        </p>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <button
            type="button"
            className="c-botao c-botao-secundario c-botao-pequeno"
            onClick={() => aoLancar()}
          >
            Adicionar com sintoma
          </button>
          <button
            type="button"
            className="c-botao c-botao-pequeno"
            onClick={() => definirAdicionando(true)}
          >
            Adicionar alimentos
          </button>
        </div>
      </div>

      {/* A diferença entre os dois botões, dita antes de ela clicar no
          errado: um monta a lista do que ela AINDA vai testar, o outro
          transcreve o que ela JÁ testou. */}
      <p className="c-dica" style={{ marginTop: -4, marginBottom: 10 }}>
        "Adicionar alimentos" monta a lista do que ela ainda vai testar. "Adicionar com
        sintoma" é para o que ela já testou fora do aplicativo: entra o alimento e o que
        ela sentiu, na data em que aconteceu.
      </p>

      {/* O motivo real de a marcação não aparecer para ela. Dito aqui, na
          tela onde se resolve, e não só no painel. */}
      {semLigacao.length > 0 && (
        <p className="c-nota-protocolo" style={{ marginBottom: 10 }}>
          {semLigacao.length === 1
            ? "1 alimento desta lista foi digitado à mão"
            : `${semLigacao.length} alimentos desta lista foram digitados à mão`}{" "}
          e por isso não tem marcação de oxalato, histamina ou lectina. Use "Ligar ao Mapa"
          em cada um para trazer a marcação — o nome que a paciente conhece não muda.
        </p>
      )}

      {itens.length > 0 && (
        <div className="c-chips" style={{ marginBottom: 12 }}>
          {filtros.map((f) => (
            <button
              key={f.chave}
              type="button"
              className="c-chip"
              aria-pressed={filtro === f.chave}
              onClick={() => definirFiltro(f.chave)}
            >
              {f.rotulo} ({f.quantos})
            </button>
          ))}
        </div>
      )}

      {itens.length > 0 && visiveis.length === 0 && (
        <p className="c-contagem">
          {filtro === "classificar"
            ? "Nada para classificar agora: todo alimento com registro já tem a sua leitura."
            : "Nenhum alimento neste filtro."}
        </p>
      )}

      <div className="c-acoes">
        {visiveis.map((item) => {
          const info = infoStatus(item.status);
          const linha = resumo.get(item.id);
          // "Não iniciado" ao lado de "2 registros" é a tela se contradizendo.
          const rotuloDoStatus =
            item.status === "nao_iniciado" && linha ? infoStatus("em_teste").rotulo : info.rotulo;
          return (
            <article className="c-acao" key={item.id}>
              <div className="c-acao-topo">
                <span className="c-acao-texto">
                  <strong>{item.nome}</strong>
                  <span className="c-acao-descricao">
                    {CATEGORIAS[item.categoria] ?? item.categoria}
                    {item.semanaSugerida ? ` · etapa ${item.semanaSugerida} do material` : ""}
                    {item.porcaoReferencia ? ` · ${item.porcaoReferencia}` : ""}
                    {item.doCatalogo ? "" : " · fora do material"}
                  </span>
                  <span className="c-acao-descricao">
                    {item.totalDeRegistros === 0
                      ? "Sem registros"
                      : `${item.totalDeRegistros} ${
                          item.totalDeRegistros === 1 ? "registro" : "registros"
                        }${item.ultimoRegistro ? ` · último em ${dataBonita(item.ultimoRegistro)}` : ""}`}
                  </span>
                  {/* A marcação do alimento, sempre — é informação de
                      referência sobre o alimento, não sobre a paciente. */}
                  {item.marcacao.length > 0 ? (
                    <span className="c-acao-descricao">
                      {textoDaMarcacao(item.marcacao)}
                      {item.marcacaoDaNutri ? " · marcação sua" : ""}
                    </span>
                  ) : item.marcacaoDaNutri ? (
                    <span className="c-acao-descricao">
                      Sem marcador — você conferiu e marcou assim
                    </span>
                  ) : (
                    !item.doCatalogo && (
                      <span className="c-acao-descricao">
                        Sem marcação — digitado à mão, fora do Mapa
                      </span>
                    )
                  )}
                  {item.notaNutri && <span className="c-acao-descricao">"{item.notaNutri}"</span>}
                </span>
                <span className={`c-selo ${seloDoTom(info.tom)}`}>{rotuloDoStatus}</span>
              </div>
              {linha && (
                <p className="c-ras-lista-conta">
                  <span
                    className={`c-selo ${linha.escada.tom === "bom" ? "melhor" : linha.escada.tom === "atencao" ? "boa" : "ocasional"}`}
                  >
                    Pela conta: {linha.escada.rotulo}
                  </span>
                  <span>
                    {linha.comSintoma === 0
                      ? `Sem sintoma em ${linha.testes} ${linha.testes === 1 ? "teste" : "testes"}`
                      : `${linha.comSintoma} de ${linha.testes} com sintoma · ${fraseDaConta(linha.escada)}`}
                    {linha.semSintomaDepois > 0 && linha.ultimoComSintoma ? ` · ${fraseDoDepois(linha)}` : ""}
                  </span>
                </p>
              )}
              <div className="c-acao-estado">
                {/* Primeiro botão de cada alimento, e de propósito: ela
                    disse "eu sei que ela não vai fazer", então registrar
                    pela paciente é o caminho comum, não a exceção. Clicar
                    no alimento e lançar o sintoma dele é o que ela tentou
                    fazer sozinha antes de me perguntar. */}
                {/* O botão cheio é o próximo passo DESTE alimento: classificar,
                    quando há registro esperando a leitura dela; lançar
                    registro, quando ainda não há nada. Antes "Registrar
                    sintoma" era o cheio em todos, e a classificação — que é o
                    trabalho dela aqui — ficava sempre em segundo plano. */}
                <button
                  type="button"
                  className={`c-botao c-botao-pequeno${aClassificar(item) ? "" : " c-botao-secundario"}`}
                  disabled={ocupado}
                  onClick={() => definirClassificando(item)}
                >
                  {aClassificar(item) ? "Classificar" : linha ? "Rever classificação" : "Classificar"}
                </button>
                <button
                  type="button"
                  className={`c-botao c-botao-pequeno${linha ? " c-botao-secundario" : ""}`}
                  disabled={ocupado}
                  onClick={() => aoLancar(`item:${item.id}`)}
                >
                  Lançar registro
                </button>
                {item.doCatalogo ? (
                  // Só onde há ligação feita por ela para desfazer. Num
                  // alimento escolhido do Mapa desde o começo, "desfazer"
                  // não desfaria nada — transformaria num nome solto o que
                  // ela adicionou de propósito.
                  item.ligadoDepois && (
                    <button
                      type="button"
                      className="c-link"
                      disabled={ocupado}
                      onClick={() =>
                        void aoMudar(() => repositorio.desligarItemDoMapa(item.id))
                      }
                    >
                      Desfazer ligação
                    </button>
                  )
                ) : (
                  <button
                    type="button"
                    className="c-botao c-botao-secundario c-botao-pequeno"
                    disabled={ocupado}
                    onClick={() => definirLigando(item)}
                  >
                    Ligar ao Mapa
                  </button>
                )}
                {linha && linha.comSintoma > 0 &&
                  (jaRestricao.has(normalizar(item.nome)) ? (
                    <span className="c-acao-descricao">Já está nas restrições</span>
                  ) : (
                    <button
                      type="button"
                      className="c-botao c-botao-secundario c-botao-pequeno"
                      disabled={ocupado}
                      onClick={() => definirVirando(item)}
                    >
                      Virar restrição
                    </button>
                  ))}
                <button
                  type="button"
                  className="c-link"
                  disabled={ocupado}
                  onClick={() => definirMarcando(item)}
                >
                  {item.marcacaoDaNutri ? "Editar marcadores" : "Definir marcadores"}
                </button>
                {item.totalDeRegistros === 0 && (
                  <button
                    type="button"
                    className="c-link"
                    disabled={ocupado}
                    onClick={() =>
                      void aoMudar(() => repositorio.removerItemReintroducao(item.id))
                    }
                  >
                    Tirar da lista
                  </button>
                )}
              </div>
            </article>
          );
        })}
      </div>

      {adicionando && (
        <ModalAdicionar
          paciente={paciente}
          jaNaLista={itens.map((i) => i.alimentoId).filter((id): id is string => id !== null)}
          aoFechar={() => definirAdicionando(false)}
          aoSalvar={aoMudar}
          aoLancar={aoLancar}
        />
      )}

      {recadoRestricao && (
        <div className="c-aviso c-aviso-ok" role="status">
          {recadoRestricao}
        </div>
      )}

      {virando && (
        <ModalVirarRestricao
          paciente={paciente}
          item={virando}
          linha={resumo.get(virando.id) ?? null}
          aoFechar={() => definirVirando(null)}
          aoSalvar={(nome) => {
            definirVirando(null);
            definirRecadoRestricao(`${nome} virou restrição. Está na ficha, aba Panorama.`);
            carregarRestricoes();
          }}
        />
      )}

      {classificando && (
        <ModalClassificar
          item={classificando}
          linha={resumo.get(classificando.id) ?? null}
          aoFechar={() => definirClassificando(null)}
          aoSalvar={aoMudar}
        />
      )}

      {marcando && (
        <ModalMarcacao
          item={marcando}
          aoFechar={() => definirMarcando(null)}
          aoSalvar={aoMudar}
        />
      )}

      {ligando && (
        <ModalLigarAoMapa
          item={ligando}
          material={material}
          jaNaLista={itens.map((i) => i.alimentoId).filter((id): id is string => id !== null)}
          aoFechar={() => definirLigando(null)}
          aoSalvar={aoMudar}
        />
      )}
    </>
  );
}

// As mesmas três cores do "Meu rastreio": verde, amarelo e vermelho. O
// amarelo saía vermelho aqui, e o mesmo alimento mudava de cor de uma aba
// para a outra.
function seloDoTom(tom: string): string {
  if (tom === "bom") return "melhor";
  if (tom === "atencao") return "boa";
  if (tom === "grave") return "ocasional";
  return "neutro";
}

/**
 * Escolher os alimentos do material para aquela paciente.
 *
 * As etapas do PDF organizam a tela, e só isso: ela pode levar um alimento da
 * etapa 4 antes de um da etapa 1 se for o que faz sentido para aquela
 * paciente. Nada aqui exige começar pela semana 1.
 */
function ModalAdicionar({
  paciente,
  jaNaLista,
  aoFechar,
  aoSalvar,
  aoLancar,
}: {
  paciente: Paciente;
  jaNaLista: string[];
  aoFechar: () => void;
  aoSalvar: (acao: () => Promise<void>) => Promise<boolean>;
  aoLancar: (alimento?: string) => void;
}) {
  const [material, definirMaterial] = useState<AlimentoDoMaterial[]>([]);
  const [escolhidos, definirEscolhidos] = useState<string[]>([]);
  const [nomeLivre, definirNomeLivre] = useState("");
  const [busca, definirBusca] = useState("");
  const [salvando, definirSalvando] = useState(false);

  useEffect(() => {
    void repositorio
      .listarAlimentosDoMaterial()
      .then(definirMaterial)
      .catch(() => definirMaterial([]));
  }, []);

  const disponiveis = material.filter(
    (a) =>
      !jaNaLista.includes(a.id) &&
      a.nome.toLowerCase().includes(busca.trim().toLowerCase()),
  );
  const etapas = [...new Set(disponiveis.map((a) => a.semanaSugerida ?? 5))].sort();

  const alternar = useCallback((id: string) => {
    definirEscolhidos((atuais) =>
      atuais.includes(id) ? atuais.filter((e) => e !== id) : [...atuais, id],
    );
  }, []);

  async function salvar(seguirParaSintomas = false) {
    definirSalvando(true);
    let deuCerto = true;
    if (escolhidos.length > 0) {
      deuCerto = await aoSalvar(async () => {
        await repositorio.adicionarItensReintroducao(paciente.id, escolhidos);
      });
    }
    if (deuCerto && nomeLivre.trim()) {
      deuCerto = await aoSalvar(() =>
        repositorio.adicionarItemLivreReintroducao(paciente.id, nomeLivre.trim()),
      );
    }
    definirSalvando(false);
    if (!deuCerto) return;
    aoFechar();
    // Escolhendo do material, o registro já pode ir direto no alimento do
    // Mapa: entra ligado, e por isso com a marcação. Sem isso ela teria de
    // procurá-lo de novo na tela seguinte.
    if (seguirParaSintomas) aoLancar(escolhidos[0] ? `mapa:${escolhidos[0]}` : "");
  }

  return (
    <Modal titulo={`Alimentos de ${paciente.nome}`} aoFechar={aoFechar}>
      <p className="c-dica">
        Escolha só o que faz sentido para ela. As etapas abaixo são a ordem sugerida no seu
        material — você pode seguir outra.
      </p>

      <Campo rotulo="Buscar no material">
        <Texto valor={busca} aoMudar={definirBusca} placeholder="Nome do alimento" />
      </Campo>

      {etapas.map((etapa) => {
        const daEtapa = disponiveis.filter((a) => (a.semanaSugerida ?? 5) === etapa);
        // "Marcar a etapa inteira": escolher nove alimentos um a um toda vez
        // que a paciente avança de semana é trabalho que o material já
        // resolveu. Continua sendo escolha dela — o botão só marca, e ela
        // desmarca o que não servir antes de salvar.
        const todosMarcados = daEtapa.every((a) => escolhidos.includes(a.id));
        return (
        <div key={etapa} style={{ marginTop: 12 }}>
          <div className="c-bloco-topo">
            <strong style={{ fontSize: 13 }}>
              {etapa === 5 ? "Fora do material" : `Etapa ${etapa}`}
            </strong>
            <button
              type="button"
              className="c-botao c-botao-pequeno c-botao-secundario"
              onClick={() =>
                definirEscolhidos((atuais) =>
                  todosMarcados
                    ? atuais.filter((id) => !daEtapa.some((a) => a.id === id))
                    : [...new Set([...atuais, ...daEtapa.map((a) => a.id)])],
                )
              }
            >
              {todosMarcados ? "Desmarcar a etapa" : `Marcar os ${daEtapa.length}`}
            </button>
          </div>
          <div className="c-chips" style={{ marginTop: 8 }}>
            {daEtapa.map((a) => (
              <button
                key={a.id}
                type="button"
                className="c-chip"
                aria-pressed={escolhidos.includes(a.id)}
                onClick={() => alternar(a.id)}
              >
                {a.nome}
                {a.porcaoReferencia ? ` (${a.porcaoReferencia})` : ""}
              </button>
            ))}
          </div>
        </div>
        );
      })}

      <Campo
        rotulo="Um alimento que não está no material"
        dica="O seu material diz que o que não está na lista entra na etapa 5. É por aqui."
      >
        <Texto valor={nomeLivre} aoMudar={definirNomeLivre} placeholder="Ex.: sucrilhos" />
      </Campo>

      <div className="c-modal-acoes">
        <button type="button" className="c-botao c-botao-secundario" onClick={aoFechar}>
          Cancelar
        </button>
        {/* O caminho que ela tentou sozinha: escolher os alimentos e, em
            seguida, dizer o que a paciente sentiu em cada um. "Ela não vai
            fazer" — então o registro é dela, e não pode ficar a duas telas
            de distância. */}
        <button
          type="button"
          className="c-botao c-botao-secundario"
          disabled={salvando || (escolhidos.length === 0 && !nomeLivre.trim())}
          onClick={() => void salvar(true)}
        >
          Adicionar e registrar
        </button>
        <button
          type="button"
          className="c-botao"
          disabled={salvando || (escolhidos.length === 0 && !nomeLivre.trim())}
          onClick={() => void salvar()}
        >
          {salvando ? "Salvando…" : "Só adicionar"}
        </button>
      </div>
    </Modal>
  );
}

/** A classificação é dela. Nenhum destes valores sai de uma conta automática. */
/**
 * "Virar restrição" (0105): leva um alimento com sintoma do rastreio para as
 * restrições, só quando ela confirma. Ela escolhe o tipo, a gravidade e os
 * alimentos da lista de trocas que ficam ligados. O aviso que a paciente vê
 * na troca é "Você não se sentiu bem no teste".
 */
function ModalVirarRestricao({
  paciente,
  item,
  linha,
  aoFechar,
  aoSalvar,
}: {
  paciente: Paciente;
  item: ItemDeReintroducao;
  linha: { testes: number; comSintoma: number } | null;
  aoFechar: () => void;
  aoSalvar: (nome: string) => void;
}) {
  const doCatalogo = catalogo.alimentos().find((a) => normalizar(a.nome) === normalizar(item.nome));
  const [tipo, definirTipo] = useState<TipoRestricao>("intolerancia");
  const [gravidade, definirGravidade] = useState<GravidadeRestricao>("moderada");
  const [ids, definirIds] = useState<string[]>(doCatalogo ? [doCatalogo.id] : []);
  const [notas, definirNotas] = useState(
    linha ? `Do rastreio: ${linha.comSintoma} de ${linha.testes} ${linha.testes === 1 ? "teste" : "testes"} com sintoma.` : "",
  );
  const [salvando, definirSalvando] = useState(false);
  const [falha, definirFalha] = useState<string | null>(null);

  async function salvar() {
    definirSalvando(true);
    try {
      await repositorio.salvarRestricao(paciente.id, null, tipo, item.nome, gravidade, notas.trim() || null, ids, "rastreio");
      aoSalvar(item.nome);
    } catch (e) {
      definirFalha(e instanceof Error ? e.message : "Não consegui salvar.");
      definirSalvando(false);
    }
  }

  return (
    <Modal titulo={`${item.nome} vira restrição?`} aoFechar={aoFechar}>
      <p className="c-dica">Nada muda sem você salvar. Depois dá para editar ou apagar na ficha, aba Panorama.</p>
      <Campo rotulo="Tipo">
        <Selecao<TipoRestricao>
          valor={tipo}
          aoMudar={definirTipo}
          opcoes={[
            { valor: "alergia", rotulo: "Alergia (some da troca)" },
            { valor: "intolerancia", rotulo: "Intolerância (aviso na troca)" },
            { valor: "sensibilidade", rotulo: "Sensibilidade (aviso na troca)" },
            { valor: "preferencia", rotulo: "Preferência (vai para o fim da troca)" },
          ]}
        />
      </Campo>
      <Campo rotulo="Gravidade">
        <Selecao<GravidadeRestricao>
          valor={gravidade}
          aoMudar={definirGravidade}
          opcoes={[
            { valor: "grave", rotulo: "Grave" },
            { valor: "moderada", rotulo: "Moderada" },
            { valor: "leve", rotulo: "Leve" },
          ]}
        />
      </Campo>
      <AlimentosDaTroca ids={ids} aoMudar={definirIds} />
      <Campo rotulo="Notas (só você vê)">
        <AreaTexto valor={notas} aoMudar={definirNotas} linhas={2} />
      </Campo>
      {falha && (
        <p className="c-aviso c-aviso-erro" role="alert">
          {falha}
        </p>
      )}
      <div className="c-modal-acoes">
        <button type="button" className="c-botao c-botao-secundario" onClick={aoFechar}>
          Cancelar
        </button>
        <button type="button" className="c-botao" disabled={salvando} onClick={() => void salvar()}>
          {salvando ? "Salvando…" : "Virar restrição"}
        </button>
      </div>
    </Modal>
  );
}

function ModalClassificar({
  item,
  linha,
  aoFechar,
  aoSalvar,
}: {
  item: ItemDeReintroducao;
  /** O que foi registrado neste alimento; nulo se ainda não há registro. */
  linha: LinhaPorAlimento | null;
  aoFechar: () => void;
  aoSalvar: (acao: () => Promise<void>) => Promise<boolean>;
}) {
  const [status, definirStatus] = useState<StatusReintroducao>(item.status);
  const [nota, definirNota] = useState(item.notaNutri ?? "");
  const [salvando, definirSalvando] = useState(false);
  const [falhou, definirFalhou] = useState(false);

  return (
    <Modal titulo={item.nome} aoFechar={aoFechar}>
      <p className="c-dica">
        A leitura é sua. Um sintoma registrado não significa que o alimento precise sair — o
        material lembra que a quantidade costuma ser o que muda a resposta.
      </p>

      {/* O registro na frente de quem classifica. */}
      <div className="c-ras-evidencia">
        {linha ? (
          <>
            <p>
              <strong>
                {linha.testes} {linha.testes === 1 ? "teste" : "testes"}
              </strong>
              {linha.dias !== linha.testes ? ` em ${linha.dias} ${linha.dias === 1 ? "dia" : "dias"}` : ""} ·{" "}
              {linha.comSintoma === 0 ? "nenhum com sintoma" : `${linha.comSintoma} com sintoma`} · último em{" "}
              {dataBonita(linha.ultimo)}
            </p>
            {linha.sintomas.length > 0 && (
              <p>
                {linha.sintomas.map((x) => (x.vezes > 1 ? `${x.rotulo} (${x.vezes}×)` : x.rotulo)).join(", ")}
                {linha.intensidadeMaxima !== null ? ` · intensidade até ${linha.intensidadeMaxima}/10` : ""}
              </p>
            )}
            <p>
              Pela conta de pontos: <strong>{linha.escada.rotulo}</strong>
              {linha.escada.pontos > 0 ? ` — ${fraseDaConta(linha.escada)}` : ""}
            </p>
            {linha.semSintomaDepois > 0 && linha.ultimoComSintoma && (
              <p>
                <strong>{primeiraMaiuscula(fraseDoDepois(linha))}.</strong> Por isso a paciente vê “Rever na
                consulta” até você classificar.
              </p>
            )}
          </>
        ) : (
          <p>Ela ainda não registrou este alimento.</p>
        )}
      </div>

      <div className="c-campo">
        <span className="c-rotulo">Como está este alimento para ela</span>
        <div className="c-chips" role="group" aria-label="Classificação do alimento">
          {STATUS.map((s) => (
            <button
              key={s.chave}
              type="button"
              className="c-chip"
              aria-pressed={status === s.chave}
              onClick={() => definirStatus(s.chave)}
            >
              {s.rotulo}
            </button>
          ))}
        </div>
      </div>
      <Campo rotulo="Recado (a paciente vê)" dica="Opcional.">
        <AreaTexto valor={nota} aoMudar={definirNota} linhas={2} />
      </Campo>

      {falhou && (
        <div className="c-aviso c-aviso-erro" role="alert">
          <span>Não consegui salvar a classificação. Feche esta janela para ver o motivo, ou tente de novo.</span>
        </div>
      )}

      <div className="c-modal-acoes">
        <button type="button" className="c-botao c-botao-secundario" onClick={aoFechar}>
          Cancelar
        </button>
        <button
          type="button"
          className="c-botao"
          disabled={salvando}
          onClick={() => {
            definirSalvando(true);
            definirFalhou(false);
            void aoSalvar(() =>
              repositorio.definirStatusReintroducao(item.id, status, nota.trim() || null),
            ).then((deuCerto) => {
              definirSalvando(false);
              if (deuCerto) aoFechar();
              // O motivo aparece na tela de trás, coberta por esta janela:
              // sem este aviso aqui, parecia que o botão não tinha feito nada.
              else definirFalhou(true);
            });
          }}
        >
          {salvando ? "Salvando…" : "Salvar"}
        </button>
      </div>
    </Modal>
  );
}

// -------------------------------------------------------- em que semana ela está

/**
 * Em que semana a paciente está, escolhida por ela.
 *
 * Ela pediu assim: "quando eu libero a rastreabilidade para algum paciente,
 * eu seleciono em qual semana ele tá". Quem fazia rastreio no papel antes de
 * o aplicativo existir chega nele no meio do caminho — a Daniela está na
 * terceira semana e o aplicativo mostra a primeira, porque para ele a
 * contagem começa no primeiro registro digitado.
 *
 * O que fica gravado é a DATA de início, não o número da semana. É o que faz
 * a semana andar sozinha: escolhida a 3 hoje, daqui a sete dias é a 4, sem
 * ninguém voltar aqui. Guardar o número exigiria alguém atualizá-lo toda
 * semana, e o dia em que esquecessem a contagem congelaria em silêncio.
 */
function SemanaDaPaciente({
  paciente,
  inicio,
  orientacao,
  material,
  jaNaLista,
  ocupado,
  aoMudar,
}: {
  paciente: Paciente;
  inicio: string | null;
  orientacao: string | null;
  material: AlimentoDoMaterial[];
  /** Os alimentos do Mapa que a paciente já tem na lista dela. */
  jaNaLista: string[];
  ocupado: boolean;
  aoMudar: (acao: () => Promise<void>) => Promise<boolean>;
}) {
  const [data, definirData] = useState(inicio ?? "");
  const [feito, definirFeito] = useState(false);
  const hoje = hojeSaoPaulo();
  const etapas = etapasDoMaterial(material);
  const semana = semanaEm(data || null, hoje);
  const primeiroNome = paciente.nome.split(" ")[0] ?? paciente.nome;
  const mudou = (data || "") !== (inicio ?? "");
  const passouDoMaterial = semana > etapas.length;

  /**
   * Os alimentos daquela etapa que ela ainda NÃO pôs na lista da paciente.
   *
   * DEFEITO QUE ISTO CONSERTA, relatado por ela: "coloquei minha paciente na
   * semana 2 de rastreio, e para ela não apareceram os alimentos, continuou
   * empacada na 1".
   *
   * Estava certo e parecia errado. O seletor de semana grava a DATA de
   * início — é ela que faz a contagem andar. Só que a lista da paciente é
   * outra coisa: são os alimentos que a nutricionista escolheu para ela, um
   * a um, e nenhum deles entra sozinho. Mudar a semana mudava o número e
   * não mexia na lista, então a tela da paciente continuava com os
   * alimentos da etapa 1 — exatamente o que ela viu.
   *
   * Os alimentos continuam sendo escolha dela ("escolha só o que faz
   * sentido para ela" é a regra da tela ao lado, e não vai virar automático
   * pelas costas). O que faltava era o atalho: dizer quantos faltam daquela
   * etapa e acrescentar os que faltam num clique.
   */
  const daEtapa = material.filter(
    (a) => (a.semanaSugerida ?? 0) === semana && !jaNaLista.includes(a.id),
  );

  function guardar(novaData: string) {
    definirData(novaData);
    definirFeito(false);
  }

  return (
    <div style={{ marginTop: 12, borderTop: "1px solid var(--border)", paddingTop: 12 }}>
      <div className="c-duas-colunas">
        <Campo rotulo={`Em que semana ${primeiroNome} está hoje`}>
          <Selecao
            valor={String(semana)}
            aoMudar={(v) => guardar(inicioParaSemana(Number(v), hoje))}
            opcoes={opcoesDeSemana(etapas, semana)}
          />
        </Campo>
        <Campo rotulo="Começou em" dica="Sabendo o dia exato, a data acerta mais que a semana.">
          <Texto valor={data} aoMudar={guardar} tipo="date" />
        </Campo>
      </div>

      <p className="c-dica" style={{ marginTop: -2 }}>
        {data
          ? `Contando de ${dataBonita(data)}. Daqui a uma semana ela estará na ${semana + 1}: a contagem anda sozinha, você não precisa voltar aqui.`
          : "Sem data, a semana 1 é a do primeiro registro dela — é por isso que quem começou no papel aparece na semana 1."}
      </p>
      {passouDoMaterial && (
        <p className="c-dica">
          O material tem {etapas.length} etapas, e o calendário dela já passou disso. Não é
          erro: a semana aqui conta dias corridos, e uma paciente pode levar mais tempo em
          cada etapa. Se a conta não bate, acerte pela data.
        </p>
      )}

      {/* O que faltava: mudar a semana mudava o número e não a lista dela. */}
      {!mudou && daEtapa.length > 0 && (
        <div className="c-aviso c-aviso-ok" role="status" style={{ display: "block" }}>
          <strong style={{ display: "block", fontSize: 14 }}>
            A etapa {semana} do seu material tem {daEtapa.length}{" "}
            {daEtapa.length === 1 ? "alimento que" : "alimentos que"} {primeiroNome} ainda não
            tem na lista.
          </strong>
          <p className="c-dica" style={{ marginTop: 4 }}>
            Mudar a semana muda a contagem, não a lista: os alimentos continuam sendo a sua
            escolha. {daEtapa.map((a) => a.nome).join(", ")}.
          </p>
          <button
            type="button"
            className="c-botao c-botao-pequeno"
            style={{ marginTop: 8 }}
            disabled={ocupado}
            onClick={() => {
              void aoMudar(async () => {
                await repositorio.adicionarItensReintroducao(
                  paciente.id,
                  daEtapa.map((a) => a.id),
                );
              });
            }}
          >
            Acrescentar {daEtapa.length === 1 ? "esse alimento" : `os ${daEtapa.length}`} à lista
            dela
          </button>
        </div>
      )}

      {mudou && (
        <button
          type="button"
          className="c-botao c-botao-pequeno"
          style={{ marginTop: 8 }}
          disabled={ocupado}
          onClick={() => {
            void aoMudar(() =>
              // A orientação viaja junto sem ser tocada: a função do banco
              // grava os dois campos de uma vez, e mandar nulo aqui apagaria
              // o recado que ela escreveu para a paciente.
              repositorio.definirAcompanhamentoReintroducao(
                paciente.id,
                data || null,
                orientacao,
              ),
            ).then((deuCerto) => definirFeito(deuCerto));
          }}
        >
          Salvar a semana
        </button>
      )}
      {feito && !mudou && <p className="c-dica">Salvo. A contagem já mudou na tela dela.</p>}
    </div>
  );
}

// ------------------------------------------------------------ acompanhamento

// ------------------------------------------------------------ acompanhamento

function Acompanhamento({
  paciente,
  inicio,
  orientacao,
  ocupado,
  aoMudar,
}: {
  paciente: Paciente;
  inicio: string | null;
  orientacao: string | null;
  ocupado: boolean;
  aoMudar: (acao: () => Promise<void>) => Promise<boolean>;
}) {
  const [texto, definirTexto] = useState(orientacao ?? "");
  const [feito, definirFeito] = useState(false);

  return (
    <>
      <div className="c-bloco" style={{ marginTop: 14 }}>
        <strong style={{ fontSize: 14 }}>Recado para {paciente.nome}</strong>
        <p className="c-dica">
          Aparece no topo da tela dela. Em branco, ela vê o texto geral de acolhimento.
        </p>
        <Campo rotulo="Orientação">
          <AreaTexto valor={texto} aoMudar={definirTexto} linhas={4} />
        </Campo>
      </div>

      {feito && (
        <div className="c-aviso" role="status">
          <span>Salvo.</span>
        </div>
      )}

      <button
        type="button"
        className="c-botao c-botao-pequeno"
        style={{ marginTop: 14 }}
        disabled={ocupado}
        onClick={() => {
          definirFeito(false);
          void aoMudar(() =>
            // `inicio` vai junto sem ser tocado: a função do banco grava os
            // dois campos de uma vez, então mandar nulo aqui apagaria a
            // semana que ela acabou de escolher lá em cima.
            repositorio.definirAcompanhamentoReintroducao(
              paciente.id,
              inicio || null,
              texto.trim() || null,
            ),
          ).then((deuCerto) => definirFeito(deuCerto));
        }}
      >
        Salvar recado
      </button>
    </>
  );
}
