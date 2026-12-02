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
import { BatalhaInvalidaError } from "../exceptions";
import {
  obterPetiscoReliquiaPorCodigo,
  sortearOpcoesDraft,
  type CodigoPetiscoReliquia,
  type PetiscoReliquia,
} from "../items";
import { criarTerrenoPorCodigo, type CodigoTerreno } from "../territories";
import type { GeradorAleatorio, PeriodoDia } from "../types/CombateTypes";
import { ModoBatalha, type OpcoesModoBatalha } from "./ModoBatalha";

export interface FalaDialogo {
  readonly falante: string;
  readonly papel: string;
  readonly textoFelino: string;
  readonly textoHumano: string;
}

export interface CenaNarrativa {
  readonly titulo: string;
  readonly subtitulo: string;
  readonly falas: readonly FalaDialogo[];
}

export interface DefinicaoAtoCampanha {
  readonly numero: 1 | 2 | 3 | 4 | 5;
  readonly titulo: string;
  readonly subtituloClice: string;
  readonly codigoTerreno: CodigoTerreno;
  readonly periodoInicial: PeriodoDia;
  readonly permiteRecrutamentoAposVitoria: boolean;
  readonly cenaAbertura: CenaNarrativa;
  readonly cenaVitoria: CenaNarrativa;
  readonly criarInimigos: (rng: GeradorAleatorio) => Esquadrao;
}

export type EstadoCampanha =
  | "em_batalha"
  | "pos_ato_recompensa"
  | "vitoria_campanha"
  | "derrota";

export interface OpcoesModoCampanha {
  readonly nomeEsquadrao?: string;
  readonly gatosIniciais: readonly Gato[];
  readonly geradorAleatorio?: GeradorAleatorio;
}

/**
 * Epílogo cômico exibido imediatamente após derrotar **Don Bigode** no Ato V,
 * quebrando o clímax apocalíptico da Jornada do Herói com o dono chamando para comer!
 */
export const EPILOGO_DONO_CAMPANHA: CenaNarrativa = {
  titulo: "Epílogo: O Chamado Supremo da Cozinha",
  subtitulo: "O fim de toda profecia... até o barulho do pacote de ração.",
  falas: [
    {
      falante: "Don Bigode",
      papel: "Rei Demônio do Quarteirão (derrotado)",
      textoFelino:
        "Impossível...! Minha Era das Trevas... desfeita! Mas escutem bem, mortais: enquanto houver muros sob a lua, o meu império ressurgirá das cinz—",
      textoHumano:
        "Don Bigode se jogou de barriga pra cima no gramado fazendo cena dramática depois de perder a brincadeira.",
    },
    {
      falante: "Dono (da Porta da Cozinha)",
      papel: "Entidade Suprema do Lar",
      textoFelino:
        "*CREEEAK!* Uma luz dourada irrompe dos céus! Uma voz colossal ecoa pelo universo: 'Psiu! Vem pra casa, a ração tá na tigela! Traz esse gatão peludo do vizinho aí também, sobrou sachê de salmão!'",
      textoHumano:
        "A porta da cozinha abriu e o dono chamou: 'Psiu! Vem comer, a ração tá pronta! Traz seu amigo gordinho aí também!'",
    },
    {
      falante: "Don Bigode",
      papel: "Ex-Rei Demônio (agora muito interessado)",
      textoFelino:
        "C-como assim... sachê de salmão?! Ahem! Guerreiros da Luz... considerem isto uma trégua milenar! Ei, não corram sem mim — eu tenho patas curtas!",
      textoHumano:
        "Todos os gatos — inclusive o 'terrível chefão' — levantaram o rabo alegres e saíram correndo juntos pra cozinha. A guerra épica inteira durou 15 minutos antes do jantar!",
    },
  ],
};

export const ATOS_CAMPANHA: readonly DefinicaoAtoCampanha[] = [
  {
    numero: 1,
    titulo: "Ato I: O Chamado do Poste Sagrado",
    subtituloClice: "O Início da Jornada — A Vila Natal Sob Ataque",
    codigoTerreno: "rua_das_casas",
    periodoInicial: "dia",
    permiteRecrutamentoAposVitoria: true,
    cenaAbertura: {
      titulo: "A Profecia da Tigela Vazia",
      subtitulo: "Rua das Casas — Tarde de Sol",
      falas: [
        {
          falante: "Dona Lurdes",
          papel: "A Oráculo da Calçada",
          textoFelino:
            "Escutem, jovens escolhidos! O terrível Rei Demônio Don Bigode selou o Sachê Dourado da Profecia e tomou os cinco reinos do bairro!",
          textoHumano:
            "Dona Lurdes abriu a janela sorrindo: 'Oi, nenéns! Hoje o gatinho fofão da esquina tá todo exibido lá no quintal, hein?'",
        },
        {
          falante: "Sentinela da Esquina",
          papel: "Batedor do Império",
          textoFelino:
            "Hmph! Dois gatos novatos ousam cruzar a Estrada dos Monstros de Ferro? Parem aqui e jurem lealdade ao Rei Demônio!",
          textoHumano:
            "Dois gatos da rua vizinha pararam no meio da calçada encarando seu duo antes de um carro buzinar ao longe.",
        },
      ],
    },
    cenaVitoria: {
      titulo: "Primeiro Selo Quebrado!",
      subtitulo: "A Rua das Casas está livre",
      falas: [
        {
          falante: "Dona Lurdes",
          papel: "A Oráculo da Calçada",
          textoFelino:
            "Vocês dominaram a calçada! Mas o caminho até o Trono exige uma irmandade maior — escolham uma Relíquia Lendária e recrutem seu 3º companheiro!",
          textoHumano:
            "Os outros gatos correram pro muro e mais um gatinho curioso apareceu querendo acompanhar o grupo.",
        },
      ],
    },
    criarInimigos: (rng) =>
      new Esquadrao("Patrulha da Calçada", [
        new GuerreiroDaLuzDePoste({
          id: 9101,
          nome: "Bolinha da Esquina",
          raca: RACAS_GATO.vira_lata,
          posicaoInicial: "infantaria",
          geradorAleatorio: rng,
        }),
        new MagoNegroDeCaldeirao({
          id: 9102,
          nome: "Fumaça Agourenta",
          raca: RACAS_GATO.siames,
          posicaoInicial: "retaguarda",
          geradorAleatorio: rng,
        }),
      ]),
  },
  {
    numero: 2,
    titulo: "Ato II: A Floresta da Sombra Eterna",
    subtituloClice: "O Novo Companheiro e a Relíquia nos Céus",
    codigoTerreno: "area_gramada",
    periodoInicial: "dia",
    permiteRecrutamentoAposVitoria: true,
    cenaAbertura: {
      titulo: "Sob a Copa das Árvores Sagradas",
      subtitulo: "Área Gramada — Tarde de Sol",
      falas: [
        {
          falante: "Capitão Lata-Velha",
          papel: "Guardião do Varal",
          textoFelino:
            "Ninguém tocará na Relíquia Pendurada nos Céus! Sob esta sombra verdejante, minha armadura de aço é impenetrável!",
          textoHumano:
            "Um gato dentro de uma lixeira de lata está vigiando um pedaço de carne estendido no varal do quintal.",
        },
        {
          falante: "Narrador Épico",
          papel: "Crônicas do Quarteirão",
          textoFelino:
            "Com seu 3º aliado ao lado, o grupo sente o poder da amizade — e do Pulo em Bando!",
          textoHumano:
            "Agora são três gatos contra três no gramado disputando a melhor sombra da tarde.",
        },
      ],
    },
    cenaVitoria: {
      titulo: "A Relíquia do Varal Conquistada!",
      subtitulo: "A Área Gramada aclama os heróis",
      falas: [
        {
          falante: "Capitão Lata-Velha",
          papel: "Guardião do Varal",
          textoFelino:
            "Gah! Minha tampa... amassada! Mas cuidado — o Rival Sombrio espera por vocês nas Ruínas do Terreno Baldio! Recrutem o último herói!",
          textoHumano:
            "O gato saiu rolando dentro da lixeira até o muro enquanto um 4º gato se aproximou para fechar o bando.",
        },
      ],
    },
    criarInimigos: (rng) =>
      new Esquadrao("Guarda do Varal", [
        new FortalezaDeLata({
          id: 9201,
          nome: "Capitão Lata-Velha",
          raca: RACAS_GATO.maine_coon,
          posicaoInicial: "infantaria",
          geradorAleatorio: rng,
        }),
        new NinjaDoTelhado({
          id: 9202,
          nome: "Sussurro da Copa",
          raca: RACAS_GATO.siames,
          posicaoInicial: "infantaria",
          geradorAleatorio: rng,
        }),
        new SacerdoteDoSache({
          id: 9203,
          nome: "Irmã Mingau",
          raca: RACAS_GATO.persa,
          posicaoInicial: "retaguarda",
          geradorAleatorio: rng,
        }),
      ]),
  },
  {
    numero: 3,
    titulo: "Ato III: As Ruínas do Rival Sombrio",
    subtituloClice: "O Confronto Melodramático Sob a Lua",
    codigoTerreno: "terreno_baldio",
    periodoInicial: "noite",
    permiteRecrutamentoAposVitoria: false,
    cenaAbertura: {
      titulo: "Aquele Que Conheceu o Fundo da Tigela",
      subtitulo: "Terreno Baldio — Madrugada dos Telhados",
      falas: [
        {
          falante: "Sombra de Veludo",
          papel: "Rival Sombrio & Braço Direito",
          textoFelino:
            "Heh... Vieram mesmo com o quarteto completo? Vocês são ingênuos! Vocês jamais conheceram a dor de ver o fundo da tigela com ração só nas bordas!",
          textoHumano:
            "Um gato preto dramático subiu num tijolo no terreno baldio miando alto pro céu sem motivo aparente.",
        },
        {
          falante: "Sombra de Veludo",
          papel: "Rival Sombrio",
          textoFelino:
            "Mostrem-me se o seu laço de amizade aguenta a fúria das sombras noturnas!",
          textoHumano:
            "Quatro gatos do mato alto apareceram em volta dele prontos para correr atrás do seu grupo.",
        },
      ],
    },
    cenaVitoria: {
      titulo: "A Redenção do Rival!",
      subtitulo: "O Terreno Baldio se curva",
      falas: [
        {
          falante: "Sombra de Veludo",
          papel: "Rival Sombrio (agora respeitoso)",
          textoFelino:
            "Tsc... Talvez... exista mesmo luz neste bairro. Atravessem o Rio da Perdição — e acabem com a tirania de Don Bigode por mim!",
          textoHumano:
            "O gato dramático lambeu a pata fingindo que não ligou e pulou pro telhado da casa ao lado.",
        },
      ],
    },
    criarInimigos: (rng) =>
      new Esquadrao("Legião do Mato Alto", [
        new CavaleiroSombrioDoBeco({
          id: 9301,
          nome: "Sombra de Veludo",
          raca: RACAS_GATO.laranja,
          posicaoInicial: "infantaria",
          geradorAleatorio: rng,
        }),
        new NinjaDoTelhado({
          id: 9302,
          nome: "Kuro do Muro",
          raca: RACAS_GATO.siames,
          posicaoInicial: "infantaria",
          geradorAleatorio: rng,
        }),
        new MagoNegroDeCaldeirao({
          id: 9303,
          nome: "Bruxo da Poeira",
          raca: RACAS_GATO.sphynx,
          posicaoInicial: "retaguarda",
          geradorAleatorio: rng,
        }),
        new MagoNegroDeCaldeirao({
          id: 9304,
          nome: "Oráculo de Telha",
          raca: RACAS_GATO.persa,
          posicaoInicial: "retaguarda",
          geradorAleatorio: rng,
        }),
      ]),
  },
  {
    numero: 4,
    titulo: "Ato IV: A Travessia do Rio da Perdição",
    subtituloClice: "A Provação Mais Temida pelos Felinos (Água!)",
    codigoTerreno: "pequeno_corrego",
    periodoInicial: "noite",
    permiteRecrutamentoAposVitoria: false,
    cenaAbertura: {
      titulo: "O Abismo Molhado de Vinte Centímetros",
      subtitulo: "Pequeno Córrego — Madrugada dos Telhados",
      falas: [
        {
          falante: "General Paçoca",
          papel: "Comandante da Guarda Real",
          textoFelino:
            "Contemplem o horror absoluto: ÁGUA CORRENTE! Nenhum felino mantém a velocidade com as patas molhadas — e a Guarda Real não deixará ninguém passar!",
          textoHumano:
            "Os gatos estão todos na ponta das patas tentando não molhar o pelo num riachinho raso de um palmo.",
        },
      ],
    },
    cenaVitoria: {
      titulo: "Os Portões da Fortaleza à Vista!",
      subtitulo: "O Pequeno Córrego foi atravessado",
      falas: [
        {
          falante: "Narrador Épico",
          papel: "Crônicas do Quarteirão",
          textoFelino:
            "Com as patas secas na margem oposta, ergue-se a sombra colossal da Casa com Cachorro... Chegou a hora do confronto final contra Don Bigode!",
          textoHumano:
            "Todos chacoalharam as patinhas molhadas com cara de nojo e caminharam em fila até o portão da casa do fundo.",
        },
      ],
    },
    criarInimigos: (rng) =>
      new Esquadrao("Guarda Real do Córrego", [
        new CavaleiroSombrioDoBeco({
          id: 9401,
          nome: "General Paçoca",
          raca: RACAS_GATO.maine_coon,
          posicaoInicial: "infantaria",
          geradorAleatorio: rng,
        }),
        new FortalezaDeLata({
          id: 9402,
          nome: "Escudeiro Balde",
          raca: RACAS_GATO.vira_lata,
          posicaoInicial: "infantaria",
          geradorAleatorio: rng,
        }),
        new MagoNegroDeCaldeirao({
          id: 9403,
          nome: "Arcano da Garoa",
          raca: RACAS_GATO.sphynx,
          posicaoInicial: "retaguarda",
          geradorAleatorio: rng,
        }),
        new SacerdoteDoSache({
          id: 9404,
          nome: "Clérigo do Atum",
          raca: RACAS_GATO.persa,
          posicaoInicial: "retaguarda",
          geradorAleatorio: rng,
        }),
      ]),
  },
  {
    numero: 5,
    titulo: "Ato V: O Trono de Cérbero e o Rei Demônio",
    subtituloClice: "A Batalha Final Apocalíptica (2 Fases!)",
    codigoTerreno: "quintal_do_cachorro",
    periodoInicial: "dia",
    permiteRecrutamentoAposVitoria: false,
    cenaAbertura: {
      titulo: "Esta Nem É Minha Forma Final!",
      subtitulo: "Quintal da Casa com Cachorro — Tarde de Sol",
      falas: [
        {
          falante: "Don Bigode",
          papel: "Rei Demônio do Quarteirão",
          textoFelino:
            "BWAHAHAHA! Então a profecia era verdadeira! Até o lendário Cérbero da Cerca (Rex!) late sob o meu comando! Venham — mostrem-me o que vale o poder da amizade!",
          textoHumano:
            "Um Maine Coon bem peludo e pomposo está deitado em cima da casinha do cachorro, enquanto o Rex late animado lá no canto.",
        },
        {
          falante: "Narrador Épico",
          papel: "Crônicas do Quarteirão",
          textoFelino:
            "Atenção, heróis! Aos 50% de vida Don Bigode desperta sua FASE 2, e Rex late nas rodadas pares de Dia — usem a Lente Humana e todo o poder das Relíquias!",
          textoHumano:
            "Última bagunça do dia antes do pôr do sol — o quintal inteiro virou palco!",
        },
      ],
    },
    cenaVitoria: EPILOGO_DONO_CAMPANHA,
    criarInimigos: (rng) =>
      new Esquadrao("Império do Quarteirão", [
        new GatoChefe({
          id: 9500,
          nome: "Don Bigode",
          posicaoInicial: "infantaria",
          geradorAleatorio: rng,
        }),
        new FortalezaDeLata({
          id: 9501,
          nome: "Guarda Real Latão",
          raca: RACAS_GATO.vira_lata,
          posicaoInicial: "infantaria",
          geradorAleatorio: rng,
        }),
        new SacerdoteDoSache({
          id: 9502,
          nome: "Mordomo do Rei",
          raca: RACAS_GATO.persa,
          posicaoInicial: "retaguarda",
          geradorAleatorio: rng,
        }),
      ]),
  },
];

/**
 * Batalha concreta de um Ato específico da Campanha (subclasse de `ModoBatalha`).
 */
export class BatalhaCampanha extends ModoBatalha {
  private readonly _ato: DefinicaoAtoCampanha;

  constructor(ato: DefinicaoAtoCampanha, opcoes: OpcoesModoBatalha) {
    super(opcoes);
    this._ato = ato;
  }

  public get ato(): DefinicaoAtoCampanha {
    return this._ato;
  }

  public get nomeModo(): string {
    return `Campanha — ${this._ato.titulo}`;
  }

  public get descricaoModo(): string {
    return this._ato.subtituloClice;
  }
}

/**
 * Modo 2: **Campanha da Cidade — A Jornada do Herói Felino (5 Atos + Epílogo do Dono)**.
 * Orquestra a progressão narrativa JRPG:
 * - Começa com 2 gatos no Ato I e recruta o 3º e o 4º aliados após os Atos I e II
 *   (escolhendo do cadastro do jogador OU entre 2 errantes do bairro com Jobs diferentes).
 * - Draft de 1 entre 3 Relíquias (`PetiscoReliquia`) após cada vitória.
 * - **Soneca no Muro** (recupera 50% da vida perdida, revive caídos com 50% e recarrega cargas) entre atos.
 * - Culmina no confronto de 2 fases contra **Don Bigode** + **Epílogo do Dono chamando para comer**!
 */
export class ModoCampanhaCidade {
  public static readonly RECUPERACAO_SONECA_NO_MURO = 0.5;

  private readonly _esquadraoJogador: Esquadrao;
  private readonly _geradorAleatorio: GeradorAleatorio;
  private readonly _reliquiasAdquiridas: PetiscoReliquia[] = [];

  private _indiceAtoAtual: number = 0;
  private _estado: EstadoCampanha = "em_batalha";
  private _batalhaAtual: BatalhaCampanha;
  private _opcoesDraftAtual: PetiscoReliquia[] = [];
  private _candidatosRecrutamentoAtual: Gato[] = [];
  private _reliquiaEscolhidaNoAto: boolean = false;
  private _recrutamentoConcluidoNoAto: boolean = true;
  private _contadorIdRecruta: number = 8000;

  constructor(opcoes: OpcoesModoCampanha) {
    if (opcoes.gatosIniciais.length !== 2) {
      throw new BatalhaInvalidaError(
        "A Campanha com Recrutamento Progressivo começa com exatamente 2 gatos iniciais no Ato I!"
      );
    }

    this._geradorAleatorio = opcoes.geradorAleatorio ?? Math.random;
    this._esquadraoJogador = new Esquadrao(
      opcoes.nomeEsquadrao?.trim() || "Irmandade da Luz de Poste",
      opcoes.gatosIniciais
    );

    for (const gato of this._esquadraoJogador.membros) {
      gato.restaurarParaNovaBatalha();
    }

    this._batalhaAtual = this.criarBatalhaParaAto(0, true);
  }

  public get estado(): EstadoCampanha {
    return this._estado;
  }

  public get indiceAtoAtual(): number {
    return this._indiceAtoAtual;
  }

  public get atoAtual(): DefinicaoAtoCampanha {
    return ATOS_CAMPANHA[this._indiceAtoAtual]!;
  }

  public get totalAtos(): number {
    return ATOS_CAMPANHA.length;
  }

  public get esquadraoJogador(): Esquadrao {
    return this._esquadraoJogador;
  }

  public get batalhaAtual(): BatalhaCampanha {
    return this._batalhaAtual;
  }

  public get reliquiasAdquiridas(): readonly PetiscoReliquia[] {
    return [...this._reliquiasAdquiridas];
  }

  public get opcoesDraftAtual(): readonly PetiscoReliquia[] {
    return [...this._opcoesDraftAtual];
  }

  public get candidatosRecrutamentoAtual(): readonly Gato[] {
    return [...this._candidatosRecrutamentoAtual];
  }

  public get precisaEscolherReliquia(): boolean {
    return this._estado === "pos_ato_recompensa" && !this._reliquiaEscolhidaNoAto;
  }

  public get precisaRecrutarAliado(): boolean {
    return this._estado === "pos_ato_recompensa" && !this._recrutamentoConcluidoNoAto;
  }

  public get epilogo(): CenaNarrativa | null {
    return this._estado === "vitoria_campanha" ? EPILOGO_DONO_CAMPANHA : null;
  }

  /**
   * Sincroniza o estado da campanha assim que a batalha do ato atual terminar.
   * Retorna a cena narrativa de vitória (ou `null` em caso de derrota).
   */
  public concluirAtoAtual(): CenaNarrativa | null {
    if (this._estado !== "em_batalha") {
      throw new BatalhaInvalidaError("Não há ato em andamento para concluir.");
    }
    if (!this._batalhaAtual.encerrada) {
      throw new BatalhaInvalidaError("A batalha do ato atual ainda não foi encerrada.");
    }

    if (this._batalhaAtual.ladoVencedor !== "A") {
      this._estado = "derrota";
      return null;
    }

    const ato = this.atoAtual;
    if (this._indiceAtoAtual >= ATOS_CAMPANHA.length - 1) {
      this._estado = "vitoria_campanha";
      return EPILOGO_DONO_CAMPANHA;
    }

    this._estado = "pos_ato_recompensa";
    this._reliquiaEscolhidaNoAto = false;
    this._opcoesDraftAtual = sortearOpcoesDraft(
      this._reliquiasAdquiridas.map((r) => r.codigo),
      3,
      this._geradorAleatorio
    );

    const deveRecrutar =
      ato.permiteRecrutamentoAposVitoria &&
      this._esquadraoJogador.membros.length < Esquadrao.LIMITE_TOTAL;
    this._recrutamentoConcluidoNoAto = !deveRecrutar;
    this._candidatosRecrutamentoAtual = deveRecrutar ? this.gerarCandidatosErrantes() : [];

    return ato.cenaVitoria;
  }

  public escolherReliquia(codigo: CodigoPetiscoReliquia): PetiscoReliquia {
    if (!this.precisaEscolherReliquia) {
      throw new BatalhaInvalidaError("Não há Draft de Relíquia pendente neste momento.");
    }
    const permitida = this._opcoesDraftAtual.find((op) => op.codigo === codigo);
    if (!permitida) {
      throw new BatalhaInvalidaError(
        `A relíquia "${codigo}" não faz parte das 3 opções sorteadas neste ato.`
      );
    }

    const reliquia = obterPetiscoReliquiaPorCodigo(codigo);
    for (const gato of this._esquadraoJogador.membros) {
      reliquia.aplicarEmGato(gato);
    }
    this._reliquiasAdquiridas.push(reliquia);
    this._reliquiaEscolhidaNoAto = true;
    return reliquia;
  }

  /**
   * Recruta o 3º ou 4º aliado para a party da Campanha — aceita tanto um dos
   * recrutas errantes gerados (`candidatosRecrutamentoAtual`) quanto qualquer
   * gato cadastrado pelo próprio jogador! Aplica automaticamente as relíquias já obtidas.
   */
  public recrutarAliado(novoAliado: Gato): void {
    if (!this.precisaRecrutarAliado) {
      throw new BatalhaInvalidaError("Não há recrutamento pendente neste ato.");
    }

    novoAliado.restaurarParaNovaBatalha();
    for (const reliquia of this._reliquiasAdquiridas) {
      reliquia.aplicarEmGato(novoAliado);
    }

    this._esquadraoJogador.adicionarGato(novoAliado);
    this._recrutamentoConcluidoNoAto = true;
    this._candidatosRecrutamentoAtual = [];
  }

  /**
   * Aplica a **Soneca no Muro** (`50%` de recuperação / reviver caídos + recarregar cargas),
   * avança para o próximo ato e inicia a nova `BatalhaCampanha`.
   */
  public avancarParaProximoAto(): {
    readonly ato: DefinicaoAtoCampanha;
    readonly curaSonecaPorGato: ReadonlyMap<number, number>;
    readonly batalha: BatalhaCampanha;
  } {
    if (this._estado !== "pos_ato_recompensa") {
      throw new BatalhaInvalidaError("Finalize o ato atual antes de avançar na campanha.");
    }
    if (this.precisaEscolherReliquia) {
      throw new BatalhaInvalidaError("Escolha 1 Relíquia do Draft antes de avançar para o próximo ato.");
    }
    if (this.precisaRecrutarAliado) {
      throw new BatalhaInvalidaError("Recrute seu novo companheiro antes de avançar para o próximo ato.");
    }

    const curaSonecaPorGato = new Map<number, number>();
    for (const gato of this._esquadraoJogador.membros) {
      const recuperado = gato.descansarEntreAtos(ModoCampanhaCidade.RECUPERACAO_SONECA_NO_MURO);
      curaSonecaPorGato.set(gato.id, recuperado);
    }

    this._indiceAtoAtual += 1;
    this._estado = "em_batalha";
    this._opcoesDraftAtual = [];
    this._batalhaAtual = this.criarBatalhaParaAto(this._indiceAtoAtual, false);

    return {
      ato: this.atoAtual,
      curaSonecaPorGato,
      batalha: this._batalhaAtual,
    };
  }

  private criarBatalhaParaAto(indice: number, restaurarJogador: boolean): BatalhaCampanha {
    const ato = ATOS_CAMPANHA[indice]!;
    const terreno = criarTerrenoPorCodigo(ato.codigoTerreno, {
      periodoInicial: ato.periodoInicial,
      geradorAleatorio: this._geradorAleatorio,
    });
    const inimigos = ato.criarInimigos(this._geradorAleatorio);

    // No 1º ato restauramos tudo; nos atos 2-5 preservamos o HP da Soneca no Muro do jogador
    if (!restaurarJogador) {
      for (const inimigo of inimigos.membros) {
        inimigo.restaurarParaNovaBatalha();
      }
    }

    return new BatalhaCampanha(ato, {
      esquadraoA: this._esquadraoJogador,
      esquadraoB: inimigos,
      terreno,
      reliquiasA: this._reliquiasAdquiridas,
      restaurarGatosAoIniciar: restaurarJogador,
      rodadaInicioTensao: 8,
    });
  }

  private gerarCandidatosErrantes(): Gato[] {
    const classesPresentes = new Set(this._esquadraoJogador.membros.map((g) => g.classeNome));
    const fabricas: Array<{ readonly classeNome: string; readonly criar: (id: number) => Gato }> = [
      {
        classeNome: "Sacerdote do Sachê",
        criar: (id) =>
          new SacerdoteDoSache({
            id,
            nome: "Frei Mingau",
            raca: RACAS_GATO.persa,
            posicaoInicial: "retaguarda",
            geradorAleatorio: this._geradorAleatorio,
          }),
      },
      {
        classeNome: "Ninja do Telhado",
        criar: (id) =>
          new NinjaDoTelhado({
            id,
            nome: "Sombra da Telha",
            raca: RACAS_GATO.siames,
            posicaoInicial: "infantaria",
            geradorAleatorio: this._geradorAleatorio,
          }),
      },
      {
        classeNome: "Fortaleza de Lata",
        criar: (id) =>
          new FortalezaDeLata({
            id,
            nome: "Sir Baldinho",
            raca: RACAS_GATO.maine_coon,
            posicaoInicial: "infantaria",
            geradorAleatorio: this._geradorAleatorio,
          }),
      },
      {
        classeNome: "Mago Negro de Caldeirão",
        criar: (id) =>
          new MagoNegroDeCaldeirao({
            id,
            nome: "Merlin de Beco",
            raca: RACAS_GATO.sphynx,
            posicaoInicial: "retaguarda",
            geradorAleatorio: this._geradorAleatorio,
          }),
      },
      {
        classeNome: "Cavaleiro Sombrio do Beco",
        criar: (id) =>
          new CavaleiroSombrioDoBeco({
            id,
            nome: "Presa Rubra",
            raca: RACAS_GATO.laranja,
            posicaoInicial: "infantaria",
            geradorAleatorio: this._geradorAleatorio,
          }),
      },
      {
        classeNome: "Guerreiro da Luz de Poste",
        criar: (id) =>
          new GuerreiroDaLuzDePoste({
            id,
            nome: "Arthur do Poste",
            raca: RACAS_GATO.vira_lata,
            posicaoInicial: "infantaria",
            geradorAleatorio: this._geradorAleatorio,
          }),
      },
    ];

    const faltantes = fabricas.filter((f) => !classesPresentes.has(f.classeNome));
    const pool = faltantes.length >= 2 ? faltantes : fabricas;
    const candidatos: Gato[] = [];

    for (let i = 0; i < 2; i++) {
      const escolhida = pool[i];
      if (escolhida) {
        this._contadorIdRecruta += 1;
        candidatos.push(escolhida.criar(this._contadorIdRecruta));
      }
    }

    return candidatos;
  }
}
