import type { CodigoComboDuplo, CodigoJobGato } from "../types/CombateTypes";

export interface DefinicaoComboDuplo {
  readonly id: CodigoComboDuplo;
  readonly parJobs: readonly [CodigoJobGato, CodigoJobGato];
  readonly nomeFelino: string;
  readonly vfxId: string;
  readonly corPrimaria: string;
  readonly corSecundaria: string;
  readonly gerarMensagemFelina: (
    nomeA: string,
    nomeB: string,
    nomeAlvo: string,
    dano: number
  ) => string;
  readonly gerarMensagemHumana: (nomeA: string, nomeB: string, nomeAlvo: string) => string;
}

export const COMBO_FINAL_QUARTEIRAO = {
  id: "combo_final_quarteirao",
  vfxId: "vfx-combo-final-quarteirao",
  tituloFelino: "PATADA SUPREMA DO QUARTEIRÃO!",
  descricaoFelina:
    "O bando reuniu toda a honra dos becos no golpe derradeiro contra o Rei Demônio!",
  tituloHumano: "BOLO DE PELO FINAL!",
  descricaoHumana:
    "Todos os gatos pularam juntos numa nuvem de poeira de desenho animado até o gatão cair de barriga pra cima!",
} as const;

const DEFINICOES_COMBOS_DUPLOS: readonly DefinicaoComboDuplo[] = [
  {
    id: "combo_guerreiro_ninja",
    parJobs: ["guerreiro_luz_poste", "ninja_telhado"],
    nomeFelino: "Corte Sombra do Poste",
    vfxId: "vfx-combo-guerreiro-ninja",
    corPrimaria: "#F5C542",
    corSecundaria: "#1E3A8A",
    gerarMensagemFelina: (a, b, alvo, dano) =>
      `${a} e ${b} cruzaram o ar em Corte Sombra do Poste contra ${alvo} (+${dano} dano)!`,
    gerarMensagemHumana: (a, b, alvo) =>
      `${a} distraiu ${alvo} embaixo do poste enquanto ${b} pulou certeiro do muro!`,
  },
  {
    id: "combo_guerreiro_fortaleza",
    parJobs: ["guerreiro_luz_poste", "fortaleza_lata"],
    nomeFelino: "Bari-Lata Heroica",
    vfxId: "vfx-combo-guerreiro-fortaleza",
    corPrimaria: "#F5C542",
    corSecundaria: "#D97706",
    gerarMensagemFelina: (a, b, alvo, dano) =>
      `${a} e ${b} detonaram a Bari-Lata Heroica em ${alvo} (+${dano} dano)!`,
    gerarMensagemHumana: (a, b, alvo) =>
      `${a} pegou impulso na tampa da lixeira de ${b} e deu um patão de cinema em ${alvo}!`,
  },
  {
    id: "combo_cavaleiro_ninja",
    parJobs: ["cavaleiro_sombrio_beco", "ninja_telhado"],
    nomeFelino: "Frenesi do Beco Escuro",
    vfxId: "vfx-combo-cavaleiro-ninja",
    corPrimaria: "#DC2626",
    corSecundaria: "#581C87",
    gerarMensagemFelina: (a, b, alvo, dano) =>
      `${a} e ${b} rasgaram as sombras em Frenesi do Beco Escuro contra ${alvo} (+${dano} dano)!`,
    gerarMensagemHumana: (a, b, alvo) =>
      `${a} e ${b} viraram um redemoinho de pelo escuro no meio do beco em cima de ${alvo}!`,
  },
  {
    id: "combo_cavaleiro_fortaleza",
    parJobs: ["cavaleiro_sombrio_beco", "fortaleza_lata"],
    nomeFelino: "Demolição da Caçamba",
    vfxId: "vfx-combo-cavaleiro-fortaleza",
    corPrimaria: "#DC2626",
    corSecundaria: "#B45309",
    gerarMensagemFelina: (a, b, alvo, dano) =>
      `${a} e ${b} esmagaram a defesa de ${alvo} com Demolição da Caçamba (+${dano} dano)!`,
    gerarMensagemHumana: (a, b, alvo) =>
      `${a} e ${b} empurraram a lata de metal fazendo um estardalhaço no asfalto contra ${alvo}!`,
  },
  {
    id: "combo_mago_sacerdote",
    parJobs: ["mago_negro_caldeirao", "sacerdote_sache"],
    nomeFelino: "Eclipse do Sachê",
    vfxId: "vfx-combo-mago-sacerdote",
    corPrimaria: "#9333EA",
    corSecundaria: "#14B8A6",
    gerarMensagemFelina: (a, b, alvo, dano) =>
      `${a} e ${b} alinharam luz e agouro em Eclipse do Sachê sobre ${alvo} (+${dano} dano)!`,
    gerarMensagemHumana: (a, b, alvo) =>
      `Enquanto ${a} encarava sinistro, ${b} balançou o sachê deixando ${alvo} totalmente confuso!`,
  },
  {
    id: "combo_mago_ninja",
    parJobs: ["mago_negro_caldeirao", "ninja_telhado"],
    nomeFelino: "Agouro das Telhas",
    vfxId: "vfx-combo-mago-ninja",
    corPrimaria: "#7E22CE",
    corSecundaria: "#E11D48",
    gerarMensagemFelina: (a, b, alvo, dano) =>
      `${a} e ${b} choveram maldição e tampinhas em Agouro das Telhas sobre ${alvo} (+${dano} dano)!`,
    gerarMensagemHumana: (a, b, alvo) =>
      `${a} miou assustador no telhado enquanto ${b} jogava tampinhas lá de cima em ${alvo}!`,
  },
];

function criarChaveSimetrica(jobA: CodigoJobGato, jobB: CodigoJobGato): string {
  return jobA < jobB ? `${jobA}::${jobB}` : `${jobB}::${jobA}`;
}

const INDICE_SIMETRICO: ReadonlyMap<string, DefinicaoComboDuplo> = new Map(
  DEFINICOES_COMBOS_DUPLOS.map((combo) => [
    criarChaveSimetrica(combo.parJobs[0], combo.parJobs[1]),
    combo,
  ])
);

/**
 * Catálogo puro de domínio (zero DOM) dos 6 **Combos Duplos Nomeados** sobre *Pulo em Bando*
 * (Módulo `10` — 100% visuais e narrativos, preservando intacto o balanceamento de `01`).
 */
export class CatalogoCombos {
  /**
   * Lookup simétrico `(jobA, jobB) === (jobB, jobA)`.
   * Retorna `null` para pares fora do catálogo (fallback para a Coreografia Padrão de *Pulo em Bando*).
   */
  public static resolverCombo(
    jobA: CodigoJobGato | null,
    jobB: CodigoJobGato | null
  ): DefinicaoComboDuplo | null {
    if (!jobA || !jobB || jobA === jobB) {
      return null;
    }
    return INDICE_SIMETRICO.get(criarChaveSimetrica(jobA, jobB)) ?? null;
  }

  public static listarTodos(): readonly DefinicaoComboDuplo[] {
    return DEFINICOES_COMBOS_DUPLOS;
  }

  public static obterPorId(id: CodigoComboDuplo): DefinicaoComboDuplo | null {
    return DEFINICOES_COMBOS_DUPLOS.find((combo) => combo.id === id) ?? null;
  }
}
