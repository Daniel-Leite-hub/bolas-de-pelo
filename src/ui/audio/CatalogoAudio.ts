import type { CodigoNpc } from "../../domain/narrative/DialogoTypes";
import type {
  ClimaMusicalMinigame,
  CodigoBgm,
  CodigoSfx,
  FormaOndaSynth,
  PartituraBgm,
  PerfilVozNpc,
  PrioridadeSfx,
  ReceitaSfx,
  ReceitaVozNpc,
  SegmentoToneSfx,
  TipoPercussaoStep,
} from "./AudioTypes";

export const PASSOS_POR_COMPASSO = 16 as const;
export const BONUS_BPM_HORA_DA_RACAO_PERCENT = 8;

export const PESO_PRIORIDADE_SFX: Readonly<Record<PrioridadeSfx, number>> = {
  boss_vip: 4,
  combo: 3,
  combate: 2,
  ui: 1,
};

export const MAPA_CLIMA_PARA_BGM: Readonly<Record<ClimaMusicalMinigame, CodigoBgm>> = {
  corrida_arcade: "bgm_mini_corrida",
  academia_maromba: "bgm_mini_academia",
  soneca_solar: "bgm_mini_soneca",
  rebatida_arcade: "bgm_mini_rebatida",
  serenata_baka_mitai: "bgm_serenata_telhado",
  pesca_espreita: "bgm_mini_pesca",
};

export function midiParaHz(notaMidi: number): number {
  return 440 * Math.pow(2, (notaMidi - 69) / 12);
}

/**
 * Calcula a duração exata de 1 loop da `PartituraBgm` em segundos (`4/4`):
 * `(compassos * 4 * 60) / bpmBase`.
 * Ex.: `bgm_serenata_telhado` = `(12 * 4 * 60) / 90 = 32.0s` cravados.
 */
export function calcularDuracaoLoopSegundos(partitura: PartituraBgm): number {
  return (partitura.compassos * 4 * 60) / partitura.bpmBase;
}

// ============================================================================
// Helpers puros para montar partituras 4/4 (16 passos/compasso) em 4 canais
// ============================================================================

type AcordeMidi = readonly [number, number, number, number]; // [raiz, terca, quinta, extensao]

function expandirMotivo(
  acordes: readonly AcordeMidi[],
  grausPorCompasso: readonly (number | null)[],
  oitavaOffset: number = 12
): (number | null)[] {
  const saida: (number | null)[] = [];
  for (let c = 0; c < acordes.length; c++) {
    const acorde = acordes[c]!;
    const variacao = c % 4 === 3 ? 1 : 0;
    for (let s = 0; s < PASSOS_POR_COMPASSO; s++) {
      const idx = grausPorCompasso[s] ?? null;
      if (idx === null) {
        saida.push(null);
      } else {
        const notaBase = acorde[(idx + variacao) % acorde.length]!;
        const extraOitava = idx >= 4 ? 12 : 0;
        saida.push(notaBase + oitavaOffset + extraOitava);
      }
    }
  }
  return saida;
}

function expandirBaixo(
  acordes: readonly AcordeMidi[],
  padrao: readonly ("R" | "5" | "O" | "3" | null)[],
  oitavaOffset: number = -12
): (number | null)[] {
  const saida: (number | null)[] = [];
  for (const acorde of acordes) {
    for (let s = 0; s < PASSOS_POR_COMPASSO; s++) {
      const token = padrao[s] ?? null;
      if (token === null) {
        saida.push(null);
      } else if (token === "R") {
        saida.push(acorde[0] + oitavaOffset);
      } else if (token === "3") {
        saida.push(acorde[1] + oitavaOffset);
      } else if (token === "5") {
        saida.push(acorde[2] + oitavaOffset);
      } else {
        saida.push(acorde[0] + oitavaOffset + 12);
      }
    }
  }
  return saida;
}

function expandirPercussao(
  compassos: number,
  padraoBase: readonly TipoPercussaoStep[],
  padraoFill?: readonly TipoPercussaoStep[]
): TipoPercussaoStep[] {
  const saida: TipoPercussaoStep[] = [];
  for (let c = 0; c < compassos; c++) {
    const usarFill = padraoFill && (c + 1) % 4 === 0;
    const fonte = usarFill ? padraoFill : padraoBase;
    for (let s = 0; s < PASSOS_POR_COMPASSO; s++) {
      saida.push(fonte[s] ?? null);
    }
  }
  return saida;
}

function criarFaixaPorEventos(
  totalPassos: number,
  eventos: readonly (readonly [passo: number, notaMidi: number, duracaoPassos: number])[]
): { readonly passos: (number | null)[]; readonly duracoes: (number | null)[] } {
  const passos: (number | null)[] = new Array<number | null>(totalPassos).fill(null);
  const duracoes: (number | null)[] = new Array<number | null>(totalPassos).fill(null);
  for (const [passo, notaMidi, dur] of eventos) {
    if (passo >= 0 && passo < totalPassos) {
      passos[passo] = notaMidi;
      duracoes[passo] = dur;
    }
  }
  return { passos, duracoes };
}

function expandirPercussaoPorCompasso(
  compassos: number,
  padraoBase: readonly TipoPercussaoStep[],
  fillsPorCompasso: Readonly<Record<number, readonly TipoPercussaoStep[]>>
): TipoPercussaoStep[] {
  const saida: TipoPercussaoStep[] = [];
  for (let c = 0; c < compassos; c++) {
    const fonte = fillsPorCompasso[c] ?? padraoBase;
    for (let s = 0; s < PASSOS_POR_COMPASSO; s++) {
      saida.push(fonte[s] ?? null);
    }
  }
  return saida;
}

// Acordes MIDI de referência (oitava central C4 = 60)
const C: AcordeMidi = [48, 52, 55, 60];
const Cm7: AcordeMidi = [48, 51, 55, 58];
const Cmaj7: AcordeMidi = [48, 52, 55, 59];
const C_E: AcordeMidi = [52, 55, 60, 64];
const C7: AcordeMidi = [48, 52, 55, 58];
const D: AcordeMidi = [50, 54, 57, 62];
const Dm: AcordeMidi = [50, 53, 57, 62];
const Dm7: AcordeMidi = [50, 53, 57, 60];
const Dm_F: AcordeMidi = [53, 57, 62, 65];
const D7: AcordeMidi = [50, 54, 57, 60];
const D9: AcordeMidi = [50, 54, 57, 64];
const D_Fs: AcordeMidi = [54, 57, 62, 66];
const Eb: AcordeMidi = [51, 55, 58, 63];
const Ebm: AcordeMidi = [51, 54, 58, 63];
const Ebmaj7: AcordeMidi = [51, 55, 58, 62];
const Em: AcordeMidi = [52, 55, 59, 64];
const Em7: AcordeMidi = [52, 55, 59, 62];
const E7: AcordeMidi = [52, 56, 59, 62];
const E7sus4: AcordeMidi = [52, 57, 59, 62];
const F: AcordeMidi = [53, 57, 60, 65];
const Fm7: AcordeMidi = [53, 56, 60, 63];
const Fmaj7: AcordeMidi = [53, 57, 60, 64];
const F_A: AcordeMidi = [57, 60, 65, 69];
const F7: AcordeMidi = [53, 57, 60, 63];
const G: AcordeMidi = [55, 59, 62, 67];
const G6: AcordeMidi = [55, 59, 62, 64];
const Gm: AcordeMidi = [55, 58, 62, 67];
const Gm7: AcordeMidi = [55, 58, 62, 65];
const Gmaj7: AcordeMidi = [55, 59, 62, 66];
const G_B: AcordeMidi = [59, 62, 67, 71];
const G7: AcordeMidi = [55, 59, 62, 65];
const Am: AcordeMidi = [57, 60, 64, 69];
const Am7: AcordeMidi = [57, 60, 64, 67];
const Am9: AcordeMidi = [57, 60, 64, 71];
const A7: AcordeMidi = [57, 61, 64, 67];
const A7_Cs: AcordeMidi = [49, 55, 57, 64];
const A7sus4: AcordeMidi = [57, 62, 64, 67];
const Bb: AcordeMidi = [58, 62, 65, 70];
const Bb7: AcordeMidi = [58, 62, 65, 68];
const Bm7: AcordeMidi = [59, 62, 66, 69];
const B7: AcordeMidi = [59, 63, 66, 69];

// ============================================================================
// 11 Partituras Chiptune 16-bit Oficiais (Módulo 12 · 2.1 + Frente L3)
// ============================================================================

const PROG_MAPA_BAIRRO: readonly AcordeMidi[] = [
  F, C_E, Dm7, Am7, Bb, F_A, Gm7, C7,
  Dm7, Am7, Bb, C7, F, Dm7, Gm7, C7,
];

const PROG_BATALHA_COMUM: readonly AcordeMidi[] = [
  Em, C, D, Bm7, Em, C, Am7, B7,
  C, D, G, Em, Am7, B7, D, Em,
];

const PROG_MINI_CORRIDA: readonly AcordeMidi[] = [C, G_B, Am7, F, C, Bb, F, G7];
const PROG_MINI_ACADEMIA: readonly AcordeMidi[] = [Am, Am, F, G, Am, C, Dm7, E7];
const PROG_MINI_SONECA: readonly AcordeMidi[] = [Ebmaj7, Cm7, Fm7, Bb7, Ebmaj7, G7, Cm7, Bb7];
const PROG_MINI_REBATIDA: readonly AcordeMidi[] = [Bb, Bb7, Eb, Ebm, Bb, G7, Cm7, F7];
const PROG_SERENATA: readonly AcordeMidi[] = [
  Em7, Am7, D7, Gmaj7, Cmaj7, B7,
  Cmaj7, D7, Bm7, Em7, Am7, B7,
];

// Balada original de karaokê felino inspirada em "Baka Mitai" (kayōkyoku em Em/G, 90 BPM × 12 = 32.0s)
// Cada nota jogável de PARTITURA_SERENATA_MS (passos 12,18,24,32,38,44,52,58,64,72,78,86,92,
// 100,106,112,118,124,130,136,142,148,156,162,170,178) crava em um miado vocal expressivo!
const SERENATA_MELODIA_VOZ_GATO = criarFaixaPorEventos(12 * PASSOS_POR_COMPASSO, [
  // 1ª metade — Verso melancólico sob a lua ("Miau da ne..." mood)
  // Compasso 0 (Em7)
  [0, 67, 4], [6, 66, 2], [8, 64, 4], [12, 71, 4],
  // Compasso 1 (Am7)
  [16, 72, 2], [18, 69, 6], [24, 76, 6], [30, 74, 2],
  // Compasso 2 (D7)
  [32, 72, 4], [36, 71, 2], [38, 69, 6], [44, 66, 4],
  // Compasso 3 (Gmaj7)
  [48, 67, 4], [52, 74, 4], [56, 72, 2], [58, 71, 6],
  // Compasso 4 (Cmaj7 — saudade da tigela cheia)
  [64, 67, 4], [68, 69, 4], [72, 71, 6], [78, 72, 2],
  // Compasso 5 (B7 — crescendo dramático para o refrão)
  [80, 71, 6], [86, 69, 4], [90, 71, 2], [92, 75, 4],
  // 2ª metade — Refrão Royal Road (Cmaj7–D7–Bm7–Em7–Am7–B7 · Modo Paixão Felina!)
  // Compasso 6 (Cmaj7)
  [96, 76, 4], [100, 79, 6], [106, 76, 6],
  // Compasso 7 (D7)
  [112, 74, 4], [116, 76, 2], [118, 78, 6], [124, 74, 4],
  // Compasso 8 (Bm7)
  [128, 74, 2], [130, 71, 6], [136, 78, 6], [142, 76, 2],
  // Compasso 9 (Em7)
  [144, 74, 4], [148, 71, 8], [156, 76, 4],
  // Compasso 10 (Am7)
  [160, 74, 2], [162, 72, 6], [168, 69, 2], [170, 72, 6],
  // Compasso 11 (B7 — grande nota sustentada de karaokê com vibrato!)
  [176, 74, 2], [178, 75, 8], [186, 71, 6],
]);

// Coro de gatos de apoio (3ª/6ª dramáticas sustentadas no Modo Paixão Felina)
const SERENATA_CORO_GATOS = criarFaixaPorEventos(12 * PASSOS_POR_COMPASSO, [
  [0, 64, 8], [8, 67, 8],
  [16, 64, 8], [24, 72, 8],
  [32, 66, 8], [40, 69, 8],
  [48, 62, 8], [56, 67, 8],
  [64, 64, 8], [72, 67, 8],
  [80, 66, 8], [88, 69, 8],
  [96, 71, 6], [102, 72, 10],
  [112, 69, 6], [118, 72, 10],
  [128, 66, 6], [134, 74, 10],
  [144, 67, 6], [150, 76, 10],
  [160, 67, 6], [166, 69, 10],
  [176, 66, 6], [182, 71, 10],
]);

const NOTAS_MIADO_SERENATA_POR_COMPASSO: readonly (readonly [number, number, number])[] = [
  // [faixa 0: Miado Agudo, faixa 1: Ronrom Grave, faixa 2: Uivo Dramático]
  [76, 59, 71], // 0: Em7
  [76, 57, 72], // 1: Am7
  [78, 62, 74], // 2: D7
  [79, 59, 74], // 3: Gmaj7
  [79, 60, 71], // 4: Cmaj7
  [78, 59, 75], // 5: B7
  [79, 60, 76], // 6: Cmaj7 (refrão)
  [78, 62, 74], // 7: D7 (refrão)
  [78, 59, 74], // 8: Bm7 (refrão)
  [79, 64, 76], // 9: Em7 (refrão)
  [76, 60, 72], // 10: Am7 (refrão)
  [78, 59, 75], // 11: B7 (clímax final)
];

/**
 * Devolve uma nota MIDI afinada no acorde atual de `bgm_serenata_telhado` (`32.000 ms`)
 * para o miado cantado pelo jogador nas faixas `0` (agudo), `1` (grave) e `2` (uivo).
 */
export function obterNotaMiadoSerenata(tempoDecorridoMs: number, faixa: 0 | 1 | 2): number {
  const durLoopMs = 32_000;
  const pos = ((tempoDecorridoMs % durLoopMs) + durLoopMs) % durLoopMs;
  const compasso = Math.min(11, Math.floor((pos / durLoopMs) * 12));
  return NOTAS_MIADO_SERENATA_POR_COMPASSO[compasso]![faixa];
}
const PROG_MINI_PESCA: readonly AcordeMidi[] = [Am9, D9, Fmaj7, Em7, Am9, G6, Fmaj7, E7sus4];

const PROG_CHEFE_F1: readonly AcordeMidi[] = [
  Dm, A7_Cs, Dm, Gm, Bb, A7, Gm, A7,
  Bb, C, F, Dm, Gm, Dm_F, E7, A7,
];

const PROG_CHEFE_F2: readonly AcordeMidi[] = [
  Dm, Eb, Dm, C, Bb, A7, Gm, A7,
  Bb, C, Dm, F, Gm, Eb, A7sus4, A7,
];

const PROG_EPILOGO: readonly AcordeMidi[] = [
  G, D_Fs, Em7, Bm7, C, G_B, Am7, D7,
  C, D7, Bm7, Em7, Am7, D7, G, D7,
];

export const CATALOGO_BGM: Readonly<Record<CodigoBgm, PartituraBgm>> = {
  bgm_mapa_bairro: {
    id: "bgm_mapa_bairro",
    tonalidade: "F",
    bpmBase: 114,
    compassos: 16,
    passosPorCompasso: PASSOS_POR_COMPASSO,
    filtroBaseHz: 6200,
    canais: {
      melodia: {
        onda: "pulse25",
        ganho: 0.14,
        duracaoPassos: 2,
        passos: expandirMotivo(
          PROG_MAPA_BAIRRO,
          [0, null, 2, null, 3, null, 2, null, 1, null, 2, 3, 2, null, 0, null],
          12
        ),
      },
      harmonia: {
        onda: "square",
        ganho: 0.06,
        duracaoPassos: 1,
        passos: expandirMotivo(
          PROG_MAPA_BAIRRO,
          [null, null, 1, null, null, null, 2, null, null, null, 1, null, null, null, 3, null],
          0
        ),
      },
      baixo: {
        onda: "triangle",
        ganho: 0.22,
        duracaoPassos: 2,
        passos: expandirBaixo(
          PROG_MAPA_BAIRRO,
          ["R", null, null, null, "3", null, null, null, "5", null, null, null, "3", null, "5", null],
          -12
        ),
      },
      percussao: {
        ganho: 0.09,
        passos: expandirPercussao(
          16,
          ["kick", null, "shaker", null, "rim", null, "shaker", null, "kick", null, "shaker", "shaker", "rim", null, "shaker", null]
        ),
      },
    },
  },

  bgm_batalha_comum: {
    id: "bgm_batalha_comum",
    tonalidade: "Em",
    bpmBase: 138,
    compassos: 16,
    passosPorCompasso: PASSOS_POR_COMPASSO,
    filtroBaseHz: 8000,
    suportaHoraDaRacao: true,
    canais: {
      melodia: {
        onda: "pulse25",
        ganho: 0.15,
        duracaoPassos: 1.5,
        passos: expandirMotivo(
          PROG_BATALHA_COMUM,
          [0, null, 1, 2, null, 3, 2, null, 4, null, 3, 2, 1, null, 2, null],
          12
        ),
      },
      harmonia: {
        onda: "pulse12",
        ganho: 0.075,
        duracaoPassos: 1,
        passos: expandirMotivo(
          PROG_BATALHA_COMUM,
          [0, 1, 2, 1, 0, 1, 2, 1, 0, 2, 3, 2, 0, 1, 2, 3],
          0
        ),
      },
      baixo: {
        onda: "triangle",
        ganho: 0.24,
        duracaoPassos: 1.5,
        passos: expandirBaixo(
          PROG_BATALHA_COMUM,
          ["R", null, "R", null, "5", null, "R", null, "O", null, "5", null, "R", null, "5", null],
          -12
        ),
      },
      percussao: {
        ganho: 0.14,
        passos: expandirPercussao(
          16,
          ["kick", null, "hat", null, "snare", null, "hat", "hat", "kick", "kick", "hat", null, "snare", null, "hat", null],
          ["kick", null, "hat", null, "snare", null, "hat", null, "kick", "snare", "kick", "snare", "snare", "snare", "hat", "snare"]
        ),
      },
    },
    modulacaoPeriodo: {
      filtroDiaHz: 8000,
      filtroNoiteHz: 2200,
      harmoniaNoitePassos: expandirMotivo(
        PROG_BATALHA_COMUM,
        [3, null, 2, 3, 1, null, 3, null, 4, null, 3, 2, 3, null, 1, null],
        12
      ),
    },
  },

  bgm_mini_corrida: {
    id: "bgm_mini_corrida",
    tonalidade: "C",
    bpmBase: 152,
    compassos: 8,
    passosPorCompasso: PASSOS_POR_COMPASSO,
    filtroBaseHz: 7600,
    canais: {
      melodia: {
        onda: "pulse25",
        ganho: 0.14,
        duracaoPassos: 1,
        passos: expandirMotivo(
          PROG_MINI_CORRIDA,
          [0, null, 2, 3, null, 2, 4, null, 3, 2, 1, null, 2, null, 0, null],
          12
        ),
      },
      harmonia: {
        onda: "square",
        ganho: 0.065,
        duracaoPassos: 1,
        passos: expandirMotivo(
          PROG_MINI_CORRIDA,
          [null, null, 1, null, null, null, 2, null, null, null, 1, null, null, null, 2, null],
          0
        ),
      },
      baixo: {
        onda: "triangle",
        ganho: 0.23,
        duracaoPassos: 1.5,
        passos: expandirBaixo(
          PROG_MINI_CORRIDA,
          ["R", null, "3", null, "5", null, "O", null, "R", null, "5", null, "3", null, "5", null],
          -12
        ),
      },
      percussao: {
        ganho: 0.13,
        passos: expandirPercussao(
          8,
          ["kick", "hat", "hat", "hat", "snare", "hat", "hat", "hat", "kick", "hat", "hat", "hat", "snare", "hat", "kick", "hat"]
        ),
      },
    },
    camadaEspecial: {
      descricao: "Arrancada Felina 2x: arpejo turbo 16th +6% BPM",
      deltaBpmPercent: 6,
      padraoExtra: expandirMotivo(
        PROG_MINI_CORRIDA,
        [0, 1, 2, 3, 4, 3, 2, 1, 0, 1, 2, 3, 4, 3, 2, 1],
        12
      ),
    },
  },

  bgm_mini_academia: {
    id: "bgm_mini_academia",
    tonalidade: "Am",
    bpmBase: 128,
    compassos: 8, // 15.0s exatos (2x nos 30s)
    passosPorCompasso: PASSOS_POR_COMPASSO,
    filtroBaseHz: 5400,
    canais: {
      melodia: {
        onda: "sawtooth",
        ganho: 0.12,
        duracaoPassos: 2,
        passos: expandirMotivo(
          PROG_MINI_ACADEMIA,
          [0, null, null, 0, null, null, 2, null, 3, null, 2, null, 1, null, 2, null],
          12
        ),
      },
      harmonia: {
        onda: "pulse25",
        ganho: 0.08,
        duracaoPassos: 1.5,
        passos: expandirMotivo(
          PROG_MINI_ACADEMIA,
          [0, null, null, null, 2, null, null, null, 0, null, 2, null, 3, null, null, null],
          0
        ),
      },
      baixo: {
        onda: "triangle",
        ganho: 0.25,
        duracaoPassos: 1,
        passos: expandirBaixo(
          PROG_MINI_ACADEMIA,
          ["R", null, "O", null, "R", null, "O", null, "R", null, "O", null, "5", null, "O", null],
          -12
        ),
      },
      percussao: {
        ganho: 0.15,
        passos: expandirPercussao(
          8,
          ["kick", null, "hat", null, "clap", null, "hat", null, "kick", null, "hat", null, "clap", null, "hat", "hat"]
        ),
      },
    },
    camadaEspecial: {
      descricao: "NO PAIN, NO SACHÊ! Últimos 4s: riff dobrado + rufada 16th +10% BPM",
      deltaBpmPercent: 10,
      padraoExtra: expandirMotivo(
        PROG_MINI_ACADEMIA,
        [0, 2, 0, 2, 3, 2, 3, 4, 0, 2, 0, 2, 4, 3, 2, 3],
        12
      ),
      percussaoExtra: expandirPercussao(
        8,
        ["kick", "snare", "hat", "snare", "clap", "snare", "hat", "snare", "kick", "snare", "hat", "snare", "clap", "snare", "snare", "snare"]
      ),
    },
  },

  bgm_mini_soneca: {
    id: "bgm_mini_soneca",
    tonalidade: "Eb",
    bpmBase: 96,
    compassos: 8, // 20.0s exatos
    passosPorCompasso: PASSOS_POR_COMPASSO,
    filtroBaseHz: 3600,
    canais: {
      melodia: {
        onda: "sine",
        ganho: 0.15,
        duracaoPassos: 3,
        vibratoHz: 4.5,
        passos: expandirMotivo(
          PROG_MINI_SONECA,
          [2, null, null, null, 3, null, 2, null, null, null, 1, null, 0, null, null, null],
          12
        ),
      },
      harmonia: {
        onda: "sine",
        ganho: 0.08,
        duracaoPassos: 2,
        passos: expandirMotivo(
          PROG_MINI_SONECA,
          [0, null, null, 2, null, null, 1, null, null, null, 3, null, null, 2, null, null],
          0
        ),
      },
      baixo: {
        onda: "triangle",
        ganho: 0.2,
        duracaoPassos: 3,
        passos: expandirBaixo(
          PROG_MINI_SONECA,
          ["R", null, null, null, null, null, "5", null, "R", null, null, null, null, null, "5", null],
          -12
        ),
      },
      percussao: {
        ganho: 0.055,
        passos: expandirPercussao(
          8,
          ["shaker", null, null, "shaker", null, null, "rim", null, "shaker", null, null, "shaker", "rim", null, null, null]
        ),
      },
    },
    camadaEspecial: {
      descricao: "Alerta < 35%: filtro low-pass 1400 Hz + arpejo hipnótico -6% BPM",
      deltaBpmPercent: -6,
      filtroHz: 1400,
      padraoExtra: expandirMotivo(
        PROG_MINI_SONECA,
        [3, null, 1, null, 2, null, 0, null, 3, null, 1, null, 2, null, 0, null],
        12
      ),
    },
  },

  bgm_mini_rebatida: {
    id: "bgm_mini_rebatida",
    tonalidade: "Bb",
    bpmBase: 132,
    compassos: 8,
    passosPorCompasso: PASSOS_POR_COMPASSO,
    filtroBaseHz: 6800,
    canais: {
      melodia: {
        onda: "square",
        ganho: 0.12,
        duracaoPassos: 2,
        vibratoHz: 5.5,
        passos: expandirMotivo(
          PROG_MINI_REBATIDA,
          [0, null, 1, null, 2, null, 3, null, null, null, 2, null, null, null, null, null],
          12
        ),
      },
      harmonia: {
        onda: "pulse12",
        ganho: 0.07,
        duracaoPassos: 1,
        passos: expandirMotivo(
          PROG_MINI_REBATIDA,
          [null, null, null, null, 0, 1, 2, null, null, null, null, null, 2, 1, 0, null],
          0
        ),
      },
      baixo: {
        onda: "triangle",
        ganho: 0.22,
        duracaoPassos: 2,
        passos: expandirBaixo(
          PROG_MINI_REBATIDA,
          ["R", null, null, null, "3", null, null, null, "5", null, null, null, "O", null, "5", null],
          -12
        ),
      },
      percussao: {
        ganho: 0.12,
        passos: expandirPercussao(
          8,
          ["kick", null, "hat", null, "rim", null, "hat", null, "kick", null, "hat", null, "rim", null, "hat", "hat"]
        ),
      },
    },
    camadaEspecial: {
      descricao: "Combo Fever >= 3: arpejo triunfante de órgão + percussão de torcida",
      padraoExtra: expandirMotivo(
        PROG_MINI_REBATIDA,
        [0, null, 2, null, 3, null, 4, null, 3, null, 4, null, 2, 3, 4, null],
        12
      ),
      percussaoExtra: expandirPercussao(
        8,
        ["kick", null, "clap", null, "snare", null, "clap", "clap", "kick", null, "clap", null, "snare", "clap", "hat", "clap"]
      ),
    },
  },

  bgm_serenata_telhado: {
    id: "bgm_serenata_telhado",
    tonalidade: "Em",
    bpmBase: 90,
    compassos: 12, // 90 BPM × 12 compassos (4/4) = 32.0s cravados!
    passosPorCompasso: PASSOS_POR_COMPASSO,
    filtroBaseHz: 6200,
    canais: {
      melodia: {
        onda: "sawtooth",
        timbre: "miado_gato",
        ganho: 0.2,
        duracaoPassos: 4,
        duracoesPassos: SERENATA_MELODIA_VOZ_GATO.duracoes,
        vibratoHz: 5.5,
        passos: SERENATA_MELODIA_VOZ_GATO.passos,
      },
      harmonia: {
        onda: "sine",
        timbre: "piano_eletrico",
        ganho: 0.085,
        duracaoPassos: 4.5,
        passos: expandirMotivo(
          PROG_SERENATA,
          [0, null, 1, null, 2, null, 3, null, 1, null, 2, null, 3, null, 2, null],
          0
        ),
      },
      baixo: {
        onda: "triangle",
        timbre: "baixo_quente",
        ganho: 0.21,
        duracaoPassos: 5,
        passos: expandirBaixo(
          PROG_SERENATA,
          ["R", null, null, null, null, null, "5", null, "O", null, null, null, "5", null, "3", null],
          -12
        ),
      },
      percussao: {
        ganho: 0.075,
        passos: expandirPercussaoPorCompasso(
          12,
          ["kick", null, "shaker", null, "rim", null, "shaker", null, "kick", null, "kick", null, "snare", null, "shaker", null],
          {
            5: ["kick", null, "shaker", null, "snare", null, "shaker", null, "kick", null, "snare", "snare", "snare", null, "snare", "kick"],
            11: ["kick", null, "shaker", null, "snare", null, "shaker", null, "kick", "snare", null, "snare", "snare", null, "rim", null],
          }
        ),
      },
    },
    camadaEspecial: {
      descricao: "Modo Paixão Felina: coro dramático de gatos + levada de balada karaokê",
      filtroHz: 7200,
      timbreExtra: "coro_gatos",
      ganhoExtra: 0.11,
      duracoesExtra: SERENATA_CORO_GATOS.duracoes,
      padraoExtra: SERENATA_CORO_GATOS.passos,
      percussaoExtra: expandirPercussaoPorCompasso(
        12,
        ["kick", null, "hat", null, "snare", null, "hat", "shaker", "kick", null, "kick", "hat", "snare", null, "hat", "shaker"],
        {
          5: ["kick", null, "hat", null, "snare", null, "hat", null, "kick", null, "snare", "snare", "snare", "snare", "kick", "snare"],
          11: ["kick", null, "hat", null, "snare", null, "hat", null, "kick", "snare", "kick", "snare", "snare", null, "clap", null],
        }
      ),
    },
  },

  bgm_mini_pesca: {
    id: "bgm_mini_pesca",
    tonalidade: "Am",
    bpmBase: 108,
    compassos: 8,
    passosPorCompasso: PASSOS_POR_COMPASSO,
    filtroBaseHz: 3200,
    canais: {
      melodia: {
        onda: "sine",
        ganho: 0.12,
        duracaoPassos: 1,
        passos: expandirMotivo(
          PROG_MINI_PESCA,
          [0, null, null, null, null, null, 3, null, null, null, null, null, 2, null, null, null],
          12
        ),
      },
      harmonia: {
        onda: "sine",
        ganho: 0.055,
        duracaoPassos: 4,
        passos: expandirMotivo(
          PROG_MINI_PESCA,
          [2, null, null, null, null, null, null, null, 3, null, null, null, null, null, null, null],
          0
        ),
      },
      baixo: {
        onda: "triangle",
        ganho: 0.18,
        duracaoPassos: 3,
        passos: expandirBaixo(
          PROG_MINI_PESCA,
          ["R", null, null, null, null, null, null, null, "5", null, null, null, null, null, null, null],
          -12
        ),
      },
      percussao: {
        ganho: 0.04,
        passos: expandirPercussao(
          8,
          [null, null, null, null, "shaker", null, null, null, null, null, null, null, "shaker", null, null, null]
        ),
      },
    },
    camadaEspecial: {
      descricao: "Micro Cabo-de-Guerra 4s: Ch4 frenético + ostinato +15% BPM",
      deltaBpmPercent: 15,
      filtroHz: 6800,
      padraoExtra: expandirMotivo(
        PROG_MINI_PESCA,
        [0, 2, 3, 2, 0, 2, 3, 2, 0, 3, 4, 3, 0, 2, 3, 2],
        0
      ),
      percussaoExtra: expandirPercussao(
        8,
        ["kick", "hat", "snare", "hat", "kick", "hat", "snare", "hat", "kick", "kick", "snare", "hat", "kick", "snare", "snare", "hat"]
      ),
    },
  },

  bgm_chefe_fase1: {
    id: "bgm_chefe_fase1",
    tonalidade: "Dm",
    bpmBase: 124,
    compassos: 16,
    passosPorCompasso: PASSOS_POR_COMPASSO,
    filtroBaseHz: 5600,
    canais: {
      melodia: {
        onda: "sawtooth",
        ganho: 0.13,
        duracaoPassos: 2.5,
        passos: expandirMotivo(
          PROG_CHEFE_F1,
          [0, null, null, 2, 1, null, 0, null, 3, null, null, 2, 1, null, 2, null],
          12
        ),
      },
      harmonia: {
        onda: "pulse12",
        ganho: 0.075,
        duracaoPassos: 1,
        passos: expandirMotivo(
          PROG_CHEFE_F1,
          [0, null, 2, null, 1, null, 2, null, 0, null, 3, null, 2, null, 1, null],
          0
        ),
      },
      baixo: {
        onda: "triangle",
        ganho: 0.25,
        duracaoPassos: 2,
        passos: expandirBaixo(
          PROG_CHEFE_F1,
          ["R", null, null, null, "5", null, null, null, "R", null, "3", null, "5", null, null, null],
          -12
        ),
      },
      percussao: {
        ganho: 0.15,
        passos: expandirPercussao(
          16,
          ["timpani", null, null, null, "snare", null, "snare", null, "timpani", null, "timpani", null, "snare", null, "hat", "snare"]
        ),
      },
    },
  },

  bgm_chefe_fase2: {
    id: "bgm_chefe_fase2",
    tonalidade: "Dm",
    bpmBase: 160,
    compassos: 16, // 24.0s exatos
    passosPorCompasso: PASSOS_POR_COMPASSO,
    filtroBaseHz: 7800,
    acordeSuspensoMidi: [50, 57, 62, 65, 69], // D3-A3-D4-F4-A4
    canais: {
      melodia: {
        onda: "sawtooth",
        ganho: 0.14,
        duracaoPassos: 1.5,
        vibratoHz: 6,
        passos: expandirMotivo(
          PROG_CHEFE_F2,
          [0, null, 2, 3, 4, null, 3, 2, 1, null, 2, 1, 0, null, 3, null],
          12
        ),
      },
      harmonia: {
        onda: "square",
        ganho: 0.075,
        duracaoPassos: 1,
        vibratoHz: 5,
        passos: expandirMotivo(
          PROG_CHEFE_F2,
          [0, 1, 2, 3, 2, 1, 0, 2, 3, 2, 1, 0, 1, 2, 3, 4],
          0
        ),
      },
      baixo: {
        onda: "triangle",
        ganho: 0.26,
        duracaoPassos: 1,
        passos: expandirBaixo(
          PROG_CHEFE_F2,
          ["R", "R", "O", null, "R", "R", "5", null, "R", "R", "O", null, "5", "5", "3", null],
          -12
        ),
      },
      percussao: {
        ganho: 0.16,
        passos: expandirPercussao(
          16,
          ["kick", "kick", "hat", "kick", "snare", null, "hat", "kick", "kick", "kick", "hat", "kick", "snare", "kick", "snare", "hat"],
          ["timpani", "kick", "snare", "kick", "snare", "snare", "timpani", "snare", "kick", "snare", "kick", "snare", "snare", "snare", "timpani", "snare"]
        ),
      },
    },
  },

  bgm_epilogo_cozinha: {
    id: "bgm_epilogo_cozinha",
    tonalidade: "G",
    bpmBase: 118,
    compassos: 16,
    passosPorCompasso: PASSOS_POR_COMPASSO,
    filtroBaseHz: 6400,
    canais: {
      melodia: {
        onda: "sine",
        ganho: 0.16,
        duracaoPassos: 2,
        passos: expandirMotivo(
          PROG_EPILOGO,
          [2, null, 3, null, 4, null, 3, null, 2, null, 1, null, 0, null, 2, null],
          12
        ),
      },
      harmonia: {
        onda: "pulse25",
        ganho: 0.055,
        duracaoPassos: 1.5,
        passos: expandirMotivo(
          PROG_EPILOGO,
          [null, null, 0, null, 1, null, 2, null, null, null, 2, null, 1, null, 0, null],
          0
        ),
      },
      baixo: {
        onda: "triangle",
        ganho: 0.2,
        duracaoPassos: 2,
        passos: expandirBaixo(
          PROG_EPILOGO,
          ["R", null, null, null, "5", null, null, null, "R", null, null, null, "5", null, "3", null],
          -12
        ),
      },
      percussao: {
        ganho: 0.075,
        passos: expandirPercussao(
          16,
          ["kick", null, "shaker", null, "clap", null, "shaker", null, "kick", null, "shaker", null, "clap", null, "shaker", null]
        ),
      },
    },
  },
};

export const CODIGOS_BGM: readonly CodigoBgm[] = Object.keys(CATALOGO_BGM) as CodigoBgm[];

export function resolverBgmPorClimaMinigame(clima: ClimaMusicalMinigame): CodigoBgm {
  return MAPA_CLIMA_PARA_BGM[clima];
}

export function ehCodigoBgm(valor: string): valor is CodigoBgm {
  return valor in CATALOGO_BGM;
}

// ============================================================================
// 58 Receitas Procedurais de SFX (Módulo 12 · 2.2)
// ============================================================================

function tom(
  atrasoSeg: number,
  duracaoSeg: number,
  onda: FormaOndaSynth,
  freqInicialHz: number,
  ganho: number,
  freqFinalHz?: number,
  filtroHz?: number
): SegmentoToneSfx {
  return {
    atrasoSeg,
    duracaoSeg,
    onda,
    freqInicialHz,
    ganho,
    ...(freqFinalHz !== undefined ? { freqFinalHz } : {}),
    ...(filtroHz !== undefined ? { filtroHz } : {}),
  };
}

function arpejo(
  notasHz: readonly number[],
  passoSeg: number,
  duracaoNotaSeg: number,
  onda: FormaOndaSynth,
  ganho: number,
  filtroHz?: number
): SegmentoToneSfx[] {
  return notasHz.map((hz, i) =>
    tom(i * passoSeg, duracaoNotaSeg, onda, hz, ganho, undefined, filtroHz)
  );
}

export const CATALOGO_SFX: Readonly<Record<CodigoSfx, ReceitaSfx>> = {
  // --- Combate, Combos & VFX (20) ---
  sfx_ataque_arranhao: {
    id: "sfx_ataque_arranhao",
    prioridade: "combate",
    segmentos: [
      tom(0, 0.09, "noise", 1600, 0.24, 520, 2400),
      tom(0.015, 0.08, "sawtooth", 440, 0.14, 150, 1800),
    ],
  },
  sfx_critico_impacto: {
    id: "sfx_critico_impacto",
    prioridade: "combate",
    segmentos: [
      tom(0, 0.06, "square", 720, 0.22, 180),
      tom(0.02, 0.16, "noise", 2200, 0.28, 300, 3200),
      tom(0.06, 0.14, "pulse25", 988, 0.16, 1318),
    ],
  },
  sfx_esquiva_whoosh: {
    id: "sfx_esquiva_whoosh",
    prioridade: "combate",
    segmentos: [
      tom(0, 0.12, "noise", 700, 0.18, 2200, 1800),
      tom(0.02, 0.1, "sine", 340, 0.1, 680),
    ],
  },
  sfx_tampa_clang: {
    id: "sfx_tampa_clang",
    prioridade: "combate",
    segmentos: [
      tom(0, 0.18, "square", 860, 0.2, 620, 3000),
      tom(0, 0.22, "triangle", 1290, 0.16, 1020),
      tom(0, 0.06, "noise", 3000, 0.18, 900, 3600),
    ],
  },
  sfx_escudo_quebrado: {
    id: "sfx_escudo_quebrado",
    prioridade: "combate",
    segmentos: [
      tom(0, 0.14, "noise", 3200, 0.24, 900, 4200),
      ...arpejo([1320, 990, 740, 520], 0.032, 0.08, "pulse12", 0.14),
    ],
  },
  sfx_afiar_garras: {
    id: "sfx_afiar_garras",
    prioridade: "combate",
    segmentos: [
      tom(0, 0.07, "sawtooth", 520, 0.12, 1040, 2600),
      tom(0.08, 0.09, "sawtooth", 660, 0.14, 1320, 3000),
    ],
  },
  sfx_cochilo_ronrono: {
    id: "sfx_cochilo_ronrono",
    prioridade: "combate",
    segmentos: [
      tom(0, 0.22, "triangle", 190, 0.15, 220, 600),
      tom(0.14, 0.2, "sine", 440, 0.1, 554),
    ],
  },
  sfx_especial_corte: {
    id: "sfx_especial_corte",
    prioridade: "combate",
    segmentos: [
      tom(0, 0.11, "sawtooth", 920, 0.18, 220, 3200),
      tom(0.06, 0.14, "noise", 2600, 0.24, 480, 3400),
      tom(0.1, 0.12, "pulse25", 1175, 0.16, 587),
    ],
  },
  sfx_especial_lata_sonica: {
    id: "sfx_especial_lata_sonica",
    prioridade: "combate",
    segmentos: [
      tom(0, 0.1, "noise", 1200, 0.16, 2600, 2400),
      tom(0.05, 0.18, "square", 640, 0.18, 960, 2800),
      tom(0.16, 0.18, "triangle", 1120, 0.18, 420),
    ],
  },
  sfx_especial_magia: {
    id: "sfx_especial_magia",
    prioridade: "combate",
    segmentos: [
      ...arpejo([392, 466, 587, 698, 880], 0.04, 0.12, "sine", 0.13),
      tom(0.08, 0.22, "sawtooth", 240, 0.1, 160, 900),
    ],
  },
  sfx_cura_sache: {
    id: "sfx_cura_sache",
    prioridade: "combate",
    segmentos: arpejo([523, 659, 784, 1046], 0.055, 0.14, "triangle", 0.16),
  },
  sfx_susto_miado: {
    id: "sfx_susto_miado",
    prioridade: "combate",
    segmentos: [
      tom(0, 0.08, "pulse25", 540, 0.18, 980, 2800),
      tom(0.08, 0.11, "pulse25", 980, 0.14, 620, 2200),
    ],
  },
  sfx_inversao_flanco: {
    id: "sfx_inversao_flanco",
    prioridade: "combate",
    segmentos: [
      tom(0, 0.14, "triangle", 280, 0.16, 760),
      tom(0.12, 0.12, "triangle", 760, 0.14, 420),
    ],
  },
  sfx_peso_pesado: {
    id: "sfx_peso_pesado",
    prioridade: "combate",
    segmentos: [
      tom(0, 0.16, "triangle", 140, 0.28, 52, 420),
      tom(0, 0.1, "square", 110, 0.16, 65, 380),
    ],
  },
  sfx_combo_cutin: {
    id: "sfx_combo_cutin",
    prioridade: "combo",
    segmentos: [
      ...arpejo([523, 659, 784, 1046], 0.045, 0.14, "pulse25", 0.18),
      tom(0, 0.12, "noise", 1800, 0.14, 600, 2600),
    ],
  },
  sfx_combo_impacto: {
    id: "sfx_combo_impacto",
    prioridade: "combo",
    segmentos: [
      tom(0, 0.2, "triangle", 180, 0.3, 48, 500),
      tom(0, 0.18, "noise", 2800, 0.28, 280, 3600),
      tom(0.04, 0.16, "sawtooth", 880, 0.18, 220, 2400),
    ],
  },
  sfx_combo_final_fanfarra: {
    id: "sfx_combo_final_fanfarra",
    prioridade: "boss_vip",
    segmentos: [
      ...arpejo([392, 523, 659, 784, 1046, 1318], 0.065, 0.22, "sawtooth", 0.17, 3600),
      tom(0.38, 0.35, "triangle", 130, 0.28, 65, 500),
    ],
  },
  sfx_turno_dia_noite: {
    id: "sfx_turno_dia_noite",
    prioridade: "combate",
    segmentos: [
      tom(0, 0.2, "sine", 440, 0.14, 660),
      tom(0.12, 0.22, "triangle", 660, 0.14, 523),
    ],
  },
  sfx_troca_lente: {
    id: "sfx_troca_lente",
    prioridade: "ui",
    segmentos: [
      tom(0, 0.045, "sine", 820, 0.11, 1180),
      tom(0.045, 0.05, "triangle", 1040, 0.09, 740),
    ],
  },
  sfx_vitoria_fanfarra: {
    id: "sfx_vitoria_fanfarra",
    prioridade: "combo",
    segmentos: [
      tom(0, 0.1, "pulse25", 523, 0.16),
      tom(0.11, 0.1, "pulse25", 659, 0.16),
      tom(0.22, 0.1, "pulse25", 784, 0.16),
      tom(0.34, 0.36, "pulse25", 1046, 0.2),
      tom(0.34, 0.36, "triangle", 523, 0.16),
    ],
  },

  // --- Chefe Final VIP & Epílogo (10) ---
  sfx_chefe_carga: {
    id: "sfx_chefe_carga",
    prioridade: "boss_vip",
    segmentos: [
      tom(0, 0.28, "sawtooth", 146, 0.18, 293, 1200),
      tom(0.14, 0.2, "pulse12", 293, 0.14, 440, 1800),
    ],
  },
  sfx_miado_chefao: {
    id: "sfx_miado_chefao",
    prioridade: "boss_vip",
    segmentos: [
      tom(0, 0.22, "sawtooth", 240, 0.24, 130, 1600),
      tom(0.06, 0.26, "square", 180, 0.18, 95, 1100),
      tom(0.04, 0.18, "noise", 1400, 0.18, 300, 1800),
    ],
  },
  sfx_selo_quebrado: {
    id: "sfx_selo_quebrado",
    prioridade: "boss_vip",
    segmentos: [
      tom(0, 0.18, "noise", 3600, 0.28, 700, 4600),
      ...arpejo([1480, 1108, 880, 587], 0.04, 0.12, "square", 0.18),
    ],
  },
  sfx_fase2_despertar: {
    id: "sfx_fase2_despertar",
    prioridade: "boss_vip",
    segmentos: [
      tom(0, 0.4, "sawtooth", 110, 0.24, 293, 1900),
      tom(0.18, 0.36, "square", 220, 0.2, 587, 2600),
      tom(0.32, 0.25, "noise", 2000, 0.22, 400, 2800),
    ],
  },
  sfx_miado_rei_furioso: {
    id: "sfx_miado_rei_furioso",
    prioridade: "boss_vip",
    segmentos: [
      tom(0, 0.25, "sawtooth", 311, 0.26, 110, 2400),
      tom(0.05, 0.28, "square", 622, 0.18, 220, 2600),
      tom(0.08, 0.24, "noise", 3000, 0.26, 260, 3600),
    ],
  },
  sfx_record_scratch: {
    id: "sfx_record_scratch",
    prioridade: "boss_vip",
    segmentos: [
      tom(0, 0.08, "sawtooth", 960, 0.22, 220, 2600),
      tom(0.07, 0.11, "noise", 3200, 0.28, 420, 3400),
      tom(0.09, 0.09, "sawtooth", 420, 0.2, 110, 1400),
    ],
  },
  sfx_porta_creeak: {
    id: "sfx_porta_creeak",
    prioridade: "boss_vip",
    segmentos: [
      tom(0, 0.18, "sawtooth", 290, 0.12, 410, 1200),
      tom(0.16, 0.22, "sawtooth", 390, 0.1, 250, 1000),
    ],
  },
  sfx_passos_crianca: {
    id: "sfx_passos_crianca",
    prioridade: "boss_vip",
    segmentos: [
      tom(0, 0.05, "triangle", 190, 0.16, 95, 500),
      tom(0.14, 0.05, "triangle", 210, 0.16, 100, 500),
      tom(0.28, 0.05, "triangle", 195, 0.16, 95, 500),
      tom(0.42, 0.05, "triangle", 215, 0.16, 105, 500),
    ],
  },
  sfx_brilho_sardinha: {
    id: "sfx_brilho_sardinha",
    prioridade: "boss_vip",
    segmentos: arpejo([784, 988, 1175, 1568, 1976], 0.055, 0.18, "sine", 0.16),
  },
  sfx_latido_chrono_feliz: {
    id: "sfx_latido_chrono_feliz",
    prioridade: "boss_vip",
    segmentos: [
      tom(0, 0.075, "pulse25", 240, 0.18, 420, 1600),
      tom(0.11, 0.09, "pulse25", 280, 0.2, 490, 1800),
    ],
  },

  // --- Minigames (15) ---
  sfx_mini_start: {
    id: "sfx_mini_start",
    prioridade: "combo",
    segmentos: arpejo([440, 554, 659, 880], 0.07, 0.14, "pulse25", 0.16),
  },
  sfx_mini_hit_bom: {
    id: "sfx_mini_hit_bom",
    prioridade: "combate",
    segmentos: [tom(0, 0.08, "triangle", 587, 0.16, 740)],
  },
  sfx_mini_hit_perfeito: {
    id: "sfx_mini_hit_perfeito",
    prioridade: "combate",
    segmentos: arpejo([784, 1175], 0.035, 0.1, "pulse25", 0.17),
  },
  sfx_mini_erro: {
    id: "sfx_mini_erro",
    prioridade: "combate",
    segmentos: [tom(0, 0.14, "sawtooth", 190, 0.16, 120, 850)],
  },
  sfx_mini_combo_fever: {
    id: "sfx_mini_combo_fever",
    prioridade: "combo",
    segmentos: arpejo([587, 740, 880, 1175, 1480], 0.045, 0.14, "pulse25", 0.17),
  },
  sfx_mini_rank_b: {
    id: "sfx_mini_rank_b",
    prioridade: "combo",
    segmentos: arpejo([392, 494, 587], 0.09, 0.18, "triangle", 0.17),
  },
  sfx_mini_rank_a: {
    id: "sfx_mini_rank_a",
    prioridade: "combo",
    segmentos: arpejo([440, 554, 659, 880], 0.08, 0.2, "pulse25", 0.18),
  },
  sfx_mini_rank_s: {
    id: "sfx_mini_rank_s",
    prioridade: "combo",
    segmentos: [
      ...arpejo([523, 659, 784, 1046, 1318], 0.07, 0.24, "pulse25", 0.19),
      tom(0.28, 0.34, "sine", 1568, 0.14),
    ],
  },
  sfx_buzina_susto: {
    id: "sfx_buzina_susto",
    prioridade: "combate",
    segmentos: [
      tom(0, 0.12, "sawtooth", 420, 0.16, 415, 1800),
      tom(0, 0.12, "sawtooth", 528, 0.14, 522, 1800),
      tom(0.15, 0.12, "sawtooth", 420, 0.16, 415, 1800),
    ],
  },
  sfx_peso_pose: {
    id: "sfx_peso_pose",
    prioridade: "combo",
    segmentos: [
      tom(0, 0.14, "triangle", 150, 0.22, 85, 500),
      ...arpejo([440, 659, 880], 0.05, 0.16, "sawtooth", 0.14, 2400),
    ],
  },
  sfx_ronco_sono: {
    id: "sfx_ronco_sono",
    prioridade: "combate",
    segmentos: [tom(0, 0.28, "sawtooth", 115, 0.12, 88, 380)],
  },
  sfx_homerun_patada: {
    id: "sfx_homerun_patada",
    prioridade: "combo",
    segmentos: [
      tom(0, 0.05, "noise", 2400, 0.24, 800, 3200),
      tom(0.02, 0.18, "pulse25", 660, 0.2, 1320),
    ],
  },
  sfx_vizinho_xo: {
    id: "sfx_vizinho_xo",
    prioridade: "combate",
    segmentos: [
      tom(0, 0.1, "sawtooth", 220, 0.18, 175, 1000),
      tom(0.11, 0.12, "square", 175, 0.16, 140, 900),
    ],
  },
  sfx_respingo_agua: {
    id: "sfx_respingo_agua",
    prioridade: "combate",
    segmentos: [
      tom(0, 0.16, "noise", 1900, 0.18, 700, 2600),
      tom(0.03, 0.1, "sine", 520, 0.1, 860),
    ],
  },
  sfx_peixe_fisgado: {
    id: "sfx_peixe_fisgado",
    prioridade: "combo",
    segmentos: arpejo([587, 784, 1046, 1318], 0.045, 0.14, "triangle", 0.18),
  },

  // --- UI, Mapa, Exceções POO & Derrota (5) ---
  sfx_ui_clique: {
    id: "sfx_ui_clique",
    prioridade: "ui",
    segmentos: [tom(0, 0.035, "triangle", 640, 0.1, 780)],
  },
  sfx_ui_confirmar: {
    id: "sfx_ui_confirmar",
    prioridade: "ui",
    segmentos: arpejo([587, 880], 0.04, 0.09, "pulse25", 0.12),
  },
  sfx_ui_cancelar: {
    id: "sfx_ui_cancelar",
    prioridade: "ui",
    segmentos: arpejo([494, 330], 0.04, 0.09, "triangle", 0.12),
  },
  sfx_ui_erro_dominio: {
    id: "sfx_ui_erro_dominio",
    prioridade: "ui",
    segmentos: [
      tom(0, 0.08, "square", 210, 0.15, 185, 1100),
      tom(0.09, 0.12, "square", 165, 0.16, 130, 950),
    ],
  },
  sfx_derrota_fuga: {
    id: "sfx_derrota_fuga",
    prioridade: "combo",
    segmentos: arpejo([494, 440, 392, 330, 262], 0.095, 0.16, "triangle", 0.17),
  },

  // --- Missões Secundárias (2) ---
  sfx_missao_aceita: {
    id: "sfx_missao_aceita",
    prioridade: "combo",
    segmentos: arpejo([440, 587, 740], 0.06, 0.14, "pulse25", 0.15),
  },
  sfx_missao_concluida: {
    id: "sfx_missao_concluida",
    prioridade: "combo",
    segmentos: arpejo([523, 659, 784, 988, 1046], 0.06, 0.18, "pulse25", 0.17),
  },

  // --- Foreshadowing Atos I–IV (4) ---
  sfx_foreshadow_lata_abrindo: {
    id: "sfx_foreshadow_lata_abrindo",
    prioridade: "combate",
    segmentos: [
      tom(0, 0.05, "square", 1480, 0.14, 980, 3600),
      tom(0.06, 0.12, "noise", 3400, 0.15, 1400, 4200),
    ],
  },
  sfx_foreshadow_aroma_cozinha: {
    id: "sfx_foreshadow_aroma_cozinha",
    prioridade: "combate",
    segmentos: arpejo([523, 659, 784], 0.09, 0.22, "sine", 0.12),
  },
  sfx_foreshadow_colher_prato: {
    id: "sfx_foreshadow_colher_prato",
    prioridade: "combate",
    segmentos: [
      tom(0, 0.1, "sine", 1860, 0.14, 1780),
      tom(0.14, 0.12, "sine", 2093, 0.14, 2020),
    ],
  },
  sfx_foreshadow_interruptor: {
    id: "sfx_foreshadow_interruptor",
    prioridade: "combate",
    segmentos: [
      tom(0, 0.025, "square", 920, 0.16, 420),
      tom(0.04, 0.03, "square", 1280, 0.14, 640),
    ],
  },

  // --- Eventos de Arena (2) ---
  sfx_latido_chrono: {
    id: "sfx_latido_chrono",
    prioridade: "combo",
    segmentos: [
      tom(0, 0.1, "sawtooth", 170, 0.24, 290, 1200),
      tom(0.12, 0.14, "sawtooth", 150, 0.26, 250, 1100),
      tom(0.02, 0.12, "noise", 900, 0.14, 300, 1200),
    ],
  },
  sfx_hora_da_racao: {
    id: "sfx_hora_da_racao",
    prioridade: "combo",
    segmentos: [
      tom(0, 0.12, "triangle", 1175, 0.2, 1160),
      tom(0.14, 0.12, "triangle", 1175, 0.2, 1160),
      tom(0.28, 0.24, "pulse25", 1568, 0.18, 1550),
    ],
  },
};

export const CODIGOS_SFX: readonly CodigoSfx[] = Object.keys(CATALOGO_SFX) as CodigoSfx[];

export function ehCodigoSfx(valor: string): valor is CodigoSfx {
  return valor in CATALOGO_SFX;
}

// ============================================================================
// Perfis Vocais dos 19 NPCs Oficiais + Narrador (Módulo 12 · 2.2)
// ============================================================================

export const MAPA_VOZES_NPC: Readonly<Record<CodigoNpc, PerfilVozNpc>> = {
  npc_don_bigode: "soberano_grave",
  npc_capitao_lata: "soberano_grave",
  npc_general_pacoca: "soberano_grave",
  npc_mestre_malhado: "soberano_grave",
  npc_rei_ronrom: "anciao_calmo",
  npc_dona_lurdes: "anciao_calmo",
  npc_thorfinn: "anciao_calmo",
  npc_dona_mimi: "acolhedor_agudo",
  npc_tifa: "acolhedor_agudo",
  npc_dono: "acolhedor_agudo",
  npc_sombra_veludo: "edgy_dramatico",
  npc_gatinho: "edgy_dramatico",
  npc_querem: "edgy_dramatico",
  npc_bolinha: "edgy_dramatico",
  npc_homura: "timido_agudo",
  npc_chrono: "canino_latido",
  npc_bill: "canino_latido",
  npc_bell: "canino_latido",
  npc_slime_felino: "slime_gelatinoso",
};

export const PERFIS_VOZ_RECEITA: Readonly<Record<PerfilVozNpc, ReceitaVozNpc>> = {
  soberano_grave: {
    perfil: "soberano_grave",
    onda: "square",
    freqMinHz: 145,
    freqMaxHz: 185,
    duracaoSeg: 0.055,
    ganho: 0.11,
    filtroHz: 950,
  },
  anciao_calmo: {
    perfil: "anciao_calmo",
    onda: "triangle",
    freqMinHz: 210,
    freqMaxHz: 250,
    duracaoSeg: 0.055,
    ganho: 0.11,
    filtroHz: 1400,
  },
  acolhedor_agudo: {
    perfil: "acolhedor_agudo",
    onda: "sine",
    freqMinHz: 390,
    freqMaxHz: 540,
    duracaoSeg: 0.048,
    ganho: 0.1,
    filtroHz: 2800,
  },
  edgy_dramatico: {
    perfil: "edgy_dramatico",
    onda: "sawtooth",
    freqMinHz: 250,
    freqMaxHz: 310,
    freqFinalRazao: 0.84,
    duracaoSeg: 0.052,
    ganho: 0.09,
    filtroHz: 1500,
  },
  timido_agudo: {
    perfil: "timido_agudo",
    onda: "sine",
    freqMinHz: 510,
    freqMaxHz: 570,
    duracaoSeg: 0.036,
    ganho: 0.08,
    filtroHz: 3000,
  },
  canino_latido: {
    perfil: "canino_latido",
    onda: "pulse25",
    freqMinHz: 190,
    freqMaxHz: 245,
    freqFinalRazao: 1.42,
    duracaoSeg: 0.052,
    ganho: 0.11,
    filtroHz: 1600,
  },
  slime_gelatinoso: {
    perfil: "slime_gelatinoso",
    onda: "sine",
    freqMinHz: 300,
    freqMaxHz: 360,
    freqFinalRazao: 1.95,
    duracaoSeg: 0.06,
    ganho: 0.11,
    filtroHz: 2600,
  },
  narrador_neutro: {
    perfil: "narrador_neutro",
    onda: "triangle",
    freqMinHz: 310,
    freqMaxHz: 335,
    duracaoSeg: 0.026,
    ganho: 0.075,
    filtroHz: 1800,
  },
};

export function obterPerfilVozNpc(npcId?: CodigoNpc): PerfilVozNpc {
  if (!npcId) {
    return "narrador_neutro";
  }
  return MAPA_VOZES_NPC[npcId];
}
