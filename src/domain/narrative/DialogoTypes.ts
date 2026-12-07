import type { CodigoRacaGato } from "../entities/RacaGato";
import type { CodigoTerreno } from "../territories/TerrenoCidade";
import type { CodigoJobGato } from "../types/CombateTypes";

export type CodigoNpc =
  | "npc_rei_ronrom"
  | "npc_dona_mimi"
  | "npc_dona_lurdes"
  | "npc_mestre_malhado"
  | "npc_bolinha"
  | "npc_capitao_lata"
  | "npc_sombra_veludo"
  | "npc_general_pacoca"
  | "npc_chrono"
  | "npc_dono"
  | "npc_don_bigode"
  | "npc_homura"
  | "npc_thorfinn"
  | "npc_tifa"
  | "npc_gatinho"
  | "npc_bill"
  | "npc_bell"
  | "npc_querem"
  | "npc_slime_felino";

export type CategoriaNpc = "historia_mecanica" | "morador_homenagem" | "easter_egg_dq";

export type TemaMolduraNpc =
  | "aliado_bairro"
  | "imperio"
  | "boss_vip"
  | "morador_homenagem"
  | "easter_egg_dq";

export type ExpressaoRetrato =
  | "neutro"
  | "feliz"
  | "dramatico"
  | "majestoso"
  | "furia"
  | "derrotado"
  | "sardinha";

export type OrigemArteRetrato = "pixel_art_original" | "foto_real";

export type EfeitoOpcaoDialogo = "avancar" | "loop_fala" | "aceitar_missao" | "recusar_missao";

export interface FalaBaseDialogo {
  readonly falante: string;
  readonly papel: string;
  readonly textoFelino: string;
  readonly textoHumano: string;
  readonly npcId?: CodigoNpc;
  readonly expressao?: ExpressaoRetrato;
  readonly tituloFelino?: string;
  readonly tituloHumano?: string;
  readonly oncinhaRevelado?: boolean;
  readonly sfxId?: string;
}

export interface OpcaoRespostaDialogo {
  readonly id: string;
  readonly rotulo: string;
  readonly efeito?: EfeitoOpcaoDialogo;
  readonly reacaoImediata?: FalaBaseDialogo;
}

export interface FalaDialogo extends FalaBaseDialogo {
  readonly opcoesResposta?: readonly OpcaoRespostaDialogo[];
}

export interface CenaNarrativa {
  readonly titulo: string;
  readonly subtitulo: string;
  readonly falas: readonly FalaDialogo[];
}

export interface FalaMapaNpc {
  readonly id: string;
  readonly npcId: CodigoNpc;
  readonly terreno: CodigoTerreno;
  readonly atoMinimo?: number;
  readonly requerCampanhaConcluida?: boolean;
  readonly expressao?: ExpressaoRetrato;
  readonly textoFelino: string;
  readonly textoHumano: string;
}

export type GatilhoBarkCombate =
  | "entrada_campo"
  | "especial"
  | "mudanca_fase"
  | "tregua_chrono"
  | "derrota";

export interface BarkLineCombate {
  readonly npcId: CodigoNpc;
  readonly gatilho: GatilhoBarkCombate;
  readonly expressao: ExpressaoRetrato;
  readonly textoFelino: string;
  readonly textoHumano: string;
}

export interface ContextoInterpolacaoDialogo {
  readonly nomeLider?: string;
  readonly listaAliados?: string;
}

export interface ContextoExibicaoNpc {
  readonly oncinhaRevelado?: boolean;
}

export interface PropsNpcBairro {
  readonly id: CodigoNpc;
  readonly slugRetrato: string;
  readonly nome: string;
  readonly nomeRealSecreto?: string;
  readonly categoria: CategoriaNpc;
  readonly terrenoPadrao: CodigoTerreno;
  readonly tituloFelino: string;
  readonly tituloHumano: string;
  readonly tituloHumanoRevelado?: string;
  readonly temaMoldura: TemaMolduraNpc;
  readonly expressoesDisponiveis: readonly ExpressaoRetrato[];
  readonly expressaoPadrao: ExpressaoRetrato;
  readonly origemArte: OrigemArteRetrato;
  readonly fallbackSpriteVarianteId?: string;
  readonly racaCombate?: CodigoRacaGato;
  readonly jobCombate?: CodigoJobGato;
}
