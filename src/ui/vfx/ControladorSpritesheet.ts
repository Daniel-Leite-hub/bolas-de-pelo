import {
  AssetResolver,
  assetResolver,
  type AnimacaoSheetSpec,
  type SpriteSheetSpec,
} from "../AssetResolver";
import type { VelocidadeAnimacao } from "./VfxTypes";

export interface QuadroSpritesheet {
  readonly url: string;
  readonly spriteVarianteId: string;
  readonly animacao: string;
  readonly row: number;
  readonly col: number;
  readonly indiceSequencia: number;
  readonly totalQuadros: number;
  readonly sx: number;
  readonly sy: number;
  readonly sw: number;
  readonly sh: number;
  readonly sheetWidth: number;
  readonly sheetHeight: number;
  readonly cellWidth: number;
  readonly cellHeight: number;
  readonly baselineY: number;
  readonly ehSheetOverride: boolean;
  readonly concluida: boolean;
}

/**
 * Controlador polimórfico de spritesheets (`4×4` `640×640` para os 13 heróis,
 * `6×6` `1536×1536` `sheetOverride` para Don Bigode F1/F2, e sheets `overworld`
 * com `frameIndices`). **Zero `instanceof`!** (Módulo `10` · 3.4).
 */
export class ControladorSpritesheet {
  private readonly _resolver: AssetResolver;
  private _spriteVarianteId: string;
  private _spec: SpriteSheetSpec;
  private _url: string;
  private _ehSheetOverride: boolean;

  private _animacaoAtual: string;
  private _indices: readonly number[];
  private _fps: number;
  private _loop: boolean;
  private _indiceSeq: number = 0;
  private _acumuladoMs: number = 0;
  private _concluida: boolean = false;
  private _travadoNoFim: boolean = false;
  private _retornoAutomatico: string | null = null;

  constructor(
    spriteVarianteId: string,
    opcoes: {
      readonly resolver?: AssetResolver;
      readonly specCustomizado?: SpriteSheetSpec;
      readonly urlCustomizada?: string;
      readonly animacaoInicial?: string;
    } = {}
  ) {
    this._resolver = opcoes.resolver ?? assetResolver;
    this._spriteVarianteId = spriteVarianteId;
    this._spec = opcoes.specCustomizado ?? this._resolver.obterSpecSprite(spriteVarianteId);
    this._url = opcoes.urlCustomizada ?? this._resolver.obterUrlSprite(spriteVarianteId);
    this._ehSheetOverride =
      opcoes.specCustomizado !== undefined
        ? false
        : this._resolver.possuiSheetOverride(spriteVarianteId);

    const primeiraAnim =
      opcoes.animacaoInicial && opcoes.animacaoInicial in this._spec.animations
        ? opcoes.animacaoInicial
        : "idle" in this._spec.animations
          ? "idle"
          : Object.keys(this._spec.animations)[0] ?? "idle";

    const animSpec = this.obterSpecAnimacao(primeiraAnim);
    this._animacaoAtual = primeiraAnim;
    this._indices = this.extrairIndices(animSpec);
    this._fps = Math.max(1, animSpec.fps);
    this._loop = animSpec.loop;
  }

  public get spriteVarianteId(): string {
    return this._spriteVarianteId;
  }

  public get animacaoAtual(): string {
    return this._animacaoAtual;
  }

  public get ehSheetOverride(): boolean {
    return this._ehSheetOverride;
  }

  public get concluida(): boolean {
    return this._concluida;
  }

  public get spec(): SpriteSheetSpec {
    return this._spec;
  }

  /**
   * Atualiza o spritesheet mantendo o mesmo controlador (ex.: Don Bigode Fase 1 → Fase 2
   * via getter polimórfico `gato.spriteVarianteId`).
   */
  public trocarVariante(novoSpriteVarianteId: string, animacaoInicial: string = "idle"): void {
    if (this._spriteVarianteId === novoSpriteVarianteId) {
      return;
    }
    this._spriteVarianteId = novoSpriteVarianteId;
    this._spec = this._resolver.obterSpecSprite(novoSpriteVarianteId);
    this._url = this._resolver.obterUrlSprite(novoSpriteVarianteId);
    this._ehSheetOverride = this._resolver.possuiSheetOverride(novoSpriteVarianteId);
    this.definirAnimacao(animacaoInicial, { reiniciar: true });
  }

  public possuiAnimacao(nome: string): boolean {
    return nome in this._spec.animations;
  }

  public definirAnimacao(
    nome: string,
    opcoes: {
      readonly reiniciar?: boolean;
      readonly travarNoUltimoFrame?: boolean;
      readonly retornarPara?: string | null;
    } = {}
  ): void {
    const alvo = this.possuiAnimacao(nome)
      ? nome
      : nome === "charge" && this.possuiAnimacao("idle")
        ? "idle"
        : nome === "defeat" && this.possuiAnimacao("hurt")
          ? "hurt"
          : "idle" in this._spec.animations
            ? "idle"
            : Object.keys(this._spec.animations)[0] ?? "idle";

    if (
      alvo === this._animacaoAtual &&
      !opcoes.reiniciar &&
      opcoes.travarNoUltimoFrame === undefined
    ) {
      return;
    }

    const animSpec = this.obterSpecAnimacao(alvo);
    this._animacaoAtual = alvo;
    this._indices = this.extrairIndices(animSpec);
    this._fps = Math.max(1, animSpec.fps);
    this._loop = opcoes.travarNoUltimoFrame ? false : animSpec.loop;
    this._travadoNoFim = Boolean(opcoes.travarNoUltimoFrame);
    this._retornoAutomatico =
      opcoes.retornarPara !== undefined
        ? opcoes.retornarPara
        : !this._loop && !this._travadoNoFim && this.possuiAnimacao("idle")
          ? "idle"
          : null;
    this._indiceSeq = 0;
    this._acumuladoMs = 0;
    this._concluida = false;
  }

  /**
   * Trava imediatamente no último quadro da animação atual (ex.: `hurt[3]` tombado em `defeated`).
   */
  public travarUltimoFrame(): void {
    this._loop = false;
    this._travadoNoFim = true;
    this._retornoAutomatico = null;
    this._indiceSeq = Math.max(0, this._indices.length - 1);
    this._concluida = true;
  }

  public avancar(deltaMs: number, velocidade: VelocidadeAnimacao = "1x"): QuadroSpritesheet {
    if (!Number.isFinite(deltaMs) || deltaMs <= 0) {
      return this.obterQuadroAtual();
    }

    if (velocidade === "instantaneo" && !this._loop) {
      this._indiceSeq = Math.max(0, this._indices.length - 1);
      this._concluida = true;
      if (this._retornoAutomatico && !this._travadoNoFim) {
        this.definirAnimacao(this._retornoAutomatico, { reiniciar: true });
      }
      return this.obterQuadroAtual();
    }

    const mult = velocidade === "2x" ? 2 : 1;
    const msPorFrame = 1000 / (this._fps * mult);
    this._acumuladoMs += deltaMs;

    while (this._acumuladoMs >= msPorFrame) {
      this._acumuladoMs -= msPorFrame;
      if (this._indiceSeq + 1 < this._indices.length) {
        this._indiceSeq += 1;
      } else if (this._loop) {
        this._indiceSeq = 0;
      } else {
        this._concluida = true;
        if (this._retornoAutomatico && !this._travadoNoFim) {
          this.definirAnimacao(this._retornoAutomatico, { reiniciar: true });
        }
        break;
      }
    }

    return this.obterQuadroAtual();
  }

  public obterQuadroAtual(): QuadroSpritesheet {
    const animSpec = this.obterSpecAnimacao(this._animacaoAtual);
    const col = this._indices[this._indiceSeq] ?? 0;
    const row = animSpec.row;
    return {
      url: this._url,
      spriteVarianteId: this._spriteVarianteId,
      animacao: this._animacaoAtual,
      row,
      col,
      indiceSequencia: this._indiceSeq,
      totalQuadros: this._indices.length,
      sx: col * this._spec.cellWidth,
      sy: row * this._spec.cellHeight,
      sw: this._spec.cellWidth,
      sh: this._spec.cellHeight,
      sheetWidth: this._spec.width,
      sheetHeight: this._spec.height,
      cellWidth: this._spec.cellWidth,
      cellHeight: this._spec.cellHeight,
      baselineY: this._spec.baselineY,
      ehSheetOverride: this._ehSheetOverride,
      concluida: this._concluida,
    };
  }

  public aplicarEmElementoCss(elemento: HTMLElement, escala: number = 1): void {
    const q = this.obterQuadroAtual();
    const w = q.cellWidth * escala;
    const h = q.cellHeight * escala;
    elemento.style.width = `${w}px`;
    elemento.style.height = `${h}px`;
    elemento.style.backgroundImage = `url("${q.url}")`;
    elemento.style.backgroundRepeat = "no-repeat";
    elemento.style.backgroundSize = `${q.sheetWidth * escala}px ${q.sheetHeight * escala}px`;
    elemento.style.backgroundPosition = `${-q.sx * escala}px ${-q.sy * escala}px`;
  }

  public desenharEmCanvas(
    ctx: CanvasRenderingContext2D,
    imagem: CanvasImageSource,
    ancoraX: number,
    ancoraBaselineY: number,
    escala: number = 1,
    espelhado: boolean = false
  ): void {
    const q = this.obterQuadroAtual();
    const dw = q.cellWidth * escala;
    const dh = q.cellHeight * escala;
    const dy = ancoraBaselineY - q.baselineY * escala;

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    if (espelhado) {
      ctx.translate(ancoraX, dy);
      ctx.scale(-1, 1);
      ctx.drawImage(imagem, q.sx, q.sy, q.sw, q.sh, -dw / 2, 0, dw, dh);
    } else {
      ctx.drawImage(imagem, q.sx, q.sy, q.sw, q.sh, ancoraX - dw / 2, dy, dw, dh);
    }
    ctx.restore();
  }

  private obterSpecAnimacao(nome: string): AnimacaoSheetSpec {
    return (
      this._spec.animations[nome] ?? {
        row: 0,
        frames: Math.max(1, this._spec.columns),
        fps: 6,
        loop: true,
      }
    );
  }

  private extrairIndices(anim: AnimacaoSheetSpec): readonly number[] {
    if (anim.frameIndices && anim.frameIndices.length > 0) {
      return anim.frameIndices;
    }
    const total = Math.max(1, anim.frames ?? this._spec.columns);
    return Array.from({ length: total }, (_, i) => i);
  }
}
