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
