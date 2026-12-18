import { Link, useNavigate } from "react-router-dom";
import { Icone, type NomeIcone } from "@/central/components/Icone";
import { Marca } from "@/central/components/Marca";
import { TourDoApp } from "@/central/components/TourDoApp";
import { BlocoHoje } from "@/central/components/BlocoHoje";
import { BarraBusca } from "@/central/components/BarraBusca";
import { useState } from "react";
import { rotas } from "@/central/rotas";
import { useDesafio } from "@/central/hooks/useDesafio";
import { useSessao } from "@/central/autenticacao/SessaoContexto";
import { useInstalacao } from "@/central/hooks/useInstalacao";
import { useMinhaCozinha } from "@/central/hooks/useMinhaCozinha";
import { areaLigada, type ChaveArea } from "@/central/utils/areas";

/**
 * Home — a "Central do Paciente" (§3 e §33).
 *
 * A tela responde à pergunta "o que eu vim fazer aqui?" em um olhar: uma
 * busca no topo, para quem já sabe o que quer, e cinco portas grandes, para
 * quem está só procurando. Nada de conteúdo institucional.
 */
type Grupo = "acompanhamento" | "ferramentas";

/** Qual interruptor de área decide cada atalho (os outros têm regra própria, abaixo). */
const AREA_DO_ATALHO: Record<string, ChaveArea> = {
  [rotas.trocas]: "trocas",
  [rotas.comerFora]: "comer_fora",
  [rotas.cozinha]: "cozinha",
  [rotas.documentos]: "documentos",
  [rotas.metas]: "metas",
  [rotas.hidratacao]: "hidratacao",
  [rotas.habitos]: "habitos",
  [rotas.diario]: "diario",
};

const GRUPOS: { chave: Grupo; titulo: string }[] = [
  { chave: "acompanhamento", titulo: "Meu acompanhamento" },
  { chave: "ferramentas", titulo: "Ferramentas" },
];

const ATALHOS: { rota: string; icone: NomeIcone; titulo: string; descricao: string; grupo: Grupo }[] = [
  {
    rota: rotas.hotslim,
    grupo: "acompanhamento",
    icone: "evolucao",
    titulo: "Método Rota — 21 Dias",
    descricao: "Seu desafio: dia a dia, checklist e cardápio.",
  },
  {
    rota: rotas.protocolo,
    grupo: "acompanhamento",
    icone: "lista",
    titulo: "Protocolo Alimentar",
    descricao: "Seu plano, com as substituições de cada item.",
  },
  // Rolê no Mercado — escondido até as fotos individuais ficarem prontas
  // {
  //   rota: rotas.mercado,
  //   grupo: "acompanhamento",
  //   icone: "mercado",
  //   titulo: "Rolê no Mercado",
  //   descricao: "Boas escolhas em cada corredor do supermercado.",
  // },
  {
    rota: rotas.rastreabilidade,
    grupo: "acompanhamento",
    icone: "folha",
    titulo: "Rastreabilidade",
    descricao: "Registre o que você reintroduziu e como se sentiu.",
  },
  {
    rota: rotas.diario,
    grupo: "acompanhamento",
    icone: "camera",
    titulo: "Diário de fotos",
    descricao: "Fotografe suas refeições e acompanhe seu dia.",
  },
  {
    rota: rotas.treino,
    grupo: "acompanhamento",
    icone: "treino",
    titulo: "Minha evolução",
    descricao: "Seu treino registrado, e o que mudou de uma sessão para a outra.",
  },
  {
    rota: rotas.metas,
    grupo: "acompanhamento",
    icone: "evolucao",
    titulo: "Minhas metas",
    descricao: "O que combinamos, e quanto você já fez.",
  },
  {
    rota: rotas.hidratacao,
    grupo: "acompanhamento",
    icone: "agua",
    titulo: "Hidratação",
    descricao: "Registre o que bebeu e acompanhe sua meta diária.",
  },
  {
    rota: rotas.restricoes,
    grupo: "acompanhamento",
    icone: "alerta",
    titulo: "Minhas restrições",
    descricao: "Alergias, intolerâncias e cuidados com a sua alimentação.",
  },
  {
    rota: rotas.fodmap,
    grupo: "ferramentas",
    icone: "folha",
    titulo: "Semáforo FODMAP",
    descricao: "Consulte o que pode comer, com porções seguras, em cada fase.",
  },
  {
    rota: rotas.trocas,
    grupo: "ferramentas",
    icone: "troca",
    titulo: "Troca inteligente",
    descricao: "Substitua alimentos mantendo a quantidade adequada.",
  },
  {
    rota: rotas.ferias,
    grupo: "ferramentas",
    icone: "sol",
    titulo: "Férias",
    descricao: "Picolé, praia, panetone e drinks, com a porção de cada um.",
  },
  {
    rota: rotas.cozinha,
    grupo: "ferramentas",
    icone: "receita",
    titulo: "Cozinha",
    descricao: "Receitas da sua nutricionista, com as calorias de cada porção.",
  },
  {
    rota: rotas.habitos,
    grupo: "ferramentas",
    icone: "sono",
    titulo: "Hábitos e intestino",
    descricao: "Sono, estresse, exercício, medicação, hidratação e fibras: o que afeta seu intestino além da comida.",
  },
  {
    rota: rotas.comerFora,
    grupo: "ferramentas",
    icone: "restaurante",
    titulo: "Comer fora",
    descricao: "Estratégias para escolher melhor fora de casa.",
  },
  {
    rota: rotas.documentos,
    grupo: "ferramentas",
    icone: "documentos",
    titulo: "Meus documentos",
    descricao: "Plano, trocas, mercado da semana, avaliação e rastreio para guardar.",
  },
];

export function Home() {
  const navegar = useNavigate();
  const [consulta, definirConsulta] = useState("");
  const [reverTour, definirReverTour] = useState(false);
  const { acesso, configuracoes, sair } = useSessao();
  const { cozinha } = useMinhaCozinha();

  const primeiroNome = acesso.nome?.trim().split(" ")[0] ?? null;
  const vencendo =
    acesso.diasRestantes !== null && acesso.diasRestantes >= 0 && acesso.diasRestantes <= 7;

  return (
    <>
      <header className="c-cabecalho">
        <div className="c-cabecalho-linha">
          <div>
            {/* A logo no lugar do nome escrito: é a mesma informação, na
                letra da marca. O `nomeCentral` continua valendo para o
                título da aba e para quem usar o app com imagem desligada. */}
            <Marca altura={30} />
            <h1 className="c-titulo">
              {primeiroNome ? `Olá, ${primeiroNome}.` : configuracoes.fraseHome}
            </h1>
            {primeiroNome && <p className="c-subtitulo">{configuracoes.fraseHome}</p>}
          </div>
          <BotaoSair aoSair={() => void sair()} />
        </div>
      </header>

      <div className="c-conteudo">
        <BlocoHoje />

        {areaLigada(acesso, "busca") && (
          <>
            <div style={{ marginTop: 22 }}>
              <BarraBusca
                valor={consulta}
                aoMudar={definirConsulta}
                aoEnviar={() => navegar(rotas.busca(consulta))}
                placeholder="O que você está procurando?"
              />
            </div>

            {consulta.trim().length > 0 && (
              <button type="button" className="c-chip" style={{ marginTop: 12 }} onClick={() => navegar(rotas.busca(consulta))}>
                <Icone nome="busca" tamanho={14} />
                Buscar por "{consulta.trim()}"
              </button>
            )}
          </>
        )}

        {vencendo && (
          <div className="c-aviso" role="status">
            <Icone nome="relogio" tamanho={19} />
            <span>
              Seu acesso vai até {acesso.dataFim ? acesso.dataFim.split("-").reverse().join("/") : ""}
              {acesso.diasRestantes === 0
                ? " — termina hoje."
                : ` — faltam ${acesso.diasRestantes} ${acesso.diasRestantes === 1 ? "dia" : "dias"}.`}
            </span>
          </div>
        )}

        <CardDeInstalar />

        {(acesso.papel === "admin" || acesso.desafio !== false) && <CardDoDesafio />}

        {/* A Rastreabilidade é para quem faz o acompanhamento intestinal.
            Para quem não faz, o atalho não existe — em vez de existir e
            abrir uma tela vazia explicando que não é para ela. Cada porta
            decide a própria existência, e uma lista de exceções num lugar só
            seria esquecida na próxima porta. */}
        {GRUPOS.map((grupo) => {
          const portas = ATALHOS.filter(
            (atalho) =>
              atalho.grupo === grupo.chave &&
              (atalho.rota !== rotas.rastreabilidade || acesso.rastreio) &&
              (atalho.rota !== rotas.fodmap || acesso.fodmap) &&
              (atalho.rota !== rotas.restricoes || acesso.restricoes) &&
              (atalho.rota !== rotas.protocolo || acesso.protocolo) &&
              (atalho.rota !== rotas.hotslim || (acesso.hotslim && acesso.papel !== "admin")) &&
              // Sem treino ativo e sem nenhuma sessão registrada, a porta não
              // existe — em vez de abrir uma evolução sem o que mostrar.
              (atalho.rota !== rotas.treino || acesso.treino) &&
              // A Cozinha só aparece quando há receita para ela abrir.
              (atalho.rota !== rotas.cozinha || (cozinha?.receitas.length ?? 0) > 0) &&
              // E o que a nutricionista desligou para ela (utils/areas.ts).
              (!AREA_DO_ATALHO[atalho.rota] || areaLigada(acesso, AREA_DO_ATALHO[atalho.rota] as ChaveArea)),
          );
          if (portas.length === 0) return null;
          return (
            <section className="c-secao" key={grupo.chave} aria-label={grupo.titulo}>
              <h2 className="c-secao-titulo">{grupo.titulo}</h2>
              <div className="c-atalhos">
                {portas.map((atalho) => (
                  <button key={atalho.rota} type="button" className="c-atalho" onClick={() => navegar(atalho.rota)}>
                    <span className="c-atalho-icone">
                      <Icone nome={atalho.icone} tamanho={20} />
                    </span>
                    <span className="c-atalho-texto">
                      <h3>{atalho.titulo}</h3>
                      <p>{atalho.descricao}</p>
                    </span>
                    <span className="c-atalho-seta">
                      <Icone nome="seta" tamanho={18} />
                    </span>
                  </button>
                ))}
              </div>
            </section>
          );
        })}

        {/* Pedido dela (23/11): a viagem sai do topo e fica no fim, junto de
            Meus documentos — é de vez em quando, não do dia a dia. */}
        {(acesso.viagem || areaLigada(acesso, "aviso_viagem")) && <CardDeViagem temGuia={acesso.viagem} />}

        {acesso.papel === "admin" && (
          <button type="button" className="c-link" style={{ marginTop: 20 }} onClick={() => navegar(rotas.admin)}>
            Abrir a área da nutricionista
          </button>
        )}
        <div className="c-rodape-links">
          <button type="button" className="c-link c-link-discreto" onClick={() => navegar(rotas.instalar)}>
            Colocar na tela inicial
          </button>
          <button type="button" className="c-link c-link-discreto" onClick={() => navegar(rotas.privacidade)}>
            Privacidade e meus dados
          </button>
          <button type="button" className="c-link c-link-discreto" onClick={() => definirReverTour(true)}>
            Ver o tour de novo
          </button>
        </div>
        <TourDoApp rever={reverTour} aoFechar={() => definirReverTour(false)} />
      </div>
    </>
  );
}

/**
 * Sair da conta, em dois toques.
 *
 * Era uma seta de "voltar" no canto, sem nome: quem tocava achando que
 * voltava uma tela saía da conta. Agora o botão diz o que faz, e o primeiro
 * toque só pergunta — o segundo, dentro de alguns segundos, é que sai.
 */
function BotaoSair({ aoSair }: { aoSair: () => void }) {
  const [confirmando, definirConfirmando] = useState(false);
  return (
    <button
      type="button"
      className={`c-sair${confirmando ? " c-sair--confirmando" : ""}`}
      onClick={() => {
        if (confirmando) {
          aoSair();
          return;
        }
        definirConfirmando(true);
        window.setTimeout(() => definirConfirmando(false), 4000);
      }}
    >
      {confirmando ? "Sair mesmo?" : "Sair"}
    </button>
  );
}

/**
 * O convite para colocar o app na tela do aparelho.
 *
 * Antes era um link discreto no rodapé, e teve paciente que nunca achou. Agora
 * fica no alto da primeira tela — mas só para quem ainda abre pelo navegador:
 * aberto pelo ícone, o cartão não existe. Quem toca em "Agora não" não o vê
 * de novo neste aparelho; o link do rodapé continua lá para quando quiser.
 *
 * No Android e no computador o botão instala na hora. No iPhone não existe
 * instalar por botão: ele leva ao passo a passo com as figuras.
 */
const CHAVE_INSTALAR = "central:instalar-dispensado:v1";

function CardDeInstalar() {
  const navegar = useNavigate();
  const { podeInstalarAgora, jaInstalado, instalar } = useInstalacao();
  const [dispensado, definirDispensado] = useState(() => {
    try {
      return window.localStorage.getItem(CHAVE_INSTALAR) === "1";
    } catch {
      return false;
    }
  });

  if (jaInstalado || dispensado) return null;

  function dispensar() {
    definirDispensado(true);
    try {
      window.localStorage.setItem(CHAVE_INSTALAR, "1");
    } catch {
      /* sem armazenamento, o cartão volta na próxima abertura */
    }
  }

  return (
    <section className="c-instalar-card" aria-label="Colocar o aplicativo na tela do aparelho">
      <span className="c-instalar-card-icone" aria-hidden="true">
        <Icone nome="inicio" tamanho={20} />
      </span>
      <div className="c-instalar-card-texto">
        <strong>Coloque o app na tela do seu celular</strong>
        <span>Abre com um toque, como qualquer aplicativo. Leva menos de um minuto.</span>
        <div className="c-instalar-card-acoes">
          {podeInstalarAgora ? (
            <button type="button" className="c-botao c-botao-pequeno" onClick={() => void instalar()}>
              Instalar agora
            </button>
          ) : (
            <button type="button" className="c-botao c-botao-pequeno" onClick={() => navegar(rotas.instalar)}>
              Ver o passo a passo
            </button>
          )}
          <button type="button" className="c-link" onClick={dispensar}>
            Agora não
          </button>
        </div>
      </div>
    </section>
  );
}

/**
 * CTA de viagem na Home. Quem tem o Rota Viagem liberado vai para o guia;
 * as demais avisam a nutricionista de uma viagem programada.
 */
function CardDeViagem({ temGuia }: { temGuia: boolean }) {
  return (
    <section className="c-secao">
      <Link to={rotas.viagem} className="c-card-viagem c-card-viagem--clicavel">
        <span className="c-card-viagem-emoji" aria-hidden="true">✈️</span>
        <div className="c-card-viagem-texto">
          <strong>{temGuia ? "Rota Viagem" : "Tem alguma viagem programada?"}</strong>
          <span>
            {temGuia
              ? "Seu guia personalizado para comer bem durante a viagem."
              : "Toque aqui para avisar sua nutricionista e receber orientações especiais para a viagem."}
          </span>
        </div>
        <Icone nome="seta" tamanho={18} />
      </Link>
    </section>
  );
}

/**
 * O desafio na Home.
 *
 * Só aparece quando há desafio no ar — e some sozinho quando o mês acaba,
 * porque `meu_desafio()` responde pela data. Mostra o essencial (pontos do mês
 * e posição) e leva para a tela cheia; não repete o checklist aqui para não
 * dominar a Home, que é o que ela pediu no §33.
 */
function CardDoDesafio() {
  const navegar = useNavigate();
  const { dados, carregando } = useDesafio();

  if (carregando || !dados?.temDesafio || !dados.desafio) return null;

  const pontos = dados.pontosNoMes ?? 0;

  return (
    <button type="button" className="c-card-desafio" onClick={() => navegar(rotas.desafio)}>
      <span className="c-card-desafio-numero">{pontos}</span>
      <span className="c-card-desafio-texto">
        <strong>{dados.desafio.nome}</strong>
        <span>
          {pontos === 1 ? "1 ponto neste mês" : `${pontos} pontos neste mês`}
          {dados.posicao != null ? ` · ${dados.posicao}º no ranking` : ""}
        </span>
      </span>
      <Icone nome="seta" tamanho={18} />
    </button>
  );
}
