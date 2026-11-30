import test from "node:test";
import assert from "node:assert/strict";
import { divergencias, gramasDoTexto, nomesCasam } from "./divergenciaDoCalculo.ts";

test("lê os gramas do texto, e só gramas", () => {
  assert.equal(gramasDoTexto("150g"), 150);
  assert.equal(gramasDoTexto("2 fatias - 50 g"), 50);
  assert.equal(gramasDoTexto("0,2 kg"), 200);
  assert.equal(gramasDoTexto("1 concha"), null);
  assert.equal(gramasDoTexto("200 ml"), null);
  assert.equal(gramasDoTexto("5 mg"), null);
  assert.equal(gramasDoTexto("2 gemas"), null);
});

test("casa o nome dela com o da tabela, sem chutar", () => {
  assert.equal(nomesCasam("Arroz cozido", "Arroz, tipo 1, cozido"), true);
  assert.equal(nomesCasam("Peito de frango grelhado", "Frango, peito, sem pele, grelhado"), true);
  assert.equal(nomesCasam("Ovos", "Ovo, de galinha, inteiro, cozido/10minutos"), true);
  assert.equal(nomesCasam("Batata doce cozida", "Batata, inglesa, cozida"), false);
});

const FICHA = [
  {
    nome: "Almoço",
    opcoes: [{ itens: [{ nome: "Arroz, tipo 1, cozido", gramas: 120 }, { nome: "Frango, peito, sem pele, grelhado", gramas: 120 }] }],
  },
];

test("avisa acima de 15%, e fica quieto no resto", () => {
  const protocolo = [
    {
      nome: "Almoço",
      opcoes: [
        {
          itens: [
            { alimento: "Arroz cozido", quantidade: "150g" }, // 25%: avisa
            { alimento: "Peito de frango grelhado", quantidade: "130g" }, // 8%: quieto
            { alimento: "Salada", quantidade: "à vontade" }, // sem gramas
            { alimento: "Feijão", quantidade: "80g" }, // não está na ficha
          ],
        },
      ],
    },
    { nome: "Jantar", opcoes: [{ itens: [{ alimento: "Arroz cozido", quantidade: "300g" }] }] }, // refeição fora da ficha
  ];
  const d = divergencias(protocolo, FICHA);
  assert.equal(d.length, 1);
  assert.deepEqual([d[0]!.alimento, d[0]!.noTexto, d[0]!.naFicha, Math.round(d[0]!.diferenca * 100)], ["Arroz cozido", 150, 120, 25]);
  // Exatamente 15% não avisa.
  assert.equal(divergencias([{ nome: "Almoço", opcoes: [{ itens: [{ alimento: "Arroz cozido", quantidade: "138g" }] }] }], FICHA).length, 0);
});

test("o 'escolha 1' e o alimento ambíguo ficam de fora", () => {
  const ambigua = [{ nome: "Almoço", opcoes: [{ itens: [{ nome: "Arroz branco cozido", gramas: 100 }, { nome: "Arroz integral cozido", gramas: 200 }] }] }];
  assert.equal(divergencias([{ nome: "Almoço", opcoes: [{ itens: [{ alimento: "Arroz cozido", quantidade: "150g" }] }] }], ambigua).length, 0);
  assert.equal(
    divergencias([{ nome: "Almoço", opcoes: [{ itens: [{ alimento: "Arroz cozido", quantidade: "150g", escolhaUm: true }] }] }], FICHA).length,
    0,
  );
});
