/**
 * Criar um alimento sem sair do Plano alimentar (08/12/2026).
 *
 * A paciente quer algo que nenhuma tabela traz (um iogurte de marca, o pão
 * da padaria dela): a Isabela escreve os macros do rótulo e o alimento já
 * entra na refeição, calculando. É o MESMO cadastro de "Meus alimentos" do
 * Cálculos (salvarAlimento + guardarNaConta): aparece nas duas telas, na
 * busca das trocas e em qualquer aparelho.
 *
 * O rótulo costuma trazer os valores da porção (30 g, 40 g…), não de 100 g.
 * Ela escreve como está no rótulo e diz de quantos gramas são; a conversão
 * para 100 g (o jeito das tabelas) aparece na tela antes de salvar.
 */
import { useState } from "react";
import { listarAlimentos, salvarAlimento } from "@/central/calculos/motor/meusAlimentos.mjs";
import { guardarNaConta } from "@/central/calculos/meusNaConta";
import { base } from "@/central/calculos/tabela";
import { energiaPadronizada } from "@/central/calculos/motor/energia.mjs";
import { numeroDeTexto } from "@/central/utils/numero";
import { paraCem } from "@/central/utils/alimentoDoRotulo";
import { Modal } from "./componentes/Modal";

const CAMPOS = [
  ["carboidrato", "Carboidrato (g)", "g"],
  ["proteina", "Proteína (g)", "g"],
  ["lipideos", "Gordura (g)", "g"],
  ["fibra_alimentar", "Fibra (g), se tiver", "g"],
  ["energia_kcal", "Calorias do rótulo (kcal)", "kcal"],
] as const;
type Chave = (typeof CAMPOS)[number][0];

export type AlimentoCriado = { id: string; nome: string; gramas: number };


const bonito = (n: number) => String(Math.round(n * 10) / 10).replace(".", ",");

export function CriarAlimento({ aoCriar, aoFechar }: { aoCriar: (a: AlimentoCriado) => void; aoFechar: () => void }) {
  const [nome, definirNome] = useState("");
  const [porcao, definirPorcao] = useState("100");
  const [valores, definirValores] = useState<Record<Chave, string>>({
    energia_kcal: "",
    carboidrato: "",
    proteina: "",
    lipideos: "",
    fibra_alimentar: "",
  });
  const [medidaNome, definirMedidaNome] = useState("");
  const [medidaGramas, definirMedidaGramas] = useState("");
  const [naRefeicao, definirNaRefeicao] = useState("");
  const [erro, definirErro] = useState<string | null>(null);
  const [ocupado, definirOcupado] = useState(false);
  // Já gravado neste navegador mas a conta falhou: tentar de novo usa o
  // MESMO id (não duplica) e ela pode pôr na refeição mesmo assim.
  const [semConta, definirSemConta] = useState<AlimentoCriado | null>(null);
  const mesmoNome = (a: string) => a.normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().toLowerCase();
  const jaExiste = nome.trim()
    ? (listarAlimentos() as { nome: string }[]).find((a) => mesmoNome(a.nome) === mesmoNome(nome))
    : undefined;

  const gramasDaPorcao = numeroDeTexto(porcao);
  const porcaoOk = gramasDaPorcao !== null && gramasDaPorcao > 0;
  const numeros = Object.fromEntries(CAMPOS.map(([k]) => [k, numeroDeTexto(valores[k])])) as Record<Chave, number | null>;
  const converte = porcaoOk && gramasDaPorcao !== 100;
  const algumValor = CAMPOS.some(([k]) => numeros[k] !== null);
  // As calorias que o app vai contar, na porção escrita: a mesma conta do
  // resto do plano (energiaPadronizada, carboidrato do rótulo já disponível).
  const macrosOk = numeros.carboidrato !== null && numeros.proteina !== null && numeros.lipideos !== null;
  const kcalDaConta = macrosOk
    ? (energiaPadronizada({
        proteina: numeros.proteina,
        lipideos: numeros.lipideos,
        carboidrato: numeros.carboidrato,
        fibra: numeros.fibra_alimentar,
        alcool: null,
        choJaDisponivel: true,
      }) as { kcal: number | null }).kcal
    : null;

  async function salvar() {
    definirErro(null);
    if (!nome.trim()) return definirErro("Escreva o nome do alimento.");
    if (!porcaoOk) return definirErro("Diga de quantos gramas são os valores (no rótulo, é a porção).");
    // As calorias do dia saem dos macros (4/4/9, a regra de todo alimento):
    // sem os três, o alimento não entra na conta. Zero vale ("0").
    for (const k of ["carboidrato", "proteina", "lipideos"] as const) {
      if (numeros[k] === null) return definirErro("Escreva carboidrato, proteína e gordura (pode ser 0): as calorias saem deles.");
    }
    for (const [k, rotulo] of CAMPOS) {
      if (valores[k].trim() && numeros[k] === null) return definirErro(`Não consegui ler o número em “${rotulo}”.`);
      if ((numeros[k] ?? 0) < 0) return definirErro(`“${rotulo}” não pode ser negativo.`);
    }
    const temMedida = medidaNome.trim() !== "" || medidaGramas.trim() !== "";
    const gMedida = numeroDeTexto(medidaGramas);
    if (temMedida && (!medidaNome.trim() || gMedida === null || gMedida <= 0)) {
      return definirErro("Na medida caseira, escreva o nome (ex.: unidade) e quantos gramas ela tem. Ou deixe as duas em branco.");
    }
    const gramasNaRefeicao = naRefeicao.trim() ? numeroDeTexto(naRefeicao) : gramasDaPorcao;
    if (gramasNaRefeicao === null || gramasNaRefeicao <= 0) return definirErro("A quantidade na refeição precisa ser em gramas, maior que zero.");

    definirOcupado(true);
    try {
      const salvo = salvarAlimento({
        id: semConta?.id,
        nome,
        grupo: "Meus alimentos",
        ...Object.fromEntries(CAMPOS.map(([k]) => [k, paraCem(numeros[k], gramasDaPorcao)])),
        medidas: temMedida ? [{ nome: medidaNome.trim(), gramas: gMedida }] : [],
      }) as { id: string; nome: string };
      base.remontar();
      const criado = { id: salvo.id, nome: salvo.nome, gramas: gramasNaRefeicao };
      // A conta é a cópia que não some: sem ela, em outro aparelho o
      // alimento fica sem cálculo. Falhou? Ela fica sabendo e escolhe.
      try {
        await guardarNaConta(salvo as { id: string } & Record<string, unknown>);
      } catch {
        definirSemConta(criado);
        definirOcupado(false);
        return;
      }
      aoCriar(criado);
    } catch (e) {
      definirErro(e instanceof Error ? e.message : String(e));
      definirOcupado(false);
    }
  }

  return (
    <Modal titulo="Criar alimento" aoFechar={aoFechar}>
      <p className="c-dica" style={{ marginTop: 0 }}>
        Para o que a paciente quer comer e nenhuma tabela traz. Copie do rótulo: ele fica salvo nos seus alimentos e já entra nesta
        refeição.
      </p>
      <div className="c-novo-alimento">
        <label className="c-campo c-novo-alimento-nome">
          <span className="c-rotulo">Nome do alimento</span>
          <input className="c-input" value={nome} placeholder="Ex.: Iogurte natural Marca X" onChange={(e) => definirNome(e.target.value)} />
        </label>
        <label className="c-campo c-novo-alimento-nome c-novo-alimento-porcao">
          <span className="c-rotulo">Os valores são de quantos gramas?</span>
          <input className="c-input" inputMode="decimal" value={porcao} onChange={(e) => definirPorcao(e.target.value)} />
          <span className="c-dica">No rótulo, é a porção (ex.: 30 g). Na tabela, 100 g.</span>
        </label>
        {CAMPOS.map(([k, rotulo]) => (
          <label key={k} className="c-campo">
            <span className="c-rotulo">{rotulo}</span>
            <input
              className="c-input"
              inputMode="decimal"
              value={valores[k]}
              onChange={(e) => definirValores((v) => ({ ...v, [k]: e.target.value }))}
            />
          </label>
        ))}
      </div>

      {((converte && algumValor) || (kcalDaConta !== null && porcaoOk)) && (
        <div className="c-novo-alimento-cem" role="status">
          {converte && algumValor && (
            <p>
              Em 100 g fica:{" "}
              {CAMPOS.filter(([k]) => numeros[k] !== null)
                .map(([k, rotulo, unidade]) => `${rotulo.split(" (")[0]} ${bonito(paraCem(numeros[k], gramasDaPorcao!)!)} ${unidade}`)
                .join(" · ")}
            </p>
          )}
          {kcalDaConta !== null && porcaoOk && (
            <p>
              O app conta {bonito(kcalDaConta)} kcal em {bonito(gramasDaPorcao!)} g, pelos macros (carboidrato e proteína × 4, gordura × 9
              {numeros.fibra_alimentar !== null ? ", fibra × 2" : ""}), como faz com todo alimento.
              {numeros.energia_kcal !== null && Math.abs(numeros.energia_kcal - kcalDaConta) >= 1
                ? ` O rótulo diz ${bonito(numeros.energia_kcal)} kcal.`
                : ""}
            </p>
          )}
        </div>
      )}

      <div className="c-novo-alimento">
        <label className="c-campo">
          <span className="c-rotulo">Medida caseira (opcional)</span>
          <input className="c-input" value={medidaNome} placeholder="Ex.: unidade, pote, fatia" onChange={(e) => definirMedidaNome(e.target.value)} />
        </label>
        <label className="c-campo">
          <span className="c-rotulo">Quantos gramas tem essa medida?</span>
          <input className="c-input" inputMode="decimal" value={medidaGramas} placeholder="Ex.: 170" onChange={(e) => definirMedidaGramas(e.target.value)} />
        </label>
        <label className="c-campo">
          <span className="c-rotulo">Quanto entra nesta refeição (g)</span>
          <input
            className="c-input"
            inputMode="decimal"
            value={naRefeicao}
            placeholder={porcaoOk ? `${bonito(gramasDaPorcao!)}` : ""}
            onChange={(e) => definirNaRefeicao(e.target.value)}
          />
          <span className="c-dica">Em branco, entra a porção. Dá para mudar depois, como qualquer alimento.</span>
        </label>
      </div>

      {jaExiste && !semConta && (
        <p className="c-dica" role="status" style={{ marginTop: 10 }}>
          Você já tem “{jaExiste.nome}” nos seus alimentos. Se for o mesmo, feche e use a busca; salvando aqui, fica um segundo.
        </p>
      )}

      {semConta && (
        <p className="c-erro" role="alert">
          Salvei neste navegador, mas não consegui guardar na sua conta (sem internet?). Neste aparelho a conta da refeição funciona; em
          outro, só depois de guardar. Tente de novo ou ponha na refeição assim mesmo (em Cálculos, “Levar para a minha conta” resolve
          depois).
        </p>
      )}

      {erro && (
        <p className="c-erro" role="alert">
          {erro}
        </p>
      )}
      <div className="c-modal-acoes" style={{ marginTop: 16 }}>
        <button type="button" className="c-botao c-botao-secundario" onClick={aoFechar}>
          Cancelar
        </button>
        {semConta && (
          <button type="button" className="c-botao c-botao-secundario" disabled={ocupado} onClick={() => aoCriar(semConta)}>
            Pôr na refeição assim mesmo
          </button>
        )}
        <button type="button" className="c-botao" disabled={ocupado} onClick={() => void salvar()}>
          {ocupado ? "Salvando…" : semConta ? "Tentar guardar de novo" : "Salvar e pôr na refeição"}
        </button>
      </div>
    </Modal>
  );
}
