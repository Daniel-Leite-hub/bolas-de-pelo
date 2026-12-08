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
} from "./AudioTypes";
import { CATALOGO_BGM, CATALOGO_SFX, PESO_PRIORIDADE_SFX } from "./CatalogoAudio";

/**
 * Implementação Null Object de `IControladorAudio` (zero Web Audio / zero DOM)
 * para testes unitários, execução headless e fallback seguro.
 */
export class AudioServiceNulo implements IControladorAudio {
  private _desbloqueado: boolean = false;
  private _mudo: boolean = false;
  private _volumeMusica: number = VOLUME_MUSICA_PADRAO;
  private _volumeSfx: number = VOLUME_SFX_PADRAO;
  private _bgmAtual: CodigoBgm | null = null;
  private _periodo: PeriodoDia = "dia";
  private _horaDaRacaoAtiva: boolean = false;
  private _camadaEspecialAtiva: boolean = false;
  private _ducking: ModoDuckingBgm = "nenhum";
  private _acordeSuspensoAtivo: boolean = false;
  private readonly _sfxRegistrados: CodigoSfx[] = [];
  private readonly _blipsRegistrados: Array<{
    readonly npcId?: CodigoNpc;
    readonly expressao?: ExpressaoRetrato;
  }> = [];
  private readonly _miadosRegistrados: Array<{
    readonly notaMidi: number;
    readonly estilo: EstiloMiadoSerenata;
    readonly perfeito: boolean;
  }> = [];

  public get sfxRegistrados(): readonly CodigoSfx[] {
    return [...this._sfxRegistrados];
  }

  public get blipsRegistrados(): readonly {
    readonly npcId?: CodigoNpc;
    readonly expressao?: ExpressaoRetrato;
  }[] {
    return [...this._blipsRegistrados];
  }

  public get miadosRegistrados(): readonly {
    readonly notaMidi: number;
    readonly estilo: EstiloMiadoSerenata;
    readonly perfeito: boolean;
  }[] {
    return [...this._miadosRegistrados];
  }

  public desbloquearComGesto(): boolean {
    this._desbloqueado = true;
    return true;
  }

  public tocarBgm(id: CodigoBgm, _opcoes?: OpcoesTocarBgm): void {
    this._bgmAtual = id;
    this._acordeSuspensoAtivo = false;
  }

  public pararBgm(modo: ModoParadaBgm = "fade"): void {
    this._bgmAtual = null;
    this._acordeSuspensoAtivo = modo === "acorde_suspenso";
  }

  public definirPeriodo(periodo: PeriodoDia): void {
    this._periodo = periodo;
  }

  public definirHoraDaRacao(ativa: boolean): void {
    this._horaDaRacaoAtiva = ativa;
  }

  public definirCamadaEspecial(ativa: boolean): void {
    this._camadaEspecialAtiva = ativa;
  }

  public aplicarDucking(modo: ModoDuckingBgm): void {
    this._ducking = modo;
  }

  public tocarSfx(id: CodigoSfx, _opcoes?: OpcoesTocarSfx): boolean {
    if (this._mudo) {
      return false;
    }
    this._sfxRegistrados.push(id);
    return true;
  }

  public tocarLoteInstantaneo(ids: readonly CodigoSfx[]): CodigoSfx | null {
    let escolhido: CodigoSfx | null = null;
    let maiorPeso = -1;
    for (const id of ids) {
      const peso = PESO_PRIORIDADE_SFX[CATALOGO_SFX[id].prioridade];
      if (peso > maiorPeso) {
        maiorPeso = peso;
        escolhido = id;
      }
    }
    if (escolhido && !this._mudo) {
      this._sfxRegistrados.push(escolhido);
    }
    return escolhido;
  }

  public tocarBlipNpc(npcId?: CodigoNpc, expressao?: ExpressaoRetrato): boolean {
    if (this._mudo) {
      return false;
    }
    this._blipsRegistrados.push({
      ...(npcId ? { npcId } : {}),
      ...(expressao ? { expressao } : {}),
    });
    return true;
  }

  public tocarMiadoSerenata(
    notaMidi: number,
    estilo: EstiloMiadoSerenata,
    perfeito: boolean = false
  ): boolean {
    if (this._mudo) {
      return false;
    }
    this._miadosRegistrados.push({ notaMidi, estilo, perfeito });
    return true;
  }

  public alternarMudo(): boolean {
    this._mudo = !this._mudo;
    return this._mudo;
  }

  public definirMudo(mudo: boolean): void {
    this._mudo = Boolean(mudo);
  }

  public definirVolumeMusica(volume: number): void {
    this._volumeMusica = clampVolumeAudio(volume, this._volumeMusica);
  }

  public definirVolumeSfx(volume: number): void {
    this._volumeSfx = clampVolumeAudio(volume, this._volumeSfx);
  }

  public obterEstado(): EstadoAudioSnapshot {
    return {
      desbloqueado: this._desbloqueado,
      mudo: this._mudo,
      volumeMusica: this._volumeMusica,
      volumeSfx: this._volumeSfx,
      bgmAtual: this._bgmAtual,
      bgmPendente: null,
      periodo: this._periodo,
      periodoModuladoAtivo: Boolean(
        this._bgmAtual && CATALOGO_BGM[this._bgmAtual].modulacaoPeriodo
      ),
      horaDaRacaoAtiva: this._horaDaRacaoAtiva,
      camadaEspecialAtiva: this._camadaEspecialAtiva,
      ducking: this._ducking,
      acordeSuspensoAtivo: this._acordeSuspensoAtivo,
      suspensoPorAba: false,
    };
  }

  public destruir(): void {
    this._bgmAtual = null;
    this._acordeSuspensoAtivo = false;
  }
}
