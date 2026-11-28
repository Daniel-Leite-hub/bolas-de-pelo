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
  readonly bonusAtaque: number;
  readonly bonusDefesa: number;
  readonly bonusVelocidade: number;
  readonly bonusPontosIniciais?: number;
  readonly bonusPontosMaximos?: number;
}

/**
 * Representa a raça biológica do gato, composta dentro de `Gato`
 * para modular atributos iniciais independentemente da classe de combate (herança).
 */
export class RacaGato {
  private readonly _codigo: CodigoRacaGato;
  private readonly _nome: string;
  private readonly _descricao: string;
  private readonly _bonusVidaMaxima: number;
  private readonly _bonusAtaque: number;
  private readonly _bonusDefesa: number;
  private readonly _bonusVelocidade: number;
  private readonly _bonusPontosIniciais: number;
  private readonly _bonusPontosMaximos: number;

  constructor(props: PropsRacaGato) {
    this._codigo = props.codigo;
    this._nome = props.nome;
    this._descricao = props.descricao;
    this._bonusVidaMaxima = Math.round(props.bonusVidaMaxima);
    this._bonusAtaque = Math.round(props.bonusAtaque);
    this._bonusDefesa = Math.round(props.bonusDefesa);
    this._bonusVelocidade = Math.round(props.bonusVelocidade);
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

  public get bonusAtaque(): number {
    return this._bonusAtaque;
  }

  public get bonusDefesa(): number {
    return this._bonusDefesa;
  }

  public get bonusVelocidade(): number {
    return this._bonusVelocidade;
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
    descricao: "Sobrevivente raiz do bairro: bônus equilibrados em todos os atributos.",
    bonusVidaMaxima: 5,
    bonusAtaque: 1,
    bonusDefesa: 1,
    bonusVelocidade: 1,
  }),
  laranja: new RacaGato({
    codigo: "laranja",
    nome: "Laranja",
    descricao: "Energia caótica e coragem sem filtro: ataque alto, mais velocidade e +1 Ponto de Garra inicial, porém menos defesa.",
    bonusVidaMaxima: 5,
    bonusAtaque: 3,
    bonusDefesa: -1,
    bonusVelocidade: 2,
    bonusPontosIniciais: 1,
  }),
  siames: new RacaGato({
    codigo: "siames",
    nome: "Siamês",
    descricao: "Ágil, vocal e impetuoso: muito veloz e ofensivo, porém mais frágil.",
    bonusVidaMaxima: -5,
    bonusAtaque: 2,
    bonusDefesa: 0,
    bonusVelocidade: 4,
  }),
  maine_coon: new RacaGato({
    codigo: "maine_coon",
    nome: "Maine Coon",
    descricao: "Gigante peludo das ruas: alta vida, força e defesa, mas menor velocidade.",
    bonusVidaMaxima: 20,
    bonusAtaque: 3,
    bonusDefesa: 2,
    bonusVelocidade: -2,
  }),
  persa: new RacaGato({
    codigo: "persa",
    nome: "Persa",
    descricao: "Pelagem espessa que amortece impactos e aumenta o limite de Pontos de Garra.",
    bonusVidaMaxima: 10,
    bonusAtaque: -1,
    bonusDefesa: 4,
    bonusVelocidade: -2,
    bonusPontosMaximos: 1,
  }),
  bengal: new RacaGato({
    codigo: "bengal",
    nome: "Bengal",
    descricao: "Instinto predador feroz: alto ataque e velocidade, com menos defesa.",
    bonusVidaMaxima: 0,
    bonusAtaque: 4,
    bonusDefesa: -1,
    bonusVelocidade: 3,
  }),
  sphynx: new RacaGato({
    codigo: "sphynx",
    nome: "Sphynx",
    descricao: "Sem pelo para proteção, mas foco extraordinário em habilidades (+1 ponto inicial e máximo).",
    bonusVidaMaxima: -10,
    bonusAtaque: 2,
    bonusDefesa: -2,
    bonusVelocidade: 3,
    bonusPontosIniciais: 1,
    bonusPontosMaximos: 1,
  }),
};

export const LISTA_RACAS_GATO: readonly RacaGato[] = Object.values(RACAS_GATO);

export function obterRacaPorCodigo(codigo: CodigoRacaGato): RacaGato {
  return RACAS_GATO[codigo];
}
