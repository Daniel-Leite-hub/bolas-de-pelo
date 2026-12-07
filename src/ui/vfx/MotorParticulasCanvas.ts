import type { ControladorVfx } from "./ControladorVfx";
import type { PresetParticulas, VelocidadeAnimacao } from "./VfxTypes";

export const MAX_PARTICULAS_CANVAS = 80;

export interface ParticulaPixel {
  ativa: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  gravidade: number;
  tamanho: number; // 2..4 px escaláveis
  cor: string;
  vidaMs: number;
  vidaMaxMs: number;
  destinoX: number | null;
  destinoY: number | null;
  texto: string | null;
}

const PALETAS_PRESET: Readonly<Record<PresetParticulas, readonly string[]>> = {
  impacto: ["#fffaf0", "#f7c948", "#ff9f43"],
  critico: ["#fff3c4", "#f5c542", "#ff7b29", "#ffffff"],
  vapor_mecha: ["#e2e8f0", "#cbd5e1", "#f59e0b"],
  cura: ["#34c77b", "#5eead4", "#fde68a"],
  sangramento: ["#e04f5f", "#b91c1c", "#fda4af"],
  doente: ["#9b6bff", "#4ade80", "#c084fc"],
  furia: ["#ff7b29", "#facc15", "#ef4444"],
  escudo_estilhaco: ["#67d8ef", "#4ea8de", "#e0f2fe"],
  roubo_vida: ["#dc2626", "#f43f5e", "#fda4af"],
  estrelas_vitoria: ["#f5c542", "#fff3c4", "#38bdf8"],
  vagalumes_noite: ["#fef08a", "#fde047", "#bae6fd"],
  zzz: ["#e2e8f0", "#bae6fd"],
  poeira: ["#d6c8b8", "#f4e6cc", "#a89886"],
};

function criarParticulaVazia(): ParticulaPixel {
  return {
    ativa: false,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    gravidade: 0,
    tamanho: 3,
    cor: "#ffffff",
    vidaMs: 0,
    vidaMaxMs: 400,
    destinoX: null,
    destinoY: null,
    texto: null,
  };
}

/**
 * Overlay `<canvas>` 2D leve com pool fixo **`≤ 80` partículas quadradas (`2×2`–`4×4` px)**,
 * `imageSmoothingEnabled = false`, e loop `requestAnimationFrame` auto-suspenso quando ocioso
 * (`0%` CPU parada). Pode compor no mesmo frame as tiras RGBA de `ControladorVfx` sem somá-las
 * ao limite de `80` partículas (Módulo `10` · 3.2 e 3.4).
 */
export class MotorParticulasCanvas {
  private readonly _pool: ParticulaPixel[];
  private readonly _gerarAleatorio: () => number;
  private readonly _reducedMotion: () => boolean;
  private _canvas: HTMLCanvasElement | null = null;
  private _ctx: CanvasRenderingContext2D | null = null;
  private _controladorVfx: ControladorVfx | null = null;
  private _stageScale: number = 1;
  private _velocidade: VelocidadeAnimacao = "1x";
  private _rafId: number | null = null;
  private _ultimoFrameMs: number = 0;

  constructor(opcoes: {
    readonly gerarAleatorio?: () => number;
    readonly reducedMotion?: () => boolean;
    readonly controladorVfx?: ControladorVfx;
  } = {}) {
    this._pool = Array.from({ length: MAX_PARTICULAS_CANVAS }, criarParticulaVazia);
    this._gerarAleatorio = opcoes.gerarAleatorio ?? Math.random;
    this._reducedMotion = opcoes.reducedMotion ?? (() => false);
    this._controladorVfx = opcoes.controladorVfx ?? null;
  }

  public get capacidadeMaxima(): number {
    return MAX_PARTICULAS_CANVAS;
  }

  public get quantidadeAtivas(): number {
    let total = 0;
    for (const p of this._pool) {
      if (p.ativa) total += 1;
    }
    return total;
  }

  public get loopAtivo(): boolean {
    return this._rafId !== null;
  }

  public anexarCanvas(canvas: HTMLCanvasElement, controladorVfx?: ControladorVfx): void {
    this._canvas = canvas;
    this._ctx = canvas.getContext("2d");
    if (controladorVfx) {
      this._controladorVfx = controladorVfx;
    }
    this.acordarSeNecessario();
  }

  public definirEscala(stageScale: number): void {
    this._stageScale = Number.isFinite(stageScale) && stageScale > 0 ? stageScale : 1;
  }

  public definirVelocidade(velocidade: VelocidadeAnimacao): void {
    this._velocidade = velocidade;
  }

  public acordarSeNecessario(): void {
    if (
      this._rafId !== null ||
      !this._ctx ||
      typeof requestAnimationFrame === "undefined"
    ) {
      return;
    }
    const temTrabalho =
      this.quantidadeAtivas > 0 || (this._controladorVfx?.quantidadeAtivas ?? 0) > 0;
    if (!temTrabalho) {
      return;
    }

    this._ultimoFrameMs = typeof performance !== "undefined" ? performance.now() : Date.now();
    const tick = (agora: number): void => {
      const dt = Math.min(64, Math.max(1, agora - this._ultimoFrameMs));
      this._ultimoFrameMs = agora;

      this.atualizar(dt);
      this._controladorVfx?.atualizar(dt, this._velocidade);
      this.renderizar();

      const aindaAtivo =
        this.quantidadeAtivas > 0 || (this._controladorVfx?.quantidadeAtivas ?? 0) > 0;
      if (aindaAtivo) {
        this._rafId = requestAnimationFrame(tick);
      } else {
        this._rafId = null;
      }
    };

    this._rafId = requestAnimationFrame(tick);
  }

  public emitir(
    preset: PresetParticulas,
    x: number,
    y: number,
    opcoes: {
      readonly quantidade?: number;
      readonly destinoX?: number;
      readonly destinoY?: number;
    } = {}
  ): number {
    if (this._velocidade === "instantaneo") {
      return 0;
    }

    const baseQtd =
      opcoes.quantidade ??
      (preset === "critico" || preset === "escudo_estilhaco"
        ? 14
        : preset === "vagalumes_noite"
          ? 12
          : preset === "zzz"
            ? 2
            : 8);

    const qtdAlvo = this._reducedMotion() ? Math.max(1, Math.ceil(baseQtd * 0.35)) : baseQtd;
    const paleta = PALETAS_PRESET[preset];
    let criadas = 0;

    for (let i = 0; i < qtdAlvo; i++) {
      const slot = this.obterSlotLivre();
      if (!slot) {
        break;
      }

      const ang = this._gerarAleatorio() * Math.PI * 2;
      const cor = paleta[Math.floor(this._gerarAleatorio() * paleta.length) % paleta.length]!;
      const tam = 2 + Math.floor(this._gerarAleatorio() * 3); // 2, 3 ou 4 px

      slot.ativa = true;
      slot.x = x + (this._gerarAleatorio() - 0.5) * 14;
      slot.y = y + (this._gerarAleatorio() - 0.5) * 12;
      slot.tamanho = tam;
      slot.cor = cor;
      slot.vidaMs = 0;
      slot.destinoX = null;
      slot.destinoY = null;
      slot.texto = null;
      slot.gravidade = 0;

      if (preset === "roubo_vida" && opcoes.destinoX !== undefined && opcoes.destinoY !== undefined) {
        slot.destinoX = opcoes.destinoX;
        slot.destinoY = opcoes.destinoY;
        slot.vx = (this._gerarAleatorio() - 0.5) * 60;
        slot.vy = -40 - this._gerarAleatorio() * 50;
        slot.vidaMaxMs = 420 + this._gerarAleatorio() * 140;
      } else if (preset === "cura" || preset === "doente" || preset === "vapor_mecha") {
        slot.vx = (this._gerarAleatorio() - 0.5) * 32;
        slot.vy = -34 - this._gerarAleatorio() * 44;
        slot.vidaMaxMs = 520 + this._gerarAleatorio() * 240;
      } else if (preset === "zzz") {
        slot.vx = 12 + this._gerarAleatorio() * 10;
        slot.vy = -22 - this._gerarAleatorio() * 12;
        slot.vidaMaxMs = 950;
        slot.texto = "Z";
      } else if (preset === "vagalumes_noite") {
        slot.vx = (this._gerarAleatorio() - 0.5) * 20;
        slot.vy = (this._gerarAleatorio() - 0.5) * 16;
        slot.vidaMaxMs = 2200 + this._gerarAleatorio() * 1400;
      } else if (preset === "sangramento") {
        slot.vx = (this._gerarAleatorio() - 0.5) * 55;
        slot.vy = -20 - this._gerarAleatorio() * 35;
        slot.gravidade = 220;
        slot.vidaMaxMs = 460 + this._gerarAleatorio() * 160;
      } else {
        const vel = preset === "critico" ? 90 + this._gerarAleatorio() * 120 : 45 + this._gerarAleatorio() * 75;
        slot.vx = Math.cos(ang) * vel;
        slot.vy = Math.sin(ang) * vel - 20;
        slot.gravidade = preset === "poeira" ? 30 : 120;
        slot.vidaMaxMs = 340 + this._gerarAleatorio() * 220;
      }

      criadas += 1;
    }

    this.acordarSeNecessario();
    return criadas;
  }

  public atualizar(deltaMs: number): void {
    if (!Number.isFinite(deltaMs) || deltaMs <= 0) {
      return;
    }
    const mult = this._velocidade === "2x" ? 2 : 1;
    const dtMs = deltaMs * mult;
    const dtSeg = dtMs / 1000;

    for (const p of this._pool) {
      if (!p.ativa) {
        continue;
      }
      p.vidaMs += dtMs;
      if (p.vidaMs >= p.vidaMaxMs) {
        p.ativa = false;
        continue;
      }

      if (p.destinoX !== null && p.destinoY !== null) {
        const t = Math.min(1, dtSeg * 7);
        p.x += (p.destinoX - p.x) * t + p.vx * dtSeg * 0.25;
        p.y += (p.destinoY - p.y) * t + p.vy * dtSeg * 0.25;
      } else {
        p.vy += p.gravidade * dtSeg;
        p.x += p.vx * dtSeg;
        p.y += p.vy * dtSeg;
      }
    }
  }

  public renderizar(): void {
    if (!this._ctx || !this._canvas) {
      return;
    }
    const ctx = this._ctx;
    ctx.clearRect(0, 0, this._canvas.width, this._canvas.height);
    ctx.imageSmoothingEnabled = false;

    // Camada 0: Spritesheets VFX RGBA (NÃO consomem pool de 80 partículas!)
    this._controladorVfx?.renderizar(ctx, this._stageScale);

    // Camada 3: Partículas quadradas pixel art (<= 80)
    ctx.save();
    for (const p of this._pool) {
      if (!p.ativa) {
        continue;
      }
      const alpha = Math.max(0, 1 - p.vidaMs / p.vidaMaxMs);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.cor;

      if (p.texto) {
        const fontSize = Math.max(8, Math.round(11 * this._stageScale));
        ctx.font = `700 ${fontSize}px monospace`;
        ctx.fillText(p.texto, Math.round(p.x), Math.round(p.y));
      } else {
        const s = Math.max(2, Math.round(p.tamanho * this._stageScale));
        ctx.fillRect(Math.round(p.x - s / 2), Math.round(p.y - s / 2), s, s);
      }
    }
    ctx.restore();
  }

  public limpar(): void {
    for (const p of this._pool) {
      p.ativa = false;
    }
    this._controladorVfx?.limpar();
    if (this._ctx && this._canvas) {
      this._ctx.clearRect(0, 0, this._canvas.width, this._canvas.height);
    }
    this.pararLoop();
  }

  public destruir(): void {
    this.limpar();
    this._canvas = null;
    this._ctx = null;
  }

  private pararLoop(): void {
    if (this._rafId !== null && typeof cancelAnimationFrame !== "undefined") {
      cancelAnimationFrame(this._rafId);
      this._rafId = null;
    }
  }

  private obterSlotLivre(): ParticulaPixel | null {
    for (const p of this._pool) {
      if (!p.ativa) {
        return p;
      }
    }
    return null;
  }
}
