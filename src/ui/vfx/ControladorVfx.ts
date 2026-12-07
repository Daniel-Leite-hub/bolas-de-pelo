import type { CodigoComboDuplo, CodigoJobGato } from "../../domain/types/CombateTypes";
import {
  AssetResolver,
  assetResolver,
  type ChaveVfxManifest,
  type VfxEffectSpec,
} from "../AssetResolver";
import type { OpcoesDisparoVfx, VelocidadeAnimacao } from "./VfxTypes";

const DURACAO_FADE_REDUCED_MOTION_MS = 180;

export interface InstanciaVfxAtiva {
  readonly id: number;
  readonly spec: VfxEffectSpec;
  readonly url: string;
  readonly alvoX: number;
  readonly alvoY: number;
  readonly alvoCellHeight: number;
  readonly origemX: number;
  readonly origemY: number;
  readonly espelhar: boolean;
  readonly reducedMotion: boolean;
  readonly duracaoBoilMs: number;
  tempoDecorridoMs: number;
  frameAtual: number;
  opacidade: number;
  emHitstop: boolean;
  concluida: boolean;
}

const MAPA_JOB_PARA_VFX: Readonly<Record<CodigoJobGato, ChaveVfxManifest>> = {
  guerreiro_luz_poste: "vfx-esp-guerreiro",
  fortaleza_lata: "vfx-esp-fortaleza",
  ninja_telhado: "vfx-esp-ninja",
  cavaleiro_sombrio_beco: "vfx-esp-cavaleiro",
  mago_negro_caldeirao: "vfx-esp-mago",
  sacerdote_sache: "vfx-esp-sacerdote",
};

const MAPA_COMBO_PARA_VFX: Readonly<Record<CodigoComboDuplo, ChaveVfxManifest>> = {
  combo_guerreiro_ninja: "vfx-combo-guerreiro-ninja",
  combo_guerreiro_fortaleza: "vfx-combo-guerreiro-fortaleza",
  combo_cavaleiro_ninja: "vfx-combo-cavaleiro-ninja",
  combo_cavaleiro_fortaleza: "vfx-combo-cavaleiro-fortaleza",
  combo_mago_sacerdote: "vfx-combo-mago-sacerdote",
  combo_mago_ninja: "vfx-combo-mago-ninja",
};

export function resolverVfxIdParaJob(codigoJob: CodigoJobGato): ChaveVfxManifest {
  return MAPA_JOB_PARA_VFX[codigoJob];
}

export function resolverVfxIdParaCombo(comboId?: CodigoComboDuplo): ChaveVfxManifest {
  if (!comboId) {
    return "vfx-impacto-critico";
  }
  return MAPA_COMBO_PARA_VFX[comboId];
}

export function resolverVfxIdParaBoss(spriteVarianteId: string): ChaveVfxManifest {
  return spriteVarianteId === "don-bigode-fase2" ? "vfx-boss-miado-f2" : "vfx-boss-miado-f1";
}

/**
 * Calcula a posição de desenho (`dx, dy`) da tira RGBA respeitando a âncora oficial (`10` · 3.5):
 * - `center`: `baselineY - targetCellHeight * 0.45 * stageScale`;
 * - `bottom_center`: alinhado ao `baselineY` do alvo;
 * - `projetil`: interpolação linear de `(origemX, origemY)` até o torso do alvo.
 */
export function calcularPosicaoAncoraVfx(
  instancia: InstanciaVfxAtiva,
  stageScale: number
): { readonly centroX: number; readonly topoY: number; readonly dw: number; readonly dh: number } {
  const dw = instancia.spec.cellWidth * stageScale;
  const dh = instancia.spec.cellHeight * stageScale;
  const torsoAlvoY = instancia.alvoY - instancia.alvoCellHeight * 0.45 * stageScale;

  if (instancia.spec.anchor === "bottom_center") {
    return {
      centroX: instancia.alvoX,
      topoY: instancia.alvoY - dh,
      dw,
      dh,
    };
  }

  if (instancia.spec.anchor === "projetil") {
    const travelMs = Math.max(1, instancia.spec.travelMs ?? 220);
    const t = Math.max(0, Math.min(1, instancia.tempoDecorridoMs / travelMs));
    const torsoOrigemY = instancia.origemY - instancia.alvoCellHeight * 0.45 * stageScale;
    const cx = instancia.origemX + (instancia.alvoX - instancia.origemX) * t;
    const cy = torsoOrigemY + (torsoAlvoY - torsoOrigemY) * t;
    return {
      centroX: cx,
      topoY: cy - dh / 2,
      dw,
      dh,
    };
  }

  // "center"
  return {
    centroX: instancia.alvoX,
    topoY: torsoAlvoY - dh / 2,
    dw,
    dh,
  };
}

/**
 * Gerenciador das **`18` tiras horizontais RGBA Pixel Art 32-bit** (`public/assets/vfx/*.png`).
 * - Renderizado via `<canvas>` `drawImage` com `imageSmoothingEnabled = false` e `blendMode: "normal"`
 *   (`globalCompositeOperation = "source-over"`), travado ao `--stage-scale` do palco `1280×720`.
 * - **NÃO consome o teto de `≤ 80` partículas** do `MotorParticulasCanvas`.
 * - Congela no `impactFrame` durante *hitstop* e em `prefers-reduced-motion` (fade `180ms`).
 * - Fervilha `boilLoopFrames: [1, 2, 3, 4]` antes do estouro `impactFrame: 5` em `vfx-combo-final-quarteirao`.
 */
export class ControladorVfx {
  private readonly _resolver: AssetResolver;
  private readonly _cacheImagens: Map<string, HTMLImageElement> = new Map();
  private readonly _ativas: InstanciaVfxAtiva[] = [];
  private _proximoId: number = 1;
  private _hitstopRestanteMs: number = 0;

  constructor(resolver: AssetResolver = assetResolver) {
    this._resolver = resolver;
  }

  public get quantidadeAtivas(): number {
    return this._ativas.length;
  }

  public listarAtivas(): readonly InstanciaVfxAtiva[] {
    return [...this._ativas];
  }

  public preCarregarImagem(vfxId: ChaveVfxManifest): HTMLImageElement | null {
    const url = this._resolver.obterUrlVfx(vfxId);
    if (!url || typeof Image === "undefined") {
      return null;
    }
    const existente = this._cacheImagens.get(url);
    if (existente) {
      return existente;
    }
    const img = new Image();
    img.src = url;
    this._cacheImagens.set(url, img);
    return img;
  }

  public disparar(
    opcoes: OpcoesDisparoVfx,
    config: { readonly velocidade?: VelocidadeAnimacao; readonly reducedMotion?: boolean } = {}
  ): InstanciaVfxAtiva | null {
    if (config.velocidade === "instantaneo") {
      return null;
    }

    const spec = this._resolver.obterSpecVfx(opcoes.vfxId);
    const url = this._resolver.obterUrlVfx(opcoes.vfxId);
    if (!spec || !url) {
      return null;
    }

    this.preCarregarImagem(opcoes.vfxId);

    const reducedMotion = Boolean(config.reducedMotion);
    const frameInicial = reducedMotion ? (spec.impactFrame ?? 0) : 0;

    const instancia: InstanciaVfxAtiva = {
      id: this._proximoId++,
      spec,
      url,
      alvoX: opcoes.alvoX,
      alvoY: opcoes.alvoY,
      alvoCellHeight: opcoes.alvoCellHeight,
      origemX: opcoes.origemX ?? opcoes.alvoX,
      origemY: opcoes.origemY ?? opcoes.alvoY,
      espelhar: spec.mirrorOnSquadB && opcoes.atacanteLado === "B",
      reducedMotion,
      duracaoBoilMs: opcoes.duracaoBoilMs ?? 550,
      tempoDecorridoMs: 0,
      frameAtual: frameInicial,
      opacidade: 1,
      emHitstop: false,
      concluida: false,
    };

    this._ativas.push(instancia);
    return instancia;
  }

  /**
   * Congela as tiras ativas exatamente no seu `impactFrame` durante o *hitstop* (Módulo `10` · 3.5).
   */
  public pausarHitstop(duracaoMs: number): void {
    if (duracaoMs <= 0) {
      return;
    }
    this._hitstopRestanteMs = Math.max(this._hitstopRestanteMs, duracaoMs);
    for (const inst of this._ativas) {
      if (inst.spec.impactFrame !== undefined) {
        inst.frameAtual = inst.spec.impactFrame;
        inst.emHitstop = true;
      }
    }
  }

  public atualizar(deltaMs: number, velocidade: VelocidadeAnimacao = "1x"): void {
    if (!Number.isFinite(deltaMs) || deltaMs <= 0) {
      return;
    }
    if (velocidade === "instantaneo") {
      this.limpar();
      return;
    }

    if (this._hitstopRestanteMs > 0) {
      this._hitstopRestanteMs = Math.max(0, this._hitstopRestanteMs - deltaMs);
      if (this._hitstopRestanteMs > 0) {
        for (const inst of this._ativas) {
          if (inst.spec.impactFrame !== undefined) {
            inst.frameAtual = inst.spec.impactFrame;
            inst.emHitstop = true;
          }
        }
        return;
      }
      for (const inst of this._ativas) {
        inst.emHitstop = false;
      }
    }

    const mult = velocidade === "2x" ? 2 : 1;
    const dtEfetivo = deltaMs * mult;

    for (let i = this._ativas.length - 1; i >= 0; i--) {
      const inst = this._ativas[i]!;
      inst.tempoDecorridoMs += dtEfetivo;

      if (inst.reducedMotion) {
        inst.frameAtual = inst.spec.impactFrame ?? 0;
        const progresso = inst.tempoDecorridoMs / DURACAO_FADE_REDUCED_MOTION_MS;
        inst.opacidade = Math.max(0, 1 - progresso);
        if (progresso >= 1) {
          inst.concluida = true;
          this._ativas.splice(i, 1);
        }
        continue;
      }

      const msPorFrame = 1000 / Math.max(1, inst.spec.fps);

      // Projétil em loop durante travelMs (vfx-proj-lata-sonica)
      if (inst.spec.anchor === "projetil") {
        const travelMs = Math.max(1, inst.spec.travelMs ?? 220);
        inst.frameAtual = Math.floor(inst.tempoDecorridoMs / msPorFrame) % inst.spec.frames;
        if (inst.tempoDecorridoMs >= travelMs) {
          inst.concluida = true;
          this._ativas.splice(i, 1);
        }
        continue;
      }

      // Finisher All-Out com boilLoopFrames: [1, 2, 3, 4] antes do impactFrame: 5
      if (inst.spec.boilLoopFrames && inst.spec.boilLoopFrames.length > 0) {
        const inicioBoilMs = msPorFrame;
        const fimBoilMs = inicioBoilMs + inst.duracaoBoilMs;
        const fimTotalMs = fimBoilMs + msPorFrame * 2;
        if (inst.tempoDecorridoMs < inicioBoilMs) {
          inst.frameAtual = 0;
        } else if (inst.tempoDecorridoMs < fimBoilMs) {
          const passoBoil = Math.floor((inst.tempoDecorridoMs - inicioBoilMs) / msPorFrame);
          inst.frameAtual = inst.spec.boilLoopFrames[passoBoil % inst.spec.boilLoopFrames.length]!;
        } else if (inst.tempoDecorridoMs < fimTotalMs) {
          inst.frameAtual = inst.spec.impactFrame ?? inst.spec.frames - 1;
        } else {
          inst.concluida = true;
          this._ativas.splice(i, 1);
        }
        continue;
      }

      // Tira padrão N×1
      const indice = Math.floor(inst.tempoDecorridoMs / msPorFrame);
      if (indice >= inst.spec.frames) {
        if (inst.spec.loop) {
          inst.frameAtual = indice % inst.spec.frames;
        } else {
          inst.concluida = true;
          this._ativas.splice(i, 1);
        }
      } else {
        inst.frameAtual = indice;
      }
    }
  }

  public renderizar(ctx: CanvasRenderingContext2D, stageScale: number): void {
    if (this._ativas.length === 0) {
      return;
    }

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.globalCompositeOperation = "source-over"; // blendMode: "normal" (Módulo 10 · 3.5)

    for (const inst of this._ativas) {
      const img = this._cacheImagens.get(inst.url);
      if (!img || !img.complete || img.naturalWidth === 0) {
        continue;
      }
      const { centroX, topoY, dw, dh } = calcularPosicaoAncoraVfx(inst, stageScale);
      const sx = inst.frameAtual * inst.spec.cellWidth;

      ctx.save();
      ctx.globalAlpha = inst.opacidade;
      if (inst.espelhar) {
        ctx.translate(centroX, topoY);
        ctx.scale(-1, 1);
        ctx.drawImage(
          img,
          sx,
          0,
          inst.spec.cellWidth,
          inst.spec.cellHeight,
          -dw / 2,
          0,
          dw,
          dh
        );
      } else {
        ctx.drawImage(
          img,
          sx,
          0,
          inst.spec.cellWidth,
          inst.spec.cellHeight,
          centroX - dw / 2,
          topoY,
          dw,
          dh
        );
      }
      ctx.restore();
    }

    ctx.restore();
  }

  public limpar(): void {
    this._ativas.length = 0;
    this._hitstopRestanteMs = 0;
  }
}
