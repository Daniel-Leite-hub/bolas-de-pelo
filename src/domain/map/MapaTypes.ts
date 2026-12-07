import type { CodigoNpc } from "../narrative/DialogoTypes";
import type { CodigoTerreno } from "../territories/TerrenoCidade";
import type { LentePercepcao } from "../types/CombateTypes";

export interface Vetor2D {
  readonly x: number;
  readonly y: number;
}

export interface RetanguloColisao {
  readonly id?: string;
  readonly x0: number;
  readonly y0: number;
  readonly x1: number;
  readonly y1: number;
}

export type DirecaoOverworld = "down" | "up" | "left" | "right";

export type CodigoPontoInteresse =
  | "R1"
  | "R2"
  | "R3"
  | "R4"
  | "R5"
  | "R6"
  | "R7"
  | "G1"
  | "G2"
  | "G3"
  | "G4"
  | "B1"
  | "B2"
  | "B3"
  | "B4"
  | "C1"
  | "C2"
  | "C3"
  | "Q1"
  | "Q2"
  | "Q3"
  | "Q4"
  | "Q5";

export type CodigoBarreiraMapa =
  | "BAR_01A"
  | "BAR_01B"
  | "BAR_02"
  | "BAR_03"
  | "BAR_04"
  | "BAR_05"
  | "BAR_06"
  | "BAR_07";

export type GrupoBarreiraLogica =
  | "BAR_01"
  | "BAR_02"
  | "BAR_03"
  | "BAR_04"
  | "BAR_05"
  | "BAR_06"
  | "BAR_07";

export type TipoPontoInteresse =
  | "varanda_spawn"
  | "taverna"
  | "npc_morador"
  | "ato_principal"
  | "ato_e_missao"
  | "minigame"
  | "minigame_e_missao"
  | "missao_secundaria"
  | "easter_egg"
  | "chefe_final"
  | "arquitetura_narrativa";

export type RepresentacaoVisualPonto = "sprite_overworld" | "arquitetura";

export type CodigoMinigameMapa =
  | "mini_corrida_latas"
  | "mini_treino_malhado"
  | "mini_vigilia_soneca"
  | "mini_rebatida_beco"
  | "mini_serenata_telhado"
  | "mini_pesca_corrego";

export type CodigoMissaoSecundariaMapa =
  | "side_rua_templo_ferro"
  | "side_grama_desforra_varal"
  | "side_baldio_opera_rival"
  | "side_corrego_leviata_sardinha"
  | "side_quintal_tregua_cerbero";

export interface ProgressoMapaBairro {
  readonly quartetoMontado: boolean;
  readonly atosConcluidos: number;
  readonly campanhaConcluida?: boolean;
}

export interface MetadadosSetorMapa {
  readonly codigo: CodigoTerreno;
  readonly nomeFelino: string;
  readonly nomeHumano: string;
  readonly pontoViagemRapida: Vetor2D;
  readonly atoMinimoDesbloqueio: number;
  readonly requerQuartetoParaViagemRapida: boolean;
}

export interface AmostraTrilhaFilinha {
  readonly x: number;
  readonly y: number;
  readonly direcao: DirecaoOverworld;
}

export interface PosicaoMembroFilinha {
  readonly indice: number;
  readonly x: number;
  readonly y: number;
  readonly direcao: DirecaoOverworld;
  readonly emMovimento: boolean;
}

export interface InteracaoDisponivel {
  readonly pontoId: CodigoPontoInteresse;
  readonly tipo: TipoPontoInteresse;
  readonly setor: CodigoTerreno;
  readonly distancia: number;
  readonly rotuloFelino: string;
  readonly rotuloHumano: string;
  readonly rotuloAtual: string;
  readonly npcIds: readonly CodigoNpc[];
  readonly atoNumero?: 1 | 2 | 3 | 4 | 5;
  readonly minigameId?: CodigoMinigameMapa;
  readonly missaoSecundariaId?: CodigoMissaoSecundariaMapa;
}

export interface EstadoBarreiraMapa {
  readonly id: CodigoBarreiraMapa;
  readonly grupoLogico: GrupoBarreiraLogica;
  readonly bloqueada: boolean;
  readonly retangulo: RetanguloColisao;
  readonly propAssetKey?: string;
  readonly propVisivel: boolean;
  readonly avisoFelino: string;
  readonly avisoHumano: string;
}

export interface ResultadoMovimentoMapa {
  readonly posicao: Vetor2D;
  readonly direcao: DirecaoOverworld;
  readonly moveu: boolean;
  readonly setorAtual: CodigoTerreno;
  readonly mudouSetor: boolean;
  readonly barreiraBloqueadora?: EstadoBarreiraMapa;
}

export interface SnapshotMapaBairro {
  readonly larguraMundo: number;
  readonly alturaMundo: number;
  readonly posicaoLider: Vetor2D;
  readonly direcao: DirecaoOverworld;
  readonly emMovimento: boolean;
  readonly correndo: boolean;
  readonly setorAtual: CodigoTerreno;
  readonly nomeSetorAtual: string;
  readonly lente: LentePercepcao;
  readonly filinha: readonly PosicaoMembroFilinha[];
  readonly destinoClique: Vetor2D | null;
  readonly interacaoProxima: InteracaoDisponivel | null;
  readonly barreiras: readonly EstadoBarreiraMapa[];
  readonly setoresDesbloqueados: readonly CodigoTerreno[];
}
