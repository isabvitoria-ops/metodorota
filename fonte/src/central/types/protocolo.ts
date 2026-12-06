/**
 * O protocolo alimentar de uma paciente.
 *
 * O formato segue o que a nutricionista já escreve no Google Docs: refeições
 * com uma tabela de três colunas (alimento, quantidade, substituição), as
 * observações soltas entre elas, e os textos de rotina no fim. Nada aqui
 * inventa estrutura que ela não use — quem manda é o documento dela.
 *
 * O app NÃO calcula nada a partir disto. Não há caloria, nem macro, nem
 * porção: o cálculo é feito por ela, fora, como ela pediu. Estas telas
 * registram e mostram o que ela decidiu.
 */

export interface ItemProtocolo {
  /** "Pão de forma" */
  alimento: string;
  /** "3 fatias - 75g" — texto livre, do jeito que ela escreveu. */
  quantidade: string;
  /** "Tapioca - 70g", "Pão francês - 1,5 unidade", … */
  substituicoes: string[];
  /** Link do produto — fica clicavel para a paciente. */
  link?: string;
  /** Caminho no balde `protocolo-fotos`, ou URL externa. */
  imagem?: string;
  /**
   * A medida caseira com o desenho do utensílio. Só aparece para a paciente
   * quando o protocolo está "em medidas caseiras"; aí ela vê isto no lugar
   * da quantidade (que continua guardada para a nutricionista).
   */
  medida?: MedidaCaseira;
  /**
   * "Escolha 1" (pedido dela em 30/11/2026, da auditoria Amplinutri): as
   * substituições são as opções de um GRUPO, e a paciente escolhe uma. Ela
   * vê o nome do item com a etiqueta "escolha 1" e as opções lado a lado,
   * em vez de "pode trocar por". O "+ Usar um grupo…" do editor já liga.
   */
  escolhaUm?: boolean;
  /**
   * Alimento da tabela (juntar Cálculos e Protocolo, etapa 1, aprovada em
   * 30/11/2026): o código na tabela (TACO, TBCA, IBGE, USDA ou dela) e os
   * gramas. Com isto o editor mostra calorias e macros na hora, e
   * `quantidade` é escrita a partir dos gramas. `alimento` continua sendo o
   * nome que ELA vê ("Arroz cozido"); `nomeTabela` guarda o da tabela.
   * Item sem `calculo` é texto livre, como sempre foi.
   */
  calculo?: CalculoDoItem;
}

export interface CalculoDoItem {
  codigo: string;
  nomeTabela: string;
  /** Os gramas de verdade: com medida caseira, quantidade × gramas da medida. */
  gramas: number;
  /**
   * Medida caseira escolhida (etapa 2): "colher de servir cheia" de 45 g e
   * a quantidade (3). Sem isto, a quantidade é em gramas.
   */
  medida?: { nome: string; gramas: number; plural?: string; personalizada?: boolean };
  quantidade?: number;
  /** Trocas da tabela, com a quantidade equivalente calculada (etapa 2). */
  trocas?: TrocaDaTabela[];
  /** Pelo que as trocas se igualam: energia_kcal (padrão), proteina, carboidrato, lipideos. */
  igualarPor?: string;
  /** Trocas escritas à mão, sem cálculo ("qualquer fruta da estação"). */
  trocasEscritas?: string[];
}

export interface TrocaDaTabela {
  codigo: string;
  nomeTabela: string;
  /** O nome que ela vê ("Batata doce cozida"). */
  nome: string;
  /**
   * Gramas que a nutri escreveu à mão, no lugar da conta. Sem isto, a
   * quantidade sai do cálculo e acompanha os gramas do alimento.
   */
  gramas?: number;
  /**
   * Medida caseira da troca ("unidade" de 76 g). Sem `quantidade`, a conta
   * é convertida para a medida (de meia em meia); com `quantidade`, vale o
   * que a nutri escreveu ("2 unidades").
   */
  medida?: { nome: string; gramas: number; plural?: string; personalizada?: boolean };
  quantidade?: number;
}

/** Os utensílios que têm desenho (ver components/Utensilios.tsx). */
export type Utensilio =
  | "colher_cafe"
  | "colher_cha"
  | "colher_sobremesa"
  | "colher_sopa"
  | "colher_servir"
  | "escumadeira"
  | "concha"
  | "pegador"
  | "copo_americano"
  | "xicara"
  | "fatia"
  | "unidade"
  | "file"
  | "pedaco";

export interface MedidaCaseira {
  utensilio: Utensilio;
  /** "2 colheres de sopa" — escrito por ela. */
  texto: string;
  /** Só quando ela quiser dizer. Vazio = não diz. */
  nivel?: "rasa" | "cheia";
  /** O outro jeito de medir a mesma quantidade ("ou 10 colheres de sopa"). */
  ou?: { utensilio: Utensilio; texto: string };
}

/**
 * Uma opção da refeição.
 *
 * É o "JANTAR - HAMBÚRGUER" dela: mesma refeição, outro jeito de fazer. Com
 * uma opção só, a tela não mostra rótulo nenhum — a paciente nem percebe que
 * existe o conceito.
 */
export interface OpcaoProtocolo {
  rotulo: string;
  itens: ItemProtocolo[];
  /** O chá pós-refeição, a suplementação, o modo de preparo, os vegetais. */
  notas: string[];
  /**
   * Receitas da Cozinha que ELA escolheu para esta opção (ids). Só aparece o
   * que está aqui: o app não adivinha receita pela refeição.
   */
  receitas?: string[];
}

export interface RefeicaoProtocolo {
  nome: string;
  /** "08:00". Opcional — o protocolo dela não usa, o da inspiração usa. */
  horario?: string;
  opcoes: OpcaoProtocolo[];
}

/** "ACORDE CEDO (ANTES DAS 9H)" e o texto embaixo. */
export interface SecaoProtocolo {
  titulo: string;
  paragrafos: string[];
}

export interface ConteudoProtocolo {
  orientacoes: string[];
  refeicoes: RefeicaoProtocolo[];
  secoes: SecaoProtocolo[];
  /**
   * Plano em medidas caseiras: a paciente vê a medida com o desenho do
   * utensílio no lugar dos gramas. Ligado por paciente, no protocolo dela.
   */
  medidasCaseiras?: boolean;
}

export interface Protocolo {
  id: string;
  pacienteId: string;
  titulo: string;
  conteudo: ConteudoProtocolo;
  /** Recado curto em cima do protocolo, para ajuste de uma semana. */
  ajustes: string | null;
  situacao: "rascunho" | "publicado" | "arquivado";
  versao: number;
  atualizadoEm: string;
  publicadoEm: string | null;
}

export const CONTEUDO_VAZIO: ConteudoProtocolo = { orientacoes: [], refeicoes: [], secoes: [] };

/** Uma linha da lista de pacientes na tela dela. */
export interface ResumoProtocolo {
  pacienteId: string;
  nome: string;
  /** "publicado" ou "sem". */
  situacao: "publicado" | "sem";
  temRascunho: boolean;
  publicadoEm: string | null;
}

/** Uma versão anterior, guardada. */
export interface VersaoProtocolo {
  id: string;
  titulo: string;
  versao: number;
  publicadoEm: string | null;
  atualizadoEm: string;
}

/** Tudo que a tela de edição precisa, numa chamada só. */
export interface FichaProtocolo {
  rascunho: Protocolo | null;
  publicado: Protocolo | null;
  historico: VersaoProtocolo[];
}

/**
 * Um grupo de alimentos que ela monta uma vez e reusa.
 *
 * "Frutas" com as dezessete frutas e a porção de cada uma; "Carboidratos do
 * almoço" com as sete fontes. Sem caloria nem macro: nome e quantidade,
 * escritos por ela. Ao entrar num protocolo o grupo é COPIADO — mexer nele
 * depois não muda a dieta de quem já recebeu.
 */
export interface GrupoDoProtocolo {
  id: string;
  nome: string;
  itens: { alimento: string; quantidade: string }[];
}

/**
 * Uma avaliação física lançada pela nutricionista.
 *
 * Os números vêm prontos da ferramenta de cálculo dela — o app não
 * recalcula. Se recalculasse, um dia mostraria um valor diferente do que
 * ela entregou na consulta, e não haveria como dizer qual dos dois vale.
 */
export interface DadosAvaliacao {
  /** "4 Pregas: Protocolo de Faulkner" */
  metodo: string;
  sexo: "masculino" | "feminino" | null;
  peso: number | null;
  altura: number | null;
  idade: number | null;
  percentualGordura: number | null;
  massaGorda: number | null;
  massaMagra: number | null;
  imc: number | null;
  somaDobras: number | null;
  dobras: { nome: string; valor: string }[];
  circunferencias: { nome: string; valor: string }[];
  diametros: { nome: string; valor: string }[];
  pesoOsseo: number | null;
  pesoResidual: number | null;
  pesoMuscular: number | null;
  tmb: number | null;
  /** Fator de atividade — multiplicador da TMB. */
  fatorAtividade: number | null;
  /** GET = TMB × FA. */
  get: number | null;
  /** Positivo = superávit, negativo = déficit (kcal). */
  ajusteEnergetico: number | null;
  /** VET = GET + ajuste. */
  vet: number | null;
  /** PTN em g por kg de peso. */
  ptnGKg: number | null;
  /** LIP em g por kg de peso. */
  lipGKg: number | null;
  /** PTN em g/dia (calculado ou digitado). */
  ptnG: number | null;
  /** LIP em g/dia (calculado ou digitado). */
  lipG: number | null;
  /** CHO em g/dia (restante do VET ou digitado). */
  choG: number | null;
  observacao: string | null;
}

export interface AvaliacaoFisica {
  id: string;
  data: string;
  dados: DadosAvaliacao;
  publicada: boolean;
}

/** O que a tela da paciente recebe: a última, e o contexto dela. */
export interface MinhaAvaliacao {
  id: string;
  data: string;
  dados: DadosAvaliacao;
  /** Quantas avaliações publicadas ela já tem. */
  total: number;
  /** A data da primeira — o "ponto de partida". */
  inicio: string | null;
  /**
   * Todas as publicadas, da mais nova para a mais antiga.
   *
   * Vem junto com a última porque é dela que sai a evolução: uma coluna por
   * avaliação e a linha do peso no tempo. Buscando depois, seria uma ida ao
   * banco por consulta feita.
   */
  historico: { id: string; data: string; dados: DadosAvaliacao }[];
}

export const AVALIACAO_VAZIA: DadosAvaliacao = {
  metodo: "",
  sexo: null,
  peso: null,
  altura: null,
  idade: null,
  percentualGordura: null,
  massaGorda: null,
  massaMagra: null,
  imc: null,
  somaDobras: null,
  dobras: [],
  circunferencias: [],
  diametros: [],
  pesoOsseo: null,
  pesoResidual: null,
  pesoMuscular: null,
  tmb: null,
  fatorAtividade: null,
  get: null,
  ajusteEnergetico: null,
  vet: null,
  ptnGKg: null,
  lipGKg: null,
  ptnG: null,
  lipG: null,
  choG: null,
  observacao: null,
};
