import { criarEstrategiaIA, type EstrategiaIA } from "../ai";
import { Esquadrao } from "../battle/Esquadrao";
import {
  CavaleiroSombrioDoBeco,
  FortalezaDeLata,
  Gato,
  GatoChefe,
  GuerreiroDaLuzDePoste,
  MagoNegroDeCaldeirao,
  NinjaDoTelhado,
  RACAS_GATO,
  SacerdoteDoSache,
} from "../entities";
import { BatalhaInvalidaError, ValidacaoDominioError } from "../exceptions";
import type { PetiscoReliquia } from "../items/PetiscoReliquia";
import { criarTerrenoPorCodigo, type CodigoTerreno } from "../territories";
import type {
  CodigoEstrategiaIA,
  GeradorAleatorio,
  PeriodoDia,
  PosicaoFormacao,
} from "../types/CombateTypes";
import { ModoBatalha, type LadoEsquadrao } from "./ModoBatalha";

export type CodigoDesafioTatico =
  | "quebra_lata"
  | "travessia_perigo"
  | "gelo_e_sangue"
  | "arte_da_sabotagem"
  | "despertar_rei_demonio";

export type NivelDificuldadeDesafio =
  | "Iniciante"
  | "Aprendiz"
  | "Estrategista"
  | "Mestre"
  | "Lendário";

export type RankDesafio = "S" | "A" | "B";

export interface DefinicaoDesafioTatico {
  readonly codigo: CodigoDesafioTatico;
  readonly nivel: 1 | 2 | 3 | 4 | 5;
  readonly dificuldade: NivelDificuldadeDesafio;
  readonly titulo: string;
  readonly descricao: string;
  readonly dicaTatica: string;
  readonly codigoTerreno: CodigoTerreno;
  readonly periodoInicial: PeriodoDia;
  readonly tamanhoEsquadraoJogador: number;
  readonly limiteRodadas?: number;
  readonly alvoRodadasRankS: number;
  readonly inimigosComecamComPontosCheios?: boolean;
  readonly estrategiaInimigos: CodigoEstrategiaIA;
  readonly criarTimeRecomendado: (rng: GeradorAleatorio) => Gato[];
  readonly criarEsquadraoInimigo: (rng: GeradorAleatorio) => Esquadrao;
}

export interface ResultadoDesafioTatico {
  readonly codigoDesafio: CodigoDesafioTatico;
  readonly nivel: number;
  readonly concluido: boolean;
  readonly rank: RankDesafio | null;
  readonly rodadasUsadas: number;
  readonly aliadosCaidos: number;
  readonly motivoRank: string;
}

export interface OpcoesModoDesafioTatico {
  readonly codigoDesafio: CodigoDesafioTatico;
  readonly gatosJogador?: readonly Gato[];
  readonly nomeEsquadrao?: string;
  readonly posicoesPorGato?: ReadonlyMap<number, PosicaoFormacao>;
  readonly reliquiasJogador?: readonly PetiscoReliquia[];
  readonly geradorAleatorio?: GeradorAleatorio;
}

export const CATALOGO_DESAFIOS: readonly DefinicaoDesafioTatico[] = [
  {
    codigo: "quebra_lata",
    nivel: 1,
    dificuldade: "Iniciante",
    titulo: "Prova 1: Quebra-Lata",
    descricao:
      "Uma muralha de Fortaleza de Lata protegida por um Sacerdote do Sachê bloqueia a rua. Quebre o escudo, reduza a cura com Adoentado ou invada a Retaguarda!",
    dicaTatica:
      "Use Corte da Espinha Sagrada (Guerreiro) na frente ou Sexta-Feira 13 (Mago Negro) / Emboscada (Ninja) direto no Sacerdote!",
    codigoTerreno: "rua_das_casas",
    periodoInicial: "dia",
    tamanhoEsquadraoJogador: 2,
    alvoRodadasRankS: 4,
    estrategiaInimigos: "suporte",
    criarTimeRecomendado: (rng) => [
      new GuerreiroDaLuzDePoste({
        id: 7101,
        nome: "Léo do Poste",
        raca: RACAS_GATO.vira_lata,
        posicaoInicial: "infantaria",
        geradorAleatorio: rng,
      }),
      new MagoNegroDeCaldeirao({
        id: 7102,
        nome: "Salem Hex",
        raca: RACAS_GATO.sphynx,
        posicaoInicial: "retaguarda",
        geradorAleatorio: rng,
      }),
    ],
    criarEsquadraoInimigo: (rng) =>
      new Esquadrao("Muralha da Calçada", [
        new FortalezaDeLata({
          id: 7901,
          nome: "Tambor Blindado",
          raca: RACAS_GATO.maine_coon,
          posicaoInicial: "infantaria",
          geradorAleatorio: rng,
        }),
        new SacerdoteDoSache({
          id: 7902,
          nome: "Dona Bolacha",
          raca: RACAS_GATO.persa,
          posicaoInicial: "retaguarda",
          geradorAleatorio: rng,
        }),
      ]),
  },
  {
    codigo: "travessia_perigo",
    nivel: 2,
    dificuldade: "Aprendiz",
    titulo: "Prova 2: Travessia do Perigo",
    descricao:
      "Hora do rush na Rua das Casas! Vença em no máximo 6 rodadas aproveitando quem ignora sustos (Fortaleza de Lata) ou transforma susto em Fúria (Bombaim)!",
    dicaTatica:
      "Gatos Bombaim (Gato Preto) viram qualquer buzina em Arrepiado (+30% ataque) sem perder pontos, e Dona Lurdes cura + limpa debuffs de Dia!",
    codigoTerreno: "rua_das_casas",
    periodoInicial: "dia",
    tamanhoEsquadraoJogador: 3,
    limiteRodadas: 6,
    alvoRodadasRankS: 4,
    estrategiaInimigos: "tatica",
    criarTimeRecomendado: (rng) => [
      new CavaleiroSombrioDoBeco({
        id: 7201,
        nome: "Pantera Caótica",
        raca: RACAS_GATO.bombaim,
        posicaoInicial: "infantaria",
        geradorAleatorio: rng,
      }),
      new FortalezaDeLata({
        id: 7202,
        nome: "Caçamba Heroica",
        raca: RACAS_GATO.vira_lata,
        posicaoInicial: "infantaria",
        geradorAleatorio: rng,
      }),
      new NinjaDoTelhado({
        id: 7203,
        nome: "Relâmpago",
        raca: RACAS_GATO.siames,
        posicaoInicial: "retaguarda",
        geradorAleatorio: rng,
      }),
    ],
    criarEsquadraoInimigo: (rng) =>
      new Esquadrao("Bando do Cruzamento", [
        new FortalezaDeLata({
          id: 7911,
          nome: "Lata Sônica",
          raca: RACAS_GATO.vira_lata,
          posicaoInicial: "infantaria",
          geradorAleatorio: rng,
        }),
        new GuerreiroDaLuzDePoste({
          id: 7912,
          nome: "Bravinho",
          raca: RACAS_GATO.bombaim,
          posicaoInicial: "infantaria",
          geradorAleatorio: rng,
        }),
        new MagoNegroDeCaldeirao({
          id: 7913,
          nome: "Miau-Olhado",
          raca: RACAS_GATO.siames,
          posicaoInicial: "retaguarda",
          geradorAleatorio: rng,
        }),
      ]),
  },
  {
    codigo: "gelo_e_sangue",
    nivel: 3,
    dificuldade: "Estrategista",
    titulo: "Prova 3: Gelo e Sangue",
    descricao:
      "Noite gelada no Pequeno Córrego! Dois Cavaleiros Sombrios drenam vida com Sangramento enquanto um Mago Negro ataca da margem.",
    dicaTatica:
      "A água do córrego lava Sangramento da Infantaria ao fim de cada rodada! Reposicione aliados sangrando para a frente e ataque à distância (+15% dano)!",
    codigoTerreno: "pequeno_corrego",
    periodoInicial: "noite",
    tamanhoEsquadraoJogador: 3,
    alvoRodadasRankS: 5,
    estrategiaInimigos: "agressiva",
    criarTimeRecomendado: (rng) => [
      new FortalezaDeLata({
        id: 7301,
        nome: "Bóia de Metal",
        raca: RACAS_GATO.maine_coon,
        posicaoInicial: "infantaria",
        geradorAleatorio: rng,
      }),
      new MagoNegroDeCaldeirao({
        id: 7302,
        nome: "Sábio da Margem",
        raca: RACAS_GATO.siames,
        posicaoInicial: "retaguarda",
        geradorAleatorio: rng,
      }),
      new SacerdoteDoSache({
        id: 7303,
        nome: "Irmão Caldo Quente",
        raca: RACAS_GATO.persa,
        posicaoInicial: "retaguarda",
        geradorAleatorio: rng,
      }),
    ],
    criarEsquadraoInimigo: (rng) =>
      new Esquadrao("Presas da Madrugada", [
        new CavaleiroSombrioDoBeco({
          id: 7921,
          nome: "Drácula de Beco",
          raca: RACAS_GATO.bombaim,
          posicaoInicial: "infantaria",
          geradorAleatorio: rng,
        }),
        new CavaleiroSombrioDoBeco({
          id: 7922,
          nome: "Garra Rubra",
          raca: RACAS_GATO.maine_coon,
          posicaoInicial: "infantaria",
          geradorAleatorio: rng,
        }),
        new MagoNegroDeCaldeirao({
          id: 7923,
          nome: "Garoa Maldita",
          raca: RACAS_GATO.sphynx,
          posicaoInicial: "retaguarda",
          geradorAleatorio: rng,
        }),
      ]),
  },
  {
    codigo: "arte_da_sabotagem",
    nivel: 4,
    dificuldade: "Mestre",
    titulo: "Prova 4: A Arte da Sabotagem",
    descricao:
      "Os inimigos começam com Pontos de Garra NO MÁXIMO no Terreno Baldio à Noite! Ative a Lente Humana para ler o plano deles e sabotar seus Especiais!",
    dicaTatica:
      "Use Mau-Olhado (Mago Negro), Lata Sônica (Fortaleza) e Emboscada (Ninja) para drenar pontos ou inverter quem está pronto para atacar!",
    codigoTerreno: "terreno_baldio",
    periodoInicial: "noite",
    tamanhoEsquadraoJogador: 4,
    alvoRodadasRankS: 5,
    inimigosComecamComPontosCheios: true,
    estrategiaInimigos: "agressiva",
    criarTimeRecomendado: (rng) => [
      new FortalezaDeLata({
        id: 7401,
        nome: "Sino Tático",
        raca: RACAS_GATO.maine_coon,
        posicaoInicial: "infantaria",
        geradorAleatorio: rng,
      }),
      new NinjaDoTelhado({
        id: 7402,
        nome: "Vulto de Telha",
        raca: RACAS_GATO.siames,
        posicaoInicial: "infantaria",
        geradorAleatorio: rng,
      }),
      new MagoNegroDeCaldeirao({
        id: 7403,
        nome: "Hex da Madrugada",
        raca: RACAS_GATO.sphynx,
        posicaoInicial: "retaguarda",
        geradorAleatorio: rng,
      }),
      new SacerdoteDoSache({
        id: 7404,
        nome: "Guardião do Sachê",
        raca: RACAS_GATO.persa,
        posicaoInicial: "retaguarda",
        geradorAleatorio: rng,
      }),
    ],
    criarEsquadraoInimigo: (rng) =>
      new Esquadrao("Emboscada Carregada", [
        new GuerreiroDaLuzDePoste({
          id: 7931,
          nome: "Espinha Furiosa",
          raca: RACAS_GATO.bombaim,
          posicaoInicial: "infantaria",
          geradorAleatorio: rng,
        }),
        new CavaleiroSombrioDoBeco({
          id: 7932,
          nome: "Mordida Noturna",
          raca: RACAS_GATO.maine_coon,
          posicaoInicial: "infantaria",
          geradorAleatorio: rng,
        }),
        new NinjaDoTelhado({
          id: 7933,
          nome: "Shinobi do Mato",
          raca: RACAS_GATO.siames,
          posicaoInicial: "retaguarda",
          geradorAleatorio: rng,
        }),
        new MagoNegroDeCaldeirao({
          id: 7934,
          nome: "Sexta Sombria",
          raca: RACAS_GATO.sphynx,
          posicaoInicial: "retaguarda",
          geradorAleatorio: rng,
        }),
      ]),
  },
  {
    codigo: "despertar_rei_demonio",
    nivel: 5,
    dificuldade: "Lendário",
    titulo: "Prova 5: O Despertar do Rei Demônio",
    descricao:
      "Desafio Supremo! Don Bigode já começa DESPERTO NA FASE 2 no Quintal do Cachorro em pleno Dia (Chrono latindo nas rodadas pares!), escoltado por dois guardas!",
    dicaTatica:
      "Proteja sua linha contra o latido do Chrono na Rodada 2 (Fortaleza/Bombaim ou Retaguarda), limpe o Sangramento com Sacerdote e encadeie Pulo em Bando!",
    codigoTerreno: "quintal_do_cachorro",
    periodoInicial: "dia",
    tamanhoEsquadraoJogador: 4,
    alvoRodadasRankS: 6,
    estrategiaInimigos: "agressiva",
    criarTimeRecomendado: (rng) => [
      new FortalezaDeLata({
        id: 7501,
        nome: "Baluarte de Metal",
        raca: RACAS_GATO.maine_coon,
        posicaoInicial: "infantaria",
        geradorAleatorio: rng,
      }),
      new GuerreiroDaLuzDePoste({
        id: 7502,
        nome: "Paladino do Poste",
        raca: RACAS_GATO.bombaim,
        posicaoInicial: "infantaria",
        geradorAleatorio: rng,
      }),
      new MagoNegroDeCaldeirao({
        id: 7503,
        nome: "Arquimago Pelado",
        raca: RACAS_GATO.sphynx,
        posicaoInicial: "retaguarda",
        geradorAleatorio: rng,
      }),
      new SacerdoteDoSache({
        id: 7504,
        nome: "Sumo Sacerdote",
        raca: RACAS_GATO.persa,
        posicaoInicial: "retaguarda",
        geradorAleatorio: rng,
      }),
    ],
    criarEsquadraoInimigo: (rng) =>
      new Esquadrao("Corte Desperta de Don Bigode", [
        new GatoChefe({
          id: 7950,
          nome: "Don Bigode (Desperto)",
          posicaoInicial: "infantaria",
          iniciarEmFase2: true,
          geradorAleatorio: rng,
        }),
        new CavaleiroSombrioDoBeco({
          id: 7951,
          nome: "Carrasco do Portão",
          raca: RACAS_GATO.bombaim,
          posicaoInicial: "infantaria",
          geradorAleatorio: rng,
        }),
        new SacerdoteDoSache({
          id: 7952,
          nome: "Boticário Real",
          raca: RACAS_GATO.persa,
          posicaoInicial: "retaguarda",
          geradorAleatorio: rng,
        }),
      ]),
  },
];

export function obterDefinicaoDesafio(codigo: CodigoDesafioTatico): DefinicaoDesafioTatico {
  const encontrado = CATALOGO_DESAFIOS.find((d) => d.codigo === codigo);
  if (!encontrado) {
    throw new ValidacaoDominioError(`Desafio tático "${codigo}" não encontrado.`);
  }
  return encontrado;
}

/**
 * Modo 3: **Desafios Táticos (Provas do Beco — 5 Níveis de Iniciante a Lendário)**.
 * Formato híbrido: oferece um **Time Recomendado** pronto em 1 clique ou aceita os
 * gatos cadastrados pelo jogador, com regras especiais e avaliação **Rank S / A / B**.
 */
export class ModoDesafiosTaticos extends ModoBatalha {
  private readonly _definicao: DefinicaoDesafioTatico;
  private readonly _usouTimeRecomendado: boolean;

  constructor(opcoes: OpcoesModoDesafioTatico) {
    const definicao = obterDefinicaoDesafio(opcoes.codigoDesafio);
    const rng = opcoes.geradorAleatorio ?? Math.random;
    const usouRecomendado = !opcoes.gatosJogador || opcoes.gatosJogador.length === 0;
    const gatosJogador = usouRecomendado
      ? definicao.criarTimeRecomendado(rng)
      : [...opcoes.gatosJogador!];

    const limitePermitido = Math.min(definicao.tamanhoEsquadraoJogador, Esquadrao.LIMITE_TOTAL);
    if (gatosJogador.length > limitePermitido) {
      throw new BatalhaInvalidaError(
        `A ${definicao.titulo} aceita no máximo ${limitePermitido} gato(s) no seu esquadrão.`
      );
    }

    if (opcoes.posicoesPorGato) {
      for (const gato of gatosJogador) {
        const pos = opcoes.posicoesPorGato.get(gato.id);
        if (pos) {
          gato.posicao = pos;
        }
      }
    }

    const reliquiasUnicas = Array.from(
      new Map((opcoes.reliquiasJogador ?? []).map((rel) => [rel.codigo, rel])).values()
    );
    if (reliquiasUnicas.length > 0) {
      const bonus = reliquiasUnicas.map((rel) => rel.bonusAtributos);
      for (const gato of gatosJogador) {
        gato.definirBonusReliquias(bonus);
      }
    }

    const esquadraoA = new Esquadrao(
      opcoes.nomeEsquadrao?.trim() || "Desafiantes do Beco",
      gatosJogador
    );
    const esquadraoB = definicao.criarEsquadraoInimigo(rng);
    const terreno = criarTerrenoPorCodigo(definicao.codigoTerreno, {
      periodoInicial: definicao.periodoInicial,
      geradorAleatorio: rng,
    });

    const estrategias = new Map<number, EstrategiaIA>();
    for (const inimigo of esquadraoB.membros) {
      estrategias.set(inimigo.id, criarEstrategiaIA(definicao.estrategiaInimigos));
    }

    super({
      esquadraoA,
      esquadraoB,
      terreno,
      ...(reliquiasUnicas.length > 0 ? { reliquiasA: reliquiasUnicas } : {}),
      estrategiasPorGato: estrategias,
      rodadaInicioTensao: definicao.limiteRodadas ? definicao.limiteRodadas + 1 : 8,
    });

    // Regra especial da Prova 4 (Arte da Sabotagem): inimigos começam com Pontos de Garra cheios!
    if (definicao.inimigosComecamComPontosCheios) {
      for (const inimigo of esquadraoB.membros) {
        inimigo.ganharPontosHabilidade(inimigo.pontosHabilidadeMaximos);
      }
    }

    this._definicao = definicao;
    this._usouTimeRecomendado = usouRecomendado;
  }

  public get definicao(): DefinicaoDesafioTatico {
    return this._definicao;
  }

  public get usouTimeRecomendado(): boolean {
    return this._usouTimeRecomendado;
  }

  public get nomeModo(): string {
    return `Desafios Táticos — ${this._definicao.titulo} (${this._definicao.dificuldade})`;
  }

  public get descricaoModo(): string {
    return this._definicao.descricao;
  }

  protected override verificarEncerramentoPersonalizado(): {
    readonly ladoVencedor: LadoEsquadrao;
    readonly motivo: string;
  } | null {
    const limite = this._definicao?.limiteRodadas;
    if (limite !== undefined && this.rodadaAtual > limite) {
      return {
        ladoVencedor: "B",
        motivo: `Limite de ${limite} rodadas excedido na ${this._definicao.titulo}!`,
      };
    }
    return null;
  }

  /**
   * Calcula a nota final (**Rank S / A / B**) ao término do desafio:
   * - **Rank S:** Vitória com `0` aliados caídos e dentro de `alvoRodadasRankS`.
   * - **Rank A:** Vitória cumprindo ao menos um dos critérios (<= 1 aliado caído ou dentro do alvo de rodadas).
   * - **Rank B:** Vitória básica concluindo o desafio.
   */
  public avaliarResultado(): ResultadoDesafioTatico {
    const aliadosCaidos = this.esquadraoA.membros.filter((g) => !g.estaVivo()).length;
    const rodadasUsadas = this.rodadaAtual;
    const concluido = this.encerrada && this.ladoVencedor === "A";

    if (!concluido) {
      return {
        codigoDesafio: this._definicao.codigo,
        nivel: this._definicao.nivel,
        concluido: false,
        rank: null,
        rodadasUsadas,
        aliadosCaidos,
        motivoRank: this.encerrada
          ? this.motivoEncerramento ?? "Desafio não concluído — tente ajustar a formação ou a Lente Humana!"
          : "Desafio ainda em andamento.",
      };
    }

    const dentroAlvo = rodadasUsadas <= this._definicao.alvoRodadasRankS;
    if (aliadosCaidos === 0 && dentroAlvo) {
      return {
        codigoDesafio: this._definicao.codigo,
        nivel: this._definicao.nivel,
        concluido: true,
        rank: "S",
        rodadasUsadas,
        aliadosCaidos,
        motivoRank: `Maestria absoluta! Venceu em ${rodadasUsadas} rodada(s) sem perder nenhum gato!`,
      };
    }

    if (aliadosCaidos <= 1 || dentroAlvo) {
      return {
        codigoDesafio: this._definicao.codigo,
        nivel: this._definicao.nivel,
        concluido: true,
        rank: "A",
        rodadasUsadas,
        aliadosCaidos,
        motivoRank: `Excelente tática! Venceu em ${rodadasUsadas} rodada(s) com ${aliadosCaidos} aliado(s) caído(s).`,
      };
    }

    return {
      codigoDesafio: this._definicao.codigo,
      nivel: this._definicao.nivel,
      concluido: true,
      rank: "B",
      rodadasUsadas,
      aliadosCaidos,
      motivoRank: `Prova superada em ${rodadasUsadas} rodada(s)! Tente perder menos gatos para chegar ao Rank S.`,
    };
  }
}
