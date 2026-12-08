import type { CodigoNpc, ExpressaoRetrato } from "../../domain/narrative/DialogoTypes";
import type { PeriodoDia } from "../../domain/types/CombateTypes";

export type CodigoBgm =
  | "bgm_mapa_bairro"
  | "bgm_batalha_comum"
  | "bgm_mini_corrida"
  | "bgm_mini_academia"
  | "bgm_mini_soneca"
  | "bgm_mini_rebatida"
  | "bgm_serenata_telhado"
  | "bgm_mini_pesca"
  | "bgm_chefe_fase1"
  | "bgm_chefe_fase2"
  | "bgm_epilogo_cozinha";

export type ClimaMusicalMinigame =
  | "corrida_arcade"
  | "academia_maromba"
  | "soneca_solar"
  | "rebatida_arcade"
  | "serenata_baka_mitai"
  | "pesca_espreita";

export type CodigoSfx =
  // Combate, Combos & VFX (20)
  | "sfx_ataque_arranhao"
  | "sfx_critico_impacto"
  | "sfx_esquiva_whoosh"
  | "sfx_tampa_clang"
  | "sfx_escudo_quebrado"
  | "sfx_afiar_garras"
  | "sfx_cochilo_ronrono"
  | "sfx_especial_corte"
  | "sfx_especial_lata_sonica"
  | "sfx_especial_magia"
  | "sfx_cura_sache"
  | "sfx_susto_miado"
  | "sfx_inversao_flanco"
  | "sfx_peso_pesado"
  | "sfx_combo_cutin"
  | "sfx_combo_impacto"
  | "sfx_combo_final_fanfarra"
  | "sfx_turno_dia_noite"
  | "sfx_troca_lente"
  | "sfx_vitoria_fanfarra"
  // Chefe Final VIP & Epílogo (10)
  | "sfx_chefe_carga"
  | "sfx_miado_chefao"
  | "sfx_selo_quebrado"
  | "sfx_fase2_despertar"
  | "sfx_miado_rei_furioso"
  | "sfx_record_scratch"
  | "sfx_porta_creeak"
  | "sfx_passos_crianca"
  | "sfx_brilho_sardinha"
  | "sfx_latido_chrono_feliz"
  // Minigames (15)
  | "sfx_mini_start"
  | "sfx_mini_hit_bom"
  | "sfx_mini_hit_perfeito"
  | "sfx_mini_erro"
  | "sfx_mini_combo_fever"
  | "sfx_mini_rank_b"
  | "sfx_mini_rank_a"
  | "sfx_mini_rank_s"
  | "sfx_buzina_susto"
  | "sfx_peso_pose"
  | "sfx_ronco_sono"
  | "sfx_homerun_patada"
  | "sfx_vizinho_xo"
  | "sfx_respingo_agua"
  | "sfx_peixe_fisgado"
  // UI, Mapa, Exceções POO & Derrota (5)
  | "sfx_ui_clique"
  | "sfx_ui_confirmar"
  | "sfx_ui_cancelar"
  | "sfx_ui_erro_dominio"
  | "sfx_derrota_fuga"
  // Missões Secundárias (2)
  | "sfx_missao_aceita"
  | "sfx_missao_concluida"
  // Foreshadowing Atos I–IV (4)
  | "sfx_foreshadow_lata_abrindo"
  | "sfx_foreshadow_aroma_cozinha"
  | "sfx_foreshadow_colher_prato"
  | "sfx_foreshadow_interruptor"
  // Eventos de Arena (2)
  | "sfx_latido_chrono"
  | "sfx_hora_da_racao";

export type PerfilVozNpc =
  | "soberano_grave"
  | "anciao_calmo"
  | "acolhedor_agudo"
  | "edgy_dramatico"
  | "timido_agudo"
  | "canino_latido"
  | "slime_gelatinoso"
  | "narrador_neutro";

export type PrioridadeSfx = "boss_vip" | "combo" | "combate" | "ui";

export type ModoParadaBgm = "fade" | "corte_seco" | "acorde_suspenso";

export type ModoDuckingBgm = "nenhum" | "dialogo" | "destaque";

export type VelocidadeAudio = "1x" | "2x" | "instantaneo";

export type FormaOndaSynth =
  | "sine"
  | "triangle"
  | "square"
  | "sawtooth"
  | "pulse25"
  | "pulse12"
  | "noise";

export type TimbreCanalBgm =
  | "padrao"
  | "miado_gato"
  | "coro_gatos"
  | "piano_eletrico"
  | "baixo_quente";

export type EstiloMiadoSerenata = "agudo" | "grave" | "uivo" | "desafinado";

export type TipoPercussaoStep =
  | "kick"
  | "snare"
  | "hat"
  | "clap"
  | "shaker"
  | "rim"
  | "timpani"
  | null;

export interface CanalMelodicoBgm {
  readonly onda: Exclude<FormaOndaSynth, "noise">;
  readonly timbre?: TimbreCanalBgm;
  readonly ganho: number;
  readonly duracaoPassos: number;
  readonly duracoesPassos?: readonly (number | null)[];
  readonly vibratoHz?: number;
  readonly passos: readonly (number | null)[];
}

export interface CanalPercussaoBgm {
  readonly ganho: number;
  readonly passos: readonly TipoPercussaoStep[];
}

export interface ModulacaoPeriodoBgm {
  readonly filtroDiaHz: number;
  readonly filtroNoiteHz: number;
  readonly harmoniaNoitePassos: readonly (number | null)[];
}

export interface CamadaEspecialBgm {
  readonly descricao: string;
  readonly deltaBpmPercent?: number;
  readonly filtroHz?: number;
  readonly timbreExtra?: TimbreCanalBgm;
  readonly ganhoExtra?: number;
  readonly duracoesExtra?: readonly (number | null)[];
  readonly padraoExtra?: readonly (number | null)[];
  readonly percussaoExtra?: readonly TipoPercussaoStep[];
}

export interface PartituraBgm {
  readonly id: CodigoBgm;
  readonly tonalidade: string;
  readonly bpmBase: number;
  readonly compassos: 8 | 12 | 16;
  readonly passosPorCompasso: 16;
  readonly filtroBaseHz: number;
  readonly canais: {
    readonly melodia: CanalMelodicoBgm;
    readonly harmonia: CanalMelodicoBgm;
    readonly baixo: CanalMelodicoBgm;
    readonly percussao: CanalPercussaoBgm;
  };
  readonly modulacaoPeriodo?: ModulacaoPeriodoBgm;
  readonly suportaHoraDaRacao?: boolean;
  readonly camadaEspecial?: CamadaEspecialBgm;
  readonly acordeSuspensoMidi?: readonly number[];
}

export interface SegmentoToneSfx {
  readonly atrasoSeg: number;
  readonly duracaoSeg: number;
  readonly onda: FormaOndaSynth;
  readonly freqInicialHz: number;
  readonly freqFinalHz?: number;
  readonly ganho: number;
  readonly filtroHz?: number;
}

export interface ReceitaSfx {
  readonly id: CodigoSfx;
  readonly prioridade: PrioridadeSfx;
  readonly segmentos: readonly SegmentoToneSfx[];
}

export interface ReceitaVozNpc {
  readonly perfil: PerfilVozNpc;
  readonly onda: Exclude<FormaOndaSynth, "noise">;
  readonly freqMinHz: number;
  readonly freqMaxHz: number;
  readonly freqFinalRazao?: number;
  readonly duracaoSeg: number;
  readonly ganho: number;
  readonly filtroHz: number;
}

export interface OpcoesTocarBgm {
  readonly imediato?: boolean;
  readonly reiniciar?: boolean;
}

export interface OpcoesTocarSfx {
  readonly velocidade?: VelocidadeAudio;
}

export interface EstadoAudioSnapshot {
  readonly desbloqueado: boolean;
  readonly mudo: boolean;
  readonly volumeMusica: number;
  readonly volumeSfx: number;
  readonly bgmAtual: CodigoBgm | null;
  readonly bgmPendente: CodigoBgm | null;
  readonly periodo: PeriodoDia;
  readonly periodoModuladoAtivo: boolean;
  readonly horaDaRacaoAtiva: boolean;
  readonly camadaEspecialAtiva: boolean;
  readonly ducking: ModoDuckingBgm;
  readonly acordeSuspensoAtivo: boolean;
  readonly suspensoPorAba: boolean;
}

export interface PreferenciasAudio {
  readonly mudo: boolean;
  readonly volumeMusica: number;
  readonly volumeSfx: number;
}

/**
 * Contrato oficial do subsistema de áudio (Módulo `12` · 2.4).
 * Permite injeção de dependência limpa entre `AudioService` (Web Audio) e `AudioServiceNulo` (testes).
 */
export interface IControladorAudio {
  desbloquearComGesto(): boolean;
  tocarBgm(id: CodigoBgm, opcoes?: OpcoesTocarBgm): void;
  pararBgm(modo?: ModoParadaBgm): void;
  definirPeriodo(periodo: PeriodoDia): void;
  definirHoraDaRacao(ativa: boolean): void;
  definirCamadaEspecial(ativa: boolean): void;
  aplicarDucking(modo: ModoDuckingBgm): void;
  tocarSfx(id: CodigoSfx, opcoes?: OpcoesTocarSfx): boolean;
  tocarLoteInstantaneo(ids: readonly CodigoSfx[]): CodigoSfx | null;
  tocarBlipNpc(npcId?: CodigoNpc, expressao?: ExpressaoRetrato): boolean;
  tocarMiadoSerenata(notaMidi: number, estilo: EstiloMiadoSerenata, perfeito?: boolean): boolean;
  alternarMudo(): boolean;
  definirMudo(mudo: boolean): void;
  definirVolumeMusica(volume: number): void;
  definirVolumeSfx(volume: number): void;
  obterEstado(): EstadoAudioSnapshot;
  destruir(): void;
}
