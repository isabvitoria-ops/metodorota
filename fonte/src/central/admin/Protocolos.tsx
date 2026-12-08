import { Fragment, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { Paciente } from "@/central/types";
import type {
  AvaliacaoFisica,
  ConteudoProtocolo,
  DadosAvaliacao,
  FichaProtocolo,
  GrupoDoProtocolo,
  ItemProtocolo,
  OpcaoProtocolo,
  RefeicaoProtocolo,
  ResumoProtocolo,
  TrocaDaTabela,
} from "@/central/types/protocolo";
import { AVALIACAO_VAZIA, CONTEUDO_VAZIO } from "@/central/types/protocolo";
import { Link, useParams } from "react-router-dom";
import { rotas } from "@/central/rotas";
import { repositorio } from "@/central/dados/repositorio";
import { fotosDoProtocolo } from "@/central/utils/fotosDoProtocolo";
import { DocumentoProtocolo } from "@/central/components/DocumentoProtocolo";
import { useSessao } from "@/central/autenticacao/SessaoContexto";
import { dataBonita } from "@/central/utils/situacao";
import { AreaDeLinhas, AreaTexto, Campo, NumeroDecimal, Selecao, Texto } from "./componentes/Campos";
import { EditorDaMedidaCaseira } from "./EditorDaMedidaCaseira";
import { ColinhaDeMedidas } from "./ColinhaDeMedidas";
import { CriarAlimento } from "./CriarAlimento";
import { Modal } from "./componentes/Modal";
import { Busca } from "@/central/calculos/Busca";
import { alimentoPorId, base as baseDaTabela, etiquetaDaFonte, medidasComAGuardada, somaDoNutriente, valorDe, type ItemDaDieta } from "@/central/calculos/tabela";
import {
  comMedida,
  gramasDaTrocaPelaConta,
  meiaEmMeia,
  quantidadeDaTroca,
  trocaViraPrincipal,
  textoDaMedida,
  itemDaTabela,
  macrosDoItem,
  itensDoPlano,
  metaDaAvaliacao,
  perfilDaAvaliacao,
  somarMacros,
  substituicoesDoItem,
  temCalculo,
  trocasEscritasDe,
  totalDoDia,
  type Macros,
  type MetaDoDia,
  type PerfilDaPaciente,
  type PorCem,
  type ValorPorCem,
} from "@/central/utils/calculoDoProtocolo";
import { CRITERIOS } from "@/central/calculos/motor/dieta.mjs";
import { trazerDaConta } from "@/central/calculos/meusNaConta";
import { TabelaDeNutrientes } from "@/central/calculos/TabelaDeNutrientes";
import { nutrientesDoDia } from "@/central/calculos/nutrientesDoDia";
import { distribuicaoPadronizada } from "@/central/calculos/motor/energia.mjs";
import { fichaDaPaciente, fichasParaConferir, guardarFichaDaPaciente, protocoloDaFicha, refeicoesDaFicha } from "./fichaDoProtocolo";
import { divergencias, gramasEmTexto, porcentagem, type Divergencia } from "@/central/utils/divergenciaDoCalculo";
import { numeroDeTexto, textoDeNumero } from "@/central/utils/numero";
import { conferirAvaliacao } from "@/central/utils/conferenciaAvaliacao";
import {
  OUTRO_METODO,
  PROTOCOLOS_DE_AVALIACAO,
  protocoloDoMetodo,
} from "@/central/utils/protocolosDeAvaliacao";
import {
  alternar,
  todas,
  moverRecolhidas,
  removerRecolhida,
  inserirRecolhida,
  resumoDaRefeicao,
} from "@/central/utils/recolherRefeicoes";
import { duplicarRefeicao } from "@/central/utils/duplicarRefeicao";
import {
  CIRCUNFERENCIAS,
  DIAMETROS,
  DOBRAS,
  medidasPreenchidas,
  valoresDeMedidas,
} from "@/central/utils/medidasCorporais";
import { hojeSaoPaulo, dataBonita as diaBonito } from "@/central/utils/situacao";
import { reduzirFoto } from "@/central/utils/reduzirFoto";
import { calcularTudo } from "@/central/utils/calculosAntropometricos";
import { energiaEMacros } from "@/central/utils/calculoEnergia";
import { percentuaisDosGramas, type Percentuais } from "@/central/utils/planejamentoDeMacros";
import { DivisaoPorPercentual, FaixasDeReferencia, MetaDePesoNoCalculo } from "./componentes/PlanejamentoNoCalculo";
import { abrirImpressao } from "@/central/utils/impressao";
import type { ReceitaDaNutri } from "@/central/types/receita";

/**
 * Protocolo alimentar — área da nutricionista.
 *
 * Montado à mão, refeição por refeição. A primeira versão desta tela tentava
 * interpretar o protocolo colado do Google Docs; ela testou e o resultado
 * saiu bagunçado, então o caminho de colar saiu inteiro. Digitar dá mais
 * trabalho uma vez e evita conferir tudo toda vez — foi a escolha dela, e
 * está certa.
 *
 * A tela não calcula nada: nem caloria, nem macro, nem porção. Ela faz o
 * cálculo fora, do jeito dela; o aplicativo guarda o resultado e mostra
 * bonito para a paciente.
 */

/**
 * As refeições mais comuns, para acrescentar num toque.
 *
 * É lista de atalho, não de obrigação: paciente com quatro refeições recebe
 * quatro, e o campo ao lado aceita qualquer nome que ela queira ("Pré-treino",
 * "Jantar de sábado", "Ceia opcional").
 */
const REFEICOES_COMUNS = [
  "Café da manhã",
  "Lanche da manhã",
  "Almoço",
  "Lanche da tarde",
  "Jantar",
  "Ceia",
];

export function Protocolos() {
  const [aba, definirAba] = useState<"pacientes" | "grupos">("pacientes");
  const [grupos, definirGrupos] = useState<GrupoDoProtocolo[]>([]);
  const [pacientes, definirPacientes] = useState<Paciente[]>([]);
  const [resumos, definirResumos] = useState<ResumoProtocolo[]>([]);
  const { pacienteId = "" } = useParams();
  const [escolhida, definirEscolhida] = useState(pacienteId);
  const [busca, definirBusca] = useState("");
  const [erro, definirErro] = useState<string | null>(null);

  const carregarResumos = useCallback(async () => {
    definirResumos(await repositorio.protocolosDasPacientes().catch(() => []));
  }, []);

  const carregarGrupos = useCallback(async () => {
    definirGrupos(await repositorio.listarGruposProtocolo().catch(() => []));
  }, []);

  useEffect(() => {
    void repositorio
      .listarPacientes()
      .then(definirPacientes)
      .catch((e: unknown) =>
        definirErro(e instanceof Error ? e.message : "Não consegui carregar as pacientes."),
      );
    void carregarResumos();
    void carregarGrupos();
  }, [carregarResumos, carregarGrupos]);

  const visiveis = pacientes.filter((p) =>
    p.nome.toLowerCase().includes(busca.trim().toLowerCase()),
  );
  const paciente = pacientes.find((p) => p.id === escolhida) ?? null;
  const comProtocolo = resumos.filter((r) => r.situacao === "publicado").length;

  function rotuloDa(p: Paciente): string {
    const resumo = resumos.find((r) => r.pacienteId === p.id);
    if (!resumo) return p.nome;
    if (resumo.temRascunho) return `${p.nome} · rascunho não publicado`;
    if (resumo.situacao === "publicado") return `${p.nome} · publicado`;
    return `${p.nome} · sem protocolo`;
  }

  return (
    <>
      <div style={{ marginBottom: 4 }}>
        <h1 className="c-titulo" style={{ fontSize: 28 }}>
          Plano alimentar
        </h1>
        <p className="c-subtitulo">
          Monte a dieta, veja a conta e libere para a paciente, tudo no mesmo lugar. Ela só vê depois que você liberar.
        </p>
        <p className="c-dica" style={{ marginTop: 4 }}>
          Fichas antigas deste computador, composição corporal avulsa, seus alimentos e a TBCA ficam na{" "}
          <Link to={rotas.adminCalculos}>calculadora completa</Link>.
        </p>
      </div>

      {erro && (
        <div className="c-aviso c-aviso-erro" role="alert">
          <span>{erro}</span>
        </div>
      )}

      <div className="c-admin-abas" style={{ marginTop: 16, marginBottom: 4 }}>
        <button
          type="button"
          className={`c-admin-aba ${aba === "pacientes" ? "ativo" : ""}`}
          onClick={() => definirAba("pacientes")}
        >
          Protocolo das pacientes
        </button>
        <button
          type="button"
          className={`c-admin-aba ${aba === "grupos" ? "ativo" : ""}`}
          onClick={() => definirAba("grupos")}
        >
          Grupos de alimentos
        </button>
      </div>

      {/* As duas ficam montadas, só uma aparece. Desmontar a de protocolo
          ao ir em "Grupos" jogava fora o que ela tinha acabado de escrever —
          era o "é como se não salvasse só porque fui para outra aba". */}
      <div hidden={aba !== "grupos"}>
        <GruposDeAlimentos grupos={grupos} aoMudar={() => void carregarGrupos()} />
      </div>

      <div hidden={aba !== "pacientes"}>
      <Campo rotulo="Buscar paciente">
        <Texto valor={busca} aoMudar={definirBusca} placeholder="Nome" />
      </Campo>
      <p className="c-dica" style={{ marginTop: 6 }}>
        {comProtocolo === 0
          ? "Nenhuma paciente com protocolo publicado ainda."
          : `${comProtocolo} ${comProtocolo === 1 ? "paciente está" : "pacientes estão"} com protocolo publicado.`}
      </p>

      <Campo rotulo="Paciente">
        <Selecao
          valor={escolhida}
          aoMudar={definirEscolhida}
          opcoes={[
            { valor: "", rotulo: "Escolha a paciente" },
            ...visiveis.map((p) => ({ valor: p.id, rotulo: rotuloDa(p) })),
          ]}
        />
      </Campo>

      {paciente && (
        /* `key` pelo id: sem ela, trocar de paciente com a tela aberta
           deixaria o rascunho de uma aparecendo no lugar do da outra — e
           salvar gravaria a dieta errada na ficha errada. Já aconteceu duas
           vezes neste projeto; aqui o estrago seria clínico. */
        <EditorDoProtocolo
          key={paciente.id}
          paciente={paciente}
          grupos={grupos}
          aoMudar={() => void carregarResumos()}
        />
      )}
      </div>
    </>
  );
}

function EditorDoProtocolo({
  paciente,
  grupos,
  aoMudar,
}: {
  paciente: Paciente;
  grupos: GrupoDoProtocolo[];
  aoMudar: () => void;
}) {
  const [ficha, definirFicha] = useState<FichaProtocolo | null>(null);
  const [titulo, definirTitulo] = useState("Protocolo alimentar");
  const [conteudo, definirConteudo] = useState<ConteudoProtocolo>(CONTEUDO_VAZIO);
  const [ajustes, definirAjustes] = useState("");
  const [nomeNovo, definirNomeNovo] = useState("");
  const [aviso, definirAviso] = useState<string | null>(null);
  const [erro, definirErro] = useState<string | null>(null);
  const [ocupado, definirOcupado] = useState(false);
  // Quais refeicoes estao minimizadas. So visual -- ver
  // `utils/recolherRefeicoes.ts` para o porque de morar aqui e nao no bloco.
  const [recolhidas, definirRecolhidas] = useState<ReadonlySet<number>>(new Set<number>());
  const [guardando, definirGuardando] = useState<"parado" | "salvando" | "salvo">("parado");
  const [imprimindo, definirImprimindo] = useState(false);
  const [fotosDoPdf, definirFotosDoPdf] = useState<Record<string, string>>({});
  const { configuracoes } = useSessao();
  // O que veio do banco. Enquanto for igual ao da tela, não há o que guardar
  // — e é isso que impede o salvamento automático de disparar na abertura.
  const espelho = useRef<string>("");
  // As receitas da Cozinha, para ela escolher qual vai em cada refeição.
  // Se não carregarem, o editor continua: só some a escolha de receita.
  const [receitas, definirReceitas] = useState<ReceitaDaNutri[]>([]);

  // A tabela de alimentos do Cálculos (etapa 1, 30/11/2026): o protocolo
  // calcula. Sem ela, o editor continua funcionando com texto livre.
  const [tabelaPronta, definirTabelaPronta] = useState(false);
  const [erroDaTabela, definirErroDaTabela] = useState<string | null>(null);
  // Muda quando os alimentos dela chegam da conta (etapa 3): a busca e as
  // contas passam a achar os cadastrados em outro aparelho.
  const [versaoDaTabela, definirVersaoDaTabela] = useState(0);
  useEffect(() => {
    let vivo = true;
    baseDaTabela
      .carregar()
      .then(() => {
        if (!vivo) return;
        definirTabelaPronta(true);
        trazerDaConta()
          .then(() => vivo && definirVersaoDaTabela((v) => v + 1))
          .catch(() => undefined);
      })
      .catch(() => vivo && definirErroDaTabela("Não consegui carregar a tabela de alimentos. Recarregue a página; o texto livre continua funcionando."));
    return () => {
      vivo = false;
    };
  }, []);
  const porCem = useCallback<PorCem>(
    (codigo) => (tabelaPronta ? valoresPorCem(codigo) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [tabelaPronta, versaoDaTabela],
  );

  // Meta do dia (etapa 3): a prescrição da avaliação física mais recente.
  // Só ela vê; sem avaliação com energia, fica só o total.
  // Sexo, idade e peso também vêm dela: escolhem as DRIs e o g/kg do resumo.
  const [meta, definirMeta] = useState<MetaDoDia | null>(null);
  const [perfil, definirPerfil] = useState<PerfilDaPaciente>({ sexo: null, idade: null, peso: null });
  useEffect(() => {
    let vivo = true;
    repositorio
      .avaliacoesDoPaciente(paciente.id)
      .then((lista) => {
        if (!vivo) return;
        definirMeta(metaDaAvaliacao(lista));
        definirPerfil(perfilDaAvaliacao(lista));
      })
      .catch(() => undefined);
    return () => {
      vivo = false;
    };
  }, [paciente.id]);

  // Conferir com a ficha do Cálculos (30/11/2026): só ela vê o aviso.
  const fichas = useMemo(() => fichasParaConferir(), []);
  const [fichaId, definirFichaId] = useState(() => fichaDaPaciente(paciente.id, paciente.nome, fichas));
  const daFicha = useMemo(() => refeicoesDaFicha(fichaId), [fichaId]);
  const avisos = useMemo(
    () => (daFicha ? divergencias(conteudo.refeicoes, daFicha) : []),
    [conteudo.refeicoes, daFicha],
  );
  const [conferirAntes, definirConferirAntes] = useState(false);

  // Trazer uma ficha do Cálculos para o rascunho (etapa 3).
  const [fichaParaTrazer, definirFichaParaTrazer] = useState(() => fichaId || fichas[0]?.id || "");
  const [trocarRefeicoes, definirTrocarRefeicoes] = useState(false);
  function trazerFicha() {
    const refeicoes = protocoloDaFicha(fichaParaTrazer, valorPorCem);
    definirTrocarRefeicoes(false);
    if (!refeicoes || refeicoes.length === 0) {
      definirErro("Não consegui ler essa ficha do Cálculos.");
      return;
    }
    definirConteudo((atual) => ({ ...atual, refeicoes }));
    definirRecolhidas(new Set<number>());
    definirFichaId(fichaParaTrazer);
    guardarFichaDaPaciente(paciente.id, fichaParaTrazer);
    definirAviso(
      `Ficha trazida para o rascunho: ${refeicoes.length === 1 ? "1 refeição" : `${refeicoes.length} refeições`}. Confira os nomes que ela vê e publique quando quiser.`,
    );
  }

  useEffect(() => {
    let vivo = true;
    repositorio
      .receitasDaNutri()
      .then((lista) => vivo && definirReceitas(lista))
      .catch(() => undefined);
    return () => {
      vivo = false;
    };
  }, []);

  const carregar = useCallback(async () => {
    const dados = await repositorio.protocoloDoPaciente(paciente.id);
    definirFicha(dados);
    const base = dados.rascunho ?? dados.publicado;
    definirTitulo(base?.titulo ?? "Protocolo alimentar");
    definirConteudo(base?.conteudo ?? CONTEUDO_VAZIO);
    definirAjustes(base?.ajustes ?? "");
    espelho.current = JSON.stringify([
      base?.titulo ?? "Protocolo alimentar",
      base?.conteudo ?? CONTEUDO_VAZIO,
      base?.ajustes ?? "",
    ]);
    definirGuardando("parado");
  }, [paciente.id]);

  useEffect(() => {
    void carregar().catch((e: unknown) =>
      definirErro(e instanceof Error ? e.message : "Não consegui abrir o protocolo."),
    );
  }, [carregar]);

  /**
   * Guarda o rascunho sozinho, um segundo e meio depois de ela parar de
   * escrever.
   *
   * Ela reclamou que "é como se não salvasse" ao mudar de assunto na tela.
   * Um botão que só ela lembra de apertar é uma armadilha quando o que se
   * perde é a dieta de alguém. Guardar sozinho nunca publica: a paciente
   * continua vendo o que estava no ar.
   */
  useEffect(() => {
    const atual = JSON.stringify([titulo, conteudo, ajustes]);
    if (atual === espelho.current) return;
    if (conteudo.refeicoes.length === 0 && conteudo.orientacoes.length === 0) return;

    definirGuardando("salvando");
    const relogio = setTimeout(() => {
      void repositorio
        .salvarRascunhoProtocolo(paciente.id, titulo, limpar(conteudo), ajustes.trim() || null)
        .then(() => {
          espelho.current = atual;
          definirGuardando("salvo");
          aoMudar();
        })
        .catch(() => definirGuardando("parado"));
    }, 1500);

    return () => clearTimeout(relogio);
  }, [titulo, conteudo, ajustes, paciente.id, aoMudar]);

  function publicar() {
    void executar(async () => {
      // Salvar antes de publicar: sem isto, publicar mandaria para a
      // paciente a versão de antes da última correção na tela.
      await repositorio.salvarRascunhoProtocolo(paciente.id, titulo, limpar(conteudo), ajustes.trim() || null);
      await repositorio.publicarProtocolo(paciente.id);
    }, `Publicado. ${paciente.nome} já vê o protocolo no aplicativo.`);
  }

  async function executar(acao: () => Promise<void>, mensagem: string) {
    definirOcupado(true);
    definirErro(null);
    try {
      await acao();
      await carregar();
      aoMudar();
      definirAviso(mensagem);
    } catch (e: unknown) {
      definirErro(e instanceof Error ? e.message : "Não consegui salvar.");
    } finally {
      definirOcupado(false);
    }
  }

  async function gerarPdf() {
    definirFotosDoPdf(await fotosDoProtocolo(publicado?.conteudo ?? null));
    definirImprimindo(true);
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        let jaSaiu = false;
        const limpar = () => {
          if (jaSaiu) return;
          jaSaiu = true;
          window.removeEventListener("afterprint", limpar);
          clearTimeout(prazo);
          definirImprimindo(false);
        };
        const prazo = setTimeout(limpar, 60_000);
        window.addEventListener("afterprint", limpar);
        abrirImpressao();
      });
    });
  }

  function acrescentarRefeicao(nome: string) {
    const limpo = nome.trim();
    if (!limpo) return;
    definirConteudo({
      ...conteudo,
      refeicoes: [
        ...conteudo.refeicoes,
        // Nasce sem alimento: o primeiro gesto agora é digitar na busca da
        // tabela, logo abaixo (etapa 1). Antes nascia com uma linha em branco
        // de texto, que sobrava vazia quando o alimento vinha da tabela.
        { nome: limpo, opcoes: [{ rotulo: "", itens: [], notas: [] }] },
      ],
    });
    definirAviso(null);
  }

  const publicado = ficha?.publicado ?? null;
  const jaTem = (nome: string) =>
    conteudo.refeicoes.some((r) => r.nome.toLowerCase() === nome.toLowerCase());

  // O que a paciente tem de status, para o resumo do lado.
  const situacaoParaElaTexto =
    guardando === "salvando"
      ? "Guardando…"
      : publicado
        ? `No ar: versão ${publicado.versao}${publicado.publicadoEm ? `, de ${dataBonita(publicado.publicadoEm.slice(0, 10))}` : ""}.${ficha?.rascunho || guardando === "salvo" ? " Há mudanças que ela ainda não vê." : ""}`
        : ficha?.rascunho || guardando === "salvo"
          ? "Rascunho guardado. Ela ainda não vê."
          : "Ainda não foi liberado para ela.";
  const liberar = () => (avisos.length > 0 ? definirConferirAntes(true) : publicar());

  return (
    <div className="c-plano" style={{ marginTop: 18 }}>
      <div className="c-plano-principal">
      {aviso && (
        <div className="c-aviso c-aviso-ok" role="status">
          <span>{aviso}</span>
        </div>
      )}
      {erro && (
        <div className="c-aviso c-aviso-erro" role="alert">
          <span>{erro}</span>
        </div>
      )}

      {/* "Guardando…", "Rascunho guardado" e "No ar: versão N" moram no
          resumo do lado ("Para a paciente"): aqui em cima repetiam o mesmo. */}

      <Campo rotulo="Título do protocolo">
        <Texto valor={titulo} aoMudar={definirTitulo} placeholder="Protocolo de emagrecimento" />
      </Campo>

      <section className="c-mde-modo">
        <div>
          <strong>Plano em medidas caseiras</strong>
          <span>
            {conteudo.medidasCaseiras
              ? "Ligado: ela vê a medida com o desenho do utensílio no lugar dos gramas. Os gramas ficam só para você."
              : "Desligado: ela vê a quantidade como você escreveu (gramas)."}
          </span>
        </div>
        <div className="c-mde-modo-botoes">
          <button
            type="button"
            className={`c-botao c-botao-pequeno ${conteudo.medidasCaseiras ? "c-botao-secundario" : ""}`}
            onClick={() => definirConteudo({ ...conteudo, medidasCaseiras: !conteudo.medidasCaseiras })}
          >
            {conteudo.medidasCaseiras ? "Voltar para gramas" : "Usar medidas caseiras"}
          </button>
          <ColinhaDeMedidas />
        </div>
      </section>

      <Campo
        rotulo="Ajustes desta semana"
        dica="Aparece em destaque no topo da tela dela. Serve para trocar uma coisa sem refazer o protocolo."
      >
        <AreaTexto valor={ajustes} aoMudar={definirAjustes} linhas={2} />
      </Campo>

      <Campo rotulo="Orientações gerais" dica="Uma por linha. Aparecem antes das refeições.">
        <AreaDeLinhas
          valor={conteudo.orientacoes}
          aoMudar={(lista) => definirConteudo({ ...conteudo, orientacoes: lista })}
          linhas={3}
        />
      </Campo>

      <h2 className="c-secao-titulo" style={{ marginTop: 22 }}>
        Refeições
      </h2>
      <p className="c-dica" style={{ marginTop: 0 }}>
        Acrescente só as refeições desta paciente. Toque no nome para mudar.
      </p>

      <div className="c-chips">
        {REFEICOES_COMUNS.filter((nome) => !jaTem(nome)).map((nome) => (
          <button
            key={nome}
            type="button"
            className="c-chip"
            onClick={() => acrescentarRefeicao(nome)}
          >
            + {nome}
          </button>
        ))}
      </div>

      <div className="c-duas-colunas">
        <Campo rotulo="Outra refeição" dica="Escreva o nome e acrescente.">
          <Texto valor={nomeNovo} aoMudar={definirNomeNovo} placeholder="Pré-treino" />
        </Campo>
        <Campo rotulo=" ">
          <button
            type="button"
            className="c-botao c-botao-secundario"
            disabled={!nomeNovo.trim()}
            onClick={() => {
              acrescentarRefeicao(nomeNovo);
              definirNomeNovo("");
            }}
          >
            Acrescentar
          </button>
        </Campo>
      </div>

      {conteudo.refeicoes.length === 0 && (
        <p className="c-dica">
          Nenhuma refeição ainda. Use os botões acima para montar o dia desta paciente.
        </p>
      )}

      {fichas.length > 0 && tabelaPronta && (
        <div className="c-trazer-ficha">
          <Campo
            rotulo="Trazer uma ficha do Cálculos"
            dica="Vem cada refeição com os alimentos, gramas e opções da ficha. Os nomes que ela vê começam iguais aos da tabela; você ajusta. Nada é publicado sem você."
          >
            <div className="c-trazer-ficha-linha">
              <Selecao
                valor={fichaParaTrazer}
                aoMudar={definirFichaParaTrazer}
                opcoes={fichas.map((f) => ({
                  valor: f.id,
                  rotulo: `${f.nome}${f.atualizadoEm ? ` · ${diaBonito(f.atualizadoEm.slice(0, 10))}` : ""}`,
                }))}
              />
              <button
                type="button"
                className="c-botao c-botao-secundario"
                disabled={!fichaParaTrazer}
                onClick={() =>
                  conteudo.refeicoes.some((r) => r.opcoes.some((o) => o.itens.length > 0))
                    ? definirTrocarRefeicoes(true)
                    : trazerFicha()
                }
              >
                Trazer para o rascunho
              </button>
            </div>
          </Campo>
        </div>
      )}
      {trocarRefeicoes && (
        <Modal titulo="Trocar as refeições do rascunho?" aoFechar={() => definirTrocarRefeicoes(false)}>
          <p>
            As refeições que estão aqui agora saem e entram as da ficha. Orientações e textos continuam como estão. O que já está
            publicado para a paciente não muda até você publicar.
          </p>
          <div className="c-modal-acoes">
            <button type="button" className="c-botao" onClick={() => definirTrocarRefeicoes(false)}>
              Cancelar
            </button>
            <button type="button" className="c-botao c-botao-secundario" onClick={trazerFicha}>
              Trocar as refeições
            </button>
          </div>
        </Modal>
      )}


      {fichas.length > 0 && conteudo.refeicoes.length > 0 && (
        <div className="c-conferir-ficha">
          <Campo
            rotulo="Conferir com a ficha do Cálculos"
            dica={
              fichaId
                ? avisos.length > 0
                  ? `${avisos.length === 1 ? "1 alimento está" : `${avisos.length} alimentos estão`} mais de 15% diferente da ficha. Só você vê este aviso.`
                  : "Os gramas daqui batem com a ficha (até 15% de diferença). Só você vê este aviso."
                : "Escolha a ficha desta paciente para o app comparar os gramas. A ficha fica neste navegador."
            }
          >
            <Selecao
              valor={fichaId}
              aoMudar={(id) => {
                definirFichaId(id);
                guardarFichaDaPaciente(paciente.id, id);
              }}
              opcoes={[
                { valor: "", rotulo: "Não conferir" },
                ...fichas.map((f) => ({
                  valor: f.id,
                  rotulo: `${f.nome}${f.atualizadoEm ? ` · ${diaBonito(f.atualizadoEm.slice(0, 10))}` : ""}`,
                })),
              ]}
            />
          </Campo>
        </div>
      )}

      {/* Com o dia montado inteiro, a tela passa de cem campos. Fechar tudo
          de uma vez e abrir so a refeicao em que ela esta mexendo e o que
          ela pediu -- e o que torna a tela utilizavel num plano completo. */}
      {conteudo.refeicoes.length > 1 && (
        <div className="c-barra-recolher">
          <button
            type="button"
            className="c-link"
            onClick={() => definirRecolhidas(todas(conteudo.refeicoes.length))}
            disabled={recolhidas.size === conteudo.refeicoes.length}
          >
            Minimizar todas
          </button>
          <button
            type="button"
            className="c-link"
            onClick={() => definirRecolhidas(new Set<number>())}
            disabled={recolhidas.size === 0}
          >
            Abrir todas
          </button>
        </div>
      )}

      {conteudo.refeicoes.map((refeicao, iRefeicao) => (
        <BlocoDaRefeicao
          key={iRefeicao}
          refeicao={refeicao}
          grupos={grupos}
          receitas={receitas}
          pacienteId={paciente.id}
          caseiras={conteudo.medidasCaseiras === true}
          primeira={iRefeicao === 0}
          ultima={iRefeicao === conteudo.refeicoes.length - 1}
          recolhida={recolhidas.has(iRefeicao)}
          avisos={avisos.filter((a) => a.refeicao === iRefeicao)}
          porCem={porCem}
          tabelaPronta={tabelaPronta}
          erroDaTabela={erroDaTabela}
          aoNovoAlimento={() => definirVersaoDaTabela((v) => v + 1)}
          aoRecolher={() => definirRecolhidas(alternar(recolhidas, iRefeicao))}
          aoTrocar={(nova) => definirConteudo(trocarRefeicao(conteudo, iRefeicao, nova))}
          aoDuplicar={() => {
            definirRecolhidas(inserirRecolhida(recolhidas, iRefeicao + 1));
            definirConteudo(duplicarRefeicao(conteudo, iRefeicao));
            definirAviso(`"${refeicao.nome}" duplicada logo abaixo. Troque o nome e o horário da cópia.`);
          }}
          aoRemover={() => {
            definirRecolhidas(removerRecolhida(recolhidas, iRefeicao));
            definirConteudo(removerRefeicao(conteudo, iRefeicao));
          }}
          aoMover={(passo) => {
            definirRecolhidas(moverRecolhidas(recolhidas, iRefeicao, iRefeicao + passo));
            definirConteudo(moverRefeicao(conteudo, iRefeicao, passo));
          }}
        />
      ))}

      {tabelaPronta && temCalculo(conteudo) && (
        <TabelaDeNutrientes
          id="nutrientes-do-plano"
          aberta={false}
          itens={itensDoPlano(conteudo) as ItemDaDieta[]}
          sexo={perfil.sexo}
          idade={perfil.sexo ? perfil.idade : null}
          energiaKcal={totalDoDia(conteudo, porCem).kcal}
          semPerfil={
            <>
              Para comparar com as recomendações, preencha o <strong>sexo</strong> e a <strong>idade</strong> (19 anos ou mais) na avaliação
              física desta paciente, aqui embaixo.
            </>
          }
          nota="Só os alimentos da tabela; nas refeições com versões, conta a primeira. O que a tabela não traz não entra como zero (*), e “com o dado” diz em quantos alimentos ele existe."
        />
      )}

      <h2 className="c-secao-titulo" style={{ marginTop: 24 }}>
        Orientações de rotina
      </h2>
      <p className="c-dica" style={{ marginTop: 0 }}>
        Blocos de texto que ficam no fim, fechados. A paciente abre quando quiser — acordar cedo,
        beber água, como cozinhar, o que fazer no fim de semana.
      </p>

      {conteudo.secoes.map((secao, i) => (
        <div className="c-bloco" key={i}>
          <div className="c-bloco-topo">
            <Texto
              valor={secao.titulo}
              aoMudar={(v) =>
                definirConteudo({
                  ...conteudo,
                  secoes: conteudo.secoes.map((x, j) => (j === i ? { ...x, titulo: v } : x)),
                })
              }
            />
            <button
              type="button"
              className="c-link"
              onClick={() =>
                definirConteudo({ ...conteudo, secoes: conteudo.secoes.filter((_, j) => j !== i) })
              }
            >
              Remover
            </button>
          </div>
          <Campo rotulo="Texto" dica="Um parágrafo por linha.">
            <AreaDeLinhas
              valor={secao.paragrafos}
              linhas={3}
              aoMudar={(lista) =>
                definirConteudo({
                  ...conteudo,
                  secoes: conteudo.secoes.map((x, j) =>
                    j === i ? { ...x, paragrafos: lista } : x,
                  ),
                })
              }
            />
          </Campo>
        </div>
      ))}

      <button
        type="button"
        className="c-botao c-botao-secundario"
        style={{ marginTop: 12 }}
        onClick={() =>
          definirConteudo({
            ...conteudo,
            secoes: [...conteudo.secoes, { titulo: "", paragrafos: [] }],
          })
        }
      >
        + Acrescentar bloco de rotina
      </button>

      <div style={{ display: "grid", gap: 10, marginTop: 22 }}>
        <button
          type="button"
          className="c-botao"
          disabled={ocupado}
          onClick={() =>
            void executar(
              () =>
                repositorio.salvarRascunhoProtocolo(
                  paciente.id,
                  titulo,
                  limpar(conteudo),
                  ajustes.trim() || null,
                ),
              "Rascunho salvo. A paciente ainda não vê.",
            )
          }
        >
          Salvar rascunho
        </button>

        <button
          type="button"
          className="c-botao c-botao-secundario"
          disabled={ocupado || conteudo.refeicoes.length === 0}
          onClick={() => (avisos.length > 0 ? definirConferirAntes(true) : publicar())}
        >
          Publicar para {paciente.nome.split(" ")[0]}
        </button>

        {publicado && (
          <button
            type="button"
            className="c-botao c-botao-secundario"
            disabled={ocupado}
            onClick={() =>
              void executar(
                () => repositorio.definirAjustesProtocolo(paciente.id, ajustes.trim() || null),
                "Recado da semana atualizado. Chegou na paciente agora.",
              )
            }
          >
            Enviar só os ajustes
          </button>
        )}

        {publicado && (
          <button
            type="button"
            className="c-botao c-botao-secundario"
            onClick={() => void gerarPdf()}
          >
            Gerar PDF da dieta publicada
          </button>
        )}

        {ficha?.rascunho && (
          <button
            type="button"
            className="c-link"
            disabled={ocupado}
            onClick={() =>
              void executar(
                () => repositorio.descartarRascunhoProtocolo(paciente.id),
                "Rascunho descartado. O que estava no ar continua igual.",
              )
            }
          >
            Descartar rascunho
          </button>
        )}
      </div>

      <AvaliacoesDaPaciente paciente={paciente} />

      {(ficha?.historico.length ?? 0) > 0 && (
        <>
          <h2 className="c-secao-titulo" style={{ marginTop: 24 }}>
            Versões anteriores
          </h2>
          <div className="c-lista">
            {ficha?.historico.map((v) => (
              <div className="c-lista-item" key={v.id}>
                <span>
                  <span className="c-lista-item-nome">
                    Versão {v.versao} — {v.titulo}
                  </span>
                  <span className="c-lista-item-apoio">
                    {v.publicadoEm
                      ? `No ar em ${dataBonita(v.publicadoEm.slice(0, 10))}`
                      : "Não publicada"}
                  </span>
                </span>
                <button
                  type="button"
                  className="c-link"
                  disabled={ocupado}
                  onClick={() =>
                    void executar(
                      () => repositorio.restaurarProtocolo(v.id),
                      "Versão trazida de volta como rascunho. Confira e publique.",
                    )
                  }
                >
                  Restaurar
                </button>
              </div>
            ))}
          </div>
        </>
      )}

      {imprimindo && publicado && (
        <DocumentoProtocolo
          paciente={paciente.nome}
          protocolo={publicado}
          conteudo={publicado.conteudo}
          nutricionista={configuracoes.nomeNutricionista}
          fotos={fotosDoPdf}
        />
      )}

      {conferirAntes && (
        <Modal
          titulo={avisos.length === 1 ? "1 alimento diferente da ficha" : `${avisos.length} alimentos diferentes da ficha`}
          aoFechar={() => definirConferirAntes(false)}
        >
          <ul className="c-divergencias">
            {avisos.map((a) => (
              <li key={`${a.refeicao}-${a.opcao}-${a.item}`}>
                <strong>
                  {a.refeicaoNome} · {a.alimento}
                </strong>
                <span>
                  Aqui {gramasEmTexto(a.noTexto)} · na ficha {gramasEmTexto(a.naFicha)} ({porcentagem(a.diferenca)})
                </span>
              </li>
            ))}
          </ul>
          <p className="c-dica">Pode ser de propósito. Se for, publique assim mesmo.</p>
          <div className="c-modal-acoes">
            <button type="button" className="c-botao" onClick={() => definirConferirAntes(false)}>
              Revisar
            </button>
            <button
              type="button"
              className="c-botao c-botao-secundario"
              onClick={() => {
                definirConferirAntes(false);
                publicar();
              }}
            >
              Publicar mesmo assim
            </button>
          </div>
        </Modal>
      )}
      </div>
      <ResumoDoPlano
        conteudo={conteudo}
        porCem={porCem}
        meta={meta}
        perfil={perfil}
        tabelaPronta={tabelaPronta}
        situacao={situacaoParaElaTexto}
        nome={paciente.nome.split(" ")[0] ?? ""}
        podeLiberar={!ocupado && conteudo.refeicoes.length > 0}
        aoLiberar={liberar}
      />
    </div>
  );
}

function BlocoDaRefeicao({
  refeicao,
  grupos,
  receitas,
  pacienteId,
  caseiras,
  primeira,
  ultima,
  recolhida,
  avisos = [],
  porCem,
  tabelaPronta,
  erroDaTabela,
  aoNovoAlimento,
  aoRecolher,
  aoTrocar,
  aoDuplicar,
  aoRemover,
  aoMover,
}: {
  /** O que não bate com a ficha do Cálculos, nesta refeição. */
  avisos?: Divergencia[];
  porCem: PorCem;
  tabelaPronta: boolean;
  erroDaTabela: string | null;
  /** Criou um alimento aqui: a busca e as contas passam a achá-lo. */
  aoNovoAlimento: () => void;
  refeicao: RefeicaoProtocolo;
  grupos: GrupoDoProtocolo[];
  receitas: ReceitaDaNutri[];
  pacienteId: string;
  caseiras: boolean;
  primeira: boolean;
  ultima: boolean;
  recolhida: boolean;
  aoRecolher: () => void;
  aoTrocar: (nova: RefeicaoProtocolo) => void;
  aoDuplicar: () => void;
  aoRemover: () => void;
  aoMover: (passo: -1 | 1) => void;
}) {
  // Quais alimentos estão com os detalhes abertos (trocas, link, foto, medida).
  const [detalhes, definirDetalhes] = useState<ReadonlySet<string>>(new Set<string>());
  // O último alimento que saiu, para ela poder voltar atrás num clique errado.
  const [removido, definirRemovido] = useState<{ iOpcao: number; iItem: number; item: ItemProtocolo } | null>(null);
  // Em qual opção ela está criando um alimento novo (null: nenhuma).
  const [criandoEm, definirCriandoEm] = useState<number | null>(null);

  function trocarOpcao(iOpcao: number, nova: OpcaoProtocolo) {
    aoTrocar({ ...refeicao, opcoes: refeicao.opcoes.map((o, j) => (j === iOpcao ? nova : o)) });
  }

  function removerItem(iOpcao: number, iItem: number) {
    const opcao = refeicao.opcoes[iOpcao];
    const item = opcao?.itens[iItem];
    if (!opcao || !item) return;
    trocarOpcao(iOpcao, { ...opcao, itens: opcao.itens.filter((_, j) => j !== iItem) });
    // As chaves dos detalhes são pela posição: depois de tirar um, fecha todos
    // para não abrir os detalhes do alimento errado.
    definirDetalhes(new Set<string>());
    definirRemovido({ iOpcao, iItem, item });
  }

  // Muda o alimento de lugar dentro da refeição: a ordem é a que ela vê.
  function moverItem(iOpcao: number, iItem: number, passo: -1 | 1) {
    const opcao = refeicao.opcoes[iOpcao];
    const alvo = iItem + passo;
    if (!opcao || alvo < 0 || alvo >= opcao.itens.length) return;
    const itens = [...opcao.itens];
    [itens[iItem], itens[alvo]] = [itens[alvo]!, itens[iItem]!];
    trocarOpcao(iOpcao, { ...opcao, itens });
    // Detalhes e "Desfazer" são guardados pela posição: depois de mover, fecham.
    definirDetalhes(new Set<string>());
    definirRemovido(null);
  }

  function desfazerRemocao() {
    if (!removido) return;
    const opcao = refeicao.opcoes[removido.iOpcao];
    if (opcao) {
      const itens = [...opcao.itens];
      itens.splice(Math.min(removido.iItem, itens.length), 0, removido.item);
      trocarOpcao(removido.iOpcao, { ...opcao, itens });
      definirDetalhes(new Set<string>());
    }
    definirRemovido(null);
  }

  // O identificador liga o botao ao trecho que ele abre e fecha, para quem
  // navega por teclado ou leitor de tela saber o que o triangulo controla.
  const idConteudo = `refeicao-${refeicao.nome.replace(/\s+/g, "-").toLowerCase()}`;

  return (
    <div className={`c-bloco${recolhida ? " c-bloco-recolhido" : ""}`}>
      <div className="c-bloco-topo">
        <button
          type="button"
          className="c-recolher"
          onClick={aoRecolher}
          aria-expanded={!recolhida}
          aria-controls={idConteudo}
          title={recolhida ? "Abrir esta refeição" : "Minimizar esta refeição"}
        >
          <span aria-hidden="true">{recolhida ? "▸" : "▾"}</span>
          <span className="c-so-leitor">
            {recolhida ? "Abrir esta refeição" : "Minimizar esta refeição"}
          </span>
        </button>
        <Texto valor={refeicao.nome} aoMudar={(v) => aoTrocar({ ...refeicao, nome: v })} />
        <span className="c-hora-refeicao">
          <Texto
            valor={refeicao.horario ?? ""}
            aoMudar={(v) => aoTrocar({ ...refeicao, horario: v })}
            placeholder="08:00"
          />
        </span>
        <span className="c-acoes-refeicao">
          <button type="button" className="c-link" disabled={primeira} onClick={() => aoMover(-1)}>
            ↑
          </button>
          <button type="button" className="c-link" disabled={ultima} onClick={() => aoMover(1)}>
            ↓
          </button>
          <button
            type="button"
            className="c-link"
            onClick={aoDuplicar}
            title="Cria uma cópia igual logo abaixo, para quando duas refeições são iguais"
          >
            Duplicar
          </button>
          <button type="button" className="c-link" onClick={aoRemover}>
            Remover
          </button>
        </span>
      </div>

      {/* Fechada, ela ainda precisa ACHAR a refeicao sem abrir. Nome e hora
          ja estao no cabecalho; o que falta e o tamanho. */}
      {recolhida && <p className="c-resumo-recolhido">{resumoDaRefeicao(refeicao)}</p>}

      {/* O conteudo sai da tela, mas NAO e desmontado: o que ela digitou e
          nao salvou ainda continua exatamente onde estava. Trocar isto por
          um `&&` faria a refeicao fechada perder o texto em edicao -- o pior
          defeito possivel numa tela de montar plano. */}
      <div id={idConteudo} hidden={recolhida}>

      {refeicao.opcoes.map((opcao, iOpcao) => (
        <div key={iOpcao} style={{ marginTop: iOpcao === 0 ? 8 : 16 }}>
          {refeicao.opcoes.length > 1 && (
            <div className="c-bloco-topo">
              <Campo rotulo={`Versão ${iOpcao + 1}`} dica="Ex.: Hambúrguer, Pastel na airfryer.">
                <Texto
                  valor={opcao.rotulo}
                  aoMudar={(v) => trocarOpcao(iOpcao, { ...opcao, rotulo: v })}
                />
              </Campo>
              <button
                type="button"
                className="c-link"
                onClick={() =>
                  aoTrocar({
                    ...refeicao,
                    opcoes: refeicao.opcoes.filter((_, j) => j !== iOpcao),
                  })
                }
              >
                Remover versão
              </button>
            </div>
          )}

          {opcao.itens.length > 0 && <CabecalhoDosItens />}
          {opcao.itens.map((item, iItem) => {
            // Mudou o alimento, os gramas ou as trocas: o "pode trocar por"
            // que ela lê é refeito na hora (as trocas acompanham os gramas).
            const mudarItem = (novo: ItemProtocolo) => {
              const pronto =
                tabelaPronta && novo.calculo && !novo.escolhaUm
                  ? { ...novo, substituicoes: substituicoesDoItem(novo, valorPorCem) }
                  : novo;
              trocarOpcao(iOpcao, { ...opcao, itens: opcao.itens.map((x, j) => (j === iItem ? pronto : x)) });
            };
            const chaveDoItem = `${iOpcao}-${iItem}`;
            const aberto = detalhes.has(chaveDoItem);
            return (
            <Fragment key={iItem}>
            <LinhaDoItem
              item={item}
              porCem={porCem}
              tabelaPronta={tabelaPronta}
              aberto={aberto}
              aoAlternar={() => definirDetalhes(alternarChave(detalhes, chaveDoItem))}
              aoMudar={mudarItem}
              aoRemover={() => removerItem(iOpcao, iItem)}
              aoSubir={iItem > 0 ? () => moverItem(iOpcao, iItem, -1) : undefined}
              aoDescer={iItem < opcao.itens.length - 1 ? () => moverItem(iOpcao, iItem, 1) : undefined}
            />
            {avisos
              .filter((a) => a.opcao === iOpcao && a.item === iItem)
              .map((a) => (
                <span key="aviso" className="c-aviso-ficha" role="status">
                  Aqui <b>{gramasEmTexto(a.noTexto)}</b> · na ficha do Cálculos <b>{gramasEmTexto(a.naFicha)}</b>. Diferença de{" "}
                  {porcentagem(a.diferenca)}.
                </span>
              ))}
            {!aberto && item.substituicoes.some((t) => t.trim()) && !item.escolhaUm && (
              <p className="c-pc-trocas">Trocas: {item.substituicoes.filter((t) => t.trim()).join(" · ")}</p>
            )}
            {aberto && (
            <div className={`c-linha-item c-pc-detalhes${item.escolhaUm ? " c-linha-escolha" : ""}`}>
              {item.escolhaUm && (
                <p className="c-escolha-etiqueta">
                  <strong>Grupo · ela vê “escolha 1”</strong> — escolhe uma das opções da lista
                </p>
              )}
              <div className="c-duas-colunas">
                {caseiras && !item.escolhaUm && (
                  <EditorDaMedidaCaseira
                    medida={item.medida}
                    alimento={item.alimento}
                    aoMudar={(m) =>
                      trocarOpcao(iOpcao, {
                        ...opcao,
                        itens: opcao.itens.map((x, j) => (j === iItem ? { ...x, medida: m } : x)),
                      })
                    }
                  />
                )}
                {item.calculo && !item.escolhaUm ? (
                  <TrocasCalculadas item={item} tabelaPronta={tabelaPronta} aoMudar={mudarItem} />
                ) : (
                <Campo
                  rotulo={item.escolhaUm ? "Opções do grupo" : "Substituições"}
                  dica={item.escolhaUm ? "Uma por linha, com a quantidade: “Arroz cozido - 130g”." : "Uma por linha. Pode não ter nenhuma."}
                >
                  <AreaDeLinhas
                    valor={item.substituicoes}
                    linhas={item.escolhaUm ? 4 : 2}
                    placeholder={"Tapioca - 70g\nPão francês - 1 unidade"}
                    aoMudar={(lista) =>
                      trocarOpcao(iOpcao, {
                        ...opcao,
                        itens: opcao.itens.map((x, j) =>
                          j === iItem ? { ...x, substituicoes: lista } : x,
                        ),
                      })
                    }
                  />
                  {(item.escolhaUm || item.substituicoes.filter((t) => t.trim()).length >= 2) && (
                    <label className="c-check c-escolha-marcar">
                      <input
                        type="checkbox"
                        checked={item.escolhaUm === true}
                        onChange={(ev) =>
                          trocarOpcao(iOpcao, {
                            ...opcao,
                            itens: opcao.itens.map((x, j) =>
                              j === iItem ? { ...x, escolhaUm: ev.target.checked || undefined } : x,
                            ),
                          })
                        }
                      />
                      <span>Ela escolhe uma da lista (“escolha 1”)</span>
                    </label>
                  )}
                </Campo>
                )}
                <Campo rotulo="Link do produto" dica="Cole a URL de compra ou referencia. Fica clicavel para a paciente.">
                  <Texto
                    valor={item.link ?? ""}
                    aoMudar={(v) =>
                      trocarOpcao(iOpcao, {
                        ...opcao,
                        itens: opcao.itens.map((x, j) =>
                          j === iItem ? { ...x, link: v || undefined } : x,
                        ),
                      })
                    }
                    placeholder="https://..."
                  />
                </Campo>
              </div>
              <FotoDoItem
                item={item}
                pacienteId={pacienteId}
                aoMudar={(imagem) =>
                  trocarOpcao(iOpcao, {
                    ...opcao,
                    itens: opcao.itens.map((x, j) =>
                      j === iItem ? { ...x, imagem: imagem || undefined } : x,
                    ),
                  })
                }
              />
              <button type="button" className="c-link" onClick={() => removerItem(iOpcao, iItem)}>
                Remover alimento
              </button>
            </div>
            )}
            </Fragment>
            );
          })}

          {removido?.iOpcao === iOpcao && (
            <p className="c-pc-desfazer" role="status">
              “{removido.item.alimento.trim() || "Alimento"}” saiu da refeição.{" "}
              <button type="button" className="c-link" onClick={desfazerRemocao}>
                Desfazer
              </button>
            </p>
          )}

          <TotalDaOpcao itens={opcao.itens} porCem={porCem} varias={refeicao.opcoes.length > 1} />

          <div className="c-pc-busca">
            {tabelaPronta ? (
              <Busca
                placeholder="Buscar alimento na tabela (TACO, TBCA, IBGE, seus alimentos)…"
                aoEscolher={(a) => trocarOpcao(iOpcao, { ...opcao, itens: [...opcao.itens, itemDaTabela(a.id, a.nome)] })}
              />
            ) : (
              <p className="c-dica">{erroDaTabela ?? "Carregando a tabela de alimentos…"}</p>
            )}
          </div>

          <div className="c-acoes-refeicao" style={{ gap: 16, flexWrap: "wrap" }}>
            {tabelaPronta && (
              <button type="button" className="c-link" onClick={() => definirCriandoEm(iOpcao)}>
                + Criar alimento (com macros)
              </button>
            )}
            {criandoEm === iOpcao && (
              <CriarAlimento
                aoFechar={() => definirCriandoEm(null)}
                aoCriar={(novo) => {
                  definirCriandoEm(null);
                  aoNovoAlimento();
                  trocarOpcao(iOpcao, { ...opcao, itens: [...opcao.itens, itemDaTabela(novo.id, novo.nome, novo.gramas)] });
                }}
              />
            )}
            <button
              type="button"
              className="c-link"
              onClick={() => trocarOpcao(iOpcao, { ...opcao, itens: [...opcao.itens, itemVazio()] })}
            >
              + Texto livre (sem cálculo)
            </button>

            {grupos.length > 0 && (
              <Selecao
                valor=""
                aoMudar={(id) => {
                  const grupo = grupos.find((g) => g.id === id);
                  if (!grupo) return;
                  // O grupo entra COPIADO: vira um item com o nome dele e a
                  // lista como substituições. Mexer no grupo depois não muda
                  // a dieta de quem já recebeu este protocolo.
                  trocarOpcao(iOpcao, {
                    ...opcao,
                    itens: [
                      ...opcao.itens,
                      {
                        alimento: grupo.nome,
                        quantidade: "1 porção",
                        substituicoes: grupo.itens.map((i) =>
                          i.quantidade ? `${i.alimento} - ${i.quantidade}` : i.alimento,
                        ),
                        // Grupo é escolha: ela vê "escolha 1" (30/11/2026).
                        escolhaUm: true,
                      },
                    ],
                  });
                }}
                opcoes={[
                  { valor: "", rotulo: "+ Usar um grupo…" },
                  ...grupos.map((g) => ({ valor: g.id, rotulo: `${g.nome} (${g.itens.length})` })),
                ]}
              />
            )}
          </div>

          <Campo
            rotulo="Lembrete desta refeição"
            dica="Um por linha. Chá, suplementação, modo de preparo, vegetais liberados — aparece embaixo desta refeição, na tela dela. Cole um link (https://…) para indicar produto: fica clicável para a paciente."
          >
            <AreaDeLinhas
              valor={opcao.notas}
              linhas={2}
              aoMudar={(lista) => trocarOpcao(iOpcao, { ...opcao, notas: lista })}
            />
          </Campo>

          <ReceitasDaOpcao
            escolhidas={opcao.receitas ?? []}
            receitas={receitas}
            pacienteId={pacienteId}
            aoMudar={(ids) => trocarOpcao(iOpcao, { ...opcao, receitas: ids.length ? ids : undefined })}
          />
        </div>
      ))}

      <button
        type="button"
        className="c-link"
        onClick={() =>
          aoTrocar({
            ...refeicao,
            opcoes: [
              ...refeicao.opcoes,
              { rotulo: "", itens: [itemVazio()], notas: [] },
            ],
          })
        }
      >
        + Acrescentar outra versão desta refeição
      </button>
      </div>
    </div>
  );
}

/**
 * Qual receita da Cozinha aparece embaixo desta opção, na tela da paciente.
 * Ela escolhe; nada entra sozinho. Avisa quando a paciente não vai conseguir
 * abrir a receita escolhida, em vez de deixar o atalho sumir sem explicação.
 */
function ReceitasDaOpcao({
  escolhidas,
  receitas,
  pacienteId,
  aoMudar,
}: {
  escolhidas: string[];
  receitas: ReceitaDaNutri[];
  pacienteId: string;
  aoMudar: (ids: string[]) => void;
}) {
  if (receitas.length === 0 && escolhidas.length === 0) return null;
  const livres = receitas.filter((r) => !escolhidas.includes(r.id));
  return (
    <div className="c-campo">
      <span className="c-rotulo">Receita da Cozinha</span>
      {escolhidas.map((id) => {
        const r = receitas.find((x) => x.id === id);
        const problema = !r
          ? "Esta receita foi apagada. Ela não aparece para a paciente."
          : !r.publicada && !r.enviadaPara.includes(pacienteId)
            ? "Fora da Cozinha e não enviada para esta paciente: ela não consegue abrir."
            : null;
        return (
          <div key={id} className="c-acoes-refeicao" style={{ gap: 12, flexWrap: "wrap", alignItems: "baseline" }}>
            <strong>{r?.titulo ?? "Receita apagada"}</strong>
            <button type="button" className="c-link" onClick={() => aoMudar(escolhidas.filter((x) => x !== id))}>
              Tirar
            </button>
            {problema && <span className="c-dica c-dica-erro">{problema}</span>}
          </div>
        );
      })}
      {livres.length > 0 && (
        <Selecao
          valor=""
          aoMudar={(id) => id && aoMudar([...escolhidas, id])}
          opcoes={[
            { valor: "", rotulo: escolhidas.length ? "+ Ligar outra receita…" : "+ Ligar uma receita…" },
            ...livres.map((r) => ({ valor: r.id, rotulo: r.publicada ? r.titulo : `${r.titulo} (fora da Cozinha)` })),
          ]}
        />
      )}
      <span className="c-dica">Aparece embaixo desta refeição, na tela dela, para tocar e abrir a receita.</span>
    </div>
  );
}

/** Os valores por 100 g, lidos da tabela já carregada. */
function valoresPorCem(codigo: string): Macros | null {
  const a = alimentoPorId(codigo);
  if (!a) return null;
  return {
    kcal: valorDe(a, "energia_kcal"),
    proteina: valorDe(a, "proteina"),
    // Carboidrato DISPONÍVEL: é o que entra na energia padronizada (R2).
    carboidrato: valorDe(a, "carboidrato_disponivel"),
    gordura: valorDe(a, "lipideos"),
  };
}

/** Valor por 100 g de qualquer chave da tabela (a mesma conta das trocas do Cálculos). */
const valorPorCem: ValorPorCem = (codigo, chave) => valorDe(alimentoPorId(codigo), chave);

const ROTULO_DO_CRITERIO: Record<string, string> = {
  energia_kcal: "Calorias",
  proteina: "Proteína",
  carboidrato: "Carboidrato",
  lipideos: "Gordura",
};

/**
 * Quantidade de um alimento da tabela: em gramas ou em medida caseira
 * (as mesmas medidas do Cálculos). Em medida, os gramas saem sozinhos e a
 * conta usa os gramas; a paciente lê "3 colheres de servir cheias (135 g)".
 */
const PERSONALIZAR = "__personalizar__";

function QuantidadeDaTabela({
  item,
  tabelaPronta,
  aoMudar,
  aoPersonalizar,
}: {
  item: ItemProtocolo;
  tabelaPronta: boolean;
  aoMudar: (novo: ItemProtocolo) => void;
  aoPersonalizar: () => void;
}) {
  const c = item.calculo!;
  const grama = { nome: "g", gramas: 1 };
  const atual = c.medida ?? grama;
  const medidas = tabelaPronta ? medidasComAGuardada(c.codigo, c.medida) : c.medida ? [grama, c.medida] : [grama];
  const quantidade = c.medida ? (c.quantidade ?? c.gramas / c.medida.gramas) : c.gramas;
  return (
    <span className="c-pc-qtd-medida">
      <NumeroDecimal valor={quantidade} aoMudar={(v) => aoMudar(comMedida(item, v ?? 0, atual))} />
      <select
        className="c-select"
        aria-label="Medida"
        value={atual.nome}
        onChange={(e) => {
          if (e.target.value === PERSONALIZAR) {
            aoPersonalizar();
            return;
          }
          // A medida que ela criou guarda o plural dela; as da tabela vêm da lista.
          const m = c.medida && c.medida.nome === e.target.value ? c.medida : medidas.find((x) => x.nome === e.target.value);
          if (!m) return;
          const { nome, gramas } = m;
          const daDela = c.medida === m ? { plural: c.medida.plural, personalizada: c.medida.personalizada } : {};
          aoMudar(comMedida(item, quantidadeNaMedida(c.gramas, m), { nome, gramas, ...daDela }));
        }}
      >
        {medidas.map((m) => (
          <option key={m.nome} value={m.nome}>
            {m.nome}
          </option>
        ))}
        <option value={PERSONALIZAR}>Personalizar medida…</option>
      </select>
      {c.medida && <span className="c-pc-igual">= {gramasDeMedida(c.gramas)} g</span>}
    </span>
  );
}

const gramasDeMedida = (g: number) => g.toLocaleString("pt-BR", { maximumFractionDigits: 1 });

/** Troca de medida sem mudar o tamanho: 150 g viram 3,5 colheres, não 150 colheres. */
function quantidadeNaMedida(gramas: number, m: { nome: string; gramas: number }): number {
  return m.nome === "g" ? Math.round(gramas) : Math.max(0.5, Math.round((gramas / m.gramas) * 2) / 2);
}

/**
 * Medida que não está na tabela: ela dá o nome ("pão"), quantos gramas tem
 * uma e, se quiser, o plural ("pães"). Fica guardada no alimento deste plano.
 */
type MedidaDaNutri = { nome: string; gramas: number; plural?: string; personalizada?: boolean };

function MedidaPersonalizada({
  atual,
  gramasAgora,
  exemploDe,
  aoUsar,
  aoFechar,
}: {
  /** A medida personalizada que já está valendo (para editar), ou null. */
  atual: MedidaDaNutri | null;
  gramasAgora: number;
  /** O que ela vai ler com esta medida ("2 pães (100 g)"). */
  exemploDe: (m: MedidaDaNutri) => string | null;
  aoUsar: (m: MedidaDaNutri) => void;
  aoFechar: () => void;
}) {
  const [nome, definirNome] = useState(atual?.nome ?? "");
  const [plural, definirPlural] = useState(atual?.plural ?? "");
  const [gramasTexto, definirGramasTexto] = useState(atual ? gramasDeMedida(atual.gramas) : "");
  const gramas = numeroDeTexto(gramasTexto);
  const pronta = nome.trim() !== "" && gramas !== null && gramas > 0;
  const medida = pronta
    ? { nome: nome.trim(), gramas: gramas!, ...(plural.trim() ? { plural: plural.trim() } : {}), personalizada: true }
    : null;
  const exemplo = medida ? exemploDe(medida) : null;
  return (
    <div className="c-pc-personalizar" role="group" aria-label="Medida personalizada">
      <strong>Medida personalizada</strong>
      <div className="c-pc-personalizar-campos">
        <label>
          <span>Nome (uma)</span>
          <input className="c-input" type="text" value={nome} placeholder="pão" onChange={(e) => definirNome(e.target.value)} />
        </label>
        <label>
          <span>Uma tem</span>
          <span className="c-pc-personalizar-g">
            <input
              className="c-input"
              type="text"
              inputMode="decimal"
              value={gramasTexto}
              placeholder="50"
              onChange={(e) => definirGramasTexto(e.target.value)}
            />
            g
          </span>
        </label>
        <label>
          <span>Plural (opcional)</span>
          <input className="c-input" type="text" value={plural} placeholder="pães" onChange={(e) => definirPlural(e.target.value)} />
        </label>
      </div>
      <p className="c-dica">
        {exemplo
          ? <>Com os {gramasDeMedida(gramasAgora)} g de agora, ela lê: <b>{exemplo}</b>.</>
          : "Escreva o nome e quantos gramas tem uma."}
      </p>
      <div className="c-pc-personalizar-botoes">
        <button
          type="button"
          className="c-botao"
          disabled={!medida}
          onClick={() => {
            if (!medida) return;
            aoUsar(medida);
            aoFechar();
          }}
        >
          Usar esta medida
        </button>
        <button type="button" className="c-link" onClick={aoFechar}>
          Cancelar
        </button>
      </div>
    </div>
  );
}

/** A troca sem a quantidade escrita à mão: volta a valer a conta. */
/** A troca sem a quantidade escrita à mão: volta a valer a conta (na medida escolhida, se houver). */
function trocaPelaConta(t: TrocaDaTabela): TrocaDaTabela {
  return { codigo: t.codigo, nomeTabela: t.nomeTabela, nome: t.nome, ...(t.medida ? { medida: t.medida } : {}) };
}

/**
 * Os gramas de uma troca: mostra a conta e deixa ela escrever outra. Enquanto
 * ela digita, o campo é dela; apagou tudo e saiu do campo, volta para a conta.
 */
function NumeroDaTroca({
  valor,
  mudou,
  rotulo,
  aoMudar,
}: {
  valor: number | null;
  mudou: boolean;
  rotulo: string;
  aoMudar: (n: number | null) => void;
}) {
  const doValor = valor === null ? "" : gramasDeMedida(valor);
  const [texto, definirTexto] = useState(doValor);
  const [editando, definirEditando] = useState(false);
  useEffect(() => {
    if (!editando) definirTexto(doValor);
  }, [doValor, editando]);
  return (
    <input
      className={`c-input${mudou ? " c-pc-troca-mudou" : ""}`}
      type="text"
      inputMode="decimal"
      value={texto}
      placeholder={valor === null ? "—" : undefined}
      aria-label={rotulo}
      onFocus={() => definirEditando(true)}
      onBlur={() => definirEditando(false)}
      onChange={(e) => {
        definirTexto(e.target.value);
        const n = numeroDeTexto(e.target.value);
        if (n !== null && n > 0) aoMudar(n);
        else if (e.target.value.trim() === "") aoMudar(null);
      }}
    />
  );
}

/**
 * As trocas de um alimento da tabela: escolhidas na tabela e calculadas
 * pelo critério (calorias, proteína, carboidrato ou gordura), com o nome
 * que ela vê. Mudou os gramas do principal, elas acompanham. As escritas à
 * mão continuam, sem cálculo, embaixo.
 */
function TrocasCalculadas({
  item,
  tabelaPronta,
  aoMudar,
}: {
  item: ItemProtocolo;
  tabelaPronta: boolean;
  aoMudar: (novo: ItemProtocolo) => void;
}) {
  // Qual troca está com o "Personalizar medida…" aberto.
  const [personalizando, definirPersonalizando] = useState<number | null>(null);
  const calculo = item.calculo!;
  const trocas = calculo.trocas ?? [];
  const escritas = trocasEscritasDe(item);
  const criterio = calculo.igualarPor ?? "energia_kcal";
  const mudar = (parte: Partial<NonNullable<ItemProtocolo["calculo"]>>) =>
    aoMudar({ ...item, calculo: { ...calculo, trocas, trocasEscritas: escritas, ...parte } });
  return (
    <div className="c-campo c-pc-trocas-calc">
      <span className="c-rotulo">Trocas calculadas</span>
      <label className="c-pc-igualar">
        <span>Igualar por</span>
        <select className="c-select" value={criterio} onChange={(e) => mudar({ igualarPor: e.target.value })}>
          {Object.keys(CRITERIOS).map((k) => (
            <option key={k} value={k}>
              {ROTULO_DO_CRITERIO[k] ?? k}
            </option>
          ))}
        </select>
      </label>
      {trocas.length > 0 && (
        <div className="c-pc-troca-lista">
          <div className="c-pc-troca c-pc-troca-cabecalho" aria-hidden="true">
            <span>Alimento da tabela</span>
            <span>Nome que ela vê</span>
            <span className="c-pc-n">Quantidade</span>
            <span className="c-pc-n">kcal</span>
            <span />
          </div>
          {trocas.map((t, i) => {
            const q = tabelaPronta ? quantidadeDaTroca(item, t, valorPorCem) : null;
            const g = q?.gramas ?? null;
            const pelaConta = tabelaPronta ? gramasDaTrocaPelaConta(item, t, valorPorCem) : null;
            const medida = q?.medida ?? null;
            const mudou = medida ? t.quantidade !== undefined : t.gramas !== undefined;
            const medidas = tabelaPronta ? medidasComAGuardada(t.codigo, t.medida) : t.medida ? [{ nome: "g", gramas: 1 }, t.medida] : [{ nome: "g", gramas: 1 }];
            const contaNaMedida =
              pelaConta === null
                ? "sem dado"
                : medida
                  ? `${textoDaMedida(meiaEmMeia(pelaConta, medida), medida.nome, medida.plural)} (${gramasDeMedida(pelaConta)} g)`
                  : `${gramasDeMedida(pelaConta)} g`;
            const mudarTroca = (nova: TrocaDaTabela) => mudar({ trocas: trocas.map((x, j) => (j === i ? nova : x)) });
            const kcalPor100 = tabelaPronta ? valorPorCem(t.codigo, "energia_kcal") : null;
            const kcal = g !== null && kcalPor100 !== null ? (kcalPor100 * g) / 100 : null;
            const fonte = alimentoPorId(t.codigo)?.fonte;
            return (
              <div className="c-pc-troca" key={`${t.codigo}-${i}`}>
                <span className="c-pc-origem">
                  {t.nomeTabela}
                  {fonte && <i>{etiquetaDaFonte(fonte)}</i>}
                </span>
                <input
                  className="c-input"
                  type="text"
                  value={t.nome}
                  aria-label="Nome que ela vê"
                  onChange={(e) => mudar({ trocas: trocas.map((x, j) => (j === i ? { ...x, nome: e.target.value } : x)) })}
                />
                <span className="c-pc-n c-pc-troca-qtd" data-rotulo="Quantidade">
                  {tabelaPronta ? (
                    <span className="c-pc-qtd-medida">
                      <NumeroDaTroca
                        valor={medida ? (q?.quantidade ?? null) : g}
                        mudou={mudou}
                        rotulo={`Quantidade de ${t.nome.trim() || "troca"}`}
                        aoMudar={(n) => {
                          if (n === null) mudarTroca(trocaPelaConta(t));
                          else if (medida) mudarTroca({ ...trocaPelaConta(t), quantidade: n });
                          else mudarTroca({ ...trocaPelaConta(t), gramas: n });
                        }}
                      />
                      <select
                        className="c-select"
                        aria-label={`Medida de ${t.nome.trim() || "troca"}`}
                        value={t.medida?.nome ?? "g"}
                        onChange={(e) => {
                          if (e.target.value === PERSONALIZAR) {
                            definirPersonalizando(i);
                            return;
                          }
                          const base = { codigo: t.codigo, nomeTabela: t.nomeTabela, nome: t.nome };
                          if (e.target.value === "g") {
                            mudarTroca(base);
                            return;
                          }
                          const m = t.medida && t.medida.nome === e.target.value ? t.medida : medidas.find((x) => x.nome === e.target.value);
                          if (!m) return;
                          const daDela = m === t.medida ? { plural: t.medida.plural, personalizada: t.medida.personalizada } : {};
                          // Trocou a medida: volta a seguir a conta, agora nesta medida.
                          mudarTroca({ ...base, medida: { nome: m.nome, gramas: m.gramas, ...daDela } });
                        }}
                      >
                        {medidas.map((m) => (
                          <option key={m.nome} value={m.nome}>
                            {m.nome}
                          </option>
                        ))}
                        <option value={PERSONALIZAR}>Personalizar medida…</option>
                      </select>
                      {medida && g !== null && <span className="c-pc-igual">= {gramasDeMedida(g)} g</span>}
                    </span>
                  ) : (
                    "…"
                  )}
                </span>
                <span className="c-pc-n" data-rotulo="kcal">{kcalEmTexto(kcal)}</span>
                <span className="c-pc-troca-acoes">
                  <button
                    type="button"
                    className="c-link"
                    disabled={!q}
                    title={`${t.nome} passa a ser o alimento principal e ${item.alimento} vira troca`}
                    onClick={() => {
                      const novo = trocaViraPrincipal(item, i, valorPorCem);
                      if (novo) {
                        definirPersonalizando(null);
                        aoMudar(novo);
                      }
                    }}
                  >
                    Virar principal
                  </button>
                  <button
                    type="button"
                    className="c-link"
                    onClick={() => mudar({ trocas: trocas.filter((_, j) => j !== i) })}
                  >
                    Remover
                  </button>
                </span>
                {mudou && (
                  <span className="c-pc-troca-ajuste">
                    Quantidade sua. A conta dá {contaNaMedida}
                    {" "}e esta não acompanha mais os gramas do alimento.{" "}
                    <button
                      type="button"
                      className="c-link"
                      onClick={() => mudarTroca(trocaPelaConta(t))}
                    >
                      Usar a da conta
                    </button>
                  </span>
                )}
                {personalizando === i && (
                  <MedidaPersonalizada
                    atual={t.medida?.personalizada ? t.medida : null}
                    gramasAgora={pelaConta ?? 0}
                    exemploDe={(m) =>
                      pelaConta === null
                        ? null
                        : `${t.nome} - ${textoDaMedida(meiaEmMeia(pelaConta, m), m.nome, m.plural)} (${gramasDeMedida(meiaEmMeia(pelaConta, m) * m.gramas)} g)`
                    }
                    aoUsar={(m) => mudarTroca({ codigo: t.codigo, nomeTabela: t.nomeTabela, nome: t.nome, medida: m })}
                    aoFechar={() => definirPersonalizando(null)}
                  />
                )}
              </div>
            );
          })}
        </div>
      )}
      <div className="c-pc-busca">
        {tabelaPronta ? (
          <Busca
            placeholder="Acrescentar troca da tabela…"
            aoEscolher={(a) => mudar({ trocas: [...trocas, { codigo: a.id, nomeTabela: a.nome, nome: a.nome }] })}
          />
        ) : (
          <span className="c-dica">Carregando a tabela de alimentos…</span>
        )}
      </div>
      <span className="c-dica">
        A quantidade sai sozinha e acompanha: mudou os gramas do alimento, as trocas mudam junto. Em gramas, arredonda de 5 em 5 g;
        em medida caseira (unidade, fatia…), de meia em meia. Quer outra? É só escrever por cima: a sua fica valendo.
      </span>
      <Campo rotulo="Outras trocas (texto, sem cálculo)" dica="Uma por linha: “Macarrão - 130g”. Pode não ter nenhuma.">
        <AreaDeLinhas
          valor={escritas}
          linhas={2}
          placeholder={"Tapioca - 70g\nPão francês - 1 unidade"}
          aoMudar={(lista) => mudar({ trocasEscritas: lista })}
        />
      </Campo>
      {(item.escolhaUm || item.substituicoes.filter((t) => t.trim()).length >= 2) && (
        <label className="c-check c-escolha-marcar">
          <input
            type="checkbox"
            checked={item.escolhaUm === true}
            onChange={(ev) => aoMudar({ ...item, escolhaUm: ev.target.checked || undefined })}
          />
          <span>Ela escolhe uma da lista (“escolha 1”)</span>
        </label>
      )}
    </div>
  );
}

function alternarChave(conjunto: ReadonlySet<string>, chave: string): ReadonlySet<string> {
  const novo = new Set(conjunto);
  if (novo.has(chave)) novo.delete(chave);
  else novo.add(chave);
  return novo;
}

const kcalEmTexto = (v: number | null | undefined) =>
  v === null || v === undefined ? "—" : Math.round(v).toLocaleString("pt-BR");
const gramasDeMacro = (v: number | null | undefined) =>
  v === null || v === undefined ? "—" : v.toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

function CabecalhoDosItens() {
  return (
    <div className="c-pc-linha c-pc-cabecalho" aria-hidden="true">
      <span>Alimento da tabela</span>
      <span>Nome que ela vê</span>
      <span>Quantidade</span>
      <span className="c-pc-n">kcal</span>
      <span className="c-pc-n">Prot.</span>
      <span className="c-pc-n" title="Carboidrato disponível (total − fibra)">Carb.</span>
      <span className="c-pc-n">Gord.</span>
      <span />
    </div>
  );
}

/**
 * Uma linha da refeição: de onde vem o alimento, o nome que ela vê, a
 * quantidade e, se for da tabela, calorias e macros na hora. Trocas, link,
 * foto e medida caseira ficam em "Detalhes", como estavam no cartão.
 */
function LinhaDoItem({
  item,
  porCem,
  tabelaPronta,
  aberto,
  aoAlternar,
  aoMudar,
  aoRemover,
  aoSubir,
  aoDescer,
}: {
  item: ItemProtocolo;
  porCem: PorCem;
  tabelaPronta: boolean;
  aberto: boolean;
  aoAlternar: () => void;
  aoMudar: (novo: ItemProtocolo) => void;
  aoRemover: () => void;
  /** Ausente quando já é o primeiro / o último da refeição. */
  aoSubir?: () => void;
  aoDescer?: () => void;
}) {
  const m = macrosDoItem(item, porCem);
  const [personalizando, definirPersonalizando] = useState(false);
  const fonte = item.calculo ? alimentoPorId(item.calculo.codigo)?.fonte : undefined;
  // Da tabela, mas o alimento não está aqui (um alimento dela, guardado em outro navegador).
  const foraDaTabela = !!item.calculo && tabelaPronta && !m;
  const valor = (v: string) => (item.calculo ? (foraDaTabela ? "?" : tabelaPronta ? v : "…") : "—");
  return (
    <div className={`c-pc-linha${item.calculo ? "" : " c-pc-livre"}`}>
      <span className="c-pc-origem">
        {item.calculo ? (
          <>
            {item.calculo.nomeTabela}
            {fonte && <i>{etiquetaDaFonte(fonte)}</i>}
          </>
        ) : item.escolhaUm ? (
          <em>Grupo · escolha 1</em>
        ) : (
          <em>Texto livre · sem cálculo</em>
        )}
      </span>
      <label className="c-pc-campo">
        <span className="c-so-leitor">Nome que ela vê</span>
        <input
          className="c-input"
          type="text"
          value={item.alimento}
          placeholder="Nome que ela vê"
          onChange={(e) => aoMudar({ ...item, alimento: e.target.value })}
        />
      </label>
      <span className="c-pc-qtd">
        {item.escolhaUm ? (
          <span className="c-pc-traco">—</span>
        ) : item.calculo ? (
          <QuantidadeDaTabela
            item={item}
            tabelaPronta={tabelaPronta}
            aoMudar={aoMudar}
            aoPersonalizar={() => definirPersonalizando(true)}
          />
        ) : (
          <input
            className="c-input"
            type="text"
            value={item.quantidade}
            placeholder="3 fatias - 75g"
            aria-label="Quantidade"
            onChange={(e) => aoMudar({ ...item, quantidade: e.target.value })}
          />
        )}
      </span>
      <span className="c-pc-n" data-rotulo="kcal">{valor(kcalEmTexto(m?.kcal))}</span>
      <span className="c-pc-n" data-rotulo="Prot.">{valor(gramasDeMacro(m?.proteina))}</span>
      <span className="c-pc-n" data-rotulo="Carb.">{valor(gramasDeMacro(m?.carboidrato))}</span>
      <span className="c-pc-n" data-rotulo="Gord.">{valor(gramasDeMacro(m?.gordura))}</span>
      <span className="c-pc-mais">
        <span className="c-pc-ordem">
          <button
            type="button"
            className="c-pc-seta"
            disabled={!aoSubir}
            onClick={aoSubir}
            title="Subir: muda a ordem que ela vê"
            aria-label={`Subir ${item.alimento.trim() || "alimento"}`}
          >
            ↑
          </button>
          <button
            type="button"
            className="c-pc-seta"
            disabled={!aoDescer}
            onClick={aoDescer}
            title="Descer: muda a ordem que ela vê"
            aria-label={`Descer ${item.alimento.trim() || "alimento"}`}
          >
            ↓
          </button>
        </span>
        <button type="button" className="c-link" aria-expanded={aberto} onClick={aoAlternar}>
          {aberto ? "Fechar" : "Detalhes"}
        </button>
        <button
          type="button"
          className="c-pc-apagar"
          onClick={aoRemover}
          title="Remover alimento"
          aria-label={`Remover ${item.alimento.trim() || "alimento"}`}
        >
          ×
        </button>
      </span>
      {personalizando && item.calculo && (
        <MedidaPersonalizada
          atual={item.calculo.medida?.personalizada ? item.calculo.medida : null}
          gramasAgora={item.calculo.gramas}
          exemploDe={(m) => comMedida(item, quantidadeNaMedida(item.calculo!.gramas, m), m).quantidade}
          aoUsar={(m) => aoMudar(comMedida(item, quantidadeNaMedida(item.calculo!.gramas, m), m))}
          aoFechar={() => definirPersonalizando(false)}
        />
      )}
      {foraDaTabela && (
        <span className="c-pc-fora">
          Este alimento não está na tabela deste navegador (alimento seu, cadastrado em outro aparelho?). A
          paciente continua vendo nome e quantidade.
        </span>
      )}
    </div>
  );
}

function TotalDaOpcao({ itens, porCem, varias }: { itens: ItemProtocolo[]; porCem: PorCem; varias: boolean }) {
  if (!itens.some((i) => i.calculo)) return null;
  const t = somarMacros(itens.map((i) => macrosDoItem(i, porCem)));
  return (
    <div className="c-pc-linha c-pc-total">
      <span>{varias ? "Total desta versão" : "Total da refeição"}</span>
      <span />
      <span />
      <span className="c-pc-n" data-rotulo="kcal">{kcalEmTexto(t.kcal)}</span>
      <span className="c-pc-n" data-rotulo="Prot.">{gramasDeMacro(t.proteina)}</span>
      <span className="c-pc-n" data-rotulo="Carb.">{gramasDeMacro(t.carboidrato)}</span>
      <span className="c-pc-n" data-rotulo="Gord.">{gramasDeMacro(t.gordura)}</span>
      <span />
    </div>
  );
}

/**
 * O resumo do plano, do lado (ou em cima, no celular): energia × meta,
 * carboidrato/proteína/gordura com o g/kg, distribuição, DRIs e o botão de
 * liberar. Só a nutricionista vê. Mesmas contas do Cálculos.
 */
function ResumoDoPlano({
  conteudo,
  porCem,
  meta,
  perfil,
  tabelaPronta,
  situacao,
  nome,
  podeLiberar,
  aoLiberar,
}: {
  conteudo: ConteudoProtocolo;
  porCem: PorCem;
  meta: MetaDoDia | null;
  perfil: PerfilDaPaciente;
  tabelaPronta: boolean;
  situacao: string;
  nome: string;
  podeLiberar: boolean;
  aoLiberar: () => void;
}) {
  const calcula = temCalculo(conteudo);
  const t = totalDoDia(conteudo, porCem);
  const itens = (tabelaPronta ? itensDoPlano(conteudo) : []) as ItemDaDieta[];
  const soma = (chave: string) => (itens.length ? somaDoNutriente(itens, chave).total : null);
  const dist = calcula
    ? (distribuicaoPadronizada({
        proteina: soma("proteina"),
        lipideos: soma("lipideos"),
        carboidratoDisponivel: soma("carboidrato_disponivel"),
        fibra: soma("fibra_alimentar"),
        alcool: 0,
      }) as { proteina: number; lipideo: number; carboidrato: number; fibra: number } | null)
    : null;
  const diferenca = meta && t.kcal !== null ? Math.round(meta.kcal - t.kcal) : null;
  const pct = (v: number) => `${Math.round(v)}%`;
  const destaques = ["fibra_alimentar", "calcio", "ferro", "vitamina_c"];
  const dris =
    calcula && perfil.sexo && perfil.idade !== null && perfil.idade >= 19
      ? nutrientesDoDia(itens, perfil.sexo, perfil.idade).filter((n) => destaques.includes(n.chave))
      : [];
  const gkg = (g: number | null) => (g !== null && perfil.peso ? `${textoDeNumero(Math.round((g / perfil.peso) * 10) / 10)} g/kg no plano` : null);
  return (
    <aside className="c-plano-resumo" aria-label="Resumo do plano">
      <section className="c-plano-cartao">
        <h3>Energia do plano</h3>
        {!calcula ? (
          <p className="c-dica">Escolha alimentos da tabela para ver a conta aqui.</p>
        ) : (
          <>
            <p className="c-plano-energia">
              {kcalEmTexto(t.kcal)} {meta ? <small>de {kcalEmTexto(meta.kcal)} kcal</small> : <small>kcal</small>}
            </p>
            {diferenca !== null && (
              <p className={diferenca > 0 ? "c-plano-falta" : diferenca < 0 ? "c-plano-passou" : "c-dica"}>
                {diferenca > 0 ? `faltam ${kcalEmTexto(diferenca)} kcal` : diferenca < 0 ? `passou ${kcalEmTexto(-diferenca)} kcal` : "na meta"}
              </p>
            )}
            <div className="c-plano-macros">
              <MacroDoResumo nome="CHO" valor={t.carboidrato} meta={meta?.carboidrato ?? null} dica="Carboidrato disponível" extra={null} />
              <MacroDoResumo
                nome="PTN"
                valor={t.proteina}
                meta={meta?.proteina ?? null}
                dica="Proteína"
                extra={meta?.ptnGKg != null ? `meta ${textoDeNumero(meta.ptnGKg)} g/kg` : gkg(t.proteina)}
              />
              <MacroDoResumo nome="LIP" valor={t.gordura} meta={meta?.gordura ?? null} dica="Gordura" extra={null} />
            </div>
            {!meta && <p className="c-dica">Sem meta: preencha a energia (VET) na avaliação física desta paciente.</p>}
          </>
        )}
      </section>

      {dist && (
        <section className="c-plano-cartao">
          <h3>Distribuição</h3>
          <div className="c-plano-barra" aria-hidden="true">
            <span style={{ width: pct(dist.carboidrato), background: "var(--marca-azul-medio)" }} />
            <span style={{ width: pct(dist.proteina), background: "var(--marca-azul-profundo)" }} />
            <span style={{ width: pct(dist.lipideo), background: "var(--marca-areia)" }} />
            <span style={{ width: pct(dist.fibra), background: "var(--marca-gelo)" }} />
          </div>
          <p className="c-dica">
            CHO {pct(dist.carboidrato)} · PTN {pct(dist.proteina)} · LIP {pct(dist.lipideo)}
            {dist.fibra >= 0.5 ? ` · fibra ${pct(dist.fibra)}` : ""}
          </p>
        </section>
      )}

      {calcula && (
        <section className="c-plano-cartao">
          <h3>Adequação às DRIs</h3>
          {dris.length === 0 ? (
            <p className="c-dica">Preencha sexo e idade (19 anos ou mais) na avaliação física para comparar.</p>
          ) : (
            <ul className="c-plano-dris">
              {dris.map((n) => (
                <li key={n.chave}>
                  <span>{n.nome}</span>
                  <span>
                    {n.total === null ? "—" : `${textoDeNumero(Math.round(n.total * 10 ** n.casas) / 10 ** n.casas)} ${n.unidade}`}
                    {n.ref?.recomendado && n.total !== null ? <b> · {Math.round((n.total / n.ref.recomendado) * 100)}%</b> : null}
                  </span>
                </li>
              ))}
            </ul>
          )}
          <button
            type="button"
            className="c-link"
            onClick={() => {
              const tabela = document.getElementById("nutrientes-do-plano") as HTMLDetailsElement | null;
              if (!tabela) return;
              tabela.open = true;
              tabela.scrollIntoView({ behavior: "smooth", block: "start" });
            }}
          >
            Ver todos os nutrientes
          </button>
        </section>
      )}

      <section className="c-plano-cartao">
        <h3>Para a paciente</h3>
        <p className="c-dica" aria-live="polite">
          {situacao}
        </p>
        <button type="button" className="c-botao c-plano-liberar" disabled={!podeLiberar} onClick={aoLiberar}>
          Liberar para {nome || "a paciente"}
        </button>
      </section>

      {calcula && (
        <p className="c-plano-nota">
          Só os alimentos da tabela; nas refeições com versões, conta a primeira. Energia = 4×proteína + 9×gordura + 4×carboidrato disponível +
          2×fibra, a mesma do Cálculos.
        </p>
      )}
    </aside>
  );
}

function MacroDoResumo({ nome, valor, meta, dica, extra }: { nome: string; valor: number | null; meta: number | null; dica: string; extra: string | null }) {
  return (
    <div title={dica}>
      <span>{nome}</span>
      <strong>{gramasDeMacro(valor)} g</strong>
      {meta !== null && <small>de {gramasDeMacro(meta)} g</small>}
      {extra && <small>{extra}</small>}
    </div>
  );
}

function itemVazio(): ItemProtocolo {
  return { alimento: "", quantidade: "", substituicoes: [] };
}

function ehUrlExterna(v: string): boolean {
  return /^https?:\/\//.test(v);
}

function FotoDoItem({
  item,
  pacienteId,
  aoMudar,
}: {
  item: ItemProtocolo;
  pacienteId: string;
  aoMudar: (imagem: string | undefined) => void;
}) {
  const ref = useRef<HTMLInputElement>(null);
  const [enviando, definirEnviando] = useState(false);
  const [erro, definirErro] = useState<string | null>(null);
  const [preview, definirPreview] = useState<string | null>(null);

  useEffect(() => {
    if (!item.imagem) { definirPreview(null); return; }
    if (ehUrlExterna(item.imagem)) { definirPreview(item.imagem); return; }
    let ativo = true;
    repositorio
      .enderecoFotoProtocolo(item.imagem)
      .then((url) => ativo && definirPreview(url))
      .catch(() => ativo && definirPreview(null));
    return () => { ativo = false; };
  }, [item.imagem]);

  async function enviar(arquivo: File) {
    definirErro(null);
    definirEnviando(true);
    try {
      const reduzida = await reduzirFoto(arquivo, 800, 0.85);
      const caminho = await repositorio.enviarFotoDoProtocolo(pacienteId, reduzida);
      aoMudar(caminho);
    } catch (e) {
      definirErro(e instanceof Error ? e.message : "Não consegui enviar a foto.");
    } finally {
      definirEnviando(false);
      if (ref.current) ref.current.value = "";
    }
  }

  async function remover() {
    if (!item.imagem) return;
    if (!ehUrlExterna(item.imagem)) {
      try { await repositorio.apagarFotoDoProtocolo(item.imagem); } catch { /* melhor esforco */ }
    }
    aoMudar(undefined);
  }

  return (
    <div className="c-foto-item">
      {preview && (
        <div className="c-foto-item-preview">
          <img src={preview} alt={item.alimento || "Foto do produto"} />
          <button type="button" className="c-link" onClick={() => void remover()}>
            Remover foto
          </button>
        </div>
      )}
      {!item.imagem && (
        <div className="c-foto-item-acoes">
          <button
            type="button"
            className="c-botao c-botao-secundario c-botao-pequeno"
            disabled={enviando}
            onClick={() => ref.current?.click()}
          >
            {enviando ? "Enviando..." : "Enviar foto"}
          </button>
          <input
            ref={ref}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            hidden
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void enviar(f);
            }}
          />
        </div>
      )}
      {erro && <p className="c-campo-erro">{erro}</p>}
    </div>
  );
}

/**
 * Tira as linhas em branco antes de gravar.
 *
 * A tela sempre deixa uma linha vazia esperando ser preenchida; se ela
 * publicar sem usar, a paciente veria um item fantasma no meio da dieta.
 * Aqui é o único lugar que mexe no conteúdo dela — e só para tirar o que
 * ela não escreveu.
 */
function limpar(conteudo: ConteudoProtocolo): ConteudoProtocolo {
  return {
    // "Usar medidas caseiras" ficava de fora desta limpeza e se perdia ao
    // salvar (defeito desde 23/11/2026, achado em 30/11/2026).
    ...(conteudo.medidasCaseiras ? { medidasCaseiras: true } : {}),
    orientacoes: conteudo.orientacoes.filter((o) => o.trim()),
    secoes: conteudo.secoes
      .map((s) => ({ ...s, titulo: s.titulo.trim() }))
      .filter((s) => s.titulo || s.paragrafos.length > 0),
    refeicoes: conteudo.refeicoes
      .map((r) => ({
        ...r,
        nome: r.nome.trim(),
        opcoes: r.opcoes
          .map((o) => ({ ...o, itens: o.itens.filter((i) => i.alimento.trim()) }))
          .filter((o) => o.itens.length > 0 || o.notas.length > 0 || (o.receitas?.length ?? 0) > 0),
      }))
      .filter((r) => r.nome && r.opcoes.length > 0),
  };
}

function trocarRefeicao(
  conteudo: ConteudoProtocolo,
  i: number,
  refeicao: RefeicaoProtocolo,
): ConteudoProtocolo {
  return { ...conteudo, refeicoes: conteudo.refeicoes.map((r, j) => (j === i ? refeicao : r)) };
}

function removerRefeicao(conteudo: ConteudoProtocolo, i: number): ConteudoProtocolo {
  return { ...conteudo, refeicoes: conteudo.refeicoes.filter((_, j) => j !== i) };
}

function moverRefeicao(conteudo: ConteudoProtocolo, i: number, passo: -1 | 1): ConteudoProtocolo {
  const destino = i + passo;
  if (destino < 0 || destino >= conteudo.refeicoes.length) return conteudo;
  const refeicoes = [...conteudo.refeicoes];
  const atual = refeicoes[i];
  const outra = refeicoes[destino];
  if (!atual || !outra) return conteudo;
  refeicoes[i] = outra;
  refeicoes[destino] = atual;
  return { ...conteudo, refeicoes };
}


/**
 * Grupos de alimentos — a lista que ela monta uma vez e usa em toda paciente.
 *
 * "Frutas" com a porção de cada uma, "Carboidratos do almoço" com as fontes
 * que ela aceita. Sem caloria e sem macro: nome e quantidade, escritos por
 * ela, que é o que entra no protocolo.
 */
function GruposDeAlimentos({
  grupos,
  aoMudar,
}: {
  grupos: GrupoDoProtocolo[];
  aoMudar: () => void;
}) {
  const [abertoId, definirAberto] = useState<string | null>(null);
  const [nome, definirNome] = useState("");
  const [itens, definirItens] = useState<GrupoDoProtocolo["itens"]>([{ alimento: "", quantidade: "" }]);
  const [aviso, definirAviso] = useState<string | null>(null);
  const [erro, definirErro] = useState<string | null>(null);
  const [ocupado, definirOcupado] = useState(false);

  function abrir(grupo: GrupoDoProtocolo | null) {
    definirAberto(grupo?.id ?? "novo");
    definirNome(grupo?.nome ?? "");
    definirItens(
      grupo && grupo.itens.length > 0 ? [...grupo.itens] : [{ alimento: "", quantidade: "" }],
    );
    definirErro(null);
  }

  async function executar(acao: () => Promise<void>, mensagem: string) {
    definirOcupado(true);
    definirErro(null);
    try {
      await acao();
      aoMudar();
      definirAviso(mensagem);
      definirAberto(null);
    } catch (e: unknown) {
      definirErro(e instanceof Error ? e.message : "Não consegui salvar o grupo.");
    } finally {
      definirOcupado(false);
    }
  }

  return (
    <div style={{ marginTop: 14 }}>
      <p className="c-dica" style={{ marginTop: 0 }}>
        Monte aqui as listas que você repete em toda paciente. Depois, em cada refeição, é só
        escolher o grupo — ele entra copiado, então mexer nele aqui não muda a dieta de quem já
        recebeu.
      </p>

      {aviso && (
        <div className="c-aviso c-aviso-ok" role="status">
          <span>{aviso}</span>
        </div>
      )}
      {erro && (
        <div className="c-aviso c-aviso-erro" role="alert">
          <span>{erro}</span>
        </div>
      )}

      {grupos.length === 0 && abertoId === null && (
        <p className="c-dica">Nenhum grupo ainda.</p>
      )}

      <div className="c-lista">
        {grupos.map((g) => (
          <div className="c-lista-item" key={g.id}>
            <span>
              <span className="c-lista-item-nome">{g.nome}</span>
              <span className="c-lista-item-apoio">
                {g.itens.length} {g.itens.length === 1 ? "alimento" : "alimentos"}
                {g.itens.length > 0 ? ` · ${g.itens.map((i) => i.alimento).join(", ")}` : ""}
              </span>
            </span>
            <button type="button" className="c-link" onClick={() => abrir(g)}>
              Editar
            </button>
          </div>
        ))}
      </div>

      {abertoId === null && (
        <button
          type="button"
          className="c-botao c-botao-secundario"
          style={{ marginTop: 14 }}
          onClick={() => abrir(null)}
        >
          + Novo grupo
        </button>
      )}

      {abertoId !== null && (
        <div className="c-bloco">
          <Campo rotulo="Nome do grupo" dica="Ex.: Frutas, Carboidratos do almoço, Proteínas.">
            <Texto valor={nome} aoMudar={definirNome} placeholder="Frutas" />
          </Campo>

          {itens.map((item, i) => (
            <div className="c-linha-item" key={i}>
              <div className="c-duas-colunas">
                <Campo rotulo="Alimento">
                  <Texto
                    valor={item.alimento}
                    aoMudar={(v) =>
                      definirItens(itens.map((x, j) => (j === i ? { ...x, alimento: v } : x)))
                    }
                    placeholder="Banana"
                  />
                </Campo>
                <Campo rotulo="Quantidade">
                  <Texto
                    valor={item.quantidade}
                    aoMudar={(v) =>
                      definirItens(itens.map((x, j) => (j === i ? { ...x, quantidade: v } : x)))
                    }
                    placeholder="1 unidade"
                  />
                </Campo>
              </div>
              <button
                type="button"
                className="c-link"
                onClick={() => definirItens(itens.filter((_, j) => j !== i))}
              >
                Remover
              </button>
            </div>
          ))}

          <button
            type="button"
            className="c-link"
            onClick={() => definirItens([...itens, { alimento: "", quantidade: "" }])}
          >
            + Acrescentar alimento
          </button>

          <div style={{ display: "grid", gap: 10, marginTop: 16 }}>
            <button
              type="button"
              className="c-botao"
              disabled={ocupado || !nome.trim()}
              onClick={() =>
                void executar(
                  () =>
                    repositorio.salvarGrupoProtocolo(
                      abertoId === "novo" ? null : abertoId,
                      nome,
                      itens.filter((i) => i.alimento.trim()),
                    ),
                  "Grupo guardado.",
                )
              }
            >
              Guardar grupo
            </button>

            <button type="button" className="c-link" onClick={() => definirAberto(null)}>
              Cancelar
            </button>

            {abertoId !== "novo" && (
              <button
                type="button"
                className="c-link"
                disabled={ocupado}
                onClick={() =>
                  void executar(
                    () => repositorio.excluirGrupoProtocolo(abertoId),
                    "Grupo foi para a lixeira (30 dias, em Configurações). Os protocolos que já usaram continuam iguais.",
                  )
                }
              >
                Apagar este grupo
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}


/**
 * Avaliação física — o lançamento do que ela calculou na ferramenta.
 *
 * Aqui não há conta nenhuma: os campos recebem o resultado pronto. Refazer
 * o cálculo neste lado abriria a porta para o app mostrar um número
 * diferente do que ela entregou na consulta.
 */
function AvaliacoesDaPaciente({ paciente }: { paciente: Paciente }) {
  const [lista, definirLista] = useState<AvaliacaoFisica[]>([]);
  const [abertaId, definirAberta] = useState<string | null>(null);
  // Passo 5: dividir por g/kg (o jeito de sempre) ou em percentual, como na ferramenta de cálculo.
  const [modoMacros, definirModoMacros] = useState<"gkg" | "percentual">("gkg");
  const [data, definirData] = useState(hojeSaoPaulo());
  const [dados, definirDados] = useState<DadosAvaliacao>(AVALIACAO_VAZIA);
  // Separado de `dados.metodo` de propósito: enquanto ela digita um método
  // que não está na lista, o texto livre não pode "voltar" sozinho para um
  // protocolo da lista só porque não bateu com nenhum rótulo ainda.
  const [protocoloId, definirProtocoloId] = useState<string>(OUTRO_METODO);
  const [publicada, definirPublicada] = useState(false);
  const [aviso, definirAviso] = useState<string | null>(null);
  const [erro, definirErro] = useState<string | null>(null);
  const [ocupado, definirOcupado] = useState(false);

  const carregar = useCallback(async () => {
    definirLista(await repositorio.avaliacoesDoPaciente(paciente.id).catch(() => []));
  }, [paciente.id]);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  function abrir(a: AvaliacaoFisica | null) {
    definirAberta(a?.id ?? "nova");
    definirData(a?.data ?? hojeSaoPaulo());
    const dadosAbertos = a ? { ...AVALIACAO_VAZIA, ...a.dados } : AVALIACAO_VAZIA;
    definirDados(dadosAbertos);
    definirProtocoloId(protocoloDoMetodo(dadosAbertos.metodo)?.id ?? OUTRO_METODO);
    definirPublicada(a?.publicada ?? false);
    definirErro(null);
  }

  const protocoloEscolhido = PROTOCOLOS_DE_AVALIACAO.find((p) => p.id === protocoloId) ?? null;

  function escolherProtocolo(id: string) {
    definirProtocoloId(id);
    const protocolo = PROTOCOLOS_DE_AVALIACAO.find((p) => p.id === id);
    if (protocolo) {
      // Nasce com o nome oficial do protocolo — ela ainda pode reescrever,
      // mas o ponto de partida é o nome certo, não um campo em branco.
      definirDados({ ...dados, metodo: protocolo.rotulo });
    } else if (protocoloDoMetodo(dados.metodo)) {
      // Estava um protocolo da lista e ela trocou para "outro": o rótulo
      // antigo não pode ficar esquecido no campo, parecendo que ainda vale.
      definirDados({ ...dados, metodo: "" });
    }
  }

  async function executar(acao: () => Promise<void>, mensagem: string) {
    definirOcupado(true);
    definirErro(null);
    try {
      await acao();
      await carregar();
      definirAviso(mensagem);
      definirAberta(null);
    } catch (e: unknown) {
      definirErro(e instanceof Error ? e.message : "Não consegui salvar a avaliação.");
    } finally {
      definirOcupado(false);
    }
  }

  // Os campos vêm da lista guardada e voltam para ela. Guardar o dicionário
  // em estado próprio duplicaria a verdade: a lista já é a verdade.
  const divergencias = conferirAvaliacao(dados);
  const valoresDobras = valoresDeMedidas(dados.dobras);
  const valoresCircunferencias = valoresDeMedidas(dados.circunferencias);
  const valoresDiametros = valoresDeMedidas(dados.diametros ?? []);

  const resultado = useMemo(
    () =>
      calcularTudo({
        protocoloId: protocoloId === OUTRO_METODO ? null : protocoloId,
        sexo: dados.sexo,
        peso: dados.peso,
        altura: dados.altura,
        idade: dados.idade,
        dobras: dados.dobras,
        circunferencias: dados.circunferencias,
        diametros: dados.diametros ?? [],
      }),
    [protocoloId, dados],
  );

  const autoSalvoRef = useRef(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (abertaId === null || abertaId === "nova") return;
    if (ocupado) return;

    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      autoSalvoRef.current = true;
      void repositorio
        .salvarAvaliacaoFisica(abertaId, paciente.id, data, dados, publicada)
        .then(() => {
          definirAviso("Salvo automaticamente.");
          setTimeout(() => definirAviso((v) => v === "Salvo automaticamente." ? null : v), 2500);
        })
        .catch(() => {});
    }, 4000);

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [dados, data, abertaId, paciente.id, publicada, ocupado]);

  function aplicarCalculos() {
    const r = resultado;
    const proximo = { ...dados };
    if (r.imc !== null) proximo.imc = r.imc;
    if (r.percentualGordura !== null) proximo.percentualGordura = r.percentualGordura;
    if (r.massaGorda !== null) proximo.massaGorda = r.massaGorda;
    if (r.massaMagra !== null) proximo.massaMagra = r.massaMagra;
    if (r.somaDobras !== null) proximo.somaDobras = r.somaDobras;
    if (r.pesoOsseo !== null) proximo.pesoOsseo = r.pesoOsseo;
    if (r.pesoResidual !== null) proximo.pesoResidual = r.pesoResidual;
    if (r.pesoMuscular !== null) proximo.pesoMuscular = r.pesoMuscular;
    if (r.tmb !== null) proximo.tmb = r.tmb;
    if (proximo.tmb !== null && proximo.fatorAtividade !== null) {
      proximo.get = Math.round(proximo.tmb * proximo.fatorAtividade);
      if (proximo.ajusteEnergetico !== null) {
        proximo.vet = Math.round(proximo.get + proximo.ajusteEnergetico);
      }
    }
    if (proximo.peso !== null && proximo.vet !== null) {
      if (proximo.ptnGKg !== null) {
        proximo.ptnG = Math.round(proximo.ptnGKg * proximo.peso * 10) / 10;
      }
      if (proximo.lipGKg !== null) {
        proximo.lipG = Math.round(proximo.lipGKg * proximo.peso * 10) / 10;
      }
      if (proximo.ptnG !== null && proximo.lipG !== null) {
        const kcalPtn = proximo.ptnG * 4;
        const kcalLip = proximo.lipG * 9;
        proximo.choG = Math.round((proximo.vet - kcalPtn - kcalLip) / 4 * 10) / 10;
      }
    }
    definirDados(proximo);
  }

  function mudarDobra(nome: string, valor: number | null) {
    const atuais = { ...valoresDobras, [nome]: valor === null ? "" : textoDeNumero(valor) };
    definirDados({ ...dados, dobras: medidasPreenchidas(DOBRAS, atuais) });
  }

  function mudarCircunferencia(nome: string, valor: number | null) {
    const atuais = {
      ...valoresCircunferencias,
      [nome]: valor === null ? "" : textoDeNumero(valor),
    };
    definirDados({ ...dados, circunferencias: medidasPreenchidas(CIRCUNFERENCIAS, atuais) });
  }

  function mudarDiametro(nome: string, valor: number | null) {
    const atuais = {
      ...valoresDiametros,
      [nome]: valor === null ? "" : textoDeNumero(valor),
    };
    definirDados({ ...dados, diametros: medidasPreenchidas(DIAMETROS, atuais) });
  }

  // O campo e, embaixo dele, o número que a conta dá — com "usar" quando os
  // dois diferem. Antes os calculados ficavam numa caixa à parte, longe do
  // campo, e era preciso achar o par de cada um com os olhos.
  const campoNumero = (
    rotulo: string,
    chave: keyof DadosAvaliacao,
    dica?: string,
    calculado?: number | null,
    casas = 2,
  ) => {
    const atual = (dados[chave] as number | null) ?? null;
    return (
      <div className="c-calc-campo">
        <Campo rotulo={rotulo} dica={dica}>
          <NumeroDecimal valor={atual} aoMudar={(v) => definirDados({ ...dados, [chave]: v })} />
        </Campo>
        {calculado !== undefined && calculado !== null && (
          <ValorCalculado
            valor={calculado}
            atual={atual}
            casas={casas}
            aoUsar={() => definirDados({ ...dados, [chave]: calculado })}
          />
        )}
      </div>
    );
  };

  const energia = energiaEMacros({
    peso: dados.peso,
    tmb: dados.tmb,
    fatorAtividade: dados.fatorAtividade,
    ajusteEnergetico: dados.ajusteEnergetico,
    vet: dados.vet,
    ptnGKg: dados.ptnGKg,
    lipGKg: dados.lipGKg,
    ptnG: dados.ptnG,
    lipG: dados.lipG,
    choG: dados.choG,
  });
  const temCalculo =
    resultado.imc !== null || resultado.percentualGordura !== null || resultado.tmbTodas.length > 0;

  // A divisão dos macros que está nos campos, em percentual (para as faixas
  // de referência e para começar o modo "percentual" de onde ela está).
  const percentuaisAtuais = percentuaisDosGramas(energia.ptnG, energia.lipG, energia.estourou ? null : energia.choG);

  /** Leva uma divisão em percentual para os campos de g/kg e de g/dia. */
  function usarDivisao(pct: Percentuais) {
    const vet = energia.vetUsado;
    if (vet === null || vet <= 0) return;
    const ptnG = Math.round(((vet * pct.proteina) / 100 / 4) * 10) / 10;
    const lipG = Math.round(((vet * pct.lipideo) / 100 / 9) * 10) / 10;
    const peso = dados.peso;
    const ptnGKg = peso && peso > 0 ? Math.round((ptnG / peso) * 100) / 100 : null;
    const lipGKg = peso && peso > 0 ? Math.round((lipG / peso) * 100) / 100 : null;
    const conta = energiaEMacros({
      peso,
      tmb: dados.tmb,
      fatorAtividade: dados.fatorAtividade,
      ajusteEnergetico: dados.ajusteEnergetico,
      vet: dados.vet,
      ptnGKg,
      lipGKg,
      ptnG,
      lipG,
      choG: null,
    });
    definirDados({ ...dados, ptnGKg, lipGKg, ptnG: conta.ptnG, lipG: conta.lipG, choG: conta.choG });
  }

  return (
    <>
      <h2 className="c-secao-titulo" style={{ marginTop: 26 }}>
        Avaliação física
      </h2>
      <p className="c-dica" style={{ marginTop: 0 }}>
        Preencha peso, altura, sexo e as dobras do protocolo — os cálculos aparecem na hora.
        A paciente vê a última avaliação publicada, num atalho dentro do Protocolo dela. A ferramenta
        completa (fichas antigas, composição corporal, macros e gasto) fica na{" "}
        <Link to={rotas.adminCalculos}>calculadora completa</Link>.
      </p>

      {aviso && (
        <div className="c-aviso c-aviso-ok" role="status">
          <span>{aviso}</span>
        </div>
      )}
      {erro && (
        <div className="c-aviso c-aviso-erro" role="alert">
          <span>{erro}</span>
        </div>
      )}

      {lista.length > 0 && (
        <div className="c-lista">
          {lista.map((a) => (
            <div className="c-lista-item" key={a.id}>
              <span>
                <span className="c-lista-item-nome">
                  {diaBonito(a.data)}
                  {a.dados.percentualGordura !== null && a.dados.percentualGordura !== undefined
                    ? ` — ${a.dados.percentualGordura}% de gordura`
                    : ""}
                </span>
                <span className="c-lista-item-apoio">
                  {a.dados.metodo || "sem método anotado"} ·{" "}
                  {a.publicada ? "a paciente vê" : "rascunho, só você vê"}
                </span>
              </span>
              <button type="button" className="c-link" onClick={() => abrir(a)}>
                Editar
              </button>
            </div>
          ))}
        </div>
      )}

      {abertaId === null && (
        <div style={{ display: "flex", gap: 10, marginTop: 12, flexWrap: "wrap" }}>
          <button
            type="button"
            className="c-botao c-botao-secundario"
            onClick={() => abrir(null)}
          >
            + Lançar avaliação
          </button>
          {lista.length > 0 && (
            <button
              type="button"
              className="c-botao c-botao-secundario"
              onClick={() => {
                const ultima = lista[0]!;
                definirAberta("nova");
                definirData(hojeSaoPaulo());
                const d = ultima.dados;
                const base: DadosAvaliacao = {
                  ...AVALIACAO_VAZIA,
                  metodo: d.metodo ?? "",
                  sexo: d.sexo ?? null,
                  altura: d.altura ?? null,
                  idade: d.idade !== null ? d.idade + 1 : null,
                  fatorAtividade: d.fatorAtividade ?? null,
                  ptnGKg: d.ptnGKg ?? null,
                  lipGKg: d.lipGKg ?? null,
                };
                definirDados(base);
                definirProtocoloId(protocoloDoMetodo(base.metodo)?.id ?? OUTRO_METODO);
                definirPublicada(false);
                definirErro(null);
              }}
            >
              Continuar da última avaliação
            </button>
          )}
        </div>
      )}

      {abertaId !== null && (
        <div className="c-calc">
          {/* ───────────────────────────── 1 · a consulta */}
          <SecaoDeCalculo numero={1} titulo="A consulta" dica="Quem, quando e por qual protocolo.">
            <div className="c-duas-colunas">
              <Campo rotulo="Data da avaliação">
                <Texto valor={data} tipo="date" aoMudar={definirData} />
              </Campo>
              <Campo rotulo="Protocolo de dobras" dica="Mostra só as dobras dele, no passo 2.">
                <Selecao
                  valor={protocoloId}
                  aoMudar={escolherProtocolo}
                  opcoes={[
                    { valor: OUTRO_METODO, rotulo: "Outro (escrever)" },
                    ...PROTOCOLOS_DE_AVALIACAO.map((p) => ({ valor: p.id, rotulo: p.rotulo })),
                  ]}
                />
              </Campo>
            </div>

            {protocoloId === OUTRO_METODO && (
              <Campo rotulo="Método usado" dica="Ex.: Bioimpedância, ou um protocolo que não está na lista.">
                <Texto valor={dados.metodo} aoMudar={(v) => definirDados({ ...dados, metodo: v })} />
              </Campo>
            )}

            <div className="c-calc-grade">
              <Campo rotulo="Sexo biológico">
                <Selecao
                  valor={dados.sexo ?? ""}
                  aoMudar={(v) => definirDados({ ...dados, sexo: (v || null) as DadosAvaliacao["sexo"] })}
                  opcoes={[
                    { valor: "" as const, rotulo: "Selecionar…" },
                    { valor: "feminino" as const, rotulo: "Feminino" },
                    { valor: "masculino" as const, rotulo: "Masculino" },
                  ]}
                />
              </Campo>
              {campoNumero("Peso (kg)", "peso")}
              {campoNumero("Altura (cm)", "altura")}
              {campoNumero("Idade", "idade")}
            </div>
          </SecaoDeCalculo>

          {/* ───────────────────────────── 2 · as medidas
              Um campo por dobra, como na ferramenta de cálculo — ela pediu
              assim: "não quero tudo junto, quero tipo o meu de cálculo
              pessoal, separado". O que ela não medir fica em branco e NÃO
              vira linha nenhuma: "não peguei dobra do peitoral, nem precisa
              aparecer pro paciente". */}
          <SecaoDeCalculo
            numero={2}
            titulo="As medidas"
            dica="Deixe em branco o que você não mediu — não aparece para a paciente."
          >
            <h4 className="c-calc-subtitulo">Dobras cutâneas (mm)</h4>
            {/* Sem protocolo escolhido, mostra as nove. Com um protocolo da
                lista, só as dele ficam à vista; o resto vai para "Outras
                dobras" — nada foi escondido de verdade, só tirado da frente. */}
            <div className="c-linha-medidas">
              {(protocoloEscolhido ? DOBRAS.filter((c) => protocoloEscolhido.dobras.includes(c.nome)) : DOBRAS).map(
                (campo) => (
                  <Campo rotulo={campo.nome} key={campo.nome}>
                    <NumeroDecimal
                      valor={numeroDeTexto(valoresDobras[campo.nome] ?? "")}
                      aoMudar={(v) => mudarDobra(campo.nome, v)}
                    />
                  </Campo>
                ),
              )}
            </div>

            {protocoloEscolhido && (
              <details className="c-sanfona" style={{ marginTop: 10 }}>
                <summary>Outras dobras (fora deste protocolo)</summary>
                <div className="c-linha-medidas" style={{ marginTop: 10 }}>
                  {DOBRAS.filter((c) => !protocoloEscolhido.dobras.includes(c.nome)).map((campo) => (
                    <Campo rotulo={campo.nome} key={campo.nome}>
                      <NumeroDecimal
                        valor={numeroDeTexto(valoresDobras[campo.nome] ?? "")}
                        aoMudar={(v) => mudarDobra(campo.nome, v)}
                      />
                    </Campo>
                  ))}
                </div>
              </details>
            )}

            <h4 className="c-calc-subtitulo">Circunferências (cm)</h4>
            <div className="c-linha-medidas">
              {CIRCUNFERENCIAS.map((campo) => (
                <Campo rotulo={campo.nome} key={campo.nome}>
                  <NumeroDecimal
                    valor={numeroDeTexto(valoresCircunferencias[campo.nome] ?? "")}
                    aoMudar={(v) => mudarCircunferencia(campo.nome, v)}
                  />
                </Campo>
              ))}
            </div>

            <h4 className="c-calc-subtitulo">Diâmetros ósseos (cm)</h4>
            <p className="c-dica" style={{ marginTop: 0 }}>
              Usados no cálculo de peso ósseo (Von Döbeln) e massa muscular.
            </p>
            <div className="c-linha-medidas">
              {DIAMETROS.map((campo) => (
                <Campo rotulo={campo.nome} key={campo.nome}>
                  <NumeroDecimal
                    valor={numeroDeTexto(valoresDiametros[campo.nome] ?? "")}
                    aoMudar={(v) => mudarDiametro(campo.nome, v)}
                  />
                </Campo>
              ))}
            </div>
          </SecaoDeCalculo>

          {/* ───────────────────────────── 3 · composição corporal */}
          <SecaoDeCalculo
            numero={3}
            titulo="Composição corporal"
            dica="O que a conta dá aparece embaixo de cada campo. O que fica salvo é o que está no campo."
          >
            {temCalculo ? (
              <>
                <div className="c-calc-placar">
                  {resultado.imc !== null && (
                    <Placar
                      rotulo="IMC"
                      valor={resultado.imc.toLocaleString("pt-BR", { maximumFractionDigits: 2 })}
                      apoio={resultado.classificacaoIMC}
                    />
                  )}
                  {resultado.percentualGordura !== null && (
                    <Placar
                      rotulo="Gordura"
                      valor={`${resultado.percentualGordura.toLocaleString("pt-BR", { maximumFractionDigits: 2 })}%`}
                      apoio={resultado.classificacaoGordura}
                    />
                  )}
                  {resultado.massaGorda !== null && (
                    <Placar
                      rotulo="Massa gorda"
                      valor={`${resultado.massaGorda.toLocaleString("pt-BR", { maximumFractionDigits: 1 })} kg`}
                    />
                  )}
                  {resultado.massaMagra !== null && (
                    <Placar
                      rotulo="Massa magra"
                      valor={`${resultado.massaMagra.toLocaleString("pt-BR", { maximumFractionDigits: 1 })} kg`}
                    />
                  )}
                  {resultado.rcq !== null && (
                    <Placar
                      rotulo="RCQ"
                      valor={resultado.rcq.toLocaleString("pt-BR", { maximumFractionDigits: 2 })}
                      apoio={resultado.classificacaoRCQ}
                    />
                  )}
                  {resultado.pesoIdealMin !== null && resultado.pesoIdealMax !== null && (
                    <Placar
                      rotulo="Peso ideal"
                      valor={`${resultado.pesoIdealMin.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}–${resultado.pesoIdealMax.toLocaleString("pt-BR", { maximumFractionDigits: 1 })} kg`}
                    />
                  )}
                </div>
                <button type="button" className="c-botao c-botao-secundario c-calc-preencher" onClick={aplicarCalculos}>
                  Preencher os campos com o calculado
                </button>
                {resultado.avisos.map((a, i) => (
                  <p key={i} className="c-dica" style={{ marginTop: 6, color: "var(--warning)" }}>
                    {a}
                  </p>
                ))}
              </>
            ) : (
              <p className="c-calc-espera">
                Preencha sexo, peso e altura no passo 1 e as dobras no passo 2: os cálculos aparecem aqui na hora.
              </p>
            )}

            <div className="c-calc-grade">
              {campoNumero("Gordura (%)", "percentualGordura", undefined, resultado.percentualGordura)}
              {campoNumero("Massa gorda (kg)", "massaGorda", undefined, resultado.massaGorda)}
              {campoNumero("Massa magra (kg)", "massaMagra", undefined, resultado.massaMagra)}
              {campoNumero("IMC", "imc", undefined, resultado.imc)}
              {campoNumero("Soma das dobras (mm)", "somaDobras", "A do protocolo usado.", resultado.somaDobras)}
              {campoNumero("Peso ósseo (kg)", "pesoOsseo", "Von Döbeln.", resultado.pesoOsseo)}
              {campoNumero(
                "Peso residual (kg)",
                "pesoResidual",
                dados.sexo === "masculino" ? "24,1% do peso." : dados.sexo === "feminino" ? "20,9% do peso." : undefined,
                resultado.pesoResidual,
              )}
              {campoNumero("Massa muscular (kg)", "pesoMuscular", undefined, resultado.pesoMuscular)}
            </div>
          </SecaoDeCalculo>

          {/* ───────────────────────────── 4 · gasto energético */}
          <SecaoDeCalculo numero={4} titulo="Gasto energético" dica="TMB × fator de atividade = GET. GET ± ajuste = VET.">
            {resultado.tmbTodas.length > 0 && (
              <div className="c-calc-formulas" role="group" aria-label="Fórmulas de TMB">
                {resultado.tmbTodas.map((t) => {
                  const emUso = dados.tmb === t.valor;
                  return (
                    <button
                      key={t.formula}
                      type="button"
                      className={`c-calc-formula${emUso ? " c-calc-formula--ativa" : ""}`}
                      aria-pressed={emUso}
                      onClick={() => definirDados({ ...dados, tmb: t.valor })}
                    >
                      <span>
                        <strong>{t.formula}</strong>
                        <small>{t.indicacao}</small>
                      </span>
                      <span className="c-calc-formula-valor">{t.valor.toLocaleString("pt-BR")} kcal</span>
                    </button>
                  );
                })}
              </div>
            )}

            <div className="c-calc-grade">
              {campoNumero("TMB (kcal)", "tmb", "Toque numa fórmula acima, ou escreva.")}
              <div className="c-calc-campo">
                <Campo rotulo="Fator de atividade (FA)">
                  <NumeroDecimal
                    valor={dados.fatorAtividade}
                    aoMudar={(v) => definirDados({ ...dados, fatorAtividade: v })}
                  />
                </Campo>
              </div>
            </div>
            <div className="c-calc-fatores" role="group" aria-label="Fatores de atividade">
              {[
                { v: 1.2, r: "Sedentário" },
                { v: 1.375, r: "Leve" },
                { v: 1.55, r: "Moderado" },
                { v: 1.725, r: "Intenso" },
                { v: 1.9, r: "Muito intenso" },
              ].map(({ v, r }) => (
                <button
                  key={v}
                  type="button"
                  className={`c-calc-fator${dados.fatorAtividade === v ? " c-calc-fator--ativo" : ""}`}
                  aria-pressed={dados.fatorAtividade === v}
                  onClick={() => definirDados({ ...dados, fatorAtividade: v })}
                >
                  <strong>{v.toLocaleString("pt-BR", { minimumFractionDigits: 1 })}</strong>
                  {r}
                </button>
              ))}
            </div>

            <div className="c-calc-grade">
              {campoNumero("GET (kcal)", "get", "TMB × FA.", energia.get, 0)}
              {campoNumero("Ajuste (kcal)", "ajusteEnergetico", "Positivo = superávit, negativo = déficit.")}
              {campoNumero("VET (kcal)", "vet", "GET + ajuste.", energia.vet, 0)}
            </div>

            {energia.get !== null && dados.tmb !== null && dados.fatorAtividade !== null && (
              <p className="c-calc-conta">
                <span>
                  {dados.tmb.toLocaleString("pt-BR")} × {dados.fatorAtividade.toLocaleString("pt-BR")} ={" "}
                  <strong>{energia.get.toLocaleString("pt-BR")} kcal</strong> de GET
                </span>
                {energia.vet !== null && dados.ajusteEnergetico !== null && (
                  <span>
                    {energia.get.toLocaleString("pt-BR")} {dados.ajusteEnergetico >= 0 ? "+" : "−"}{" "}
                    {Math.abs(dados.ajusteEnergetico).toLocaleString("pt-BR")} ={" "}
                    <strong>{energia.vet.toLocaleString("pt-BR")} kcal</strong> de VET
                  </span>
                )}
              </p>
            )}

            <MetaDePesoNoCalculo
              pesoAtual={dados.peso}
              get={energia.get}
              aoUsarAjuste={(ajuste) =>
                definirDados({
                  ...dados,
                  ajusteEnergetico: ajuste,
                  // O VET acompanha o ajuste novo; sem isto o campo ficava com o VET antigo.
                  vet: energia.get !== null ? Math.round(energia.get + ajuste) : dados.vet,
                })
              }
            />
          </SecaoDeCalculo>

          {/* ───────────────────────────── 5 · macronutrientes */}
          <SecaoDeCalculo
            numero={5}
            titulo="Macronutrientes"
            dica="Proteína e gordura em g/kg (o carboidrato é o que sobra do VET), ou a divisão em percentual."
          >
            <div className="c-calc-fatores" role="group" aria-label="Como dividir">
              {(
                [
                  ["gkg", "Proteína e gordura em g/kg"],
                  ["percentual", "Divisão em percentual"],
                ] as const
              ).map(([modo, rotulo]) => (
                <button
                  key={modo}
                  type="button"
                  className={`c-calc-fator${modoMacros === modo ? " c-calc-fator--ativo" : ""}`}
                  aria-pressed={modoMacros === modo}
                  onClick={() => definirModoMacros(modo)}
                >
                  {rotulo}
                </button>
              ))}
            </div>

            {modoMacros === "percentual" && (
              <DivisaoPorPercentual
                vet={energia.vetUsado}
                peso={dados.peso}
                inicial={percentuaisAtuais}
                aoUsar={usarDivisao}
              />
            )}

            <div className="c-calc-grade">
              {campoNumero("PTN (g/kg)", "ptnGKg")}
              {campoNumero("LIP (g/kg)", "lipGKg")}
            </div>
            <div className="c-calc-grade">
              {campoNumero("PTN (g/dia)", "ptnG", undefined, dados.ptnGKg !== null ? energia.ptnG : null, 1)}
              {campoNumero("LIP (g/dia)", "lipG", undefined, dados.lipGKg !== null ? energia.lipG : null, 1)}
              {campoNumero(
                "CHO (g/dia)",
                "choG",
                undefined,
                energia.vetUsado !== null && energia.ptnG !== null && energia.lipG !== null && !energia.estourou
                  ? energia.choG
                  : null,
                1,
              )}
            </div>

            {energia.estourou && (
              <div className="c-aviso" role="status" style={{ marginTop: 12 }}>
                <span>
                  Proteína e gordura, sozinhas, já passam do VET. Confira o g/kg ou o VET antes de fechar o carboidrato.
                </span>
              </div>
            )}

            {energia.macros.length > 0 && energia.vetUsado !== null && (
              <div className="c-calc-macros">
                <div className="c-calc-macros-barra" aria-hidden="true">
                  {energia.macros.map((m) => (
                    <span key={m.sigla} className={`c-calc-macro--${m.sigla.toLowerCase()}`} style={{ flexGrow: m.kcal }} />
                  ))}
                </div>
                <table className="c-calc-macros-tabela">
                  <thead>
                    <tr>
                      <th scope="col">Sobre {energia.vetUsado.toLocaleString("pt-BR")} kcal</th>
                      <th scope="col">g/dia</th>
                      <th scope="col">kcal</th>
                      <th scope="col">%</th>
                    </tr>
                  </thead>
                  <tbody>
                    {energia.macros.map((m) => (
                      <tr key={m.sigla}>
                        <th scope="row">
                          <span className={`c-calc-macro-cor c-calc-macro--${m.sigla.toLowerCase()}`} aria-hidden="true" />
                          {m.nome}
                        </th>
                        <td>{m.gramas.toLocaleString("pt-BR")}</td>
                        <td>{m.kcal.toLocaleString("pt-BR")}</td>
                        <td>{m.percentual}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {modoMacros === "gkg" && percentuaisAtuais && <FaixasDeReferencia percentuais={percentuaisAtuais} />}
          </SecaoDeCalculo>

          {/* ───────────────────────────── 6 · fechar */}
          <SecaoDeCalculo numero={6} titulo="Fechar" dica="Confira, escreva o recado e escolha quem vê.">
          <Campo rotulo="Observação" dica="Opcional. Aparece para a paciente.">
            <AreaTexto
              valor={dados.observacao ?? ""}
              linhas={2}
              aoMudar={(v) => definirDados({ ...dados, observacao: v.trim() || null })}
            />
          </Campo>

          {/* Os números vêm à mão da calculadora; nada conferia se fecham
              entre si. Não impede salvar — aponta, e deixa ela decidir. */}
          {divergencias.length > 0 && (
            <div className="c-aviso" role="status" style={{ marginTop: 12 }}>
              <span>
                <strong>Confira antes de publicar:</strong>
                {divergencias.map((d) => (
                  <span key={d.campo} style={{ display: "block", marginTop: 4 }}>
                    {d.mensagem}{" "}
                    {d.campo === "imc" && d.sugestao !== null && (
                      <button
                        type="button"
                        className="c-link"
                        onClick={() => definirDados({ ...dados, imc: d.sugestao })}
                      >
                        Usar {d.sugestao.toLocaleString("pt-BR")}
                      </button>
                    )}
                  </span>
                ))}
              </span>
            </div>
          )}

          {/* Dois botões que salvam, e nenhum que só "marca".
              Antes havia um par marcar/salvar: clicar em "marcar para
              publicar" trocava o rótulo do outro botão e não gravava nada.
              Quem parasse ali sairia da tela convencida de que tinha
              publicado, e a paciente não veria avaliação nenhuma. Agora cada
              botão faz a coisa inteira num clique. */}
          {/* O erro de salvar aparece AQUI também, ao lado do botão que ela
              apertou: no alto da seção ele ficava seis passos acima, fora da
              tela, e parecia que o botão não tinha feito nada. */}
          {erro && (
            <div className="c-aviso c-aviso-erro" role="alert" style={{ marginTop: 12 }}>
              <span>{erro}</span>
            </div>
          )}

          <div style={{ display: "grid", gap: 10, marginTop: 14 }}>
            <button
              type="button"
              className="c-botao"
              disabled={ocupado}
              onClick={() =>
                void executar(
                  () =>
                    repositorio.salvarAvaliacaoFisica(
                      abertaId === "nova" ? null : abertaId,
                      paciente.id,
                      data,
                      dados,
                      true,
                    ),
                  `Avaliação publicada. ${paciente.nome.split(" ")[0]} já vê no aplicativo.`,
                )
              }
            >
              Salvar e publicar para {paciente.nome.split(" ")[0]}
            </button>

            <button
              type="button"
              className="c-botao c-botao-secundario"
              disabled={ocupado}
              onClick={() =>
                void executar(
                  () =>
                    repositorio.salvarAvaliacaoFisica(
                      abertaId === "nova" ? null : abertaId,
                      paciente.id,
                      data,
                      dados,
                      false,
                    ),
                  publicada
                    ? "Avaliação tirada do ar. Voltou a ser rascunho, só você vê."
                    : "Avaliação guardada como rascunho. A paciente ainda não vê.",
                )
              }
            >
              {publicada ? "Tirar do ar e guardar como rascunho" : "Salvar rascunho"}
            </button>

            <button type="button" className="c-link" onClick={() => definirAberta(null)}>
              Cancelar
            </button>

            {abertaId !== "nova" && (
              <button
                type="button"
                className="c-link"
                disabled={ocupado}
                onClick={() =>
                  void executar(
                    () => repositorio.excluirAvaliacaoFisica(abertaId),
                    "Avaliação apagada.",
                  )
                }
              >
                Apagar esta avaliação
              </button>
            )}
          </div>
          </SecaoDeCalculo>
        </div>
      )}
    </>
  );
}

/** Um passo da aba de cálculos: número, título, uma linha de apoio e o conteúdo. */
function SecaoDeCalculo({
  numero,
  titulo,
  dica,
  children,
}: {
  numero: number;
  titulo: string;
  dica?: string;
  children: ReactNode;
}) {
  return (
    <section className="c-calc-secao">
      <header className="c-calc-cabeca">
        <span className="c-calc-numero" aria-hidden="true">
          {numero}
        </span>
        <div>
          <h3 className="c-calc-titulo">{titulo}</h3>
          {dica && <p className="c-calc-dica">{dica}</p>}
        </div>
      </header>
      {children}
    </section>
  );
}

/** Um número calculado em destaque, com a classificação quando há. */
function Placar({ rotulo, valor, apoio }: { rotulo: string; valor: string; apoio?: string | null }) {
  return (
    <div className="c-calc-placar-item">
      <span className="c-calc-placar-rotulo">{rotulo}</span>
      <span className="c-calc-placar-valor">{valor}</span>
      {apoio && <span className="c-calc-placar-apoio">{apoio}</span>}
    </div>
  );
}

/**
 * O valor que a conta dá, embaixo do campo.
 *
 * Igual ao que está no campo, só confirma. Diferente (ou campo vazio), mostra
 * o número e oferece "usar" — ela decide; nada é trocado sozinho, porque o
 * que está no campo pode ter vindo da ferramenta dela.
 */
function ValorCalculado({
  valor,
  atual,
  casas,
  aoUsar,
}: {
  valor: number;
  atual: number | null;
  casas: number;
  aoUsar: () => void;
}) {
  const texto = valor.toLocaleString("pt-BR", { maximumFractionDigits: casas });
  if (atual === valor) {
    return <p className="c-calc-calculado c-calc-calculado--igual">igual ao calculado</p>;
  }
  return (
    <p className="c-calc-calculado">
      calculado: <strong>{texto}</strong>
      <button type="button" className="c-link" onClick={aoUsar}>
        usar
      </button>
    </p>
  );
}
