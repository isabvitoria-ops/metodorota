import test from "node:test";
import assert from "node:assert/strict";
import { comGramas, itemDaTabela, macrosDoItem, quantidadeDosGramas, somarMacros, totalDoDia } from "./calculoDoProtocolo.ts";

// Valores por 100 g da TACO (Arroz, tipo 1, cozido e Frango, peito, sem pele, grelhado), como o app lê.
const TABELA: Record<string, { kcal: number | null; proteina: number | null; carboidrato: number | null; gordura: number | null }> = {
  "taco:3": { kcal: 128.258486, proteina: 2.520817, carboidrato: 28.05985, gordura: 0.227 },
  "taco:410": { kcal: 159.185007, proteina: 32.033333, carboidrato: 0, gordura: 2.483667 },
};
const porCem = (c: string) => TABELA[c] ?? null;

test("a conta é a do Cálculos: valor por 100 g × gramas ÷ 100", () => {
  const arroz = itemDaTabela("taco:3", "Arroz, tipo 1, cozido", 150);
  const m = macrosDoItem(arroz, porCem)!;
  assert.equal(Math.round(m.kcal!), 192);
  assert.equal(Math.round(m.carboidrato! * 10) / 10, 42.1);
});

test("o nome que ela vê começa igual ao da tabela, e a quantidade segue os gramas", () => {
  const item = itemDaTabela("taco:3", "Arroz, tipo 1, cozido");
  assert.equal(item.alimento, "Arroz, tipo 1, cozido");
  assert.equal(item.quantidade, "100g");
  const mudado = comGramas({ ...item, alimento: "Arroz cozido" }, 12.5);
  assert.equal(mudado.quantidade, "12,5g");
  assert.equal(mudado.alimento, "Arroz cozido");
  assert.equal(quantidadeDosGramas(150), "150g");
});

test("texto livre e alimento fora da tabela não entram na conta", () => {
  assert.equal(macrosDoItem({ alimento: "Vegetais", quantidade: "à vontade", substituicoes: [] }, porCem), null);
  assert.equal(macrosDoItem(itemDaTabela("meu:x", "Pão da padaria"), porCem), null);
  const s = somarMacros([null, { kcal: 10, proteina: null, carboidrato: 1, gordura: 0 }]);
  assert.deepEqual(s, { kcal: 10, proteina: null, carboidrato: 1, gordura: 0 });
});

test("o total do dia soma só a primeira opção de cada refeição", () => {
  const conteudo = {
    orientacoes: [],
    secoes: [],
    refeicoes: [
      { nome: "Almoço", opcoes: [{ rotulo: "", itens: [itemDaTabela("taco:3", "Arroz", 100)], notas: [] }] },
      {
        nome: "Jantar",
        opcoes: [
          { rotulo: "Padrão", itens: [itemDaTabela("taco:410", "Frango", 100)], notas: [] },
          { rotulo: "Outra", itens: [itemDaTabela("taco:410", "Frango", 300)], notas: [] },
        ],
      },
    ],
  };
  assert.equal(Math.round(totalDoDia(conteudo, porCem).kcal!), 287); // 128 + 159
});

test("etapa 2: medida caseira no plural, com os gramas e o desenho do utensílio", async () => {
  const { comMedida, textoDaMedida } = await import("./calculoDoProtocolo.ts");
  assert.equal(textoDaMedida(3, "colher de servir cheia"), "3 colheres de servir cheias");
  assert.equal(textoDaMedida(1, "concha média cheia"), "1 concha média cheia");
  assert.equal(textoDaMedida(1.5, "filé grande"), "1,5 filés grandes");
  const arroz = comMedida(itemDaTabela("taco:3", "Arroz, tipo 1, cozido"), 3, { nome: "colher de servir cheia", gramas: 45 });
  assert.equal(arroz.calculo!.gramas, 135);
  assert.equal(arroz.quantidade, "3 colheres de servir cheias (135 g)");
  assert.deepEqual(arroz.medida, { utensilio: "colher_servir", texto: "3 colheres de servir", nivel: "cheia" });
  const frango = comMedida(itemDaTabela("taco:410", "Frango, peito, sem pele, grelhado"), 1, { nome: "filé grande", gramas: 120 });
  assert.equal(frango.quantidade, "1 filé grande (120 g)");
  assert.deepEqual(frango.medida, { utensilio: "file", texto: "1 filé grande" });
  // De volta para gramas: some a medida e o desenho.
  const g = comMedida(arroz, 150, { nome: "g", gramas: 1 });
  assert.equal(g.calculo!.medida, undefined);
  assert.equal(g.medida, undefined);
  assert.equal(g.quantidade, "150g");
});

test("etapa 2: trocas calculadas pelo critério, e as escritas à mão continuam", async () => {
  const { substituicoesDoItem, trocasEscritasDe } = await import("./calculoDoProtocolo.ts");
  const valor = (codigo: string, chave: string) => {
    const t: Record<string, Record<string, number>> = { "taco:3": { energia_kcal: 128 }, "taco:88": { energia_kcal: 77 } };
    return t[codigo]?.[chave] ?? null;
  };
  const arroz = {
    ...itemDaTabela("taco:3", "Arroz", 150),
    substituicoes: ["Macarrão - 130g"],
  };
  // Item da etapa 1 com troca escrita: ela vira "escrita" e não se perde.
  assert.deepEqual(trocasEscritasDe(arroz), ["Macarrão - 130g"]);
  const comTroca = { ...arroz, calculo: { ...arroz.calculo!, trocas: [{ codigo: "taco:88", nomeTabela: "Batata, doce, cozida", nome: "Batata doce cozida" }], trocasEscritas: ["Macarrão - 130g"] } };
  // 150 g × 128 kcal/100 g = 192 kcal → 192 ÷ 0,77 = 249 g → arredonda de 5 em 5 → 250 g.
  assert.deepEqual(substituicoesDoItem(comTroca, valor), ["Batata doce cozida - 250g", "Macarrão - 130g"]);
});

test("troca com quantidade escrita pela nutri: vale a dela, e a conta continua à mão", async () => {
  const { substituicoesDoItem, gramasDaTroca, gramasDaTrocaPelaConta } = await import("./calculoDoProtocolo.ts");
  const valor = (codigo: string, chave: string) => {
    const t: Record<string, Record<string, number>> = { "taco:3": { energia_kcal: 128 }, "taco:88": { energia_kcal: 77 } };
    return t[codigo]?.[chave] ?? null;
  };
  const arroz = itemDaTabela("taco:3", "Arroz", 150);
  const troca = { codigo: "taco:88", nomeTabela: "Batata, doce, cozida", nome: "Batata doce cozida", gramas: 200 };
  const item = { ...arroz, calculo: { ...arroz.calculo!, trocas: [troca], trocasEscritas: [] } };
  assert.equal(gramasDaTroca(item, troca, valor), 200);
  assert.equal(gramasDaTrocaPelaConta(item, troca, valor), 250);
  assert.deepEqual(substituicoesDoItem(item, valor), ["Batata doce cozida - 200g"]);
  // Mudou os gramas do arroz: a dela não muda.
  const maisArroz = { ...item, calculo: { ...item.calculo, gramas: 300 } };
  assert.deepEqual(substituicoesDoItem(maisArroz, valor), ["Batata doce cozida - 200g"]);
});

test("etapa 3: meta do dia vem da avaliação mais recente que tem energia", async () => {
  const { metaDaAvaliacao } = await import("./calculoDoProtocolo.ts");
  const { AVALIACAO_VAZIA } = await import("../types/protocolo.ts");
  const antiga = { data: "2026-10-01", dados: { ...AVALIACAO_VAZIA, peso: 64, vet: 1800, ptnGKg: 1.5, lipGKg: 0.8 } };
  const nova = { data: "2026-11-28", dados: { ...AVALIACAO_VAZIA, peso: 62.5, vet: 1600, ptnGKg: 1.6, lipGKg: 0.85 } };
  const semEnergia = { data: "2026-11-29", dados: { ...AVALIACAO_VAZIA, peso: 62 } };
  const m = metaDaAvaliacao([antiga, semEnergia, nova])!;
  assert.equal(m.data, "2026-11-28");
  assert.equal(m.kcal, 1600);
  assert.equal(m.proteina, 100); // 1,6 × 62,5
  assert.equal(m.gordura, 53.1); // 0,85 × 62,5
  assert.equal(m.carboidrato, 180.5); // (1600 − 400 − 478) ÷ 4
  assert.equal(m.ptnGKg, 1.6);
  assert.equal(m.percentual.proteina, 25);
  assert.equal(metaDaAvaliacao([semEnergia]), null);
});

test("plano alimentar: perfil da avaliação e itens do dia no formato do Cálculos", async () => {
  const { perfilDaAvaliacao, itensDoPlano } = await import("./calculoDoProtocolo.ts");
  const { AVALIACAO_VAZIA } = await import("../types/protocolo.ts");
  const perfil = perfilDaAvaliacao([
    { data: "2026-10-01", dados: { ...AVALIACAO_VAZIA, sexo: "feminino", idade: 31, peso: 64 } },
    { data: "2026-11-28", dados: { ...AVALIACAO_VAZIA, peso: 62.5 } },
  ]);
  // O peso é o mais recente; sexo e idade vêm da avaliação que os tem.
  assert.deepEqual(perfil, { sexo: "feminino", idade: 31, peso: 62.5 });
  assert.deepEqual(perfilDaAvaliacao([]), { sexo: null, idade: null, peso: null });
  const conteudo = {
    orientacoes: [],
    secoes: [],
    refeicoes: [
      {
        nome: "Almoço",
        opcoes: [
          { rotulo: "", notas: [], itens: [itemDaTabela("taco:3", "Arroz", 135), { alimento: "Salada", quantidade: "à vontade", substituicoes: [] }] },
          { rotulo: "Versão 2", notas: [], itens: [itemDaTabela("taco:88", "Batata", 200)] },
        ],
      },
    ],
  };
  // Só a primeira opção, como o total do dia; texto livre fica de fora.
  assert.deepEqual(itensDoPlano(conteudo as never), [{ codigo: "taco:3", quantidade: 135, medida: { nome: "g", gramas: 1 } }]);
});

test("medida personalizada: 100 g de pão de 50 g viram 2 pães, com o plural que ela escreveu", async () => {
  const { comMedida, textoDaMedida } = await import("./calculoDoProtocolo.ts");
  assert.equal(textoDaMedida(2, "pão", "pães"), "2 pães");
  assert.equal(textoDaMedida(1, "pão", "pães"), "1 pão");
  assert.equal(textoDaMedida(2, "bisnaguinha"), "2 bisnaguinha"); // sem plural escrito, fica como ela escreveu
  const pao = itemDaTabela("taco:53", "Pão francês", 100);
  const novo = comMedida(pao, 2, { nome: "pão", gramas: 50, plural: "pães", personalizada: true });
  assert.equal(novo.quantidade, "2 pães (100 g)");
  assert.equal(novo.calculo!.gramas, 100);
  assert.deepEqual(novo.calculo!.medida, { nome: "pão", gramas: 50, plural: "pães", personalizada: true });
});

test("troca em medida caseira: a conta vira unidades de meia em meia, e a nutri pode escrever 2", async () => {
  const { substituicoesDoItem, quantidadeDaTroca, gramasDaTroca } = await import("./calculoDoProtocolo.ts");
  const valor = (codigo: string, chave: string) => {
    const t: Record<string, Record<string, number>> = { "taco:182": { energia_kcal: 98 }, "taco:207": { energia_kcal: 51 } };
    return t[codigo]?.[chave] ?? null;
  };
  const banana = itemDaTabela("taco:182", "Banana", 86);
  // 86 g × 98 kcal/100 g = 84,3 kcal → 84,3 ÷ 0,51 = 165 g de kiwi (de 5 em 5).
  const kiwi = { codigo: "taco:207", nomeTabela: "Kiwi, cru", nome: "Kiwi", medida: { nome: "unidade", gramas: 76 } };
  const item = { ...banana, calculo: { ...banana.calculo!, trocas: [kiwi], trocasEscritas: [] } };
  // 165 ÷ 76 = 2,17 → de meia em meia, 2 unidades = 152 g.
  assert.deepEqual(quantidadeDaTroca(item, kiwi, valor), { gramas: 152, quantidade: 2, medida: kiwi.medida });
  assert.deepEqual(substituicoesDoItem(item, valor), ["Kiwi - 2 unidades (152 g)"]);
  // Ela escreve 3: vale 3 unidades, e as calorias seguem os 228 g.
  const tres = { ...kiwi, quantidade: 3 };
  const item3 = { ...item, calculo: { ...item.calculo, trocas: [tres] } };
  assert.equal(gramasDaTroca(item3, tres, valor), 228);
  assert.deepEqual(substituicoesDoItem(item3, valor), ["Kiwi - 3 unidades (228 g)"]);
});

test("troca vira principal: batata passa a principal, arroz vira a primeira troca", async () => {
  const { trocaViraPrincipal, substituicoesDoItem } = await import("./calculoDoProtocolo.ts");
  const valor = (codigo: string, chave: string) => {
    const t: Record<string, Record<string, number>> = { "taco:3": { energia_kcal: 128 }, "taco:92": { energia_kcal: 52 }, "taco:88": { energia_kcal: 77 } };
    return t[codigo]?.[chave] ?? null;
  };
  const arroz = itemDaTabela("taco:3", "Arroz cozido", 150);
  const item = {
    ...arroz,
    calculo: {
      ...arroz.calculo!,
      trocas: [
        { codigo: "taco:92", nomeTabela: "Batata, inglesa, cozida", nome: "Batata inglesa" },
        { codigo: "taco:88", nomeTabela: "Batata, doce, cozida", nome: "Batata doce" },
      ],
      trocasEscritas: ["Macarrão - 130g"],
    },
  };
  // 150 g × 1,28 = 192 kcal → 192 ÷ 0,52 = 369 → 370 g de batata inglesa.
  const novo = trocaViraPrincipal(item, 0, valor)!;
  assert.equal(novo.alimento, "Batata inglesa");
  assert.equal(novo.calculo!.codigo, "taco:92");
  assert.equal(novo.calculo!.gramas, 370);
  assert.deepEqual(novo.calculo!.trocas!.map((t) => t.nome), ["Arroz cozido", "Batata doce"]);
  // O arroz volta a seguir a conta: 370 g × 0,52 = 192,4 kcal → 150 g.
  assert.deepEqual(substituicoesDoItem(novo, valor), ["Arroz cozido - 150g", "Batata doce - 250g", "Macarrão - 130g"]);
});
