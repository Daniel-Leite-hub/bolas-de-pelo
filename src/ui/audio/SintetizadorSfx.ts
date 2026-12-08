import type { CodigoNpc, ExpressaoRetrato } from "../../domain/narrative/DialogoTypes";
import type {
  CodigoSfx,
  EstiloMiadoSerenata,
  FormaOndaSynth,
  PrioridadeSfx,
  ReceitaSfx,
  VelocidadeAudio,
} from "./AudioTypes";
import {
  CATALOGO_SFX,
  midiParaHz,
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

export interface OpcoesVozMiadoGato {
  readonly notaMidi: number;
  readonly ganho: number;
  readonly inicioCtx: number;
  readonly duracaoSeg: number;
  readonly vibratoHz?: number;
  readonly coro?: boolean;
  readonly scoopSemitons?: number;
  readonly quedaFinalSemitons?: number;
  readonly brilhoFormante?: number;
}

/**
 * Síntese vocal felina por **formantes paralelos** (`F1 + F2 + F3` varrendo `"m → i → a → o → u"`),
 * *portamento* dramático de ataque (*scoop*), vibrato lírico atrasado e suspiro descendente no final.
 * Compartilhada entre `bgm_serenata_telhado` (balada inspirada em *Baka Mitai* em voz de gatos)
 * e os miados cantados ao vivo pelo jogador na **Serenata do Telhado**.
 */
export function agendarVozMiadoGato(
  ctx: AudioContext,
  destino: AudioNode,
  opcoes: OpcoesVozMiadoGato
): GainNode {
  const dur = Math.max(0.08, opcoes.duracaoSeg);
  const t0 = opcoes.inicioCtx;
  const t1 = t0 + dur;
  const freq = Math.max(80, midiParaHz(opcoes.notaMidi));
  const vibratoHz = opcoes.vibratoHz ?? (opcoes.coro ? 6.1 : 5.4);
  const brilho = opcoes.brilhoFormante ?? 1;

  // Envelope vocal: ataque macio ("m"), barriga expressiva ("aaa"), desvanecimento choroso ("uuu~")
  const env = ctx.createGain();
  const tAtaque = Math.min(0.06, Math.max(0.018, dur * 0.14));
  const tPico = Math.min(dur * 0.42, tAtaque + 0.12);
  const tSustain = Math.max(tPico + 0.01, dur * 0.78);
  env.gain.setValueAtTime(0.0001, t0);
  env.gain.linearRampToValueAtTime(Math.max(0.001, opcoes.ganho * 0.72), t0 + tAtaque);
  env.gain.linearRampToValueAtTime(Math.max(0.001, opcoes.ganho), t0 + tPico);
  env.gain.linearRampToValueAtTime(Math.max(0.001, opcoes.ganho * 0.76), t0 + tSustain);
  env.gain.exponentialRampToValueAtTime(0.0001, t1);
  env.connect(destino);

  // Barramento das cordas vocais -> banco de formantes felinos ("m-i-a-o-u")
  let entradaCordas: AudioNode = env;
  if (typeof ctx.createBiquadFilter === "function") {
    const bus = ctx.createGain();
    bus.gain.setValueAtTime(1, t0);

    const tI = t0 + Math.min(0.11, dur * 0.16);
    const tA = t0 + Math.min(0.32, dur * 0.4);
    const tU = t0 + dur * 0.84;

    // F1 (abertura da boca: "m" 330 -> "i" 430 -> "aa" ~820 -> "uu" 400 Hz)
    const f1 = ctx.createBiquadFilter();
    f1.type = "bandpass";
    if (f1.Q) f1.Q.setValueAtTime(opcoes.coro ? 2.8 : 3.4, t0);
    const f1Aberto = Math.min(1060, Math.max(690, freq * 1.65)) * brilho;
    f1.frequency.setValueAtTime(330 * brilho, t0);
    f1.frequency.exponentialRampToValueAtTime(440 * brilho, tI);
    f1.frequency.exponentialRampToValueAtTime(Math.max(300, f1Aberto), tA);
    f1.frequency.exponentialRampToValueAtTime(390 * brilho, tU);
    const g1 = ctx.createGain();
    g1.gain.setValueAtTime(1.55, t0);
    bus.connect(f1);
    f1.connect(g1);
    g1.connect(env);

    // F2 (assinatura nasal felina: "m" 1150 -> "ii" 2480 -> "aa" 1440 -> "oou" 820 Hz)
    const f2 = ctx.createBiquadFilter();
    f2.type = "bandpass";
    if (f2.Q) f2.Q.setValueAtTime(opcoes.coro ? 3.8 : 4.6, t0);
    f2.frequency.setValueAtTime(Math.min(3400, 1180 * brilho), t0);
    f2.frequency.exponentialRampToValueAtTime(Math.min(3600, 2480 * brilho), tI);
    f2.frequency.exponentialRampToValueAtTime(Math.min(3200, 1440 * brilho), tA);
    f2.frequency.exponentialRampToValueAtTime(Math.max(480, 820 * brilho), tU);
    const g2 = ctx.createGain();
    g2.gain.setValueAtTime(1.22, t0);
    bus.connect(f2);
    f2.connect(g2);
    g2.connect(env);

    // F3 (brilho sutil de garganta/focinho felino)
    const f3 = ctx.createBiquadFilter();
    f3.type = "bandpass";
    if (f3.Q) f3.Q.setValueAtTime(5.5, t0);
    f3.frequency.setValueAtTime(Math.min(4400, 2980 * brilho), t0);
    f3.frequency.exponentialRampToValueAtTime(Math.min(4000, 2460 * brilho), tU);
    const g3 = ctx.createGain();
    g3.gain.setValueAtTime(opcoes.coro ? 0.28 : 0.36, t0);
    bus.connect(f3);
    f3.connect(g3);
    g3.connect(env);

    // Base quente na fundamental para preservar afinação clara da melodia
    const corpo = ctx.createBiquadFilter();
    corpo.type = "lowpass";
    corpo.frequency.setValueAtTime(Math.min(1150, freq * 1.95), t0);
    const gCorpo = ctx.createGain();
    gCorpo.gain.setValueAtTime(0.34, t0);
    bus.connect(corpo);
    corpo.connect(gCorpo);
    gCorpo.connect(env);

    entradaCordas = bus;
  }

  // Contorno de pitch: scoop dramático de miado ("m-ii-aa") + suspiro final ("-uu~")
  const scoopSemitons = opcoes.scoopSemitons ?? (dur >= 0.65 ? -2.6 : -1.65);
  const quedaSemitons = opcoes.quedaFinalSemitons ?? (dur >= 0.45 ? -0.75 : -0.2);
  const freqInicio = Math.max(40, freq * Math.pow(2, scoopSemitons / 12));
  const freqOvershoot = freq * (scoopSemitons < 0 ? 1.014 : 0.99);
  const freqFinal = Math.max(40, freq * Math.pow(2, quedaSemitons / 12));
  const tScoop = t0 + Math.min(0.145, Math.max(0.045, dur * 0.2));
  const tAssento = Math.min(t1 - 0.02, tScoop + 0.045);
  const tInicioQueda = Math.max(tAssento, t0 + dur * 0.8);

  const vozes: Array<{ readonly tipo: OscillatorType; readonly detune: number; readonly mix: number }> =
    opcoes.coro
      ? [
          { tipo: "sawtooth", detune: -9, mix: 0.56 },
          { tipo: "sawtooth", detune: 9, mix: 0.52 },
          { tipo: "triangle", detune: 2, mix: 0.34 },
        ]
      : [
          { tipo: "sawtooth", detune: 0, mix: 0.86 },
          { tipo: "triangle", detune: 5, mix: 0.32 },
        ];

  const osciladores: OscillatorNode[] = [];
  for (const voz of vozes) {
    const osc = ctx.createOscillator();
    osc.type = voz.tipo;
    if (osc.detune) {
      osc.detune.setValueAtTime(voz.detune, t0);
    }
    osc.frequency.setValueAtTime(freqInicio, t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqOvershoot), tScoop);
    if (tAssento > tScoop) {
      osc.frequency.exponentialRampToValueAtTime(freq, tAssento);
    }
    if (dur >= 0.35 && t1 > tInicioQueda) {
      osc.frequency.setValueAtTime(freq, tInicioQueda);
      osc.frequency.exponentialRampToValueAtTime(freqFinal, t1);
    }

    const mixGain = ctx.createGain();
    mixGain.gain.setValueAtTime(voz.mix, t0);
    osc.connect(mixGain);
    mixGain.connect(entradaCordas);
    osc.start(t0);
    osc.stop(t1 + 0.03);
    osciladores.push(osc);
  }

  // Vibrato lírico atrasado (estilo crooner de karaokê / balada dramática)
  if (vibratoHz > 0 && dur >= 0.26) {
    const lfo = ctx.createOscillator();
    lfo.type = "sine";
    lfo.frequency.setValueAtTime(vibratoHz, t0);
    const vibGain = ctx.createGain();
    const profRazao = opcoes.coro ? 0.021 : dur >= 0.8 ? 0.02 : 0.015;
    vibGain.gain.setValueAtTime(0.0001, t0);
    vibGain.gain.setValueAtTime(0.0001, tScoop);
    vibGain.gain.linearRampToValueAtTime(
      freq * profRazao,
      Math.min(t1, tScoop + Math.min(0.22, dur * 0.34))
    );
    lfo.connect(vibGain);
    for (const osc of osciladores) {
      vibGain.connect(osc.frequency);
    }
    lfo.start(t0);
    lfo.stop(t1 + 0.03);
  }

  return env;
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

  public tocarMiadoSerenata(
    notaMidi: number,
    estilo: EstiloMiadoSerenata,
    perfeito: boolean = false
  ): boolean {
    const agora = this._agoraMs();
    if (!this.reservarSlotPolifonia("combate", agora)) {
      return false;
    }

    const inicioCtx = this._ctx.currentTime + 0.004;
    const duracaoSeg =
      estilo === "uivo"
        ? perfeito
          ? 0.56
          : 0.44
        : estilo === "grave"
          ? perfeito
            ? 0.42
            : 0.34
          : estilo === "desafinado"
            ? 0.2
            : perfeito
              ? 0.36
              : 0.28;

    const env = agendarVozMiadoGato(this._ctx, this._sfxBus, {
      notaMidi: estilo === "desafinado" ? notaMidi - 1.5 : notaMidi,
      ganho: estilo === "desafinado" ? 0.14 : perfeito ? 0.2 : 0.16,
      inicioCtx,
      duracaoSeg,
      vibratoHz: estilo === "uivo" ? 6.2 : estilo === "grave" ? 4.8 : estilo === "desafinado" ? 9.5 : 5.6,
      coro: perfeito && estilo === "uivo",
      scoopSemitons:
        estilo === "desafinado" ? 1.8 : estilo === "uivo" ? -3.2 : estilo === "grave" ? -1.4 : -2.1,
      quedaFinalSemitons: estilo === "desafinado" ? -3.4 : estilo === "uivo" ? -1.1 : -0.45,
      brilhoFormante: estilo === "agudo" ? 1.16 : estilo === "grave" ? 0.82 : estilo === "desafinado" ? 1.24 : 1.04,
    });

    this._vozesAtivas.push({
      prioridade: "combate",
      expiraEmMs: agora + Math.ceil(duracaoSeg * 1000) + 40,
      encerrar: () => {
        const now = this._ctx.currentTime;
        try {
          env.gain.cancelScheduledValues(now);
          env.gain.setValueAtTime(0.0001, now);
        } catch {
          // noop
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
