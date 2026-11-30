import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

// Os nomes da TACO como o app os lê (nutri/dados/taco.json). Corrigidos em
// 30/11/2026 (análise MARVIA × Amplinutri, R6): a Feijoada estava gravada
// como "L", e havia nota de rodapé grudada no nome e espaço duplo.
const arquivo = fileURLToPath(new URL("../../../../nutri/dados/taco.json", import.meta.url));
const taco = JSON.parse(readFileSync(arquivo, "utf8")) as { alimentos: { c: number; n: string; b: string }[] };

test("nenhum nome da TACO com menos de 4 letras, terminado em número ou com espaço duplo", () => {
  const ruins = taco.alimentos.filter(
    (a) => a.n.replace(/[^\p{L}]/gu, "").length < 4 || /\d\s*$/.test(a.n) || /\s{2}/.test(a.n),
  );
  assert.deepEqual(ruins.map((a) => `${a.c} ${a.n}`), []);
});

test("buscar 'feijoada' acha a TACO 540", () => {
  const achados = taco.alimentos.filter((a) => a.b.includes("feijoada"));
  assert.ok(achados.some((a) => a.c === 540 && a.n === "Feijoada"));
});
