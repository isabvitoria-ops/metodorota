import test from "node:test";
import assert from "node:assert/strict";
import { tacoPrimeiro } from "./ordemDaBusca";

test("TACO vem antes das outras tabelas, sem mudar a ordem dentro de cada uma", () => {
  const lista = [
    { id: "ibge:1", fonte: "ibge" },
    { id: "taco:2", fonte: "taco" },
    { id: "meu:3", fonte: "meu" },
    { id: "taco:4", fonte: "taco" },
    { id: "usda:5", fonte: "usda" },
  ];
  assert.deepEqual(tacoPrimeiro(lista).map((a) => a.id), ["taco:2", "taco:4", "ibge:1", "meu:3", "usda:5"]);
});

test("sem TACO na lista, nada muda", () => {
  const lista = [{ fonte: "ibge" }, { fonte: "usda" }];
  assert.deepEqual(tacoPrimeiro(lista), lista);
});
