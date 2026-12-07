import { CODIGOS_MINIGAMES, type CodigoMinigame, type RecordeMinigame } from "../domain/minigames";
import type { CodigoDesafioTatico, RankDesafio } from "../domain/modes/ModoDesafiosTaticos";
import {
  FabricaMissoesSecundarias,
  type CodigoMissaoSecundaria,
} from "../domain/quests";
import type { LentePercepcao } from "../domain/types/CombateTypes";
import type { DadosGatoPersistido } from "./FabricaGatos";

export interface ArmazenamentoChaveValor {
  getItem(chave: string): string | null;
  setItem(chave: string, valor: string): void;
  removeItem(chave: string): void;
}

export interface EstatisticasJogo {
  readonly duelosVencidos: number;
  readonly partidasMultiplayerJogadas: number;
  readonly vitoriasCoop: number;
}

export const VOLUME_MUSICA_PADRAO = 0.65;
export const VOLUME_SFX_PADRAO = 0.85;

export const ESTATISTICAS_JOGO_PADRAO: EstatisticasJogo = {
  duelosVencidos: 0,
  partidasMultiplayerJogadas: 0,
  vitoriasCoop: 0,
};

export interface EstadoSalvoJogo {
  readonly versao: 1;
  readonly gatos: readonly DadosGatoPersistido[];
  readonly melhoresRanksDesafios: Partial<Record<CodigoDesafioTatico, RankDesafio>>;
  readonly campanhasConcluidas: number;
  readonly lentePreferida: LentePercepcao;
  readonly audioMudo: boolean;
  readonly recordesMinigames: Partial<Record<CodigoMinigame, RecordeMinigame>>;
  readonly missoesSecundariasConcluidas: readonly CodigoMissaoSecundaria[];
  readonly volumeMusica: number;
  readonly volumeSfx: number;
  readonly estatisticas: EstatisticasJogo;
}

export interface EstadoSalvoJogoEntrada {
  readonly versao: 1;
  readonly gatos: readonly DadosGatoPersistido[];
  readonly melhoresRanksDesafios: Partial<Record<CodigoDesafioTatico, RankDesafio>>;
  readonly campanhasConcluidas: number;
  readonly lentePreferida: LentePercepcao;
  readonly audioMudo: boolean;
  readonly recordesMinigames?: Partial<Record<CodigoMinigame, RecordeMinigame>>;
  readonly missoesSecundariasConcluidas?: readonly CodigoMissaoSecundaria[];
  readonly volumeMusica?: number;
  readonly volumeSfx?: number;
  readonly estatisticas?: Partial<EstatisticasJogo>;
}

export function clampVolumeAudio(valor: unknown, padrao: number): number {
  if (typeof valor !== "number" || !Number.isFinite(valor)) {
    return padrao;
  }
  return Math.min(1, Math.max(0, valor));
}

function normalizarInteiroNaoNegativo(valor: unknown): number {
  if (typeof valor !== "number" || !Number.isFinite(valor) || valor < 0) {
    return 0;
  }
  return Math.floor(valor);
}

function normalizarRecordesMinigames(
  bruto: unknown
): Partial<Record<CodigoMinigame, RecordeMinigame>> {
  const resultado: Partial<Record<CodigoMinigame, RecordeMinigame>> = {};
  if (!bruto || typeof bruto !== "object") {
    return resultado;
  }

  const mapa = bruto as Record<string, unknown>;
  for (const codigo of CODIGOS_MINIGAMES) {
    const item = mapa[codigo];
    if (!item || typeof item !== "object") {
      continue;
    }
    const candidato = item as Partial<RecordeMinigame>;
    if (
      candidato.melhorRank !== "B" &&
      candidato.melhorRank !== "A" &&
      candidato.melhorRank !== "S"
    ) {
      continue;
    }
    resultado[codigo] = {
      melhorPontuacao: normalizarInteiroNaoNegativo(candidato.melhorPontuacao),
      melhorRank: candidato.melhorRank,
      vezesJogadas: Math.max(1, normalizarInteiroNaoNegativo(candidato.vezesJogadas)),
    };
  }
  return resultado;
}

function normalizarMissoesSecundarias(bruto: unknown): readonly CodigoMissaoSecundaria[] {
  if (!Array.isArray(bruto)) {
    return [];
  }
  const unicas = new Set<CodigoMissaoSecundaria>();
  for (const item of bruto) {
    if (typeof item === "string" && FabricaMissoesSecundarias.ehCodigoValido(item)) {
      unicas.add(item);
    }
  }
  return Array.from(unicas);
}

function normalizarEstatisticas(bruto: unknown): EstatisticasJogo {
  if (!bruto || typeof bruto !== "object") {
    return { ...ESTATISTICAS_JOGO_PADRAO };
  }
  const cand = bruto as Partial<EstatisticasJogo>;
  return {
    duelosVencidos: normalizarInteiroNaoNegativo(cand.duelosVencidos),
    partidasMultiplayerJogadas: normalizarInteiroNaoNegativo(cand.partidasMultiplayerJogadas),
    vitoriasCoop: normalizarInteiroNaoNegativo(cand.vitoriasCoop),
  };
}

/**
 * Implementação em memória de `ArmazenamentoChaveValor` para ambientes sem DOM (Node / Vitest).
 */
export class ArmazenamentoMemoria implements ArmazenamentoChaveValor {
  private readonly _dados: Map<string, string> = new Map();

  public getItem(chave: string): string | null {
    return this._dados.get(chave) ?? null;
  }

  public setItem(chave: string, valor: string): void {
    this._dados.set(chave, valor);
  }

  public removeItem(chave: string): void {
    this._dados.delete(chave);
  }
}

/**
 * Serviço de persistência local (`localStorage` no navegador / WebView2, `ArmazenamentoMemoria` nos testes).
 * Schema `versao: 1` 100% retrocompatível: saves antigos sem `recordesMinigames`,
 * `missoesSecundariasConcluidas`, `volumeMusica`, `volumeSfx` ou `estatisticas` carregam defaults seguros,
 * e entradas legadas `codigoRaca: "laranja"` migram silenciosamente para `"bombaim"` (ADR-016).
 */
export class PersistenciaService {
  public static readonly CHAVE_PADRAO = "bolas_de_pelo:estado:v1";

  private readonly _storage: ArmazenamentoChaveValor;
  private readonly _chave: string;

  constructor(
    storage?: ArmazenamentoChaveValor,
    chave: string = PersistenciaService.CHAVE_PADRAO
  ) {
    this._storage = storage ?? PersistenciaService.obterArmazenamentoPadrao();
    this._chave = chave;
  }

  public salvar(estado: EstadoSalvoJogoEntrada): boolean {
    try {
      const normalizado: EstadoSalvoJogo = {
        versao: 1,
        gatos: estado.gatos,
        melhoresRanksDesafios: estado.melhoresRanksDesafios,
        campanhasConcluidas: normalizarInteiroNaoNegativo(estado.campanhasConcluidas),
        lentePreferida: estado.lentePreferida === "humana" ? "humana" : "felina",
        audioMudo: Boolean(estado.audioMudo),
        recordesMinigames: normalizarRecordesMinigames(estado.recordesMinigames),
        missoesSecundariasConcluidas: normalizarMissoesSecundarias(
          estado.missoesSecundariasConcluidas
        ),
        volumeMusica: clampVolumeAudio(estado.volumeMusica, VOLUME_MUSICA_PADRAO),
        volumeSfx: clampVolumeAudio(estado.volumeSfx, VOLUME_SFX_PADRAO),
        estatisticas: normalizarEstatisticas(estado.estatisticas),
      };
      this._storage.setItem(this._chave, JSON.stringify(normalizado));
      return true;
    } catch {
      return false;
    }
  }

  public carregar(): EstadoSalvoJogo | null {
    try {
      const bruto = this._storage.getItem(this._chave);
      if (!bruto) {
        return null;
      }

      const dados = JSON.parse(bruto) as Partial<EstadoSalvoJogoEntrada> | null;
      if (!dados || typeof dados !== "object" || dados.versao !== 1 || !Array.isArray(dados.gatos)) {
        return null;
      }

      const gatosNormalizados: DadosGatoPersistido[] = dados.gatos.map((gato) => {
        const codigoBruto = (gato as { codigoRaca?: string }).codigoRaca;
        if (codigoBruto === "laranja") {
          return { ...gato, codigoRaca: "bombaim" };
        }
        return gato;
      });

      return {
        versao: 1,
        gatos: gatosNormalizados,
        melhoresRanksDesafios:
          dados.melhoresRanksDesafios && typeof dados.melhoresRanksDesafios === "object"
            ? dados.melhoresRanksDesafios
            : {},
        campanhasConcluidas: normalizarInteiroNaoNegativo(dados.campanhasConcluidas),
        lentePreferida: dados.lentePreferida === "humana" ? "humana" : "felina",
        audioMudo: Boolean(dados.audioMudo),
        recordesMinigames: normalizarRecordesMinigames(dados.recordesMinigames),
        missoesSecundariasConcluidas: normalizarMissoesSecundarias(
          dados.missoesSecundariasConcluidas
        ),
        volumeMusica: clampVolumeAudio(dados.volumeMusica, VOLUME_MUSICA_PADRAO),
        volumeSfx: clampVolumeAudio(dados.volumeSfx, VOLUME_SFX_PADRAO),
        estatisticas: normalizarEstatisticas(dados.estatisticas),
      };
    } catch {
      return null;
    }
  }

  public limpar(): void {
    try {
      this._storage.removeItem(this._chave);
    } catch {
      // Ignora falhas de ambiente restrito
    }
  }

  private static obterArmazenamentoPadrao(): ArmazenamentoChaveValor {
    try {
      const candidate = (globalThis as { localStorage?: ArmazenamentoChaveValor }).localStorage;
      if (
        candidate &&
        typeof candidate.getItem === "function" &&
        typeof candidate.setItem === "function" &&
        typeof candidate.removeItem === "function"
      ) {
        return candidate;
      }
    } catch {
      // Ambientes sem acesso a localStorage caem para memória
    }
    return new ArmazenamentoMemoria();
  }
}
