import type { PeriodoDia } from "../../domain/types/CombateTypes";
import type {
  CodigoBgm,
  FormaOndaSynth,
  ModoParadaBgm,
  PartituraBgm,
  TipoPercussaoStep,
} from "./AudioTypes";
import {
  BONUS_BPM_HORA_DA_RACAO_PERCENT,
  CATALOGO_BGM,
  midiParaHz,
  PASSOS_POR_COMPASSO,
} from "./CatalogoAudio";
import { aplicarFormaOnda, type RecursosSynthCompartilhados } from "./SintetizadorSfx";

const INTERVALO_SCHEDULER_MS = 25;
const JANELA_LOOKAHEAD_SEG = 0.1;
const FADE_IN_PADRAO_SEG = 0.25;
const FADE_OUT_PADRAO_SEG = 0.3;
const CORTE_SECO_SEG = 0.015; // 15ms anti-pop (Módulo 12 · 2.3)
const RAMPA_FILTRO_PERIODO_SEG = 0.6;

/**
 * Sequenciador *lookahead* (`25ms` agendando `100ms` à frente em `AudioContext.currentTime`)
 * para as `11` partituras chiptune 16-bit de `4` canais em grade `4/4` (`16` passos/compasso).
 */
export class SequenciadorBgm {
  private readonly _ctx: AudioContext;
  private readonly _bgmBus: GainNode;
  private readonly _trackGain: GainNode;
  private readonly _filtro: BiquadFilterNode | null;
  private readonly _recursos: RecursosSynthCompartilhados;

  private _partituraAtual: PartituraBgm | null = null;
  private _passoAtual: number = 0;
  private _proximoPassoCtx: number = 0;
  private _timerId: ReturnType<typeof setInterval> | null = null;
  private _periodo: PeriodoDia = "dia";
  private _horaDaRacaoAtiva: boolean = false;
  private _camadaEspecialAtiva: boolean = false;
  private _acordeSuspensoNodes: Array<{ readonly osc: OscillatorNode; readonly gain: GainNode }> =
    [];

  constructor(
    ctx: AudioContext,
    bgmBus: GainNode,
    recursos: RecursosSynthCompartilhados
  ) {
    this._ctx = ctx;
    this._bgmBus = bgmBus;
    this._recursos = recursos;

    this._trackGain = ctx.createGain();
    this._trackGain.gain.setValueAtTime(1, ctx.currentTime);

    if (typeof ctx.createBiquadFilter === "function") {
      this._filtro = ctx.createBiquadFilter();
      this._filtro.type = "lowpass";
      this._filtro.frequency.setValueAtTime(6400, ctx.currentTime);
      this._trackGain.connect(this._filtro);
      this._filtro.connect(this._bgmBus);
    } else {
      this._filtro = null;
      this._trackGain.connect(this._bgmBus);
    }
  }

  public get bgmAtual(): CodigoBgm | null {
    return this._partituraAtual?.id ?? null;
  }

  public get acordeSuspensoAtivo(): boolean {
    return this._acordeSuspensoNodes.length > 0;
  }

  public get periodoModuladoAtivo(): boolean {
    return Boolean(this._partituraAtual?.modulacaoPeriodo);
  }

  public obterBpmEfetivo(): number {
    if (!this._partituraAtual) {
      return 0;
    }
    let fator = 1;
    if (this._horaDaRacaoAtiva && this._partituraAtual.suportaHoraDaRacao) {
      fator += BONUS_BPM_HORA_DA_RACAO_PERCENT / 100;
    }
    if (this._camadaEspecialAtiva && this._partituraAtual.camadaEspecial?.deltaBpmPercent) {
      fator += this._partituraAtual.camadaEspecial.deltaBpmPercent / 100;
    }
    return Math.max(40, this._partituraAtual.bpmBase * fator);
  }

  public obterFiltroAlvoHz(): number {
    if (!this._partituraAtual) {
      return 6400;
    }
    if (this._camadaEspecialAtiva && this._partituraAtual.camadaEspecial?.filtroHz !== undefined) {
      return this._partituraAtual.camadaEspecial.filtroHz;
    }
    if (this._partituraAtual.modulacaoPeriodo) {
      return this._periodo === "noite"
        ? this._partituraAtual.modulacaoPeriodo.filtroNoiteHz
        : this._partituraAtual.modulacaoPeriodo.filtroDiaHz;
    }
    return this._partituraAtual.filtroBaseHz;
  }

  public tocar(id: CodigoBgm, imediato: boolean = false): void {
    const partitura = CATALOGO_BGM[id];
    if (!partitura) {
      return;
    }

    if (this._partituraAtual?.id === id && this._timerId !== null) {
      return;
    }

    this.encerrarAcordeSuspenso(CORTE_SECO_SEG);
    this.limparTimer();

    this._partituraAtual = partitura;
    this._passoAtual = 0;
    const agora = this._ctx.currentTime;
    this._proximoPassoCtx = agora + 0.02;

    this.aplicarFiltro(this.obterFiltroAlvoHz(), imediato ? 0.02 : 0.12);

    this._trackGain.gain.cancelScheduledValues(agora);
    if (imediato) {
      this._trackGain.gain.setValueAtTime(0.0001, agora);
      this._trackGain.gain.linearRampToValueAtTime(1, agora + 0.06);
    } else {
      this._trackGain.gain.setValueAtTime(0.0001, agora);
      this._trackGain.gain.linearRampToValueAtTime(1, agora + FADE_IN_PADRAO_SEG);
    }

    this.agendarPendentes();
    this._timerId = setInterval(() => {
      this.agendarPendentes();
    }, INTERVALO_SCHEDULER_MS);
  }

  public parar(modo: ModoParadaBgm = "fade"): void {
    const partituraAnterior = this._partituraAtual;
    this.limparTimer();
    this._partituraAtual = null;

    const agora = this._ctx.currentTime;
    this._trackGain.gain.cancelScheduledValues(agora);

    if (modo === "corte_seco") {
      this.encerrarAcordeSuspenso(CORTE_SECO_SEG);
      this._trackGain.gain.setValueAtTime(Math.max(0.0001, this._trackGain.gain.value), agora);
      this._trackGain.gain.linearRampToValueAtTime(0.0001, agora + CORTE_SECO_SEG);
      return;
    }

    if (modo === "acorde_suspenso") {
      this._trackGain.gain.setValueAtTime(1, agora);
      const notas = partituraAnterior?.acordeSuspensoMidi ?? [50, 57, 62, 65, 69];
      this.iniciarAcordeSuspenso(notas);
      return;
    }

    this.encerrarAcordeSuspenso(FADE_OUT_PADRAO_SEG);
    this._trackGain.gain.setValueAtTime(Math.max(0.0001, this._trackGain.gain.value), agora);
    this._trackGain.gain.linearRampToValueAtTime(0.0001, agora + FADE_OUT_PADRAO_SEG);
  }

  public definirPeriodo(periodo: PeriodoDia): boolean {
    this._periodo = periodo;
    if (!this._partituraAtual?.modulacaoPeriodo) {
      // Contrato Módulo 12: bgm_mapa_bairro e demais faixas sem modulacaoPeriodo são ignoradas!
      return false;
    }
    this.aplicarFiltro(this.obterFiltroAlvoHz(), RAMPA_FILTRO_PERIODO_SEG);
    return true;
  }

  public definirHoraDaRacao(ativa: boolean): void {
    this._horaDaRacaoAtiva = ativa;
  }

  public definirCamadaEspecial(ativa: boolean): void {
    this._camadaEspecialAtiva = ativa;
    if (this._partituraAtual) {
      this.aplicarFiltro(this.obterFiltroAlvoHz(), 0.22);
    }
  }

  public destruir(): void {
    this.parar("corte_seco");
  }

  private limparTimer(): void {
    if (this._timerId !== null) {
      clearInterval(this._timerId);
      this._timerId = null;
    }
  }

  private aplicarFiltro(freqHz: number, duracaoRampaSeg: number): void {
    if (!this._filtro) {
      return;
    }
    const agora = this._ctx.currentTime;
    this._filtro.frequency.cancelScheduledValues(agora);
    this._filtro.frequency.setValueAtTime(
      Math.max(120, this._filtro.frequency.value || freqHz),
      agora
    );
    this._filtro.frequency.linearRampToValueAtTime(Math.max(120, freqHz), agora + duracaoRampaSeg);
  }

  private agendarPendentes(): void {
    const partitura = this._partituraAtual;
    if (!partitura) {
      return;
    }

    const totalPassos = partitura.compassos * PASSOS_POR_COMPASSO;
    const limite = this._ctx.currentTime + JANELA_LOOKAHEAD_SEG;

    // Evita rajada se a aba ficou pausada por muito tempo
    if (this._proximoPassoCtx < this._ctx.currentTime - 0.2) {
      this._proximoPassoCtx = this._ctx.currentTime + 0.02;
    }

    while (this._proximoPassoCtx < limite) {
      const bpm = this.obterBpmEfetivo();
      const segPorSemicolcheia = 60 / bpm / 4;
      this.agendarPasso(partitura, this._passoAtual, this._proximoPassoCtx, segPorSemicolcheia);
      this._proximoPassoCtx += segPorSemicolcheia;
      this._passoAtual = (this._passoAtual + 1) % totalPassos;
    }
  }

  private agendarPasso(
    partitura: PartituraBgm,
    passo: number,
    quandoCtx: number,
    segPorPasso: number
  ): void {
    const { melodia, harmonia, baixo, percussao } = partitura.canais;

    const notaMelodia = melodia.passos[passo] ?? null;
    if (notaMelodia !== null) {
      this.agendarNota(
        notaMelodia,
        melodia.onda,
        melodia.ganho,
        quandoCtx,
        segPorPasso * melodia.duracaoPassos * 0.92
      );
    }

    const usarHarmoniaNoite =
      this._periodo === "noite" && partitura.modulacaoPeriodo !== undefined;
    const passosHarmonia = usarHarmoniaNoite
      ? partitura.modulacaoPeriodo!.harmoniaNoitePassos
      : harmonia.passos;
    const notaHarmonia = passosHarmonia[passo] ?? null;
    if (notaHarmonia !== null) {
      this.agendarNota(
        notaHarmonia,
        harmonia.onda,
        harmonia.ganho,
        quandoCtx,
        segPorPasso * harmonia.duracaoPassos * 0.85
      );
    }

    // Camada especial (6 minigames)
    if (this._camadaEspecialAtiva && partitura.camadaEspecial?.padraoExtra) {
      const notaExtra = partitura.camadaEspecial.padraoExtra[passo] ?? null;
      if (notaExtra !== null) {
        this.agendarNota(notaExtra, "pulse25", 0.065, quandoCtx, segPorPasso * 0.82);
      }
    }

    const notaBaixo = baixo.passos[passo] ?? null;
    if (notaBaixo !== null) {
      this.agendarNota(
        notaBaixo,
        baixo.onda,
        baixo.ganho,
        quandoCtx,
        segPorPasso * baixo.duracaoPassos * 0.9
      );
    }

    const passosPerc =
      this._camadaEspecialAtiva && partitura.camadaEspecial?.percussaoExtra
        ? partitura.camadaEspecial.percussaoExtra
        : percussao.passos;
    const hit = passosPerc[passo] ?? null;
    if (hit !== null) {
      this.agendarPercussao(hit, percussao.ganho, quandoCtx);
    }
  }

  private agendarNota(
    notaMidi: number,
    onda: Exclude<FormaOndaSynth, "noise">,
    ganho: number,
    t0: number,
    duracaoSeg: number
  ): void {
    const dur = Math.max(0.025, duracaoSeg);
    const t1 = t0 + dur;
    const env = this._ctx.createGain();
    env.gain.setValueAtTime(0.0001, t0);
    env.gain.linearRampToValueAtTime(ganho, t0 + Math.min(0.01, dur * 0.2));
    env.gain.exponentialRampToValueAtTime(0.0001, t1);
    env.connect(this._trackGain);

    const osc = this._ctx.createOscillator();
    aplicarFormaOnda(osc, onda, this._recursos);
    osc.frequency.setValueAtTime(midiParaHz(notaMidi), t0);
    osc.connect(env);
    osc.start(t0);
    osc.stop(t1 + 0.01);
  }

  private agendarPercussao(
    tipo: Exclude<TipoPercussaoStep, null>,
    ganhoBase: number,
    t0: number
  ): void {
    if (tipo === "kick" || tipo === "timpani") {
      const dur = tipo === "timpani" ? 0.19 : 0.11;
      const env = this._ctx.createGain();
      env.gain.setValueAtTime(ganhoBase * 1.4, t0);
      env.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      env.connect(this._trackGain);

      const osc = this._ctx.createOscillator();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(tipo === "timpani" ? 130 : 155, t0);
      osc.frequency.exponentialRampToValueAtTime(tipo === "timpani" ? 68 : 44, t0 + dur);
      osc.connect(env);
      osc.start(t0);
      osc.stop(t0 + dur + 0.01);
      return;
    }

    if (tipo === "rim") {
      const env = this._ctx.createGain();
      env.gain.setValueAtTime(ganhoBase * 0.8, t0);
      env.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.035);
      env.connect(this._trackGain);

      const osc = this._ctx.createOscillator();
      osc.type = "square";
      osc.frequency.setValueAtTime(840, t0);
      osc.frequency.exponentialRampToValueAtTime(420, t0 + 0.035);
      osc.connect(env);
      osc.start(t0);
      osc.stop(t0 + 0.045);
      return;
    }

    if (!this._recursos.noiseBuffer || typeof this._ctx.createBufferSource !== "function") {
      return;
    }

    const dur = tipo === "snare" ? 0.11 : tipo === "clap" ? 0.09 : tipo === "shaker" ? 0.045 : 0.035;
    const mult = tipo === "snare" ? 1.1 : tipo === "clap" ? 0.95 : 0.55;
    const env = this._ctx.createGain();
    env.gain.setValueAtTime(ganhoBase * mult, t0);
    env.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    env.connect(this._trackGain);

    const src = this._ctx.createBufferSource();
    src.buffer = this._recursos.noiseBuffer;
    src.connect(env);
    src.start(t0);
    src.stop(t0 + dur + 0.01);
  }

  private iniciarAcordeSuspenso(notasMidi: readonly number[]): void {
    this.encerrarAcordeSuspenso(CORTE_SECO_SEG);
    const agora = this._ctx.currentTime;
    const ganhoPorNota = Math.min(0.09, 0.3 / Math.max(1, notasMidi.length));

    for (const nota of notasMidi) {
      const gain = this._ctx.createGain();
      gain.gain.setValueAtTime(0.0001, agora);
      gain.gain.linearRampToValueAtTime(ganhoPorNota, agora + 0.06);
      gain.connect(this._trackGain);

      const osc = this._ctx.createOscillator();
      aplicarFormaOnda(osc, "sawtooth", this._recursos);
      osc.frequency.setValueAtTime(midiParaHz(nota), agora);
      osc.connect(gain);
      osc.start(agora);
      this._acordeSuspensoNodes.push({ osc, gain });
    }
  }

  private encerrarAcordeSuspenso(fadeSeg: number): void {
    if (this._acordeSuspensoNodes.length === 0) {
      return;
    }
    const agora = this._ctx.currentTime;
    for (const item of this._acordeSuspensoNodes) {
      try {
        item.gain.gain.cancelScheduledValues(agora);
        item.gain.gain.setValueAtTime(Math.max(0.0001, item.gain.gain.value), agora);
        item.gain.gain.linearRampToValueAtTime(0.0001, agora + fadeSeg);
        item.osc.stop(agora + fadeSeg + 0.02);
      } catch {
        // noop
      }
    }
    this._acordeSuspensoNodes = [];
  }
}
