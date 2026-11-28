export type TipoEfeitoStatus = "buff" | "debuff";

export type PosicaoFormacao = "infantaria" | "retaguarda";

export type AlcanceAtaque = "corpo_a_corpo" | "distancia" | "furtivo";

export type TipoEventoCombate =
  | "ATAQUE"
  | "HABILIDADE"
  | "AFIAR_GARRAS"
  | "COCHILO_DA_TARDE"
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
  readonly contraAtaqueDano?: number;
}

export interface OpcoesDano {
  readonly ignorarDefesa?: boolean;
  readonly ignorarEscudo?: boolean;
  readonly ataqueCorpoACorpo?: boolean;
  readonly atacante?: {
    readonly id: number;
    readonly nome: string;
    estaVivo(): boolean;
    receberDano(valorBruto: number, opcoes?: OpcoesDano): ResultadoDano;
  };
}

export interface ModificadorCombateTerritorio {
  readonly nome: string;
  readonly periodoAtual?: PeriodoDia;
  modificarDanoCausado(atacante: { readonly classeNome: string }, danoBase: number): number;
}

export type GeradorAleatorio = () => number;
