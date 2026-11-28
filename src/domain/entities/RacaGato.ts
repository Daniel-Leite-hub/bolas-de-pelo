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
  readonly vidaBase: number;
  readonly forcaBase: number;
  readonly defesaBase: number;
  readonly velocidadeBase: number;
  readonly furtividadeBase: number;
  readonly inteligenciaBase: number;
  readonly pontosIniciais: number;
  readonly pontosMaximos: number;
}

/**
 * Representa a raça biológica do gato (Composição em `Gato`).
 * Define os 7 atributos iniciais do gato (Vida, Pontos de Garra, Força, Defesa,
 * Velocidade, Furtividade e Inteligência), enquanto a subclasse de `Gato` (Herança)
 * define exclusivamente a mecânica, passiva e habilidade única da vocação.
 */
export class RacaGato {
  private readonly _codigo: CodigoRacaGato;
  private readonly _nome: string;
  private readonly _descricao: string;
  private readonly _vidaBase: number;
  private readonly _forcaBase: number;
  private readonly _defesaBase: number;
  private readonly _velocidadeBase: number;
  private readonly _furtividadeBase: number;
  private readonly _inteligenciaBase: number;
  private readonly _pontosIniciais: number;
  private readonly _pontosMaximos: number;

  constructor(props: PropsRacaGato) {
    this._codigo = props.codigo;
    this._nome = props.nome;
    this._descricao = props.descricao;
    this._vidaBase = Math.max(1, Math.round(props.vidaBase));
    this._forcaBase = Math.max(1, Math.round(props.forcaBase));
    this._defesaBase = Math.max(0, Math.round(props.defesaBase));
    this._velocidadeBase = Math.max(1, Math.round(props.velocidadeBase));
    this._furtividadeBase = Math.max(1, Math.round(props.furtividadeBase));
    this._inteligenciaBase = Math.max(1, Math.round(props.inteligenciaBase));
    this._pontosMaximos = Math.max(1, Math.floor(props.pontosMaximos));
    this._pontosIniciais = Math.min(
      this._pontosMaximos,
      Math.max(0, Math.floor(props.pontosIniciais))
    );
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

  public get vidaBase(): number {
    return this._vidaBase;
  }

  public get forcaBase(): number {
    return this._forcaBase;
  }

  public get defesaBase(): number {
    return this._defesaBase;
  }

  public get velocidadeBase(): number {
    return this._velocidadeBase;
  }

  public get furtividadeBase(): number {
    return this._furtividadeBase;
  }

  public get inteligenciaBase(): number {
    return this._inteligenciaBase;
  }

  public get pontosIniciais(): number {
    return this._pontosIniciais;
  }

  public get pontosMaximos(): number {
    return this._pontosMaximos;
  }
}

export const RACAS_GATO: Record<CodigoRacaGato, RacaGato> = {
  vira_lata: new RacaGato({
    codigo: "vira_lata",
    nome: "Vira-Lata (SRD)",
    descricao: "Sobrevivente raiz da cidade: atributos equilibrados para qualquer papel no bairro.",
    vidaBase: 105,
    forcaBase: 16,
    defesaBase: 9,
    velocidadeBase: 12,
    furtividadeBase: 12,
    inteligenciaBase: 12,
    pontosIniciais: 2,
    pontosMaximos: 5,
  }),
  laranja: new RacaGato({
    codigo: "laranja",
    nome: "Laranja",
    descricao: "Energia caótica e zero noção de perigo: alta força, velocidade e 3 Pontos de Garra iniciais, mas barulhento e distraído.",
    vidaBase: 110,
    forcaBase: 20,
    defesaBase: 7,
    velocidadeBase: 14,
    furtividadeBase: 6,
    inteligenciaBase: 7,
    pontosIniciais: 3,
    pontosMaximos: 5,
  }),
  siames: new RacaGato({
    codigo: "siames",
    nome: "Siamês",
    descricao: "Ágil, vocal e perspicaz: altíssima velocidade e furtividade com boa inteligência, porém mais frágil.",
    vidaBase: 90,
    forcaBase: 15,
    defesaBase: 6,
    velocidadeBase: 18,
    furtividadeBase: 17,
    inteligenciaBase: 14,
    pontosIniciais: 2,
    pontosMaximos: 5,
  }),
  maine_coon: new RacaGato({
    codigo: "maine_coon",
    nome: "Maine Coon",
    descricao: "Gigante peludo das ruas: altíssima vida, força bruta e defesa robusta, porém lento e pouco discreto.",
    vidaBase: 135,
    forcaBase: 21,
    defesaBase: 13,
    velocidadeBase: 7,
    furtividadeBase: 5,
    inteligenciaBase: 10,
    pontosIniciais: 2,
    pontosMaximos: 5,
  }),
  persa: new RacaGato({
    codigo: "persa",
    nome: "Persa",
    descricao: "Pelagem espessa e mente calculista: maior defesa base, alta inteligência e teto de 6 Pontos de Garra.",
    vidaBase: 115,
    forcaBase: 13,
    defesaBase: 14,
    velocidadeBase: 7,
    furtividadeBase: 8,
    inteligenciaBase: 16,
    pontosIniciais: 2,
    pontosMaximos: 6,
  }),
  bengal: new RacaGato({
    codigo: "bengal",
    nome: "Bengal",
    descricao: "Predador selvagem de quintal: topo em furtividade, velocidade e força ofensiva.",
    vidaBase: 98,
    forcaBase: 19,
    defesaBase: 7,
    velocidadeBase: 16,
    furtividadeBase: 18,
    inteligenciaBase: 9,
    pontosIniciais: 2,
    pontosMaximos: 5,
  }),
  sphynx: new RacaGato({
    codigo: "sphynx",
    nome: "Sphynx",
    descricao: "Sem pelo para amortecer golpes, mas mente genial em habilidades (Inteligência 21 e 3/6 Pontos de Garra).",
    vidaBase: 85,
    forcaBase: 12,
    defesaBase: 5,
    velocidadeBase: 14,
    furtividadeBase: 13,
    inteligenciaBase: 21,
    pontosIniciais: 3,
    pontosMaximos: 6,
  }),
};

export const LISTA_RACAS_GATO: readonly RacaGato[] = Object.values(RACAS_GATO);

export function obterRacaPorCodigo(codigo: CodigoRacaGato): RacaGato {
  return RACAS_GATO[codigo];
}
