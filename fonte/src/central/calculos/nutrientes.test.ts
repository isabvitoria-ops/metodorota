import test from "node:test";
import assert from "node:assert/strict";
import { faixaDeIdade, referenciaDe, situacao } from "./nutrientes.ts";

test("faixas de idade das DRIs (adultos)", () => {
  assert.equal(faixaDeIdade(18), null);
  assert.equal(faixaDeIdade(25), 0);
  assert.equal(faixaDeIdade(45), 1);
  assert.equal(faixaDeIdade(60), 2);
  assert.equal(faixaDeIdade(75), 3);
});

test("R11 da planilha: mulher de 25 anos — potássio 2.600 mg, ferro 18 mg", () => {
  assert.equal(referenciaDe("potassio", "feminino", 25)!.recomendado, 2600);
  assert.equal(referenciaDe("ferro", "feminino", 25)!.recomendado, 18);
  assert.equal(referenciaDe("ferro", "feminino", 55)!.recomendado, 8);
  assert.equal(referenciaDe("calcio", "masculino", 60)!.limite, 2000);
});

test("sem sexo ou abaixo de 19 anos não há referência", () => {
  assert.equal(referenciaDe("ferro", null, 30), null);
  assert.equal(referenciaDe("ferro", "feminino", 16), null);
});

test("situação: abaixo de 70%, 70–99%, atingido e acima do limite", () => {
  const sodio = referenciaDe("sodio", "feminino", 30);
  assert.equal(situacao(900, sodio), "abaixo");
  assert.equal(situacao(1200, sodio), "perto");
  assert.equal(situacao(1600, sodio), "atingido");
  assert.equal(situacao(2600, sodio), "acima-do-limite");
  // Limite que só vale para suplemento não acusa comida.
  assert.equal(situacao(500, referenciaDe("magnesio", "feminino", 30)), "atingido");
});
