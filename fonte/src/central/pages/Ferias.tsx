import { useState } from "react";
import { CabecalhoPagina } from "@/central/components/CabecalhoPagina";
import { IlustracaoFerias } from "@/central/components/IlustracaoFerias";
import { rotas } from "@/central/rotas";
import {
  CREDITO_DO_GUIA,
  GUIA_DE_FERIAS,
  INTRO_DO_GUIA,
  kcalBonito,
  mediaDosDias,
  totalDoDia,
  type BlocoDeFerias,
  type ImagemDeFerias,
  type ItemDeFerias,
} from "@/central/dados/guiaDeFerias";

/**
 * Férias (18/12/2026) — PROTÓTIPO para aprovação.
 *
 * Mais imagem, menos texto: cada cartão é a foto do produto (ou o desenho da
 * marca, quando não há embalagem), o nome, a porção e as calorias. A dica
 * abre ao tocar. Os 4 dias de exemplo correm de lado, um por vez.
 */
const FOTOS = import.meta.glob<string>("../ferias-imgs/*.webp", { eager: true, import: "default" });

function urlDaFoto(nome: string): string | undefined {
  return FOTOS[`../ferias-imgs/${nome}.webp`];
}

function Imagem({ imagem, tamanho = 96 }: { imagem?: ImagemDeFerias; tamanho?: number }) {
  if (!imagem) return null;
  if ("foto" in imagem) {
    const url = urlDaFoto(imagem.foto);
    return url ? <img className="c-fer-foto" src={url} alt="" loading="lazy" /> : null;
  }
  return <IlustracaoFerias desenho={imagem.desenho} tamanho={tamanho} />;
}

export function Ferias() {
  return (
    <>
      <CabecalhoPagina titulo="Férias" descricao={INTRO_DO_GUIA} voltarPara={rotas.home} />
      <div className="c-conteudo c-fer">
        <nav className="c-fer-atalhos" aria-label="Partes do guia">
          {GUIA_DE_FERIAS.map((s) => (
            <a key={s.id} href={`#ferias-${s.id}`} className="c-fer-atalho">
              <span className="c-fer-atalho-img">
                <Imagem imagem={s.imagem} tamanho={56} />
              </span>
              <span>{s.atalho}</span>
            </a>
          ))}
        </nav>

        {GUIA_DE_FERIAS.map((s) => (
          <section key={s.id} id={`ferias-${s.id}`} className="c-fer-secao">
            <h2 className="c-fer-titulo">{s.titulo}</h2>
            <p className="c-fer-intro">{s.intro}</p>
            {s.blocos.map((b, i) => (
              <Bloco key={i} bloco={b} />
            ))}
          </section>
        ))}

        <p className="c-fer-credito">{CREDITO_DO_GUIA}</p>
      </div>
    </>
  );
}

function Cartao({ item }: { item: ItemDeFerias }) {
  const [aberto, definirAberto] = useState(false);
  const temDica = Boolean(item.dica);
  return (
    <button
      type="button"
      className={`c-fer-cartao ${aberto ? "aberto" : ""}`}
      aria-expanded={temDica ? aberto : undefined}
      onClick={() => temDica && definirAberto((a) => !a)}
    >
      <span className="c-fer-cartao-img">
        <Imagem imagem={item.imagem} />
      </span>
      <span className="c-fer-nome">{item.nome}</span>
      {item.porcao && <span className="c-fer-porcao">{item.porcao}</span>}
      <span className="c-fer-kcal">
        <b>{item.kcal}</b> kcal
      </span>
      {item.etiqueta && <span className={`c-fer-etiqueta ${item.tom === "troca" ? "troca" : "leve"}`}>{item.etiqueta}</span>}
      {temDica && (aberto ? <span className="c-fer-dica">{item.dica}</span> : <span className="c-fer-toque">Toque para a dica</span>)}
    </button>
  );
}

function Bloco({ bloco }: { bloco: BlocoDeFerias }) {
  if (bloco.tipo === "dicas") {
    return (
      <div className="c-fer-dicas">
        {bloco.dicas.map((d) => (
          <p key={d.destaque}>
            <b>{d.destaque}</b> {d.texto}
          </p>
        ))}
      </div>
    );
  }
  if (bloco.tipo === "destaque") {
    return (
      <div className="c-fer-destaque">
        <span className="c-fer-destaque-img">
          <Imagem imagem={bloco.imagem} tamanho={88} />
        </span>
        <div>
          <p className="c-fer-destaque-titulo">{bloco.titulo}</p>
          <p className="c-fer-destaque-texto">{bloco.texto}</p>
          {bloco.kcal && (
            <p className="c-fer-kcal">
              <b>{bloco.kcal}</b> kcal
            </p>
          )}
        </div>
      </div>
    );
  }
  if (bloco.tipo === "dias") {
    return (
      <>
        <div className="c-fer-dias" role="list">
          {bloco.dias.map((d, i) => (
            <article key={d.nome} className="c-fer-dia" role="listitem">
              <div className="c-fer-dia-topo">
                <IlustracaoFerias desenho={"desenho" in d.imagem ? d.imagem.desenho : "prato"} tamanho={64} />
                <div>
                  <span className="c-fer-etiqueta troca">
                    Dia {i + 1} · {d.tipo}
                  </span>
                  <h4 className="c-fer-dia-nome">{d.nome}</h4>
                </div>
              </div>
              <ul className="c-fer-refeicoes">
                {d.refeicoes.map((r) => (
                  <li key={r.quando + r.oQue}>
                    <span className="c-fer-quando">{r.quando}</span>
                    <span className="c-fer-oque">{r.oQue}</span>
                    <span className="c-fer-n">{r.kcal}</span>
                  </li>
                ))}
              </ul>
              <p className="c-fer-dia-total">
                <span>O dia inteiro</span>
                <b>{kcalBonito(totalDoDia(d))} kcal</b>
              </p>
            </article>
          ))}
        </div>
        <div className="c-fer-media">
          <p className="c-fer-media-rotulo">A média dos {bloco.dias.length} dias</p>
          <p className="c-fer-media-n">{kcalBonito(mediaDosDias(bloco.dias))} kcal</p>
          <p>Panetone, pizza, ceia, caipirinha, açaí e hambúrguer, cada um com a sua porção e o seu lugar.</p>
        </div>
      </>
    );
  }
  return (
    <div className="c-fer-bloco">
      <h3 className="c-fer-subtitulo">
        {bloco.titulo}
        {bloco.nota && <span> · {bloco.nota}</span>}
      </h3>
      <div className="c-fer-grade">
        {bloco.itens.map((i) => (
          <Cartao key={i.nome + i.porcao} item={i} />
        ))}
      </div>
    </div>
  );
}
