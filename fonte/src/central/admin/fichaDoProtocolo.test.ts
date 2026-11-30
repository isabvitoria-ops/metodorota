import { test } from "node:test";
import assert from "node:assert/strict";
import { refeicoesDaFichaBruta } from "./fichaDoProtocolo.ts";

const valor = (codigo: string, chave: string) => {
  const t: Record<string, Record<string, number>> = { "taco:3": { energia_kcal: 128 }, "taco:88": { energia_kcal: 77 } };
  return t[codigo]?.[chave] ?? null;
};

test("trazer ficha: refeições, opções, gramas, medida caseira e substitutos como trocas", () => {
  const ficha = [
    {
      nome: "Almoço",
      horario: "12:30",
      opcoes: [
        {
          rotulo: "Principal",
          itens: [
            {
              codigo: "taco:3",
              nome: "Arroz, tipo 1, cozido",
              quantidade: 3,
              medida: { nome: "colher de servir cheia", gramas: 45 },
              substitutos: [{ codigo: "taco:88", nome: "Batata, doce, cozida" }],
            },
            { codigo: "taco:410", nome: "Frango, peito, sem pele, grelhado", gramas: 120 },
            null,
          ],
        },
      ],
    },
    { nome: "Lanche", itens: [{ codigo: "taco:3", nome: "Arroz", gramas: 50 }] },
  ];
  const [almoco, lanche] = refeicoesDaFichaBruta(ficha, valor);
  assert.equal(almoco!.nome, "Almoço");
  assert.equal(almoco!.horario, "12:30");
  assert.equal(almoco!.opcoes.length, 1);
  assert.equal(almoco!.opcoes[0]!.rotulo, "");
  const [arroz, frango] = almoco!.opcoes[0]!.itens;
  assert.equal(almoco!.opcoes[0]!.itens.length, 2); // o vazio fica de fora
  assert.equal(arroz!.alimento, "Arroz, tipo 1, cozido");
  assert.equal(arroz!.calculo!.gramas, 135);
  assert.equal(arroz!.quantidade, "3 colheres de servir cheias (135 g)");
  assert.equal(arroz!.medida?.utensilio, "colher_servir");
  // 135 g × 1,28 = 172,8 kcal → ÷ 0,77 = 224 g → 225 g
  assert.deepEqual(arroz!.substituicoes, ["Batata, doce, cozida - 225g"]);
  assert.equal(frango!.calculo!.gramas, 120);
  assert.equal(frango!.quantidade, "120g");
  assert.equal(lanche!.opcoes[0]!.itens[0]!.calculo!.gramas, 50);
});
