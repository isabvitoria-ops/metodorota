import test from "node:test";
import assert from "node:assert/strict";
import { paraCem } from "./alimentoDoRotulo.ts";

test("rótulo de 170 g vira 100 g, com duas casas", () => {
  assert.equal(paraCem(120, 170), 70.59);
  assert.equal(paraCem(10.2, 170), 6);
  assert.equal(paraCem(5, 170), 2.94);
});

test("já em 100 g, fica igual; em branco continua em branco; zero é zero", () => {
  assert.equal(paraCem(23.4, 100), 23.4);
  assert.equal(paraCem(null, 30), null);
  assert.equal(paraCem(0, 30), 0);
});

test("porção de 30 g (scoop): volta ao valor do rótulo na mesma porção", () => {
  const cem = paraCem(24, 30)!;
  assert.equal(cem, 80);
  assert.equal((cem * 30) / 100, 24);
});
