export type TipoEfeitoStatus = "buff" | "debuff";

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
  | "TERRITORIO";

export type PeriodoDia = "dia" | "noite";

export type LentePercepcao = "felina" | "humana";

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
