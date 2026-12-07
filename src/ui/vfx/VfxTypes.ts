import type {
  CodigoComboDuplo,
  CodigoJobGato,
  EventoCombate,
  LentePercepcao,
} from "../../domain/types/CombateTypes";
import type { ChaveVfxManifest } from "../AssetResolver";
import type { CodigoSfx } from "../audio/AudioTypes";

export type VelocidadeAnimacao = "1x" | "2x" | "instantaneo";

export type NivelShake = "micro" | "medio" | "pesado";

export type TipoPopupCombate =
  | "dano"
  | "critico"
  | "cura"
  | "sangramento"
  | "garra"
  | "badge";

export type TipoAnimacaoSprite =
  | "idle"
  | "charge"
  | "attack"
  | "special"
  | "hurt"
  | "transform"
  | "defeat";

export type PresetParticulas =
  | "impacto"
  | "critico"
  | "vapor_mecha"
  | "cura"
  | "sangramento"
  | "doente"
  | "furia"
  | "escudo_estilhaco"
  | "roubo_vida"
  | "estrelas_vitoria"
  | "vagalumes_noite"
  | "zzz"
  | "poeira";

export interface PontoPalco {
  readonly x: number;
  readonly y: number;
}

/**
 * Metadados estruturais de uma unidade no palco (zero `instanceof` na camada de UI!).
 */
export interface InfoUnidadePalco {
  readonly id: number;
  readonly nome: string;
  readonly lado: "A" | "B";
  readonly spriteVarianteId: string;
  readonly codigoJob: CodigoJobGato | null;
  readonly ehBossVip: boolean;
  readonly faseChefe?: 1 | 2;
  readonly vivo: boolean;
  readonly vidaAtual: number;
  readonly cellHeight: number;
  readonly baselineY: number;
}

export interface DadosCutInCombo {
  readonly comboId?: CodigoComboDuplo;
  readonly titulo: string;
  readonly subtitulo: string;
  readonly retratosUrls: readonly [string, string];
  readonly corPrimaria: string;
  readonly corSecundaria: string;
}

export interface DadosCutInFinal {
  readonly titulo: string;
  readonly subtitulo: string;
  readonly retratosUrls: readonly string[];
}

export interface OpcoesDisparoVfx {
  readonly vfxId: ChaveVfxManifest;
  readonly alvoX: number;
  readonly alvoY: number;
  readonly alvoCellHeight: number;
  readonly atacanteLado: "A" | "B";
  readonly origemX?: number;
  readonly origemY?: number;
  readonly duracaoBoilMs?: number;
}

/**
 * Interface desacoplada entre o `SequenciadorCombate` (`src/ui/vfx/`) e `PalcoArenaView` (`src/ui/battle/`),
 * conforme contrato dos Módulos `09` e `10`.
 */
export interface ContextoPalco {
  obterCoordenadaSlot(gatoId: number): PontoPalco | null;
  obterElementoSprite(gatoId: number): HTMLElement | null;
  aplicarShake(nivel: NivelShake): void;
  abrirModalFase2(evento: EventoCombate): Promise<void>;

  obterInfoUnidade?(gatoId: number): InfoUnidadePalco | null;
  listarAliadosVivos?(): readonly InfoUnidadePalco[];
  obterLente?(): LentePercepcao;
  animarSprite?(gatoId: number, animacao: TipoAnimacaoSprite, classeCss?: string): void;
  dispararVfxStrip?(opcoes: OpcoesDisparoVfx): void;
  pausarVfxHitstop?(duracaoMs: number): void;
  emitirParticulas?(
    preset: PresetParticulas,
    x: number,
    y: number,
    opcoes?: { readonly destinoX?: number; readonly destinoY?: number; readonly quantidade?: number }
  ): void;
  mostrarPopup?(gatoId: number, texto: string, tipo: TipoPopupCombate): void;
  mostrarCutIn?(dados: DadosCutInCombo, onSkip: () => void): void;
  mostrarCutInFinal?(dados: DadosCutInFinal, onSkip: () => void): void;
  ocultarCutIn?(): void;
  aplicarFlashTela?(corCss: string, duracaoMs: number): void;
  estilhacarSeloVip?(): void;
  atualizarHudEstadoFinal?(): void;
  onFase2Confirmada?(evento: EventoCombate): void;
}

export interface OpcoesSequenciadorCombate {
  readonly velocidadeInicial?: VelocidadeAnimacao;
  readonly onSfx?: (sfxId: CodigoSfx, velocidade: VelocidadeAnimacao) => void;
  readonly onLoteSfxInstantaneo?: (sfxIds: readonly CodigoSfx[]) => void;
  readonly onDucking?: (modo: "nenhum" | "destaque") => void;
  readonly agendarEspera?: (ms: number, signal?: AbortSignal) => Promise<void>;
  readonly reducedMotion?: () => boolean;
}

export interface ResumoExecucaoLote {
  readonly eventosProcessados: number;
  readonly velocidade: VelocidadeAnimacao;
  readonly sfxDisparados: readonly CodigoSfx[];
  readonly acionouFase2: boolean;
  readonly acionouComboFinal: boolean;
  readonly cancelado: boolean;
}
