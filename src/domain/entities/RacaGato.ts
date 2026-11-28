export type CodigoRacaGato =
  | "vira_lata"
  | "laranja"
  | "siames"
  | "maine_coon"
  | "persa"
  | "bengal"
  | "sphynx";

export interface PropsRacaGato {
  readonly codigo: CodigoRacaGato;
  readonly nome: string;
  readonly descricao: string;
  readonly bonusVidaMaxima: number;
  readonly bonusForca: number;
  readonly bonusVelocidade: number;
  readonly bonusFurtividade: number;
  readonly bonusInteligencia: number;
  readonly bonusPontosIniciais?: number;
  readonly bonusPontosMaximos?: number;
}

/**
 * Representa a raça biológica do gato, composta dentro de `Gato`
 * para modular os 6 atributos iniciais independentemente da classe de combate (herança).
 */
export class RacaGato {
  private readonly _codigo: CodigoRacaGato;
  private readonly _nome: string;
  private readonly _descricao: string;
  private readonly _bonusVidaMaxima: number;
  private readonly _bonusForca: number;
  private readonly _bonusVelocidade: number;
  private readonly _bonusFurtividade: number;
  private readonly _bonusInteligencia: number;
  private readonly _bonusPontosIniciais: number;
  private readonly _bonusPontosMaximos: number;

  constructor(props: PropsRacaGato) {
    this._codigo = props.codigo;
    this._nome = props.nome;
    this._descricao = props.descricao;
    this._bonusVidaMaxima = Math.round(props.bonusVidaMaxima);
    this._bonusForca = Math.round(props.bonusForca);
    this._bonusVelocidade = Math.round(props.bonusVelocidade);
    this._bonusFurtividade = Math.round(props.bonusFurtividade);
    this._bonusInteligencia = Math.round(props.bonusInteligencia);
    this._bonusPontosIniciais = Math.trunc(props.bonusPontosIniciais ?? 0);
    this._bonusPontosMaximos = Math.trunc(props.bonusPontosMaximos ?? 0);
  }

  public get codigo(): CodigoRacaGato {
    return this._codigo;
  }

  public get nome(): string {
    return this._nome;
  }

  public get descricao(): string {
    return this._descricao;
  }

  public get bonusVidaMaxima(): number {
    return this._bonusVidaMaxima;
  }

  public get bonusForca(): number {
    return this._bonusForca;
  }

  public get bonusVelocidade(): number {
    return this._bonusVelocidade;
  }

  public get bonusFurtividade(): number {
    return this._bonusFurtividade;
  }

  public get bonusInteligencia(): number {
    return this._bonusInteligencia;
  }

  public get bonusPontosIniciais(): number {
    return this._bonusPontosIniciais;
  }

  public get bonusPontosMaximos(): number {
    return this._bonusPontosMaximos;
  }
}

export const RACAS_GATO: Record<CodigoRacaGato, RacaGato> = {
  vira_lata: new RacaGato({
    codigo: "vira_lata",
    nome: "Vira-Lata (SRD)",
    descricao: "Sobrevivente raiz da cidade: malandro, esperto e equilibrado em tudo.",
    bonusVidaMaxima: 5,
    bonusForca: 1,
    bonusVelocidade: 1,
    bonusFurtividade: 2,
    bonusInteligencia: 2,
  }),
  laranja: new RacaGato({
    codigo: "laranja",
    nome: "Laranja",
    descricao: "Energia caótica e zero noção de perigo: força alta e +1 Ponto de Garra inicial, mas barulhento e distraído.",
    bonusVidaMaxima: 5,
    bonusForca: 3,
    bonusVelocidade: 2,
    bonusFurtividade: -2,
    bonusInteligencia: -1,
    bonusPontosIniciais: 1,
  }),
  siames: new RacaGato({
    codigo: "siames",
    nome: "Siamês",
    descricao: "Ágil, vocal e perspicaz: muito veloz, furtivo e inteligente, porém mais frágil.",
    bonusVidaMaxima: -5,
    bonusForca: 1,
    bonusVelocidade: 4,
    bonusFurtividade: 2,
    bonusInteligencia: 2,
  }),
  maine_coon: new RacaGato({
    codigo: "maine_coon",
    nome: "Maine Coon",
    descricao: "Gigante peludo das ruas: altíssima vida e força bruta, porém mais lento e pouco discreto.",
    bonusVidaMaxima: 20,
    bonusForca: 4,
    bonusVelocidade: -2,
    bonusFurtividade: -2,
    bonusInteligencia: 1,
  }),
  persa: new RacaGato({
    codigo: "persa",
    nome: "Persa",
    descricao: "Nobre e calculista: mais vida, alta inteligência e +1 Ponto de Garra máximo, porém lento.",
    bonusVidaMaxima: 15,
    bonusForca: -1,
    bonusVelocidade: -2,
    bonusFurtividade: 0,
    bonusInteligencia: 3,
    bonusPontosMaximos: 1,
  }),
  bengal: new RacaGato({
    codigo: "bengal",
    nome: "Bengal",
    descricao: "Predador ágil de quintal: excelente força, velocidade e furtividade nas árvores.",
    bonusVidaMaxima: 0,
    bonusForca: 3,
    bonusVelocidade: 3,
    bonusFurtividade: 4,
    bonusInteligencia: 0,
  }),
  sphynx: new RacaGato({
    codigo: "sphynx",
    nome: "Sphynx",
    descricao: "Mente brilhante e foco sobrenatural em habilidades: +5 Inteligência e +1 Ponto de Garra inicial/máximo.",
    bonusVidaMaxima: -10,
    bonusForca: 0,
    bonusVelocidade: 2,
    bonusFurtividade: 2,
    bonusInteligencia: 5,
    bonusPontosIniciais: 1,
    bonusPontosMaximos: 1,
  }),
};

export const LISTA_RACAS_GATO: readonly RacaGato[] = Object.values(RACAS_GATO);

export function obterRacaPorCodigo(codigo: CodigoRacaGato): RacaGato {
  return RACAS_GATO[codigo];
}
