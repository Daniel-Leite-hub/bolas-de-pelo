import {
  clampVolumeAudio,
  VOLUME_MUSICA_PADRAO,
  VOLUME_SFX_PADRAO,
} from "../../application/PersistenciaService";
import type { CodigoNpc, ExpressaoRetrato } from "../../domain/narrative/DialogoTypes";
import type { PeriodoDia } from "../../domain/types/CombateTypes";
import type {
  CodigoBgm,
  CodigoSfx,
  EstadoAudioSnapshot,
  EstiloMiadoSerenata,
  IControladorAudio,
  ModoDuckingBgm,
  ModoParadaBgm,
  OpcoesTocarBgm,
  OpcoesTocarSfx,
  PreferenciasAudio,
} from "./AudioTypes";
import { CATALOGO_BGM, CATALOGO_SFX, PESO_PRIORIDADE_SFX } from "./CatalogoAudio";
import { SequenciadorBgm } from "./SequenciadorBgm";
import { criarRecursosSynth, SintetizadorSfx } from "./SintetizadorSfx";

const FATOR_DUCKING: Readonly<Record<ModoDuckingBgm, number>> = {
  nenhum: 1,
  dialogo: 0.7, // 70% durante caixas de diálogo (Módulo 12 · 2.3)
  destaque: 0.45, // 45% em cut-ins / fanfarras / modal VIP
};

export interface OpcoesAudioService {
  readonly mudoInicial?: boolean;
  readonly volumeMusicaInicial?: number;
  readonly volumeSfxInicial?: number;
  readonly onPreferenciasAlteradas?: (prefs: PreferenciasAudio) => void;
  readonly criarContexto?: () => AudioContext | null;
  readonly registrarListenersNavegador?: boolean;
  readonly agoraMs?: () => number;
  readonly gerarAleatorio?: () => number;
}

function criarAudioContextNavegador(): AudioContext | null {
  if (typeof globalThis === "undefined") {
    return null;
  }
  const win = globalThis as unknown as {
    readonly AudioContext?: new () => AudioContext;
    readonly webkitAudioContext?: new () => AudioContext;
  };
  const Ctor = win.AudioContext ?? win.webkitAudioContext;
  if (!Ctor) {
    return null;
  }
  try {
    return new Ctor();
  } catch {
    return null;
  }
}

/**
 * Fachada principal de Áudio Procedural 100% Web Audio API (`src/ui/audio/AudioService.ts`).
 * Grafo: `bgmBus + sfxBus → DynamicsCompressorNode → destination`.
 * - Inicialização *lazy* no 1º gesto real do usuário (`pointerdown`/`keydown` `{ once: true }`);
 * - Memoriza `_bgmPendente` antes do desbloqueio e inicia suavemente após o gesto;
 * - Auto-pausa em `visibilitychange` (`document.hidden`);
 * - Degrada silenciosamente sem lançar erros em Node/Vitest ou navegadores restritos.
 */
export class AudioService implements IControladorAudio {
  private readonly _criarContexto: () => AudioContext | null;
  private readonly _onPreferenciasAlteradas?: (prefs: PreferenciasAudio) => void;
  private readonly _agoraMs?: () => number;
  private readonly _gerarAleatorio?: () => number;

  private _ctx: AudioContext | null = null;
  private _masterGain: GainNode | null = null;
  private _bgmBus: GainNode | null = null;
  private _sfxBus: GainNode | null = null;
  private _sintetizador: SintetizadorSfx | null = null;
  private _sequenciador: SequenciadorBgm | null = null;

  private _desbloqueado: boolean = false;
  private _mudo: boolean;
  private _volumeMusica: number;
  private _volumeSfx: number;
  private _bgmAtual: CodigoBgm | null = null;
  private _bgmPendente: CodigoBgm | null = null;
  private _bgmPendenteImediato: boolean = false;
  private _periodo: PeriodoDia = "dia";
  private _horaDaRacaoAtiva: boolean = false;
  private _camadaEspecialAtiva: boolean = false;
  private _ducking: ModoDuckingBgm = "nenhum";
  private _acordeSuspensoAtivo: boolean = false;
  private _suspensoPorAba: boolean = false;
  private _destruido: boolean = false;

  private _handleGesto: (() => void) | null = null;
  private _handleVisibility: (() => void) | null = null;

  constructor(opcoes: OpcoesAudioService = {}) {
    this._mudo = Boolean(opcoes.mudoInicial ?? false);
    this._volumeMusica = clampVolumeAudio(opcoes.volumeMusicaInicial, VOLUME_MUSICA_PADRAO);
    this._volumeSfx = clampVolumeAudio(opcoes.volumeSfxInicial, VOLUME_SFX_PADRAO);
    this._criarContexto = opcoes.criarContexto ?? criarAudioContextNavegador;
    if (opcoes.onPreferenciasAlteradas) {
      this._onPreferenciasAlteradas = opcoes.onPreferenciasAlteradas;
    }
    if (opcoes.agoraMs) {
      this._agoraMs = opcoes.agoraMs;
    }
    if (opcoes.gerarAleatorio) {
      this._gerarAleatorio = opcoes.gerarAleatorio;
    }

    if (opcoes.registrarListenersNavegador ?? true) {
      this.registrarListenersGlobais();
    }
  }

  public desbloquearComGesto(): boolean {
    if (this._destruido) {
      return false;
    }

    if (!this._ctx) {
      const ctx = this._criarContexto();
      if (!ctx) {
        return false;
      }
      this.montarGrafoAudio(ctx);
    }

    if (!this._ctx) {
      return false;
    }

    this._desbloqueado = true;
    this.removerListenersGesto();

    if (this._ctx.state === "suspended" && typeof this._ctx.resume === "function" && !this._suspensoPorAba) {
      void Promise.resolve(this._ctx.resume()).catch(() => undefined);
    }

    this.atualizarGanhos(0.05);

    if (this._bgmPendente) {
      const pendente = this._bgmPendente;
      const imediato = this._bgmPendenteImediato;
      this._bgmPendente = null;
      this._bgmPendenteImediato = false;
      this.iniciarBgmNoSequenciador(pendente, imediato);
    }

    return true;
  }

  public tocarBgm(id: CodigoBgm, opcoes: OpcoesTocarBgm = {}): void {
    if (this._destruido || !(id in CATALOGO_BGM)) {
      return;
    }

    const imediato = Boolean(opcoes.imediato);
    const reiniciar = Boolean(opcoes.reiniciar);
    this._acordeSuspensoAtivo = false;

    if (!this._desbloqueado || !this._sequenciador) {
      this._bgmPendente = id;
      this._bgmPendenteImediato = imediato;
      this._bgmAtual = null;
      return;
    }

    this._bgmPendente = null;
    this._bgmPendenteImediato = false;
    this.iniciarBgmNoSequenciador(id, imediato, reiniciar);
  }

  public pararBgm(modo: ModoParadaBgm = "fade"): void {
    this._bgmPendente = null;
    this._bgmPendenteImediato = false;
    this._bgmAtual = null;
    this._acordeSuspensoAtivo = modo === "acorde_suspenso";
    this._sequenciador?.parar(modo);
  }

  /**
   * Modula `Dia ↔ Noite` no mesmo compasso **exclusivamente** em faixas com `modulacaoPeriodo`
   * (`bgm_batalha_comum`). `bgm_mapa_bairro` e demais faixas ignoram a modulação (Módulo `12` · 2.3).
   */
  public definirPeriodo(periodo: PeriodoDia): void {
    this._periodo = periodo;
    this._sequenciador?.definirPeriodo(periodo);
  }

  public definirHoraDaRacao(ativa: boolean): void {
    this._horaDaRacaoAtiva = ativa;
    this._sequenciador?.definirHoraDaRacao(ativa);
  }

  public definirCamadaEspecial(ativa: boolean): void {
    this._camadaEspecialAtiva = ativa;
    this._sequenciador?.definirCamadaEspecial(ativa);
  }

  public aplicarDucking(modo: ModoDuckingBgm): void {
    this._ducking = modo;
    const rampa = modo === "nenhum" ? 0.3 : 0.08;
    this.atualizarGanhoBgm(rampa);
  }

  public tocarSfx(id: CodigoSfx, opcoes: OpcoesTocarSfx = {}): boolean {
    if (this._destruido || this._mudo || this._suspensoPorAba) {
      return false;
    }
    if (!this._desbloqueado || !this._sintetizador) {
      return false;
    }
    return this._sintetizador.tocarSfx(id, opcoes.velocidade ?? "1x");
  }

  /**
   * No modo `Instantâneo` do `SequenciadorCombate`, colapsa um lote inteiro para tocar
   * **no máximo 1 único SFX de maior prioridade** (`boss_vip > combo > combate > ui`).
   */
  public tocarLoteInstantaneo(ids: readonly CodigoSfx[]): CodigoSfx | null {
    if (ids.length === 0) {
      return null;
    }
    let escolhido: CodigoSfx | null = null;
    let maiorPeso = -1;

    for (const id of ids) {
      const receita = CATALOGO_SFX[id];
      if (!receita) {
        continue;
      }
      const peso = PESO_PRIORIDADE_SFX[receita.prioridade];
      if (peso > maiorPeso) {
        maiorPeso = peso;
        escolhido = id;
      }
    }

    if (!escolhido) {
      return null;
    }
    this.tocarSfx(escolhido, { velocidade: "instantaneo" });
    return escolhido;
  }

  public tocarMiadoSerenata(
    notaMidi: number,
    estilo: EstiloMiadoSerenata,
    perfeito: boolean = false
  ): boolean {
    if (this._destruido || this._mudo || this._suspensoPorAba) {
      return false;
    }
    if (!this._desbloqueado || !this._sintetizador) {
      return false;
    }
    return this._sintetizador.tocarMiadoSerenata(notaMidi, estilo, perfeito);
  }

  public tocarBlipNpc(npcId?: CodigoNpc, expressao?: ExpressaoRetrato): boolean {
    if (this._destruido || this._mudo || this._suspensoPorAba) {
      return false;
    }
    if (!this._desbloqueado || !this._sintetizador) {
      return false;
    }
    return this._sintetizador.tocarBlipNpc(npcId, expressao);
  }

  public alternarMudo(): boolean {
    this.definirMudo(!this._mudo);
    return this._mudo;
  }

  public definirMudo(mudo: boolean): void {
    this._mudo = Boolean(mudo);
    this.atualizarGanhos(0.04);
    this.notificarPreferencias();
  }

  public definirVolumeMusica(volume: number): void {
    this._volumeMusica = clampVolumeAudio(volume, this._volumeMusica);
    this.atualizarGanhoBgm(0.05);
    this.notificarPreferencias();
  }

  public definirVolumeSfx(volume: number): void {
    this._volumeSfx = clampVolumeAudio(volume, this._volumeSfx);
    this.atualizarGanhoSfx(0.04);
    this.notificarPreferencias();
  }

  public obterEstado(): EstadoAudioSnapshot {
    const bgmRef = this._bgmAtual ?? this._bgmPendente;
    const periodoModuladoAtivo = Boolean(
      this._bgmAtual && CATALOGO_BGM[this._bgmAtual].modulacaoPeriodo
    );
    return {
      desbloqueado: this._desbloqueado,
      mudo: this._mudo,
      volumeMusica: this._volumeMusica,
      volumeSfx: this._volumeSfx,
      bgmAtual: this._bgmAtual,
      bgmPendente: bgmRef === this._bgmAtual ? null : this._bgmPendente,
      periodo: this._periodo,
      periodoModuladoAtivo,
      horaDaRacaoAtiva: this._horaDaRacaoAtiva,
      camadaEspecialAtiva: this._camadaEspecialAtiva,
      ducking: this._ducking,
      acordeSuspensoAtivo: this._acordeSuspensoAtivo,
      suspensoPorAba: this._suspensoPorAba,
    };
  }

  /**
   * Manipulador público para testes ou integração manual de `visibilitychange`.
   */
  public tratarVisibilidadeAba(oculta: boolean): void {
    this._suspensoPorAba = oculta;
    if (!this._ctx || !this._masterGain) {
      return;
    }
    const agora = this._ctx.currentTime;
    if (oculta) {
      this._masterGain.gain.cancelScheduledValues(agora);
      this._masterGain.gain.setValueAtTime(Math.max(0.0001, this._masterGain.gain.value), agora);
      this._masterGain.gain.linearRampToValueAtTime(0.0001, agora + 0.15);
      if (typeof this._ctx.suspend === "function") {
        void Promise.resolve(this._ctx.suspend()).catch(() => undefined);
      }
      return;
    }

    if (!this._mudo) {
      if (typeof this._ctx.resume === "function") {
        void Promise.resolve(this._ctx.resume()).catch(() => undefined);
      }
      this._masterGain.gain.cancelScheduledValues(agora);
      this._masterGain.gain.setValueAtTime(0.0001, agora);
      this._masterGain.gain.linearRampToValueAtTime(1, agora + 0.2);
    }
  }

  public destruir(): void {
    this._destruido = true;
    this.removerListenersGesto();
    if (this._handleVisibility && typeof document !== "undefined") {
      document.removeEventListener("visibilitychange", this._handleVisibility);
      this._handleVisibility = null;
    }
    this._sequenciador?.destruir();
    this._sintetizador?.limparHistorico();
    if (this._ctx && typeof this._ctx.close === "function") {
      void Promise.resolve(this._ctx.close()).catch(() => undefined);
    }
    this._sequenciador = null;
    this._sintetizador = null;
    this._bgmBus = null;
    this._sfxBus = null;
    this._masterGain = null;
    this._ctx = null;
    this._bgmAtual = null;
    this._bgmPendente = null;
    this._acordeSuspensoAtivo = false;
  }

  private montarGrafoAudio(ctx: AudioContext): void {
    this._ctx = ctx;
    this._bgmBus = ctx.createGain();
    this._sfxBus = ctx.createGain();
    this._masterGain = ctx.createGain();

    let destinoMaster: AudioNode = ctx.destination;
    if (typeof ctx.createDynamicsCompressor === "function") {
      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.setValueAtTime(-14, ctx.currentTime);
      compressor.knee.setValueAtTime(18, ctx.currentTime);
      compressor.ratio.setValueAtTime(6, ctx.currentTime);
      compressor.attack.setValueAtTime(0.004, ctx.currentTime);
      compressor.release.setValueAtTime(0.18, ctx.currentTime);
      compressor.connect(ctx.destination);
      destinoMaster = compressor;
    }

    this._bgmBus.connect(this._masterGain);
    this._sfxBus.connect(this._masterGain);
    this._masterGain.connect(destinoMaster);

    const recursos = criarRecursosSynth(ctx);
    this._sintetizador = new SintetizadorSfx(ctx, this._sfxBus, recursos, {
      ...(this._agoraMs ? { agoraMs: this._agoraMs } : {}),
      ...(this._gerarAleatorio ? { gerarAleatorio: this._gerarAleatorio } : {}),
    });
    this._sequenciador = new SequenciadorBgm(ctx, this._bgmBus, recursos);
    this._sequenciador.definirPeriodo(this._periodo);
    this._sequenciador.definirHoraDaRacao(this._horaDaRacaoAtiva);
    this._sequenciador.definirCamadaEspecial(this._camadaEspecialAtiva);
  }

  private iniciarBgmNoSequenciador(
    id: CodigoBgm,
    imediato: boolean,
    reiniciar: boolean = false
  ): void {
    if (!this._sequenciador) {
      return;
    }
    this._bgmAtual = id;
    this._sequenciador.tocar(id, imediato, reiniciar);
    this._sequenciador.definirHoraDaRacao(this._horaDaRacaoAtiva);
    this._sequenciador.definirCamadaEspecial(this._camadaEspecialAtiva);
    this._sequenciador.definirPeriodo(this._periodo);
    this.atualizarGanhoBgm(0.08);
  }

  private atualizarGanhos(rampaSeg: number): void {
    if (this._ctx && this._masterGain) {
      const agora = this._ctx.currentTime;
      const alvoMaster = this._mudo || this._suspensoPorAba ? 0.0001 : 1;
      this._masterGain.gain.cancelScheduledValues(agora);
      this._masterGain.gain.setValueAtTime(Math.max(0.0001, this._masterGain.gain.value), agora);
      this._masterGain.gain.linearRampToValueAtTime(alvoMaster, agora + rampaSeg);
    }
    this.atualizarGanhoBgm(rampaSeg);
    this.atualizarGanhoSfx(rampaSeg);
  }

  private atualizarGanhoBgm(rampaSeg: number): void {
    if (!this._ctx || !this._bgmBus) {
      return;
    }
    const agora = this._ctx.currentTime;
    const alvo = this._mudo ? 0.0001 : Math.max(0.0001, this._volumeMusica * FATOR_DUCKING[this._ducking]);
    this._bgmBus.gain.cancelScheduledValues(agora);
    this._bgmBus.gain.setValueAtTime(Math.max(0.0001, this._bgmBus.gain.value), agora);
    this._bgmBus.gain.linearRampToValueAtTime(alvo, agora + rampaSeg);
  }

  private atualizarGanhoSfx(rampaSeg: number): void {
    if (!this._ctx || !this._sfxBus) {
      return;
    }
    const agora = this._ctx.currentTime;
    const alvo = this._mudo ? 0.0001 : Math.max(0.0001, this._volumeSfx);
    this._sfxBus.gain.cancelScheduledValues(agora);
    this._sfxBus.gain.setValueAtTime(Math.max(0.0001, this._sfxBus.gain.value), agora);
    this._sfxBus.gain.linearRampToValueAtTime(alvo, agora + rampaSeg);
  }

  private notificarPreferencias(): void {
    this._onPreferenciasAlteradas?.({
      mudo: this._mudo,
      volumeMusica: this._volumeMusica,
      volumeSfx: this._volumeSfx,
    });
  }

  private registrarListenersGlobais(): void {
    if (typeof window !== "undefined" && typeof window.addEventListener === "function") {
      this._handleGesto = () => {
        this.desbloquearComGesto();
      };
      window.addEventListener("pointerdown", this._handleGesto, { once: true, passive: true });
      window.addEventListener("keydown", this._handleGesto, { once: true, passive: true });
    }

    if (typeof document !== "undefined" && typeof document.addEventListener === "function") {
      this._handleVisibility = () => {
        this.tratarVisibilidadeAba(document.hidden);
      };
      document.addEventListener("visibilitychange", this._handleVisibility);
    }
  }

  private removerListenersGesto(): void {
    if (this._handleGesto && typeof window !== "undefined") {
      window.removeEventListener("pointerdown", this._handleGesto);
      window.removeEventListener("keydown", this._handleGesto);
      this._handleGesto = null;
    }
  }
}
