import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { energiaPadronizada } from "./motor/energia.mjs";

// R5 (30/11/2026, com a planilha oficial da TACO 4ª edição que ela mandou):
// "NA" (não aplicável) conta 0; "*" ou vazio continua sem dado; "Tr" é traço.
const arquivo = fileURLToPath(new URL("../../../../nutri/dados/taco.json", import.meta.url));
const taco = JSON.parse(readFileSync(arquivo, "utf8")) as {
  nutrientes: string[];
  alimentos: { c: number; n: string; v: [number, number][]; t?: number[] }[];
};
const valor = (codigo: number, chave: string): number | null => {
  const a = taco.alimentos.find((x) => x.c === codigo)!;
  const p = taco.nutrientes.indexOf(chave);
  return a.v.find(([i]) => i === p)?.[1] ?? null;
};

test("NA vira 0: azeite sem carboidrato, sem proteína e sem fibra; colesterol do arroz", () => {
  assert.equal(valor(260, "carboidrato"), 0);
  assert.equal(valor(260, "proteina"), 0);
  assert.equal(valor(260, "fibra_alimentar"), 0);
  assert.equal(valor(3, "colesterol"), 0);
});

test("'*' continua sem dado (vitamina C do alho cru)", () => {
  assert.equal(valor(82, "vitamina_c"), null);
});

test("T11: frango + azeite fecham a energia sem faltar dado", () => {
  const azeite = energiaPadronizada({
    proteina: valor(260, "proteina"),
    lipideos: valor(260, "lipideos"),
    carboidrato: valor(260, "carboidrato"),
    fibra: valor(260, "fibra_alimentar"),
  }) as { kcal: number; estimada: boolean };
  assert.equal(azeite.kcal, 900);
  assert.equal(azeite.estimada, false);
});
