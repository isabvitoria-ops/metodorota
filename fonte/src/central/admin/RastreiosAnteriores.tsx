import { useCallback, useEffect, useState } from "react";
import type { Paciente } from "@/central/types";
import type { OpcoesDoRecomeco, RastreioAnterior, Reintroducao } from "@/central/types/reintroducao";
import { repositorio } from "@/central/dados/repositorio";
import { dataBonita, hojeSaoPaulo } from "@/central/utils/situacao";
import { RastreioAlimentar } from "@/central/components/RastreioAlimentar";
import { PadroesDoRastreio } from "@/central/components/PadroesDoRastreio";
import { DocumentoRastreio } from "@/central/components/DocumentoRastreio";
import { BotaoPdf } from "@/central/components/BotaoPdf";
import { Modal } from "./componentes/Modal";

const ordinal = (n: number) => `${n}º rastreio`;
const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;

/**
 * "Começar um novo rastreio" (aprovado por ela em 06/12/2026). Para quem passa
 * pelo rastreio mais de uma vez: o de agora vai INTEIRO para "Rastreios
 * anteriores" e ela começa do zero, na semana 1. Nada se perde.
 */
export function RastreiosAnteriores({
  paciente,
  ocupado,
  comRecarga,
  aoVerAnterior,
}: {
  paciente: Paciente;
  ocupado: boolean;
  comRecarga: (acao: () => Promise<void>) => Promise<boolean>;
  /** Avisa a tela quando um rastreio antigo está aberto (o PDF de hoje sai da página). */
  aoVerAnterior: (aberto: boolean) => void;
}) {
  const primeiroNome = paciente.nome.split(" ")[0] ?? paciente.nome;
  const [lista, definirLista] = useState<RastreioAnterior[]>([]);
  const [confirmando, definirConfirmando] = useState(false);
  const [opcoes, definirOpcoes] = useState<OpcoesDoRecomeco>(() => ({
    inicio: hojeSaoPaulo(),
    zerarStatus: true,
    apagarLista: false,
    apagarRecado: false,
  }));
  const [aviso, definirAviso] = useState<string | null>(null);
  const [erroLista, definirErroLista] = useState<string | null>(null);
  const [vendo, definirVendo] = useState<{ rastreio: RastreioAnterior; dados: Reintroducao | null } | null>(null);

  const carregar = useCallback(async () => {
    try {
      definirLista(await repositorio.rastreiosAnteriores(paciente.id));
      definirErroLista(null);
    } catch (e) {
      definirErroLista(e instanceof Error ? e.message : "Não consegui carregar os rastreios anteriores.");
    }
  }, [paciente.id]);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  async function recomecar() {
    let numero = 0;
    const deuCerto = await comRecarga(async () => {
      numero = (await repositorio.recomecarRastreio(paciente.id, opcoes)).numero;
    });
    if (!deuCerto) return;
    definirConfirmando(false);
    definirAviso(
      `Pronto. O ${ordinal(numero)} ficou guardado em Rastreios anteriores e ${primeiroNome} começa do zero em ${dataBonita(opcoes.inicio)}.`,
    );
    await carregar();
  }

  async function abrir(r: RastreioAnterior) {
    definirVendo({ rastreio: r, dados: null });
    aoVerAnterior(true);
    try {
      const dados = await repositorio.rastreioAnterior(r.id);
      definirVendo({ rastreio: r, dados });
    } catch (e) {
      definirVendo(null);
      aoVerAnterior(false);
      definirErroLista(e instanceof Error ? e.message : "Não consegui abrir esse rastreio.");
    }
  }

  function fechar() {
    definirVendo(null);
    aoVerAnterior(false);
  }

  const periodo = (r: RastreioAnterior) => (r.inicio ? `${dataBonita(r.inicio)} a ${dataBonita(r.fim)}` : `até ${dataBonita(r.fim)}`);

  return (
    <div className="c-ras-novo">
      <div className="c-bloco-topo" style={{ alignItems: "center" }}>
        <strong className="c-ras-novo-titulo">Começar um novo rastreio</strong>
        <button type="button" className="c-botao c-botao-pequeno" disabled={ocupado} onClick={() => definirConfirmando(true)}>
          Começar de novo
        </button>
      </div>
      <p className="c-dica" style={{ margin: "8px 0 0" }}>
        Para quem vai passar pelo rastreio outra vez. O rastreio de agora vira histórico: você continua vendo tudo, e ela começa do
        zero, na semana 1.
      </p>
      {aviso && (
        <div className="c-aviso c-aviso-ok" role="status" style={{ marginTop: 10 }}>
          <span>{aviso}</span>
        </div>
      )}
      {erroLista && (
        <div className="c-aviso c-aviso-erro" role="alert" style={{ marginTop: 10 }}>
          <span>{erroLista}</span>
        </div>
      )}

      {lista.length > 0 && (
        <>
          <p className="c-ras-novo-rotulo">Rastreios anteriores</p>
          <ul className="c-ras-anteriores">
            {lista.map((r) => (
              <li key={r.id}>
                <span>
                  <b>{ordinal(r.numero)}</b> · {periodo(r)} · {plural(r.registros, "registro", "registros")} ·{" "}
                  {plural(r.classificados, "alimento classificado", "alimentos classificados")}
                </span>
                <button type="button" className="c-link" onClick={() => void abrir(r)}>
                  Ver e baixar PDF
                </button>
              </li>
            ))}
          </ul>
        </>
      )}

      {confirmando && (
        <Modal titulo={`Começar um novo rastreio para ${primeiroNome}?`} aoFechar={() => definirConfirmando(false)}>
          <p style={{ margin: "0 0 12px" }}>
            O rastreio de agora fica guardado em <b>Rastreios anteriores</b>. Nada se perde: você abre e baixa quando quiser.
          </p>
          <p className="c-ras-novo-rotulo">O que começa do zero</p>
          <label className="c-check c-ras-opcao">
            <input type="checkbox" checked disabled />
            <span>O diário dela (os registros saem da tela dela e vão para o histórico)</span>
          </label>
          <label className="c-check c-ras-opcao">
            <input
              type="checkbox"
              checked={opcoes.zerarStatus || opcoes.apagarLista}
              disabled={opcoes.apagarLista}
              onChange={(e) => definirOpcoes({ ...opcoes, zerarStatus: e.target.checked })}
            />
            <span>O status de cada alimento volta para “não iniciado”</span>
          </label>
          <label className="c-check c-ras-opcao">
            <input
              type="checkbox"
              checked={opcoes.apagarLista}
              onChange={(e) => definirOpcoes({ ...opcoes, apagarLista: e.target.checked })}
            />
            <span>Apagar a lista de alimentos dela (desmarcado: a lista continua, só zera o andamento)</span>
          </label>
          <label className="c-check c-ras-opcao">
            <input
              type="checkbox"
              checked={opcoes.apagarRecado}
              onChange={(e) => definirOpcoes({ ...opcoes, apagarRecado: e.target.checked })}
            />
            <span>Apagar o recado que aparece no topo da tela dela</span>
          </label>
          <label className="c-campo" style={{ marginTop: 12 }}>
            <span className="c-rotulo">O novo rastreio começa em</span>
            <input
              className="c-input"
              type="date"
              value={opcoes.inicio}
              max={hojeSaoPaulo()}
              style={{ maxWidth: 220 }}
              onChange={(e) => definirOpcoes({ ...opcoes, inicio: e.target.value })}
            />
            <span className="c-dica">Ela volta para a semana 1 nessa data.</span>
          </label>
          <div className="c-modal-acoes" style={{ marginTop: 16 }}>
            <button type="button" className="c-botao c-botao-secundario" onClick={() => definirConfirmando(false)}>
              Cancelar
            </button>
            <button type="button" className="c-botao" disabled={ocupado || !opcoes.inicio} onClick={() => void recomecar()}>
              {ocupado ? "Guardando…" : "Começar do zero"}
            </button>
          </div>
        </Modal>
      )}

      {vendo && (
        <Modal titulo={`${ordinal(vendo.rastreio.numero)} de ${primeiroNome}`} aoFechar={fechar}>
          <p className="c-dica" style={{ marginTop: 0 }}>
            {periodo(vendo.rastreio)} · {plural(vendo.rastreio.registros, "registro", "registros")}. Como ficou no dia em que você
            começou o novo.
          </p>
          {!vendo.dados ? (
            <p className="c-dica">Abrindo…</p>
          ) : (
            <>
              <BotaoPdf
                titulo={`Rastreabilidade Alimentar — ${paciente.nome} · ${ordinal(vendo.rastreio.numero)}`}
                classe="c-botao c-botao-secundario c-botao-pequeno"
                documento={
                  <DocumentoRastreio
                    paciente={paciente.nome}
                    semana={vendo.dados.semanaAtual ?? 1}
                    itens={vendo.dados.itens ?? []}
                    registros={vendo.dados.registros ?? []}
                  />
                }
              />
              {vendo.dados.orientacao && (
                <p style={{ margin: "12px 0 0" }}>
                  <b>Recado daquela época:</b> {vendo.dados.orientacao}
                </p>
              )}
              <PadroesDoRastreio registros={vendo.dados.registros ?? []} />
              <RastreioAlimentar itens={vendo.dados.itens ?? []} registros={vendo.dados.registros ?? []} />
            </>
          )}
        </Modal>
      )}
    </div>
  );
}
