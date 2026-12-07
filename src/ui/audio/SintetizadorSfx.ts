import type { CodigoNpc, ExpressaoRetrato } from "../../domain/narrative/DialogoTypes";
import type {
  CodigoSfx,
  FormaOndaSynth,
  PrioridadeSfx,
  ReceitaSfx,
  VelocidadeAudio,
} from "./AudioTypes";
import {
  CATALOGO_SFX,
  obterPerfilVozNpc,
  PERFIS_VOZ_RECEITA,
  PESO_PRIORIDADE_SFX,
} from "./CatalogoAudio";

export const DEBOUNCE_SFX_MS = 45;
export const DEBOUNCE_BLIP_MS = 65;
export const MAX_VOZES_SFX_SIMULTANEAS = 6;
const FATOR_CAUDA_2X = 0.8; // -20% de cauda em 2x preservando pitch original!

export interface RecursosSynthCompartilhados {
  readonly noiseBuffer: AudioBuffer | null;
  readonly pulse25: PeriodicWave | null;
  readonly pulse12: PeriodicWave | null;
}

function criarOndaPulso(ctx: AudioContext, dutyCycle: number): PeriodicWave | null {
  if (typeof ctx.createPeriodicWave !== "function") {
    return null;
  }
  try {
    const harmonicos = 16;
    const real = new Float32Array(harmonicos + 1);
    const imag = new Float32Array(harmonicos + 1);
    for (let n = 1; n <= harmonicos; n++) {
      real[n] = 0;
      imag[n] = (2 / (n * Math.PI)) * Math.sin(n * Math.PI * dutyCycle);
    }
    return ctx.createPeriodicWave(real, imag);
  } catch {
    return null;
  }
}

function criarNoiseBuffer(ctx: AudioContext): AudioBuffer | null {
  if (typeof ctx.createBuffer !== "function") {
    return null;
  }
  try {
    const sampleRate = ctx.sampleRate || 44100;
    const tamanho = Math.max(1024, Math.floor(sampleRate * 0.5));
    const buffer = ctx.createBuffer(1, tamanho, sampleRate);
    const dados = buffer.getChannelData(0);
    // Ruído pseudo-aleatório determinístico leve (LFSR simples estilo chiptune)
    let seed = 0x5f3759df;
    for (let i = 0; i < dados.length; i++) {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      dados[i] = (seed / 0xffffffff) * 2 - 1;
    }
    return buffer;
  } catch {
    return null;
  }
}

export function criarRecursosSynth(ctx: AudioContext): RecursosSynthCompartilhados {
  return {
    noiseBuffer: criarNoiseBuffer(ctx),
    pulse25: criarOndaPulso(ctx, 0.25),
    pulse12: criarOndaPulso(ctx, 0.125),
  };
}

export function aplicarFormaOnda(
  osc: OscillatorNode,
  onda: Exclude<FormaOndaSynth, "noise">,
  recursos: RecursosSynthCompartilhados
): void {
  if (onda === "pulse25" && recursos.pulse25 && typeof osc.setPeriodicWave === "function") {
    osc.setPeriodicWave(recursos.pulse25);
    return;
  }
  if (onda === "pulse12" && recursos.pulse12 && typeof osc.setPeriodicWave === "function") {
    osc.setPeriodicWave(recursos.pulse12);
    return;
  }
  osc.type = onda === "pulse25" || onda === "pulse12" ? "square" : onda;
}

interface VozSfxAtiva {
  readonly prioridade: PrioridadeSfx;
  readonly expiraEmMs: number;
  readonly encerrar: () => void;
}

export interface OpcoesSintetizadorSfx {
  readonly agoraMs?: () => number;
  readonly gerarAleatorio?: () => number;
}

/**
 * Executa as 58 receitas procedurais de SFX e os 8 perfis de "blip" vocal dos 19 NPCs
 * com debounce (`45ms`/`65ms`), polifonia máxima (`6` vozes por prioridade) e encurtamento
 * de cauda em `2x` (`~20%`) preservando o pitch original (Módulo `12` · 2.2).
 */
export class SintetizadorSfx {
  private readonly _ctx: AudioContext;
  private readonly _sfxBus: GainNode;
  private readonly _recursos: RecursosSynthCompartilhados;
  private readonly _agoraMs: () => number;
  private readonly _gerarAleatorio: () => number;
  private readonly _ultimoDisparoPorSfx: Map<string, number> = new Map();
  private readonly _vozesAtivas: VozSfxAtiva[] = [];
  private _ultimoBlipMs: number = -Infinity;

  constructor(
    ctx: AudioContext,
    sfxBus: GainNode,
    recursos: RecursosSynthCompartilhados,
    opcoes: OpcoesSintetizadorSfx = {}
  ) {
    this._ctx = ctx;
    this._sfxBus = sfxBus;
    this._recursos = recursos;
    this._agoraMs = opcoes.agoraMs ?? (() => Date.now());
    this._gerarAleatorio = opcoes.gerarAleatorio ?? Math.random;
  }

  public get quantidadeVozesAtivas(): number {
    this.limparVozesExpiradas(this._agoraMs());
    return this._vozesAtivas.length;
  }

  public tocarSfx(id: CodigoSfx, velocidade: VelocidadeAudio = "1x"): boolean {
    const receita: ReceitaSfx | undefined = CATALOGO_SFX[id];
    if (!receita) {
      return false;
    }

    const agora = this._agoraMs();
    const ultimo = this._ultimoDisparoPorSfx.get(id);
    if (ultimo !== undefined && agora - ultimo < DEBOUNCE_SFX_MS) {
      return false;
    }

    if (!this.reservarSlotPolifonia(receita.prioridade, agora)) {
      return false;
    }

    this._ultimoDisparoPorSfx.set(id, agora);
    const fatorDuracao = velocidade === "2x" ? FATOR_CAUDA_2X : 1;
    const inicioCtx = this._ctx.currentTime;
    const ganhosCriados: GainNode[] = [];
    let duracaoTotalSeg = 0.05;

    for (const seg of receita.segmentos) {
      const t0 = inicioCtx + seg.atrasoSeg * fatorDuracao;
      const dur = Math.max(0.02, seg.duracaoSeg * fatorDuracao);
      const t1 = t0 + dur;
      duracaoTotalSeg = Math.max(duracaoTotalSeg, t1 - inicioCtx);

      const env = this._ctx.createGain();
      env.gain.setValueAtTime(0.0001, t0);
      env.gain.linearRampToValueAtTime(Math.max(0.001, seg.ganho), t0 + Math.min(0.008, dur * 0.25));
      env.gain.exponentialRampToValueAtTime(0.0001, t1);
      ganhosCriados.push(env);

      let destino: AudioNode = env;
      if (seg.filtroHz !== undefined && typeof this._ctx.createBiquadFilter === "function") {
        const filtro = this._ctx.createBiquadFilter();
        filtro.type = "lowpass";
        filtro.frequency.setValueAtTime(seg.filtroHz, t0);
        filtro.connect(env);
        destino = filtro;
      }
      env.connect(this._sfxBus);

      if (seg.onda === "noise") {
        if (this._recursos.noiseBuffer && typeof this._ctx.createBufferSource === "function") {
          const src = this._ctx.createBufferSource();
          src.buffer = this._recursos.noiseBuffer;
          src.loop = true;
          if (typeof src.playbackRate?.setValueAtTime === "function") {
            const rateIni = Math.max(0.25, Math.min(4, seg.freqInicialHz / 1200));
            src.playbackRate.setValueAtTime(rateIni, t0);
            if (seg.freqFinalHz !== undefined) {
              const rateFim = Math.max(0.2, Math.min(4, seg.freqFinalHz / 1200));
              src.playbackRate.linearRampToValueAtTime(rateFim, t1);
            }
          }
          src.connect(destino);
          src.start(t0);
          src.stop(t1 + 0.01);
        }
      } else {
        const osc = this._ctx.createOscillator();
        aplicarFormaOnda(osc, seg.onda, this._recursos);
        osc.frequency.setValueAtTime(Math.max(20, seg.freqInicialHz), t0);
        if (seg.freqFinalHz !== undefined) {
          osc.frequency.exponentialRampToValueAtTime(Math.max(20, seg.freqFinalHz), t1);
        }
        osc.connect(destino);
        osc.start(t0);
        osc.stop(t1 + 0.01);
      }
    }

    this._vozesAtivas.push({
      prioridade: receita.prioridade,
      expiraEmMs: agora + Math.ceil(duracaoTotalSeg * 1000),
      encerrar: () => {
        const now = this._ctx.currentTime;
        for (const g of ganhosCriados) {
          try {
            g.gain.cancelScheduledValues(now);
            g.gain.setValueAtTime(0.0001, now);
          } catch {
            // ignorar nós já finalizados
          }
        }
      },
    });

    return true;
  }

  public tocarBlipNpc(npcId?: CodigoNpc, expressao?: ExpressaoRetrato): boolean {
    const agora = this._agoraMs();
    if (agora - this._ultimoBlipMs < DEBOUNCE_BLIP_MS) {
      return false;
    }
    if (!this.reservarSlotPolifonia("ui", agora)) {
      return false;
    }

    this._ultimoBlipMs = agora;
    const perfil = obterPerfilVozNpc(npcId);
    const receita = PERFIS_VOZ_RECEITA[perfil];

    // Ajustes finos por NPC específico (Módulo 12 · 2.2)
    let fatorNpc = 1;
    if (npcId === "npc_dono") fatorNpc = 1.15;
    else if (npcId === "npc_bell") fatorNpc = 1.24;
    else if (npcId === "npc_thorfinn") fatorNpc = 0.9;

    // Ajuste de expressão e micro-variação ±6%
    let fatorExpressao = 1;
    let ganhoExtra = 1;
    if (expressao === "furia" || expressao === "dramatico") {
      fatorExpressao = 1.07;
      ganhoExtra = 1.2;
    } else if (expressao === "feliz" || expressao === "sardinha") {
      fatorExpressao = 1.1;
    } else if (expressao === "derrotado") {
      fatorExpressao = 0.86;
    }

    const jitter = 0.94 + this._gerarAleatorio() * 0.12; // ±6%
    const baseMid = (receita.freqMinHz + receita.freqMaxHz) * 0.5;
    const freqIni = Math.max(40, baseMid * fatorNpc * fatorExpressao * jitter);
    const freqFim = receita.freqFinalRazao ? Math.max(40, freqIni * receita.freqFinalRazao) : freqIni;

    const t0 = this._ctx.currentTime;
    const t1 = t0 + receita.duracaoSeg;
    const env = this._ctx.createGain();
    env.gain.setValueAtTime(0.0001, t0);
    env.gain.linearRampToValueAtTime(receita.ganho * ganhoExtra, t0 + 0.005);
    env.gain.exponentialRampToValueAtTime(0.0001, t1);
    env.connect(this._sfxBus);

    let destino: AudioNode = env;
    if (typeof this._ctx.createBiquadFilter === "function") {
      const filtro = this._ctx.createBiquadFilter();
      filtro.type = "lowpass";
      filtro.frequency.setValueAtTime(
        expressao === "furia" ? receita.filtroHz * 1.45 : receita.filtroHz,
        t0
      );
      filtro.connect(env);
      destino = filtro;
    }

    const osc = this._ctx.createOscillator();
    aplicarFormaOnda(osc, receita.onda, this._recursos);
    osc.frequency.setValueAtTime(freqIni, t0);
    if (freqFim !== freqIni) {
      osc.frequency.exponentialRampToValueAtTime(freqFim, t1);
    }
    osc.connect(destino);
    osc.start(t0);
    osc.stop(t1 + 0.01);

    this._vozesAtivas.push({
      prioridade: "ui",
      expiraEmMs: agora + Math.ceil(receita.duracaoSeg * 1000),
      encerrar: () => {
        try {
          env.gain.setValueAtTime(0.0001, this._ctx.currentTime);
        } catch {
          // noop
        }
      },
    });

    return true;
  }

  public limparHistorico(): void {
    this._ultimoDisparoPorSfx.clear();
    this._ultimoBlipMs = -Infinity;
    for (const voz of this._vozesAtivas) {
      voz.encerrar();
    }
    this._vozesAtivas.length = 0;
  }

  private limparVozesExpiradas(agora: number): void {
    for (let i = this._vozesAtivas.length - 1; i >= 0; i--) {
      if (this._vozesAtivas[i]!.expiraEmMs <= agora) {
        this._vozesAtivas.splice(i, 1);
      }
    }
  }

  private reservarSlotPolifonia(prioridadeNova: PrioridadeSfx, agora: number): boolean {
    this.limparVozesExpiradas(agora);
    if (this._vozesAtivas.length < MAX_VOZES_SFX_SIMULTANEAS) {
      return true;
    }

    // Evita clipping despejando a voz de menor prioridade (ou mais antiga do mesmo nível)
    let indiceVitima = -1;
    let pesoVitima = Infinity;
    for (let i = 0; i < this._vozesAtivas.length; i++) {
      const peso = PESO_PRIORIDADE_SFX[this._vozesAtivas[i]!.prioridade];
      if (peso < pesoVitima) {
        pesoVitima = peso;
        indiceVitima = i;
      }
    }

    const pesoNovo = PESO_PRIORIDADE_SFX[prioridadeNova];
    if (indiceVitima >= 0 && pesoNovo >= pesoVitima) {
      const [removida] = this._vozesAtivas.splice(indiceVitima, 1);
      removida?.encerrar();
      return true;
    }
    return false;
  }
}
