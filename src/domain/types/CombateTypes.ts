export type TipoEfeitoStatus = "buff" | "debuff";

export type PosicaoFormacao = "infantaria" | "retaguarda";

export type AlcanceAtaque = "corpo_a_corpo" | "distancia" | "furtivo";

export type TipoEventoCombate =
  | "ATAQUE"
  | "HABILIDADE"
  | "AFIAR_GARRAS"
  | "COCHILO_DA_TARDE"
  | "STATUS_TICK"
  | "STATUS_APLICADO"
  | "CURA"
  | "ESQUIVA"
  | "CRITICO"
  | "MUDANCA_FASE"
  | "TERRITORIO";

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
  readonly statusAplicado?: string;
  readonly mensagem: string;
}

export interface ResultadoDano {
  readonly danoBruto: number;
  readonly danoFinal: number;
  readonly esquivou: boolean;
  readonly vidaRestante: number;
  readonly derrotado: boolean;
}

export interface OpcoesDano {
  readonly ignorarDefesa?: boolean;
  readonly ignorarEscudo?: boolean;
}

export interface ModificadorCombateTerritorio {
  readonly nome: string;
  modificarDanoCausado(atacante: { readonly classeNome: string }, danoBase: number): number;
}

export type GeradorAleatorio = () => number;
