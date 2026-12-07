import type { BonusPreLuta, CodigoMinigame, RankMinigame } from "../minigames/MinigameTypes";
import type { CenaNarrativa, CodigoNpc } from "../narrative/DialogoTypes";
import type { CodigoTerreno } from "../territories/TerrenoCidade";

export type CodigoMissaoSecundaria =
  | "side_rua_templo_ferro"
  | "side_grama_desforra_varal"
  | "side_baldio_opera_rival"
  | "side_corrego_leviata_sardinha"
  | "side_quintal_tregua_cerbero";

export type EstadoMissaoSecundaria =
  | "bloqueada"
  | "disponivel"
  | "ativa"
  | "pronta_para_entrega"
  | "concluida";

export type PinMapaMissao =
  | "oculto"
  | "exclamacao_dourada"
  | "exclamacao_azul"
  | "interrogacao_dourada"
  | "concluida";

export type TipoObjetivoMissao = "minigame" | "combate_tatico" | "interacao_npc";

export type OrigemBonusMissao = CodigoMinigame | "side_grama_desforra_varal";

export type EventoProgressoMissao =
  | {
      readonly tipo: "minigame_concluido";
      readonly minigameId: CodigoMinigame;
      readonly rank: RankMinigame;
      readonly naCampanhaAtual: boolean;
    }
  | {
      readonly tipo: "combate_opcional_concluido";
      readonly missaoId: CodigoMissaoSecundaria;
      readonly venceu: boolean;
      readonly elementosUsadosPeloJogador: readonly string[];
      readonly aliadosCaidos: number;
    }
  | {
      readonly tipo: "interacao_narrativa_concluida";
      readonly missaoId: CodigoMissaoSecundaria;
      readonly etapaFinalAlcancada: boolean;
    };

export interface RecompensaMissaoSecundaria {
  readonly titulo: string;
  readonly curaTotalEsquadrao: boolean;
  readonly bonusPreLutaId?: OrigemBonusMissao;
  readonly ativaTreguaChrono?: boolean;
}

export interface CenasMissaoSecundaria {
  readonly abertura: CenaNarrativa;
  readonly retry?: CenaNarrativa;
  readonly desfecho: CenaNarrativa;
  readonly desfechoRankS?: CenaNarrativa;
  readonly sequenciaInterativa?: CenaNarrativa;
}

export interface ResultadoEntregaMissao {
  readonly missaoId: CodigoMissaoSecundaria;
  readonly recompensa: RecompensaMissaoSecundaria;
  readonly destaqueExtra: boolean;
  readonly rankConquistado?: RankMinigame;
  readonly bonusPreLuta?: BonusPreLuta;
  readonly cenaDesfecho: CenaNarrativa;
}

export interface ResumoMissaoSecundaria {
  readonly id: CodigoMissaoSecundaria;
  readonly tituloFelino: string;
  readonly tituloHumano: string;
  readonly terreno: CodigoTerreno;
  readonly atoMinimoDesbloqueio: number;
  readonly npcId: CodigoNpc;
  readonly tipoObjetivo: TipoObjetivoMissao;
  readonly descricaoObjetivoFelina: string;
  readonly descricaoObjetivoHumana: string;
  readonly estado: EstadoMissaoSecundaria;
  readonly pinMapa: PinMapaMissao;
  readonly concluida: boolean;
  readonly destaqueExtra: boolean;
  readonly recompensa: RecompensaMissaoSecundaria;
  readonly minigameId?: CodigoMinigame;
  readonly rankConquistado?: RankMinigame;
}

export interface ResultadoAceiteMissao {
  readonly missaoId: CodigoMissaoSecundaria;
  readonly estado: EstadoMissaoSecundaria;
  readonly reconhecidaRetroativamente: boolean;
  readonly rankRetroativo?: RankMinigame;
}
