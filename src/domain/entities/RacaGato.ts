import { CombinacaoRacaClasseError } from "../exceptions";
import type { CodigoJobGato } from "../types/CombateTypes";

export type CodigoRacaGato =
  | "vira_lata"
  | "bombaim"
  | "maine_coon"
  | "persa"
  | "siames"
  | "sphynx";

export const TODOS_CODIGOS_JOB_GATO: readonly CodigoJobGato[] = [
  "guerreiro_luz_poste",
  "mago_negro_caldeirao",
  "ninja_telhado",
  "cavaleiro_sombrio_beco",
  "sacerdote_sache",
  "fortaleza_lata",
];

export const NOMES_CLASSES_GATO: Readonly<Record<CodigoJobGato, string>> = {
  guerreiro_luz_poste: "Guerreiro da Luz de Poste",
  mago_negro_caldeirao: "Mago Negro de Caldeirão",
  ninja_telhado: "Ninja do Telhado",
  cavaleiro_sombrio_beco: "Cavaleiro Sombrio do Beco",
  sacerdote_sache: "Sacerdote do Sachê",
  fortaleza_lata: "Fortaleza de Lata",
};

export interface PeculiaridadeRacial {
  readonly titulo: string;
  readonly descricaoBonus: string;
  readonly descricaoFraqueza: string;
  readonly multiplicadorCuraRecebida?: number;
  readonly pontosCochiloDaTarde?: number;
  readonly furiaNoSustoSemPerda?: boolean;
  readonly afiarGarrasSemEscudo?: boolean;
  readonly imuneEmpurraoLinha?: boolean;
  readonly multiplicadorDanoDistanciaRecebido?: number;
  readonly curaExtraCochilo?: number;
  readonly multiplicadorAtaqueBasico?: number;
  readonly multiplicadorPrimeiroAtaque?: number;
  readonly multiplicadorDanoCorpoACorpoRecebido?: number;
  readonly multiplicadorHabilidadeInteligencia?: number;
  readonly multiplicadorSangramentoRecebido?: number;
  readonly multiplicadorTerrenoFrioRecebido?: number;
}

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
  readonly peculiaridade: PeculiaridadeRacial;
  /**
   * Classes (Jobs) permitidas para esta raça.
   * Todas as 6 raças oficiais (`RACAS_GATO`) declaram sua matriz restrita (13 combinações totais);
   * se omitido em raças sintéticas de teste, libera os 6 Jobs.
   */
  readonly classesPermitidas?: readonly CodigoJobGato[];
}

/**
 * Representa a raça biológica reimaginada do gato (Composição em `Gato`).
 * Define os 7 atributos iniciais calibrados para lutas rápidas (55-95 HP),
 * uma peculiaridade estilo Sakurai (1 bônus real + 1 fraqueza cômica) e a
 * lista blindada de classes permitidas para preservar a identidade de cada raça.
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
  private readonly _peculiaridade: PeculiaridadeRacial;
  private readonly _classesPermitidas: readonly CodigoJobGato[];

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
    this._peculiaridade = { ...props.peculiaridade };
    this._classesPermitidas = props.classesPermitidas
      ? [...new Set(props.classesPermitidas)]
      : [...TODOS_CODIGOS_JOB_GATO];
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

  public get peculiaridade(): Readonly<PeculiaridadeRacial> {
    return this._peculiaridade;
  }

  public get classesPermitidas(): readonly CodigoJobGato[] {
    return [...this._classesPermitidas];
  }

  public permiteClasse(codigoJob: CodigoJobGato): boolean {
    return this._classesPermitidas.includes(codigoJob);
  }

  /**
   * Valida a compatibilidade Raça × Classe no núcleo do domínio,
   * lançando `CombinacaoRacaClasseError` em caso de combinação proibida.
   */
  public validarClassePermitida(codigoJob: CodigoJobGato): void {
    if (!this.permiteClasse(codigoJob)) {
      throw new CombinacaoRacaClasseError(
        this._codigo,
        this._nome,
        codigoJob,
        NOMES_CLASSES_GATO[codigoJob],
        this._classesPermitidas,
        this._classesPermitidas.map((codigo) => NOMES_CLASSES_GATO[codigo])
      );
    }
  }
}

export const RACAS_GATO: Record<CodigoRacaGato, RacaGato> = {
  vira_lata: new RacaGato({
    codigo: "vira_lata",
    nome: "Vira-Lata (SRD)",
    descricao:
      "Sobrevivente raiz da cidade pequena: versátil nos 7 atributos e aproveita cada migalha do bairro.",
    vidaBase: 72,
    forcaBase: 18,
    defesaBase: 10,
    velocidadeBase: 13,
    furtividadeBase: 13,
    inteligenciaBase: 13,
    pontosIniciais: 2,
    pontosMaximos: 5,
    classesPermitidas: ["guerreiro_luz_poste", "fortaleza_lata", "ninja_telhado"],
    peculiaridade: {
      titulo: "Estômago de Ferro / Olho Aberto",
      descricaoBonus: "+20% em qualquer cura recebida.",
      descricaoFraqueza: "Cochilo da Tarde gera +2 Pontos de Garra (dorme de olho aberto).",
      multiplicadorCuraRecebida: 1.2,
      pontosCochiloDaTarde: 2,
    },
  }),
  bombaim: new RacaGato({
    codigo: "bombaim",
    nome: "Bombaim (Gato Preto)",
    descricao:
      "A lendária 'mini-pantera' preta de olhos dourados: altíssima Força e 3 Pontos iniciais, encara qualquer susto de frente mas ignora a defesa por puro orgulho.",
    vidaBase: 74,
    forcaBase: 23,
    defesaBase: 6,
    velocidadeBase: 15,
    furtividadeBase: 5,
    inteligenciaBase: 6,
    pontosIniciais: 3,
    pontosMaximos: 5,
    classesPermitidas: ["cavaleiro_sombrio_beco", "guerreiro_luz_poste"],
    peculiaridade: {
      titulo: "Coragem de Pantera / Orgulho Intempestivo",
      descricaoBonus: "Ao levar Susto, não perde Pontos e ganha Fúria (Arrepiado) por 1 turno.",
      descricaoFraqueza: "Afiar Garras não gera Pelo Blindado (orgulhoso demais para se proteger).",
      furiaNoSustoSemPerda: true,
      afiarGarrasSemEscudo: true,
    },
  }),
  maine_coon: new RacaGato({
    codigo: "maine_coon",
    nome: "Maine Coon",
    descricao:
      "Colosso peludo que parece um lince de quintal: maior Vida e altíssima Força/Defesa, mas lento e enorme.",
    vidaBase: 95,
    forcaBase: 22,
    defesaBase: 14,
    velocidadeBase: 7,
    furtividadeBase: 4,
    inteligenciaBase: 10,
    pontosIniciais: 2,
    pontosMaximos: 5,
    classesPermitidas: ["fortaleza_lata", "cavaleiro_sombrio_beco"],
    peculiaridade: {
      titulo: "Peso Pesado",
      descricaoBonus: "Imune a empurrão ou inversão forçada de linha (Infantaria ↔ Retaguarda).",
      descricaoFraqueza: "Alvo gigante: sofre +15% de dano de ataques à distância.",
      imuneEmpurraoLinha: true,
      multiplicadorDanoDistanciaRecebido: 1.15,
    },
  }),
  persa: new RacaGato({
    codigo: "persa",
    nome: "Persa",
    descricao:
      "Aristocrata de almofada coberto por uma muralha de pelo fofo: maior Defesa base, alta Inteligência e teto de 6 Pontos.",
    vidaBase: 80,
    forcaBase: 13,
    defesaBase: 16,
    velocidadeBase: 6,
    furtividadeBase: 8,
    inteligenciaBase: 17,
    pontosIniciais: 2,
    pontosMaximos: 6,
    classesPermitidas: ["sacerdote_sache", "mago_negro_caldeirao"],
    peculiaridade: {
      titulo: "Soneca Real / Manicure",
      descricaoBonus: "Cochilo da Tarde também recupera +12 de Vida.",
      descricaoFraqueza: "Ataques básicos causam -10% de dano (para não estragar a manicure).",
      curaExtraCochilo: 12,
      multiplicadorAtaqueBasico: 0.9,
    },
  }),
  siames: new RacaGato({
    codigo: "siames",
    nome: "Siamês",
    descricao:
      "Acrobata fofoqueiro dos telhados: líder absoluto em Velocidade e Furtividade, porém esguio e frágil.",
    vidaBase: 60,
    forcaBase: 16,
    defesaBase: 6,
    velocidadeBase: 20,
    furtividadeBase: 19,
    inteligenciaBase: 15,
    pontosIniciais: 2,
    pontosMaximos: 5,
    classesPermitidas: ["ninja_telhado", "mago_negro_caldeirao"],
    peculiaridade: {
      titulo: "Bote Acrobático / Corpo Esguio",
      descricaoBonus: "O 1º ataque em cada batalha causa +25% de dano.",
      descricaoFraqueza: "Sofre +15% de dano de golpes corpo a corpo.",
      multiplicadorPrimeiroAtaque: 1.25,
      multiplicadorDanoCorpoACorpoRecebido: 1.15,
    },
  }),
  sphynx: new RacaGato({
    codigo: "sphynx",
    nome: "Sphynx",
    descricao:
      "Gato pelado com aura de telepata egípcio: maior Inteligência (23) e 3/6 Pontos de Garra, mas pele totalmente exposta.",
    vidaBase: 55,
    forcaBase: 12,
    defesaBase: 4,
    velocidadeBase: 15,
    furtividadeBase: 14,
    inteligenciaBase: 23,
    pontosIniciais: 3,
    pontosMaximos: 6,
    classesPermitidas: ["mago_negro_caldeirao", "sacerdote_sache"],
    peculiaridade: {
      titulo: "Mente Psiônica / Sem Pelo",
      descricaoBonus: "+20% de potência em habilidades baseadas em Inteligência (dano ou cura).",
      descricaoFraqueza: "Sem pelo: sofre +25% de dano de Sangramento e +15% no frio do Córrego.",
      multiplicadorHabilidadeInteligencia: 1.2,
      multiplicadorSangramentoRecebido: 1.25,
      multiplicadorTerrenoFrioRecebido: 1.15,
    },
  }),
};

export const LISTA_RACAS_GATO: readonly RacaGato[] = Object.values(RACAS_GATO);

export function obterRacaPorCodigo(codigo: CodigoRacaGato): RacaGato {
  return RACAS_GATO[codigo];
}

export function listarRacasPermitidasParaClasse(codigoJob: CodigoJobGato): RacaGato[] {
  return LISTA_RACAS_GATO.filter((raca) => raca.permiteClasse(codigoJob));
}

export function ehCombinacaoRacaClasseValida(
  codigoRaca: CodigoRacaGato,
  codigoJob: CodigoJobGato
): boolean {
  return RACAS_GATO[codigoRaca].permiteClasse(codigoJob);
}
