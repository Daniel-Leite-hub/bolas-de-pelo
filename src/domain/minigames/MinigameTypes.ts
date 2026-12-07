import type { CodigoTerreno } from "../territories/TerrenoCidade";
import type { GeradorAleatorio } from "../types/CombateTypes";

export type CodigoMinigame =
  | "mini_corrida_latas"
  | "mini_treino_malhado"
  | "mini_vigilia_soneca"
  | "mini_rebatida_beco"
  | "mini_serenata_telhado"
  | "mini_pesca_corrego";

export type RankMinigame = "B" | "A" | "S";

export type StatusMinigame = "aguardando" | "em_andamento" | "concluido";

export type ResultadoTiming = "perfeito" | "bom" | "erro";

export type ComandoMinigame =
  | "acao_principal"
  | "faixa_0"
  | "faixa_1"
  | "faixa_2"
  | "direcao_cima"
  | "direcao_baixo"
  | "segurar_inicio"
  | "segurar_fim"
  | "especial";

export type TipoEventoMinigame =
  | "inicio"
  | "acerto_perfeito"
  | "acerto_bom"
  | "erro"
  | "combo_especial"
  | "aviso_perigo"
  | "susto_buzina"
  | "vizinho_xo"
  | "captura_peixe"
  | "conclusao";

export interface EventoMinigame {
  readonly tipo: TipoEventoMinigame;
  readonly pontosDelta: number;
  readonly comboAtual: number;
  readonly mensagemFelina: string;
  readonly mensagemHumana: string;
  readonly sfxId?: string;
}

export interface RecordeMinigame {
  readonly melhorPontuacao: number;
  readonly melhorRank: RankMinigame;
  readonly vezesJogadas: number;
}

export type EscopoAlvoBonusPreLuta = "lider" | "infantaria" | "dois_aliados" | "esquadrao";

export interface BonusPreLuta {
  readonly origemId: CodigoMinigame | "side_grama_desforra_varal";
  readonly rankOrigem?: RankMinigame;
  readonly nome: string;
  readonly descricaoFelina: string;
  readonly descricaoHumana: string;
  readonly pontosGarraExtras?: {
    readonly escopo: EscopoAlvoBonusPreLuta;
    readonly quantidade: number;
  };
  readonly furiaTurnos?: {
    readonly escopo: EscopoAlvoBonusPreLuta;
    readonly turnosEfetivos: number;
  };
  readonly escudoPeloTurnos?: {
    readonly escopo: EscopoAlvoBonusPreLuta;
    readonly turnosEfetivos: number;
  };
  readonly curaPercentualEsquadrao?: number;
}

export interface OpcoesMinigame {
  readonly recordeAnterior?: RecordeMinigame;
  readonly geradorAleatorio?: GeradorAleatorio;
}

export interface DefinicaoMinigame {
  readonly id: CodigoMinigame;
  readonly nomeFelino: string;
  readonly nomeHumano: string;
  readonly terreno: CodigoTerreno;
  readonly atoMinimoCampanha: number;
  readonly duracaoTotalMs: number;
  readonly limiarRankA: number;
  readonly limiarRankS: number;
  readonly tituloRankS: string;
  readonly bgmId: string;
  readonly backgroundKey: string;
  readonly inspiracaoYakuza: string;
  readonly generoMecanico: string;
  readonly resumoControlesTeclado: string;
  readonly resumoControlesMouse: string;
}

// === Snapshots Específicos Discriminados por `minigameId` (UI tipada, zero `any`) ===

export interface ItemCorridaLatas {
  readonly id: number;
  readonly tipo: "lata" | "tampinha_dourada";
  readonly faixa: 0 | 1 | 2;
  readonly progressoX: number; // 1.0 (direita) -> 0.0 (esquerda)
}

export interface SnapshotCorridaLatas {
  readonly minigameId: "mini_corrida_latas";
  readonly faixaAtual: 0 | 1 | 2;
  readonly cargaArrancada: number; // 0..4
  readonly arrancadaAtiva: boolean;
  readonly arrancadaRestanteMs: number;
  readonly atordoadoMs: number;
  readonly faseMoto: "inativa" | "aviso" | "passagem";
  readonly alertaMotoRestanteMs: number;
  readonly motoProgressoX: number; // 1.0 -> 0.0 durante "passagem"
  readonly rivalProgressoX: number; // posição relativa do rival Bolinha
  readonly itens: readonly ItemCorridaLatas[];
  readonly latasColetadas: number;
  readonly tampinhasColetadas: number;
  readonly sustosLevados: number;
  readonly esquivasSeguras: number;
  readonly houveAtropelamento: false;
}

export type ExercicioAcademia = "supino_lata" | "barra_muro" | "agachamento_caixa";

export interface SnapshotTreinoMalhado {
  readonly minigameId: "mini_treino_malhado";
  readonly fase: "serie" | "climax_final";
  readonly serieAtual: 1 | 2 | 3;
  readonly exercicioAtual: ExercicioAcademia;
  readonly repeticaoAtual: number; // 1..4
  readonly totalRepeticoesFeitas: number;
  readonly cursorPosicao: number; // 0..1
  readonly alvoCentro: number;
  readonly toleranciaPerfeito: number;
  readonly toleranciaBom: number;
  readonly caimbraMs: number;
  readonly progressoClimax: number; // 0..100
  readonly poseFinalAlcancada: boolean;
}

export interface OndaSonoAtiva {
  readonly id: number;
  readonly faixa: 0 | 1 | 2; // 0=esquerda, 1=centro, 2=direita
  readonly tipo: "novelo" | "borboleta";
  readonly progresso: number; // 0.0 (origem) -> 1.0 (gato)
}

export interface SnapshotVigiliaSoneca {
  readonly minigameId: "mini_vigilia_soneca";
  readonly alertaPercentual: number; // 0..100
  readonly palpebrasFechamento: number; // 0..1 (1 = capotou)
  readonly capotou: boolean;
  readonly ondas: readonly OndaSonoAtiva[];
  readonly novelosEspantados: number;
  readonly borboletasCapturadas: number;
}

export type TipoArremessoRebatida = "reta" | "folha_seca" | "curva_vento";

export interface SnapshotRebatidaBeco {
  readonly minigameId: "mini_rebatida_beco";
  readonly arremessoNumero: number; // 1..8
  readonly totalArremessos: number;
  readonly faseArremesso: "telegrafo" | "voo" | "resultado";
  readonly tipoArremesso: TipoArremessoRebatida;
  readonly zonaMira: 0 | 1 | 2; // 0=alta, 1=media, 2=baixa
  readonly zonaInicialBola: 0 | 1 | 2;
  readonly zonaAtualBola: 0 | 1 | 2;
  readonly zonaFinalBola: 0 | 1 | 2;
  readonly progressoVoo: number; // 0..1 (sweet spot em 0.88)
  readonly jaRebateuArremessoAtual: boolean;
  readonly ultimoResultado: "home_run" | "rebateu" | "no_vento" | null;
  readonly homeRuns: number;
  readonly rebatidas: number;
}

export interface NotaSerenataVisivel {
  readonly id: number;
  readonly faixa: 0 | 1 | 2; // 0=miado_agudo, 1=ronrom_grave, 2=uivo_dramatico
  readonly tempoAlvoMs: number;
  readonly distanciaMs: number; // positivo = ainda vai chegar, negativo = passou
  readonly estado: "pendente" | "acertada" | "perdida";
}

export interface SnapshotSerenataTelhado {
  readonly minigameId: "mini_serenata_telhado";
  readonly tempoDecorridoMs: number;
  readonly modoPaixaoAtivo: boolean;
  readonly errosSeguidos: number;
  readonly janelaVizinhoAcesaMs: number;
  readonly vezesVizinhoGritou: number;
  readonly notasAcertadas: number;
  readonly totalNotas: number;
  readonly notasVisiveis: readonly NotaSerenataVisivel[];
}

export type TipoPeixeCorrego = "lambari" | "sardinha" | "leviata_dourado";
export type TipoOndulacaoCorrego = "nenhuma" | "finta_folha" | "finta_chinelo" | "fisgada_real";

export interface SnapshotPescaCorrego {
  readonly minigameId: "mini_pesca_corrego";
  readonly fase: "espreita" | "cabo_de_guerra" | "captura_celebracao";
  readonly ondulacaoAtual: TipoOndulacaoCorrego;
  readonly janelaFisgadaRestanteMs: number;
  readonly peixeAtual: TipoPeixeCorrego | null;
  readonly cursorEquilibrio: number; // 0..1
  readonly zonaVerdeMin: number;
  readonly zonaVerdeMax: number;
  readonly segurandoBotao: boolean;
  readonly progressoCaptura: number; // 0..100
  readonly tempoCaboRestanteMs: number;
  readonly peixesCapturados: readonly TipoPeixeCorrego[];
  readonly limiteCapturas: number;
  readonly fintasCaidas: number;
}

export type SnapshotEspecificoMinigame =
  | SnapshotCorridaLatas
  | SnapshotTreinoMalhado
  | SnapshotVigiliaSoneca
  | SnapshotRebatidaBeco
  | SnapshotSerenataTelhado
  | SnapshotPescaCorrego;

export interface EstadoMinigame {
  readonly minigameId: CodigoMinigame;
  readonly terreno: CodigoTerreno;
  readonly status: StatusMinigame;
  readonly duracaoTotalMs: number;
  readonly tempoRestanteMs: number;
  readonly tempoDecorridoMs: number;
  readonly pontuacao: number;
  readonly combo: number;
  readonly maiorCombo: number;
  readonly rankAtual: RankMinigame;
  readonly limiarRankA: number;
  readonly limiarRankS: number;
  readonly camadaEspecialAtiva: boolean;
  readonly recordeAnterior: RecordeMinigame | null;
  readonly especifico: SnapshotEspecificoMinigame;
}

export interface ResultadoMinigame {
  readonly minigameId: CodigoMinigame;
  readonly pontuacao: number;
  readonly rank: RankMinigame;
  readonly maiorCombo: number;
  readonly novoRecorde: boolean;
  readonly tituloDesbloqueado: string | null;
  readonly bonusPreLuta: BonusPreLuta;
  readonly acertosPerfeitos: number;
  readonly acertosBons: number;
  readonly erros: number;
  readonly mensagemFinalFelina: string;
  readonly mensagemFinalHumana: string;
}
