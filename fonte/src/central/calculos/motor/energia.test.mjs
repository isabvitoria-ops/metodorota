import test from "node:test";
import assert from "node:assert/strict";
import { distribuicaoPadronizada, energiaPadronizada } from "./energia.mjs";

// Testes de aceitação da planilha "Analise_MARVIA_x_Amplinutri.xlsx" (aba
// "Testes de aceitação"): valores por 100 g da TACO do app, sem arredondar,
// e a energia esperada nos gramas do item. Tolerância ±0,1 kcal.
const CASOS = [
  ["T1 Pão de forma integral (52)", 50, { proteina: 9.4252, lipideos: 3.6533, carboidrato: 49.9415, fibra: 6.8833 }, 128.28995],
  ["T2 Frango, peito, grelhado (410)", 180, { proteina: 32.0333, lipideos: 2.4837, carboidrato: 0, fibra: 0 }, 270.8757],
  ["T3 Feijão carioca cozido (561)", 140, { proteina: 4.775, lipideos: 0.5423, carboidrato: 13.591, fibra: 8.5103 }, 85.85374],
  ["T4 Azeite extra virgem (260)", 8, { proteina: null, lipideos: 100, carboidrato: null, fibra: null }, 72],
  ["T5 Maçã Fuji (222), LIP traço = 0", 230, { proteina: 0.2867, lipideos: null, carboidrato: 15.1533, fibra: 1.3467 }, 135.85318],
  ["T6 Pequi (241), fibra > CHO", 100, { proteina: 2.3354, lipideos: 17.971, carboidrato: 12.9729, fibra: 19.041 }, 209.1626],
  ["T7 Brócolis cozido (100)", 50, { proteina: 2.1333, lipideos: 0.459, carboidrato: 4.3667, fibra: 3.4167 }, 11.6488],
  ["T8 Ovo cozido (488)", 50, { proteina: 13.2938, lipideos: 9.4763, carboidrato: 0.6149, fibra: 0 }, 70.46075],
];

for (const [nome, gramas, por100, esperado] of CASOS) {
  test(`energia padronizada: ${nome}`, () => {
    const { kcal } = energiaPadronizada(por100);
    assert.ok(Math.abs((kcal * gramas) / 100 - esperado) <= 0.1, `${(kcal * gramas) / 100} ≠ ${esperado}`);
  });
}

test("pequi: o carboidrato disponível trava em zero", () => {
  assert.equal(energiaPadronizada(CASOS[5][2]).carboidratoDisponivel, 0);
});

test("sem fibra na tabela: disponível = total e a energia é marcada como estimada", () => {
  const r = energiaPadronizada({ proteina: 2, lipideos: 1, carboidrato: 20, fibra: null });
  assert.equal(r.carboidratoDisponivel, 20);
  assert.equal(r.estimada, true);
});

test("TBCA e alimentos dela: o carboidrato já é o disponível, não desconta a fibra de novo", () => {
  const r = energiaPadronizada({ proteina: 2, lipideos: 1, carboidrato: 20, fibra: 3, choJaDisponivel: true });
  assert.equal(r.carboidratoDisponivel, 20);
  assert.equal(r.kcal, 4 * 2 + 9 * 1 + 4 * 20 + 2 * 3);
});

test("sem nenhum macro na tabela (leite integral da TACO): sem dado, não zero", () => {
  assert.equal(energiaPadronizada({ proteina: null, lipideos: null, carboidrato: null, fibra: null }).kcal, null);
});

test("T10: a distribuição soma 100% e a base é o mesmo total", () => {
  const d = distribuicaoPadronizada({ proteina: 46, lipideos: 8.8, carboidratoDisponivel: 40, fibra: 12, alcool: 0 });
  const soma = d.proteina + d.lipideo + d.carboidrato + d.fibra + d.alcool;
  assert.ok(Math.abs(soma - 100) < 1e-9);
  assert.equal(d.kcal, 4 * 46 + 9 * 8.8 + 4 * 40 + 2 * 12);
});
