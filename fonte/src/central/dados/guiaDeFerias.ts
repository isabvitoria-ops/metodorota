/**
 * Guia de Férias (18/12/2026) — PROTÓTIPO para a Isabela aprovar.
 *
 * DE ONDE VEM CADA NÚMERO (campo `origem` de cada item):
 *   "guia"      — Guia de Verão da nutricionista Amanda Patrício de Almeida
 *                 (CRN 10 7090), que a Isabela recebeu de presente. Produtos
 *                 de marca: valor do rótulo como o guia trouxe, sem conferir
 *                 de novo. Comida sem embalagem: estimativa do guia.
 *   "comer-fora"— o Comer fora do app (conteudos, tabela publicada), o mesmo
 *                 número que a paciente já vê lá.
 *   "conta"     — somado aqui a partir dos números acima (ex.: o combinado de
 *                 sorvete = bola de fruta + bola cremosa + casquinha).
 *
 * A pedido dela saíram: castanha de caju, queijo coalho desidratado, Água da
 * Pedra e a combinação "o beliscar sem fritura" (era soma do queijo e da
 * castanha). Ideias dela que entraram: milho só com sal, o combinado de
 * sorvete (1 bola de fruta e 1 mais docinha) e a fatia de panetone ou
 * chocottone no lugar do pão.
 *
 * Nada em gramas na tela: férias ninguém pesa nada. A porção é a de casa
 * ("1 tapioca", "1 cachorro-quente").
 *
 * Usado pela aba Férias e pelo PDF para quem não tem o app.
 */
import type { DesenhoQualquer } from "@/central/components/IlustracaoFerias";

export type Origem = "guia" | "comer-fora" | "conta";

/** Foto do produto (arquivo em ferias-imgs/) ou desenho da marca. */
export type ImagemDeFerias = { foto: string } | { desenho: DesenhoQualquer };

export type TomDaEtiqueta = "leve" | "troca";

export type ItemDeFerias = {
  nome: string;
  porcao?: string;
  /** Como aparece: "51", "cerca de 120", "70 a 85". */
  kcal: string;
  etiqueta?: string;
  tom?: TomDaEtiqueta;
  /** A dica curta, que abre ao tocar no cartão. */
  dica?: string;
  imagem?: ImagemDeFerias;
  origem: Origem;
};

export type DiaDeFerias = {
  nome: string;
  tipo: string;
  imagem: ImagemDeFerias;
  refeicoes: { quando: string; oQue: string; kcal: number; origem: Origem }[];
};

export type BlocoDeFerias =
  | { tipo: "cartoes"; titulo: string; nota?: string; itens: ItemDeFerias[] }
  | { tipo: "destaque"; titulo: string; texto: string; imagem: ImagemDeFerias; kcal?: string; origem?: Origem }
  | { tipo: "dicas"; dicas: { destaque: string; texto: string }[] }
  | { tipo: "dias"; dias: DiaDeFerias[] };

export type SecaoDeFerias = {
  id: string;
  titulo: string;
  atalho: string;
  imagem: ImagemDeFerias;
  intro: string;
  blocos: BlocoDeFerias[];
};

export const CREDITO_DO_GUIA =
  "Parte deste conteúdo foi adaptada do Guia de Verão da nutricionista Amanda Patrício de Almeida (CRN 10 7090).";

export const INTRO_DO_GUIA = "Férias cabem no plano. Um doce por dia, escolhido com vontade.";

const foto = (f: string): ImagemDeFerias => ({ foto: f });
const desenho = (d: DesenhoQualquer): ImagemDeFerias => ({ desenho: d });

const item = (
  nome: string,
  porcao: string,
  kcal: string,
  imagem: ImagemDeFerias,
  etiqueta: string,
  tom: TomDaEtiqueta,
  dica: string,
  origem: Origem = "guia",
): ItemDeFerias => ({ nome, porcao, kcal, imagem, etiqueta, tom, dica, origem });

export const GUIA_DE_FERIAS: SecaoDeFerias[] = [
  {
    id: "picole",
    titulo: "Picolé",
    atalho: "Picolé",
    imagem: desenho("picole"),
    intro: "O de fruta é o doce do dia. O cremoso entra no lugar do doce, nunca somado.",
    blocos: [
      {
        tipo: "cartoes",
        titulo: "De fruta",
        itens: [
          item("Fruttare limão", "1 picolé", "51", foto("fruttare-limao"), "Doce do dia", "leve", "O mais leve do freezer."),
          item("Frutilly morango", "1 picolé", "49", foto("frutilly-morango"), "Doce do dia", "leve", "Pequeno, ótimo pra dividir o momento com as crianças."),
          item("Fruttare uva", "1 picolé", "60", foto("fruttare-uva"), "Doce do dia", "leve", "Roxinho e bem gelado."),
          item("Fruttare morango", "1 picolé", "72", foto("fruttare-morango"), "Doce do dia", "leve", "Maior, e ainda leve."),
        ],
      },
      {
        tipo: "cartoes",
        titulo: "Cremoso",
        itens: [
          item("Chicabon zero", "1 picolé", "74", foto("chicabon-zero"), "Doce do dia", "leve", "O chocolate que cabe todo dia. Tem lactose."),
          item("Fruttare coco", "1 picolé", "90", foto("fruttare-coco"), "Doce do dia", "leve", "Cremosinho, sem pesar."),
          item("Chicabon", "1 picolé", "105", foto("chicabon"), "No lugar do doce", "troca", "O de sempre. Tem lactose."),
          item("Cornetto M&M's", "1 cone", "217", foto("cornetto"), "No lugar do doce", "troca", "O do dia especial, 1 ou 2 na semana. Tem lactose."),
        ],
      },
      {
        tipo: "dicas",
        dicas: [
          { destaque: "Come sentada, devagar.", texto: "Picolé engolido no caminho não conta pra cabeça, e a vontade volta." },
        ],
      },
    ],
  },
  {
    id: "sorvete",
    titulo: "Sorvete e açaí",
    atalho: "Sorvete e açaí",
    imagem: desenho("casquinha"),
    intro: "O que muda é o tamanho e o que vai por cima.",
    blocos: [
      {
        tipo: "destaque",
        titulo: "Vamos fazer um combinado?",
        texto: "1 bola de fruta + 1 bola do sabor da sua preferência (“pistache, biscoito, chocolate Dubai...”), na casquinha simples.",
        imagem: desenho("casquinha"),
        // Fruta 70 a 85 + bola cremosa 120 (creme) a 150 (gelato/pistache) + casquinha 40.
        kcal: "230 a 275",
        origem: "conta",
      },
      {
        tipo: "cartoes",
        titulo: "Na sorveteria",
        nota: "Estimado: cada casa tem a sua bola.",
        itens: [
          item("Sorbet de fruta", "1 bola", "70 a 85", desenho("casquinha"), "Doce do dia", "leve", "A bola mais leve do balcão."),
          item("Creme ou chocolate", "1 bola", "cerca de 120", desenho("casquinha"), "Doce do dia", "leve", "A bola docinha do combinado."),
          item("Gelato, pistache ou doce de leite", "1 bola", "cerca de 150", desenho("casquinha"), "No lugar do doce", "troca", "A mais cremosa: vale sozinha."),
          item("Casquinha simples", "1 casquinha", "cerca de 40", desenho("casquinha"), "Pede essa", "leve", "O cascão de biscoito tem o dobro."),
          item("Calda ou cobertura", "1 colher", "cerca de 60", desenho("doce"), "Uma, por cima", "troca", "Calda e cascão somam quase uma bola a mais."),
        ],
      },
      {
        tipo: "cartoes",
        titulo: "Açaí",
        nota: "Os mesmos do Comer fora.",
        itens: [
          item("300 ml com banana e granola", "1 copo", "300", desenho("acai"), "Melhor escolha", "leve", "Adoçado com xarope.", "comer-fora"),
          item("500 ml com banana e granola", "1 copo", "450", desenho("acai"), "Boa opção", "troca", "Leite condensado moderado.", "comer-fora"),
          item("700 ml turbinado", "1 copo", "850", desenho("acai"), "Mais ocasional", "troca", "Leite condensado, Nutella, leite em pó e granola.", "comer-fora"),
        ],
      },
      {
        tipo: "cartoes",
        titulo: "Pra ter no congelador",
        itens: [
          item("Sorbet de açaí Oakberry", "1 bola", "82", foto("oakberry"), "Doce do dia", "leve", "O açaí de pote, na medida da bola."),
          item("Franui", "3 unidades", "86", foto("franui"), "Doce do dia", "leve", "Framboesa com chocolate, gelada."),
        ],
      },
    ],
  },
  {
    id: "areia",
    titulo: "Na areia",
    atalho: "Na areia",
    imagem: desenho("sol"),
    intro: "O que passa na sua frente e o que vai no copo.",
    blocos: [
      {
        tipo: "destaque",
        titulo: "Milho, só com sal",
        texto: "O milho do carrinho é ótimo. Pede só com sal: a manteiga a mais é o que pesa.",
        imagem: desenho("milho"),
        kcal: "124",
        origem: "guia",
      },
      {
        tipo: "cartoes",
        titulo: "Da barraca",
        nota: "Estimado.",
        itens: [
          item("Milho na espiga", "1 espiga, só com sal", "124", desenho("milho"), "Lanche", "leve", "Com uma proteína do lado, segura a tarde."),
          item("Água de coco", "1 coco", "66", desenho("coco"), "Livre", "leve", "Gelada, e direto do coco."),
          item("Espeto de queijo coalho", "1 espeto", "140", foto("coalho-tirolez"), "Proteína do lanche", "troca", "Sem o mel por cima. Tem lactose."),
          item("Camarão no bafo", "1 porção dividida", "152", desenho("camarao"), "Divide a porção", "troca", "Pra mesa toda, cada um pega um pouco."),
          item("Isca de peixe frita", "1 porção dividida", "206", desenho("peixe"), "Divide a porção", "troca", "Frita: divide e pede salada junto."),
          item("Pastel frito", "1 pastel médio", "310", desenho("pastel"), "No lugar do lanche", "troca", "Um, sentada, sem pressa."),
          item("Salada de frutas", "1 pote", "150", foto("salada-frutas"), "Fruta do lanche", "troca", "Pronta, só abrir na areia."),
        ],
      },
      {
        tipo: "cartoes",
        titulo: "No copo",
        itens: [
          item("Chopp", "1 copo de 300 ml", "120", desenho("chopp"), "1 ou 2", "troca", "O pequeno. Água entre um e outro.", "comer-fora"),
          item("Caipirinha, vodka soda ou Moscow Mule", "1 drink", "180", desenho("bar"), "1, com água do lado", "troca", "Os drinks mais leves do bar.", "comer-fora"),
          item("Piña colada ou caipirinha de frutas", "1 drink", "400", desenho("bar"), "Mais ocasional", "troca", "Doce e cremoso: vale por uma sobremesa.", "comer-fora"),
          item("Corona Cero", "1 long neck", "55", foto("corona-cero"), "Sem álcool", "leve", "O brinde sem álcool."),
          item("Michelob Ultra", "1 long neck", "85", foto("michelob"), "1 ou 2", "troca", "A cerveja mais leve da lista."),
          item("Heineken", "1 long neck", "135", foto("heineken"), "1 ou 2", "troca", "Uma água entre uma e outra."),
        ],
      },
    ],
  },
  {
    id: "termica",
    titulo: "A bolsa térmica",
    atalho: "Bolsa térmica",
    imagem: desenho("bolsa"),
    intro: "O lanche da areia é 1 proteína, 1 carbo ou fruta, e água.",
    blocos: [
      {
        tipo: "cartoes",
        titulo: "Três jeitos de montar",
        itens: [
          { nome: "O mais prático", porcao: "1 YoPRO bebida e 1 pote de salada de frutas", kcal: "318", imagem: foto("yopro"), etiqueta: "Abre e come", tom: "leve", origem: "guia" },
          { nome: "O sanduíche fresco", porcao: "1 pão sírio, meia lata de atum com 1 colher de cottage e 1 fruta", kcal: "264", imagem: foto("pita-bread"), etiqueta: "Monta em 2 minutos", tom: "leve", origem: "guia" },
          { nome: "O wrap da areia", porcao: "1 Rap10 com frango desfiado, 1 colher de homus, folhas, tomate e 1 manga pequena", kcal: "297", imagem: foto("rap10"), etiqueta: "Monta na noite anterior", tom: "leve", origem: "guia" },
        ],
      },
      {
        tipo: "cartoes",
        titulo: "O que comprar pronto",
        itens: [
          item("Água de coco Natural Brasil", "1 caixinha", "63", foto("agua-coco-caixa"), "Livre", "leve", "Vai gelada na térmica."),
          item("Jungle abacaxi e hortelã", "1 garrafa", "24", foto("jungle"), "Livre", "leve", "Sol forte e muito suor."),
          item("YoPRO bebida 23 g", "1 garrafinha", "168", foto("yopro"), "Proteína do lanche", "troca", "Zero lactose. Soma 1 fruta e tá feito."),
          item("Piracanjuba Whey cacau", "1 caixinha", "175", foto("piracanjuba-whey"), "Proteína do lanche", "troca", "Zero lactose, sabor cacau."),
          item("Pão sírio integral Pita Bread", "1 unidade", "124", foto("pita-bread"), "Carbo do lanche", "troca", "Abre e recheia, vai fácil na bolsa."),
          item("Rap10 Integral", "1 disco", "121", foto("rap10"), "Carbo do lanche", "troca", "O wrap da areia."),
          item("Atum Gomes da Costa light", "Meia lata", "67", foto("atum"), "Recheio", "troca", "Abre e tá pronto."),
          item("Frango desfiado Nat", "1 pacote pequeno", "128", foto("frango-nat"), "Recheio", "troca", "Sem cozinhar na casa de praia."),
        ],
      },
    ],
  },
  {
    id: "panetone",
    titulo: "Panetone e bombom",
    atalho: "Panetone e bombom",
    imagem: foto("mini-panettone"),
    intro: "Dezembro tem doce em todo canto. Dá pra ter todo dia, no lugar certo.",
    blocos: [
      {
        tipo: "destaque",
        titulo: "1 fatia no lugar do pão",
        texto: "Uma fatia de panetone ou chocottone entra no lugar do pão do café, não junto dele. Com café com leite ou um ovo do lado, a manhã fica completa.",
        imagem: foto("panettone-casa-suica"),
      },
      {
        tipo: "cartoes",
        titulo: "No café ou no lanche",
        itens: [
          item("Panettone Casa Suíça", "1 fatia", "301", foto("panettone-casa-suica"), "No lugar do pão", "troca", "Com café com leite, é o café da manhã."),
          item("Mini panettone Bauducco", "1 mini", "292", foto("mini-panettone"), "No lugar do lanche", "troca", "Já vem porcionado, sem faca na mão."),
          item("Mini chocottone Bauducco", "1 mini", "332", foto("mini-chocottone"), "No lugar do café", "troca", "O chocottone inteiro, sem dividir com ninguém."),
          item("Danette chocolate branco", "1 potinho", "121", foto("danette"), "Depois do almoço", "leve", "A sobremesa de colher, gelada."),
        ],
      },
      {
        tipo: "cartoes",
        titulo: "O bombom depois do almoço",
        itens: [
          item("Ouro Branco", "1 unidade", "104", foto("ouro-branco"), "Depois do almoço", "leve", "O bombom da caixa de Natal."),
          item("Ferrero Rocher", "1 unidade", "75", foto("ferrero"), "Depois do almoço", "leve", "O mais leve da caixa dourada."),
          item("Baton ao leite", "1 unidade", "89", foto("baton"), "Depois do almoço", "leve", "O da infância, cabe todo dia."),
          item("Kinder Tronky", "1 unidade", "94", foto("kinder-tronky"), "Depois do almoço", "leve", "Crocante, vai bem com café."),
        ],
      },
      {
        tipo: "dicas",
        dicas: [
          { destaque: "O doce vem colado no almoço.", texto: "Sozinho no meio da tarde, ele puxa outro." },
          { destaque: "A caixa de bombom fica no armário.", texto: "Pega 1 ou 2, fecha e guarda." },
        ],
      },
    ],
  },
  {
    id: "saidas",
    titulo: "Saídas da viagem",
    atalho: "Saídas",
    imagem: desenho("pizza"),
    intro: "Pizza, hambúrguer e sorvete na rua: os mesmos do Comer fora.",
    blocos: [
      {
        tipo: "cartoes",
        titulo: "Melhor escolha de cada uma",
        itens: [
          item("Pizza", "2 fatias de massa fina, muçarela, sem borda recheada, com refri zero", "380", desenho("pizza"), "Melhor escolha", "leve", "Estimado: pizzaria não publica tabela.", "comer-fora"),
          item("Hambúrguer artesanal", "1 smash simples, batata rústica pequena e refri zero", "700", desenho("hamburguer"), "Melhor escolha", "leve", "Pão brioche, sem molho extra.", "comer-fora"),
          item("McDonald's", "1 cheeseburger, batata pequena e Coca-Cola Zero", "462", desenho("hamburguer"), "Melhor escolha", "leve", "Do cardápio publicado.", "comer-fora"),
          item("Gelato", "1 copo médio com 2 sabores", "250", desenho("casquinha"), "Melhor escolha", "leve", "Meia refeição livre doce.", "comer-fora"),
        ],
      },
    ],
  },
  {
    id: "dias",
    titulo: "4 dias de férias",
    atalho: "4 dias",
    imagem: desenho("cafe"),
    intro: "Só comida de praia e de fim de ano. Arraste para ver os 4 dias.",
    blocos: [
      {
        tipo: "dias",
        dias: [
          {
            nome: "Panetone, milho e pizza",
            tipo: "Dia de praia",
            imagem: desenho("pizza"),
            refeicoes: [
              { quando: "Café", oQue: "1 fatia de panetone no lugar do pão e 1 xícara de café com leite", kcal: 362, origem: "guia" },
              { quando: "Almoço", oQue: "1 prato feito de peixe, arroz, feijão e salada", kcal: 401, origem: "guia" },
              { quando: "Na areia", oQue: "1 milho na espiga, só com sal, e 1 água de coco", kcal: 190, origem: "conta" },
              { quando: "Fim de tarde", oQue: "1 picolé de fruta", kcal: 60, origem: "guia" },
              { quando: "Jantar", oQue: "2 fatias de pizza de muçarela, massa fina, com refri zero", kcal: 380, origem: "comer-fora" },
            ],
          },
          {
            nome: "O que sobrou da ceia",
            tipo: "O dia depois do Natal",
            imagem: desenho("prato"),
            refeicoes: [
              { quando: "Café", oQue: "1 pão francês com manteiga, 1 ovo e 1 xícara de café com leite", kcal: 320, origem: "guia" },
              { quando: "Almoço", oQue: "1 prato de ceia: chester, arroz à grega, farofa e salpicão", kcal: 534, origem: "guia" },
              { quando: "Doce", oQue: "1 Ouro Branco", kcal: 104, origem: "guia" },
              { quando: "Na areia", oQue: "1 milho na espiga e 1 long neck", kcal: 259, origem: "guia" },
              { quando: "Café da tarde", oQue: "1 rabanada", kcal: 212, origem: "guia" },
              { quando: "Jantar", oQue: "1 sanduíche de chester com queijo", kcal: 297, origem: "guia" },
            ],
          },
          {
            nome: "Tapioca, caipirinha e açaí",
            tipo: "Dia de barraca",
            imagem: desenho("acai"),
            refeicoes: [
              { quando: "Café", oQue: "1 tapioca com queijo coalho", kcal: 350, origem: "guia" },
              { quando: "Almoço", oQue: "Camarão alho e óleo dividido na mesa, arroz e salada", kcal: 319, origem: "guia" },
              { quando: "Na mesa", oQue: "1 caipirinha", kcal: 180, origem: "comer-fora" },
              { quando: "Na areia", oQue: "1 açaí de 300 ml com banana e granola", kcal: 300, origem: "comer-fora" },
              { quando: "Jantar", oQue: "1 cachorro-quente", kcal: 305, origem: "guia" },
            ],
          },
          {
            nome: "Chocottone, sorvete e hambúrguer",
            tipo: "Dia de passeio",
            imagem: desenho("hamburguer"),
            refeicoes: [
              { quando: "Café", oQue: "1 mini chocottone e 1 café", kcal: 332, origem: "guia" },
              { quando: "Almoço", oQue: "Buffet com 1 pedaço de lasanha e salada", kcal: 574, origem: "guia" },
              { quando: "Na areia", oQue: "1 espeto de queijo coalho e 1 Corona Cero", kcal: 195, origem: "guia" },
              { quando: "Fim de tarde", oQue: "1 bola de sorvete na casquinha", kcal: 160, origem: "guia" },
              { quando: "Jantar", oQue: "1 smash simples com refri zero, sem a batata", kcal: 450, origem: "comer-fora" },
            ],
          },
        ],
      },
    ],
  },
];

/** Soma do dia, refeita aqui: nenhum total digitado à mão. */
export function totalDoDia(dia: DiaDeFerias): number {
  return dia.refeicoes.reduce((s, r) => s + r.kcal, 0);
}

export function mediaDosDias(dias: DiaDeFerias[]): number {
  if (dias.length === 0) return 0;
  return Math.round(dias.reduce((s, d) => s + totalDoDia(d), 0) / dias.length);
}

/** "1.728": o milhar com ponto. */
export function kcalBonito(n: number): string {
  return n.toLocaleString("pt-BR");
}
