export type TipoEfeitoStatus = "buff" | "debuff";

export type CodigoJobGato =
  | "guerreiro_luz_poste"
  | "mago_negro_caldeirao"
  | "ninja_telhado"
  | "cavaleiro_sombrio_beco"
  | "sacerdote_sache"
  | "fortaleza_lata";

export type CodigoComboDuplo =
  | "combo_guerreiro_ninja"
  | "combo_guerreiro_fortaleza"
  | "combo_cavaleiro_ninja"
  | "combo_cavaleiro_fortaleza"
  | "combo_mago_sacerdote"
  | "combo_mago_ninja";

export interface IndicadorCargasGato {
  readonly tipo: "tampa" | "sache";
  readonly atual: number;
  readonly maximo: number;
}

export type PosicaoFormacao = "infantaria" | "retaguarda";

export type AlcanceAtaque = "corpo_a_corpo" | "distancia" | "furtivo";

export type TipoEventoCombate =
  | "ATAQUE"
  | "HABILIDADE"
  | "AFIAR_GARRAS"
  | "COCHILO_DA_TARDE"
  | "REPOSICIONAR"
  | "SUSTO"
  | "CENARIO"
  | "STATUS_TICK"
  | "STATUS_APLICADO"
  | "CURA"
  | "ESQUIVA"
  | "CRITICO"
  | "MUDANCA_FASE"
  | "TERRITORIO"
  | "PULO_EM_BANDO"
  | "RELIQUIA"
  | "HORA_DA_RACAO"
  | "VIZINHANCA";

export type PeriodoDia = "dia" | "noite";

export type LentePercepcao = "felina" | "humana";

export type TipoAcaoTurno =
  | "ATACAR"
  | "ESPECIAL"
  | "AFIAR_GARRAS"
  | "COCHILO_DA_TARDE"
  | "EXPLORAR_CENARIO"
  | "REPOSICIONAR";

export type ControladorGato =
  | "jogador_1"
  | "jogador_2"
  | "jogador_3"
  | "jogador_4"
  | "ia";

export type CodigoEstrategiaIA = "agressiva" | "tatica" | "suporte";

export type EventoVizinhanca =
  | "soltar_cachorro"
  | "jogar_sardinha"
  | "pancada_chuva"
  | "virar_horario";

export interface ComandoTurno {
  readonly tipo: TipoAcaoTurno;
  readonly atorId: number;
  readonly alvoId?: number;
  readonly elementoId?: string;
  readonly aliadoTrocaId?: number;
}

export interface PrevisaoAcaoIA {
  readonly atorId: number;
  readonly atorNome: string;
  readonly estrategiaNome: string;
  readonly comando: ComandoTurno;
  readonly resumoFelino: string;
  readonly resumoHumano: string;
  readonly alertaEspecial?: string;
}

export interface AmeacaPublicaPvP {
  readonly gatoId: number;
  readonly gatoNome: string;
  readonly nomeEspecial: string;
  readonly pontosAtuais: number;
  readonly custoEspecial: number;
  readonly prontoParaUsar: boolean;
  readonly alerta: string;
}

export interface StatusElementoCenario {
  readonly id: string;
  readonly nome: string;
  readonly disponivelAgora: boolean;
  readonly usosRestantes: number | null;
  readonly descricao: string;
}

export interface PainelLenteHumana {
  readonly rodadaAtual: number;
  readonly periodoAtual: PeriodoDia;
  readonly nivelHoraDaRacao: number;
  readonly previsaoTerreno: string;
  readonly elementosCenario: readonly StatusElementoCenario[];
  readonly previsoesIA: readonly PrevisaoAcaoIA[];
  readonly ameacasPublicasPvP: readonly AmeacaPublicaPvP[];
}

export interface EventoCombate {
  readonly tipo: TipoEventoCombate;
  readonly atorId: number;
  readonly atorNome: string;
  readonly alvoId?: number;
  readonly alvoNome?: string;
  readonly dano?: number;
  readonly cura?: number;
  readonly pontosDelta?: number;
  readonly critico?: boolean;
  readonly esquivou?: boolean;
  readonly inverterFlancoAlvo?: boolean;
  readonly faseDespertada?: number;
  readonly statusAplicado?: string;
  readonly peculiaridadeAtivada?: string;
  readonly iniciadorComboId?: number;
  readonly comboId?: CodigoComboDuplo;
  readonly comboNome?: string;
  readonly absorvidoPorTampa?: boolean;
  readonly quebrouEscudo?: boolean;
  readonly mensagem: string;
  readonly mensagemHumana?: string;
}

export interface ResultadoDano {
  readonly danoBruto: number;
  readonly danoFinal: number;
  readonly esquivou: boolean;
  readonly vidaRestante: number;
  readonly derrotado: boolean;
  readonly absorvidoPorTampa?: boolean;
}

export interface OpcoesDano {
  readonly ignorarDefesa?: boolean;
  readonly ignorarEscudo?: boolean;
  readonly ataqueCorpoACorpo?: boolean;
  readonly ataqueDistancia?: boolean;
  readonly ehSangramento?: boolean;
  readonly terrenoFrio?: boolean;
}

export interface ContextoAtacanteTerritorio {
  readonly classeNome: string;
  readonly posicao: PosicaoFormacao;
  readonly alcance: AlcanceAtaque;
}

export interface ModificadorCombateTerritorio {
  readonly nome: string;
  readonly periodoAtual?: PeriodoDia;
  readonly ehTerrenoFrio?: boolean;
  modificarDanoCausado(atacante: ContextoAtacanteTerritorio, danoBase: number): number;
  calcularCuraExtraCochilo?(): number;
}

export type GeradorAleatorio = () => number;
