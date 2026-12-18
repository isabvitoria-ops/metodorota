import type { ReactNode } from "react";
import { IlustracaoComerFora } from "./IlustracaoComerFora";
import type { DesenhoComerFora } from "@/central/utils/comerForaVisual";

/**
 * Os desenhos da aba Férias (18/12/2026).
 *
 * O mesmo traço e as mesmas cores dos desenhos do Comer fora
 * (IlustracaoComerFora): contorno azul profundo e preenchimento só da paleta.
 * Entram onde não há foto do produto: comida de barraca e de praia, que não
 * tem embalagem. Os do Comer fora (pizza, hambúrguer, açaí, drink, café,
 * prato, doce) são reaproveitados, não redesenhados.
 */
const AZUL = "#38546c";
const AREIA = "#c9bcac";
const GELO = "#c8dae4";
const MARFIM = "#f7eee7";
const ROSA = "#f0b8c4";
const LIMAO = "#e9c94a";
const CEREJA = "#a82b3c";
const FOLHA = "#4f6f4a";

const traco = { stroke: AZUL, strokeWidth: 2.2, strokeLinecap: "round", strokeLinejoin: "round" } as const;

export type DesenhoFerias =
  | "milho"
  | "casquinha"
  | "picole"
  | "coco"
  | "pastel"
  | "camarao"
  | "tapioca"
  | "cachorro"
  | "chopp"
  | "sol"
  | "bolsa"
  | "peixe";

const DESENHOS: Record<DesenhoFerias, ReactNode> = {
  milho: (
    <>
      <path d="M22 58 q6 -22 24 -34 q-2 18 -16 36 Z" fill={FOLHA} fillOpacity="0.45" {...traco} stroke={FOLHA} />
      <path d="M30 56 Q36 28 62 14 Q74 10 76 18 Q76 28 64 40 Q48 56 30 56 Z" fill={LIMAO} {...traco} />
      <path d="M40 48 L66 22 M36 40 L58 18 M47 53 L72 28" {...traco} stroke={AREIA} strokeWidth={1.6} />
      <path d="M44 30 L60 46 M52 24 L68 38 M38 38 L52 52" {...traco} stroke={AREIA} strokeWidth={1.6} />
      <path d="M30 56 q14 -4 26 -20" fill="none" {...traco} stroke={FOLHA} />
    </>
  ),
  casquinha: (
    <>
      <circle cx="40" cy="26" r="12" fill={ROSA} {...traco} />
      <circle cx="56" cy="26" r="12" fill={AREIA} {...traco} />
      <circle cx="37" cy="23" r="1.6" fill={CEREJA} />
      <circle cx="43" cy="28" r="1.6" fill={CEREJA} />
      <path d="M33 34 H63 L48 66 Z" fill={LIMAO} {...traco} />
      <path d="M38 40 L52 58 M45 38 L56 52 M58 40 L44 58 M51 38 L40 52" {...traco} stroke={AREIA} strokeWidth={1.4} />
    </>
  ),
  picole: (
    <>
      <path d="M48 50 V66" {...traco} stroke={AREIA} strokeWidth={5} />
      <path d="M48 50 V66" fill="none" {...traco} strokeWidth={1.4} />
      <path d="M34 16 Q34 8 48 8 Q62 8 62 16 V48 Q62 52 58 52 H38 Q34 52 34 48 Z" fill={ROSA} {...traco} />
      <path d="M34 22 q7 4 14 0 t14 0" fill="none" {...traco} stroke={CEREJA} strokeWidth={1.6} />
      <path d="M41 30 v10 M48 32 v12 M55 30 v10" {...traco} stroke={MARFIM} strokeWidth={2} />
    </>
  ),
  coco: (
    <>
      <path d="M58 22 L70 6" {...traco} stroke={CEREJA} strokeWidth={3} />
      <circle cx="48" cy="40" r="22" fill={FOLHA} {...traco} />
      <ellipse cx="50" cy="24" rx="10" ry="4" fill={MARFIM} {...traco} />
      <path d="M32 46 q6 8 16 9" fill="none" {...traco} stroke={GELO} strokeWidth={2} />
    </>
  ),
  pastel: (
    <>
      <path d="M18 50 Q20 20 48 18 Q76 20 78 50 Z" fill={LIMAO} {...traco} />
      <path d="M18 50 H78" {...traco} />
      <path d="M22 44 l3 3 M28 34 l3 3 M36 27 l2 3.5 M46 24 l1 4 M56 25 l-1 4 M65 29 l-2 3.5 M72 37 l-3 3" {...traco} stroke={AREIA} strokeWidth={2} />
      <path d="M14 58 H82" {...traco} stroke={AREIA} strokeWidth={3} />
    </>
  ),
  camarao: (
    <>
      <path d="M30 22 Q60 10 70 34 Q74 50 58 56 Q48 58 46 50 Q54 46 54 38 Q52 28 34 32 Z" fill={ROSA} {...traco} />
      <path d="M44 24 q4 6 0 10 M54 22 q5 6 2 12 M62 30 q4 4 2 10" fill="none" {...traco} stroke={CEREJA} strokeWidth={1.6} />
      <path d="M46 50 L38 60 M46 50 L50 62" {...traco} />
      <path d="M30 22 L18 14 M32 26 L16 24" {...traco} strokeWidth={1.6} />
      <circle cx="34" cy="26" r="1.6" fill={AZUL} />
    </>
  ),
  tapioca: (
    <>
      <path d="M16 46 Q48 10 80 46 Z" fill={MARFIM} {...traco} />
      <path d="M22 44 Q48 30 74 44" fill="none" {...traco} stroke={LIMAO} strokeWidth={4} />
      <path d="M16 46 H80" {...traco} />
      <circle cx="36" cy="34" r="1.4" fill={AREIA} />
      <circle cx="56" cy="28" r="1.4" fill={AREIA} />
      <circle cx="64" cy="36" r="1.4" fill={AREIA} />
      <path d="M12 56 H84" {...traco} stroke={AREIA} strokeWidth={3} />
    </>
  ),
  cachorro: (
    <>
      <path d="M14 40 Q14 54 30 54 H66 Q82 54 82 40 Z" fill={AREIA} {...traco} />
      <rect x="10" y="30" width="76" height="12" rx="6" fill={CEREJA} {...traco} />
      <path d="M18 34 q4 -4 8 0 t8 0 t8 0 t8 0 t8 0 t8 0 t8 0 t8 0" fill="none" {...traco} stroke={LIMAO} strokeWidth={2.6} />
      <path d="M16 34 Q16 22 30 22 H66 Q80 22 80 34" fill={AREIA} {...traco} />
    </>
  ),
  chopp: (
    <>
      <path d="M30 22 H62 V60 Q62 64 58 64 H34 Q30 64 30 60 Z" fill={LIMAO} {...traco} />
      <path d="M62 30 h6 a6 6 0 0 1 6 6 v10 a6 6 0 0 1 -6 6 h-6" fill="none" {...traco} />
      <path d="M28 22 q0 -10 9 -8 q3 -6 9 -3 q5 -5 11 0 q7 -1 7 7 Z" fill={MARFIM} {...traco} />
      <path d="M38 32 v24 M46 32 v24 M54 32 v24" {...traco} stroke={MARFIM} strokeWidth={1.6} />
    </>
  ),
  sol: (
    <>
      <circle cx="48" cy="36" r="13" fill={LIMAO} {...traco} />
      <path d="M48 12 v6 M48 54 v6 M24 36 h6 M66 36 h6 M31 19 l4 4 M61 49 l4 4 M65 19 l-4 4 M31 53 l4 -4" {...traco} />
    </>
  ),
  bolsa: (
    <>
      <path d="M36 24 Q36 12 48 12 Q60 12 60 24" fill="none" {...traco} strokeWidth={3} />
      <rect x="20" y="24" width="56" height="38" rx="6" fill={GELO} {...traco} />
      <rect x="20" y="24" width="56" height="10" rx="5" fill={AZUL} {...traco} />
      <circle cx="48" cy="46" r="5" fill={MARFIM} {...traco} strokeWidth={1.6} />
    </>
  ),
  peixe: (
    <>
      <path d="M20 38 Q36 20 58 28 L76 18 L72 38 L76 58 L58 48 Q36 56 20 38 Z" fill={GELO} {...traco} />
      <circle cx="32" cy="35" r="2" fill={AZUL} />
      <path d="M44 32 q4 6 0 12 M52 32 q4 6 0 12" fill="none" {...traco} stroke={MARFIM} strokeWidth={2} />
      <path d="M14 64 H82" {...traco} stroke={AREIA} strokeWidth={3} />
    </>
  ),
};

const DO_COMER_FORA = new Set<string>(["hamburguer", "pizza", "acai", "doce", "bar", "cafe", "prato", "salada", "massa"]);

export type DesenhoQualquer = DesenhoFerias | DesenhoComerFora;

export function IlustracaoFerias({ desenho, tamanho = 96 }: { desenho: DesenhoQualquer; tamanho?: number }) {
  if (DO_COMER_FORA.has(desenho)) return <IlustracaoComerFora desenho={desenho as DesenhoComerFora} tamanho={tamanho} />;
  return (
    <svg
      className="c-cf-desenho"
      viewBox="0 0 96 72"
      width={tamanho}
      height={(tamanho * 72) / 96}
      aria-hidden="true"
      focusable="false"
    >
      {DESENHOS[desenho as DesenhoFerias]}
    </svg>
  );
}
