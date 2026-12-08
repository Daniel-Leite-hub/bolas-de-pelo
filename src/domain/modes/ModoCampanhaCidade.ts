import { Esquadrao } from "../battle/Esquadrao";
import { EscudoPeloEffect, FuriaEffect } from "../effects";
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
  type SnapshotEstadoTreinoGato,
} from "../entities";
import { BatalhaInvalidaError } from "../exceptions";
import {
  obterPetiscoReliquiaPorCodigo,
  sortearOpcoesDraft,
  type CodigoPetiscoReliquia,
  type PetiscoReliquia,
} from "../items";
import { ExploracaoBairro, type ProgressoMapaBairro } from "../map";
import {
  FabricaMinigames,
  type BonusPreLuta,
  type EscopoAlvoBonusPreLuta,
  type ResultadoMinigame,
} from "../minigames";
import {
  CENA_FUGA_PRA_VARANDA,
  CENA_PROLOGO_TAVERNA,
  CENA_PROLOGO_VARANDA,
  CENA_RETORNO_TAVERNA,
  CENAS_ATOS_CAMPANHA,
  EPILOGO_ONCINHA_CAMPANHA,
  type CenaNarrativa,
  type FalaDialogo,
} from "../narrative";
import {
  FabricaMissoesSecundarias,
  GerenciadorMissoes,
  type CodigoMissaoSecundaria,
  type MissaoSecundaria,
  type ResultadoAceiteMissao,
  type ResultadoEntregaMissao,
} from "../quests";
import { criarTerrenoPorCodigo, type CodigoTerreno } from "../territories";
import type {
  EventoCombate,
  GeradorAleatorio,
  PeriodoDia,
  PosicaoFormacao,
} from "../types/CombateTypes";
import { ModoBatalha, type OpcoesModoBatalha } from "./ModoBatalha";

export type { CenaNarrativa, FalaDialogo };

export type NumeroAtoCampanha = 1 | 2 | 3 | 4 | 5;

export interface DefinicaoAtoCampanha {
  readonly numero: NumeroAtoCampanha;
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
  | "prologo_varanda"
  | "prologo_taverna"
  | "exploracao_bairro"
  | "em_batalha"
  | "em_batalha_missao"
  | "pos_ato_recompensa"
  | "vitoria_campanha";

export interface OpcoesModoCampanha {
  readonly nomeEsquadrao?: string;
  readonly gatosIniciais: readonly Gato[];
  readonly geradorAleatorio?: GeradorAleatorio;
  readonly pularPrologo?: boolean;
}

export interface ResultadoOfertaBonusPreLuta {
  readonly aplicado: boolean;
  readonly precisaDecisao: boolean;
  readonly ativo: BonusPreLuta;
  readonly pendente: BonusPreLuta | null;
}

export interface ResultadoConclusaoAto {
  readonly venceu: boolean;
  readonly fugiuParaVaranda: boolean;
  readonly ato: DefinicaoAtoCampanha;
  readonly cena: CenaNarrativa;
  readonly campanhaConcluida: boolean;
  readonly opcoesDraft: readonly PetiscoReliquia[];
}

export interface ResultadoRetornoMapaAto {
  readonly curaSonecaPorGato: ReadonlyMap<number, number>;
  readonly proximoAto: DefinicaoAtoCampanha;
  readonly missoesDesbloqueadas: readonly MissaoSecundaria[];
}

export interface ResultadoEntregaMissaoCampanha {
  readonly entrega: ResultadoEntregaMissao;
  readonly curaTotalAplicada: boolean;
  readonly bonusStatus: ResultadoOfertaBonusPreLuta | null;
}

export interface ResultadoMinigameCampanha {
  readonly resultado: ResultadoMinigame;
  readonly bonusStatus: ResultadoOfertaBonusPreLuta;
  readonly missoesProntas: readonly MissaoSecundaria[];
  readonly entregasAutomaticas: readonly ResultadoEntregaMissaoCampanha[];
}

export interface ResultadoCombateDesforraVaral {
  readonly venceuCombate: boolean;
  readonly conquistouVaral: boolean;
  readonly objetivoCumprido: boolean;
  readonly aliadosCaidos: number;
  readonly hpPreTreinoRestaurado: boolean;
  readonly cena: CenaNarrativa;
  readonly entregaAutomatica: ResultadoEntregaMissaoCampanha | null;
}

/**
 * Aviso amigável pré-Ato V no portão do Quintal do Cachorro (`04` §3.3).
 */
export const CENA_AVISO_PRE_CHEFE: CenaNarrativa = {
  titulo: "Portão do Trono de Cérbero",
  subtitulo: "Preparação Pré-Chefe — Ato V",
  falas: [
    {
      falante: "Narrador",
      papel: "Crônica do Quarteirão",
      textoFelino:
        "Além desta cerca aguarda o Rei Demônio Don Bigode (2 Fases!) sob os latidos de Chrono! Deseja avançar agora ou explorar os últimos causos e minigames do bairro?",
      textoHumano:
        "Último desafio antes do jantar! Você ainda pode conversar com Chrono na cerca, pescar no córrego ou trocar o time na janela da Dona Mimi antes de entrar.",
      opcoesResposta: [
        { id: "pre_chefe_avancar", rotulo: "Encarar Don Bigode!", efeito: "avancar" },
        { id: "pre_chefe_preparar", rotulo: "Explorar mais um pouco", efeito: "recusar_missao" },
      ],
    },
  ],
};

/**
 * Epílogo canônico pós-Módulos `04`, `06` e `11`: revelação de **Oncinha** + macarrão com sardinha.
 * Mantém o símbolo `EPILOGO_DONO_CAMPANHA` por retrocompatibilidade com o baseline.
 */
export const EPILOGO_DONO_CAMPANHA: CenaNarrativa = EPILOGO_ONCINHA_CAMPANHA;

/**
 * Os 5 Atos oficiais da Campanha (escalados para o quarteto completo montado no Prólogo DQ3,
 * 100% dentro das 13 combinações Raça × Classe blindadas).
 */
export const ATOS_CAMPANHA: readonly DefinicaoAtoCampanha[] = [
  {
    numero: 1,
    titulo: "Ato I: O Chamado do Poste Sagrado",
    subtituloClice: "O Início da Jornada — A Vila Natal Sob Ataque",
    codigoTerreno: "rua_das_casas",
    periodoInicial: "dia",
    permiteRecrutamentoAposVitoria: false,
    cenaAbertura: CENAS_ATOS_CAMPANHA[1].abertura,
    cenaVitoria: CENAS_ATOS_CAMPANHA[1].vitoria,
    criarInimigos: (rng) =>
      new Esquadrao("Patrulha da Calçada", [
        new GuerreiroDaLuzDePoste({
          id: 9101,
          nome: "Bolinha da Esquina",
          raca: RACAS_GATO.vira_lata,
          posicaoInicial: "infantaria",
          geradorAleatorio: rng,
        }),
        new GuerreiroDaLuzDePoste({
          id: 9102,
          nome: "Faísca do Muro",
          raca: RACAS_GATO.bombaim,
          posicaoInicial: "infantaria",
          geradorAleatorio: rng,
        }),
        new MagoNegroDeCaldeirao({
          id: 9103,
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
    subtituloClice: "O Guardião Orgulhoso e a Relíquia nos Céus",
    codigoTerreno: "area_gramada",
    periodoInicial: "dia",
    permiteRecrutamentoAposVitoria: false,
    cenaAbertura: CENAS_ATOS_CAMPANHA[2].abertura,
    cenaVitoria: CENAS_ATOS_CAMPANHA[2].vitoria,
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
        new NinjaDoTelhado({
          id: 9204,
          nome: "Cabo Pregador",
          raca: RACAS_GATO.vira_lata,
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
    cenaAbertura: CENAS_ATOS_CAMPANHA[3].abertura,
    cenaVitoria: CENAS_ATOS_CAMPANHA[3].vitoria,
    criarInimigos: (rng) =>
      new Esquadrao("Legião do Mato Alto", [
        new CavaleiroSombrioDoBeco({
          id: 9301,
          nome: "Sombra de Veludo",
          raca: RACAS_GATO.bombaim,
          posicaoInicial: "infantaria",
          geradorAleatorio: rng,
        }),
        new NinjaDoTelhado({
          id: 9302,
          nome: "Garras da Meia-Noite",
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
    cenaAbertura: CENAS_ATOS_CAMPANHA[4].abertura,
    cenaVitoria: CENAS_ATOS_CAMPANHA[4].vitoria,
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
    cenaAbertura: CENAS_ATOS_CAMPANHA[5].abertura,
    cenaVitoria: EPILOGO_ONCINHA_CAMPANHA,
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
 * Batalha concreta de um Ato principal da Campanha (`ModoBatalha`).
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
 * Batalha de treino tático opcional de uma Missão Secundária (ex.: `side_grama_desforra_varal`),
 * sem punição de *Fuga pra Varanda* em caso de derrota ou falha na condição tática.
 */
export class BatalhaMissaoSecundaria extends ModoBatalha {
  private readonly _missaoId: CodigoMissaoSecundaria;
  private readonly _tituloMissao: string;

  constructor(
    missaoId: CodigoMissaoSecundaria,
    tituloMissao: string,
    opcoes: OpcoesModoBatalha
  ) {
    super(opcoes);
    this._missaoId = missaoId;
    this._tituloMissao = tituloMissao;
  }

  public get missaoId(): CodigoMissaoSecundaria {
    return this._missaoId;
  }

  public get nomeModo(): string {
    return `Causo do Quarteirão — ${this._tituloMissao}`;
  }

  public get descricaoModo(): string {
    return "Duelo honroso de treino tático: derrota ou ausência da condição restaura o HP pré-treino sem Fuga pra Varanda.";
  }
}

/**
 * Modo 2: **Campanha da Cidade — A Jornada do Herói Felino (Prólogo DQ3 + 5 Atos + Epílogo Oncinha)**.
 * Orquestra:
 * - **Prólogo DQ3 puro:** começa com 1 Líder (`prologo_varanda` → Rei Ronrom I), monta o quarteto
 *   de 4 gatos na *Taverna do Leite Morno* (`prologo_taverna` → Dona Mimi) e entra em `exploracao_bairro`.
 * - **Exploração Livre (`ExploracaoBairro`):** integra mapa top-down `2560×1440`, barreiras progressivas,
 *   trocas na Taverna com aplicação segura de Relíquias (sem duplicar bônus no mesmo gato),
 *   6 Minigames e 5 Missões Secundárias (`GerenciadorMissoes`).
 * - **Slot Único `bonusPreLutaAtivo`:** compartilhado entre os 6 Minigames e *Guarda de Lata*
 *   (substituir ou manter — nunca empilha; buffs pré-Rodada 1 aplicados com `turnosEfetivos + 1`).
 * - **Derrota sem Game Over (*Fuga pra Varanda*):** recua para `R1`, restaura 100% HP e mantém progresso.
 * - **Ato V VIP + Epílogo Progressivo:** repassa `treguaChronoAtiva` ao `QuintalDoCachorro` e
 *   anexa as falas bônus (`0` / `1–4` / `5/5` *Festa do Portão*) ao `EPILOGO_ONCINHA_CAMPANHA`.
 */
export class ModoCampanhaCidade {
  public static readonly RECUPERACAO_SONECA_NO_MURO = 0.5;

  private readonly _esquadraoJogador: Esquadrao;
  private readonly _geradorAleatorio: GeradorAleatorio;
  private readonly _exploracao: ExploracaoBairro;
  private readonly _missoes: GerenciadorMissoes;
  private readonly _reliquiasAdquiridas: PetiscoReliquia[] = [];
  private readonly _codigosReliquiasEquipadas: Set<CodigoPetiscoReliquia> = new Set();

  private _estado: EstadoCampanha;
  private _indiceAtoAtual: number = 0;
  private _atosConcluidos: number = 0;
  private _audienciaReiConcluida: boolean;
  private _temTampinhaBrilhante: boolean;
  private _fugasParaVaranda: number = 0;
  private _batalhaAtual: BatalhaCampanha | null = null;
  private _batalhaMissaoAtual: BatalhaMissaoSecundaria | null = null;
  private _checkpointTreino: Map<number, SnapshotEstadoTreinoGato> | null = null;
  private _opcoesDraftAtual: PetiscoReliquia[] = [];
  private _reliquiaEscolhidaNoAto: boolean = false;
  private _bonusPreLutaAtivo: BonusPreLuta | null = null;
  private _bonusPreLutaPendente: BonusPreLuta | null = null;

  constructor(opcoes: OpcoesModoCampanha) {
    const qtd = opcoes.gatosIniciais.length;
    const iniciarComQuarteto = qtd === Esquadrao.LIMITE_TOTAL && opcoes.pularPrologo !== false;
    const iniciarPrologoDQ3 = qtd === 1;

    if (!iniciarPrologoDQ3 && !iniciarComQuarteto) {
      throw new BatalhaInvalidaError(
        "A Campanha começa com 1 gato Líder (Prólogo na Varanda) ou com um quarteto completo de 4 gatos!"
      );
    }

    this._geradorAleatorio = opcoes.geradorAleatorio ?? Math.random;
    this._esquadraoJogador = new Esquadrao(
      opcoes.nomeEsquadrao?.trim() || "Irmandade da Luz de Poste",
      opcoes.gatosIniciais
    );

    for (const gato of this._esquadraoJogador.membros) {
      gato.restaurarParaNovaBatalha();
      this.sincronizarReliquiasNoGato(gato);
    }

    this._exploracao = new ExploracaoBairro({
      tamanhoEsquadrao: this._esquadraoJogador.membros.length,
    });
    this._missoes = new GerenciadorMissoes(0);

    if (iniciarComQuarteto) {
      this._audienciaReiConcluida = true;
      this._temTampinhaBrilhante = true;
      this._estado = "exploracao_bairro";
    } else {
      this._audienciaReiConcluida = false;
      this._temTampinhaBrilhante = false;
      this._estado = "prologo_varanda";
    }
  }

  public get estado(): EstadoCampanha {
    return this._estado;
  }

  public get lider(): Gato {
    return this._esquadraoJogador.membros[0]!;
  }

  public get indiceAtoAtual(): number {
    return this._indiceAtoAtual;
  }

  public get atosConcluidos(): number {
    return this._atosConcluidos;
  }

  public get atoAtual(): DefinicaoAtoCampanha {
    return ATOS_CAMPANHA[this._indiceAtoAtual]!;
  }

  public get totalAtos(): number {
    return ATOS_CAMPANHA.length;
  }

  public get audienciaReiConcluida(): boolean {
    return this._audienciaReiConcluida;
  }

  public get temTampinhaBrilhante(): boolean {
    return this._temTampinhaBrilhante;
  }

  public get quartetoMontado(): boolean {
    return (
      this._audienciaReiConcluida &&
      this._esquadraoJogador.membros.length === Esquadrao.LIMITE_TOTAL
    );
  }

  public get fugasParaVaranda(): number {
    return this._fugasParaVaranda;
  }

  public get esquadraoJogador(): Esquadrao {
    return this._esquadraoJogador;
  }

  public get exploracao(): ExploracaoBairro {
    return this._exploracao;
  }

  public get missoes(): GerenciadorMissoes {
    return this._missoes;
  }

  public get batalhaAtual(): BatalhaCampanha | null {
    return this._batalhaAtual;
  }

  public get batalhaMissaoAtual(): BatalhaMissaoSecundaria | null {
    return this._batalhaMissaoAtual;
  }

  public get reliquiasAdquiridas(): readonly PetiscoReliquia[] {
    return [...this._reliquiasAdquiridas];
  }

  public get reliquiasEquipadas(): readonly PetiscoReliquia[] {
    return this._reliquiasAdquiridas.filter((rel) =>
      this._codigosReliquiasEquipadas.has(rel.codigo)
    );
  }

  public estaReliquiaEquipada(codigo: CodigoPetiscoReliquia): boolean {
    return this._codigosReliquiasEquipadas.has(codigo);
  }

  public equiparReliquia(codigo: CodigoPetiscoReliquia): void {
    this.exigirForaDeCombate("equipar artefatos");
    const possui = this._reliquiasAdquiridas.some((rel) => rel.codigo === codigo);
    if (!possui) {
      throw new BatalhaInvalidaError(
        `O artefato "${codigo}" ainda não foi conquistado nesta Campanha.`
      );
    }
    this._codigosReliquiasEquipadas.add(codigo);
    this.sincronizarReliquiasNoEsquadrao();
  }

  public desequiparReliquia(codigo: CodigoPetiscoReliquia): void {
    this.exigirForaDeCombate("desequipar artefatos");
    const possui = this._reliquiasAdquiridas.some((rel) => rel.codigo === codigo);
    if (!possui) {
      throw new BatalhaInvalidaError(
        `O artefato "${codigo}" ainda não foi conquistado nesta Campanha.`
      );
    }
    this._codigosReliquiasEquipadas.delete(codigo);
    this.sincronizarReliquiasNoEsquadrao();
  }

  public alternarReliquiaEquipada(codigo: CodigoPetiscoReliquia): boolean {
    if (this._codigosReliquiasEquipadas.has(codigo)) {
      this.desequiparReliquia(codigo);
      return false;
    }
    this.equiparReliquia(codigo);
    return true;
  }

  public definirPosicaoMembro(
    gatoId: number,
    destino: PosicaoFormacao,
    idAliadoParaTroca?: number
  ): void {
    this.exigirForaDeCombate("ajustar a formação");
    this._esquadraoJogador.definirPosicaoMembro(gatoId, destino, idAliadoParaTroca);
  }

  public trocarMembrosFormacao(
    idA: number,
    idB: number,
    trocarLinhas: boolean = true
  ): void {
    this.exigirForaDeCombate("reorganizar a formação");
    this._esquadraoJogador.trocarOrdemMembros(idA, idB, trocarLinhas);
  }

  public definirLiderEsquadrao(gatoId: number): void {
    this.exigirForaDeCombate("trocar o líder do esquadrão");
    this._esquadraoJogador.definirLider(gatoId);
  }

  public inverterFormacaoEsquadrao(): void {
    this.exigirForaDeCombate("inverter a formação");
    this._esquadraoJogador.inverterFormacaoLivre();
  }

  public aplicarAutoFormacaoIdeal(): void {
    this.exigirForaDeCombate("ajustar a formação automática");
    this._esquadraoJogador.aplicarAutoFormacaoIdeal();
  }

  public get opcoesDraftAtual(): readonly PetiscoReliquia[] {
    return [...this._opcoesDraftAtual];
  }

  public get precisaEscolherReliquia(): boolean {
    return this._estado === "pos_ato_recompensa" && !this._reliquiaEscolhidaNoAto;
  }

  public get bonusPreLutaAtivo(): BonusPreLuta | null {
    return this._bonusPreLutaAtivo ? { ...this._bonusPreLutaAtivo } : null;
  }

  public get bonusPreLutaPendente(): BonusPreLuta | null {
    return this._bonusPreLutaPendente ? { ...this._bonusPreLutaPendente } : null;
  }

  public get cenaPrologoVaranda(): CenaNarrativa {
    return CENA_PROLOGO_VARANDA;
  }

  public get cenaPrologoTaverna(): CenaNarrativa {
    return CENA_PROLOGO_TAVERNA;
  }

  public get cenaRetornoTaverna(): CenaNarrativa {
    return CENA_RETORNO_TAVERNA;
  }

  public get epilogo(): CenaNarrativa | null {
    if (this._estado !== "vitoria_campanha") {
      return null;
    }
    return this.montarEpilogoCompleto();
  }

  public obterProgressoMapa(): ProgressoMapaBairro {
    return {
      quartetoMontado: this.quartetoMontado,
      atosConcluidos: this._atosConcluidos,
      campanhaConcluida: this._estado === "vitoria_campanha",
    };
  }

  public obterAvisoPreChefe(): CenaNarrativa | null {
    return this._estado === "exploracao_bairro" && this._atosConcluidos === 4
      ? CENA_AVISO_PRE_CHEFE
      : null;
  }

  /**
   * Conclui a audiência DQ3 com **Rei Ronrom I** (`R1`), recebe a tampinha brilhante simbólica
   * e libera a ida à **Taverna do Leite Morno** (`R2` · `npc_dona_mimi`).
   */
  public concluirAudienciaRei(): CenaNarrativa {
    if (this._estado !== "prologo_varanda") {
      throw new BatalhaInvalidaError("A audiência inicial com Rei Ronrom I já foi concluída.");
    }
    this._audienciaReiConcluida = true;
    this._temTampinhaBrilhante = true;
    this._estado = "prologo_taverna";
    return CENA_PROLOGO_TAVERNA;
  }

  /**
   * Recruta 1 aliado na **Taverna do Leite Morno** (`npc_dona_mimi`) durante o Prólogo DQ3.
   * Ao completar 4 gatos, abre automaticamente `exploracao_bairro` (desbloqueando `BAR_01` e o Ato I).
   */
  public recrutarNaTaverna(novoAliado: Gato): EstadoCampanha {
    if (this._estado !== "prologo_taverna") {
      throw new BatalhaInvalidaError(
        "O recrutamento do quarteto inicial só ocorre na Taverna do Leite Morno durante o Prólogo."
      );
    }

    novoAliado.restaurarParaNovaBatalha();
    this.sincronizarReliquiasNoGato(novoAliado);
    this._esquadraoJogador.adicionarGato(novoAliado);
    this._exploracao.definirTamanhoEsquadrao(this._esquadraoJogador.membros.length);

    if (this._esquadraoJogador.membros.length === Esquadrao.LIMITE_TOTAL) {
      this._estado = "exploracao_bairro";
    }
    return this._estado;
  }

  /**
   * Atalho conveniente para recrutar todos os companheiros faltantes (normalmente 3) de uma só vez.
   */
  public montarQuartetoNaTaverna(aliados: readonly Gato[]): EstadoCampanha {
    const faltantes = Esquadrao.LIMITE_TOTAL - this._esquadraoJogador.membros.length;
    if (aliados.length !== faltantes) {
      throw new BatalhaInvalidaError(
        `Selecione exatamente ${faltantes} companheiro(s) para fechar o quarteto na Taverna.`
      );
    }
    for (const aliado of aliados) {
      this.recrutarNaTaverna(aliado);
    }
    return this._estado;
  }

  /**
   * Troca um integrante do esquadrão na **Taverna do Leite Morno** (`npc_dona_mimi`),
   * acessível a qualquer momento em `exploracao_bairro` (ou `prologo_taverna`),
   * aplicando automaticamente as Relíquias já conquistadas sem duplicar bônus.
   */
  public trocarMembroNaTaverna(idSaindo: number, gatoEntrando: Gato): Gato {
    if (this._estado !== "exploracao_bairro" && this._estado !== "prologo_taverna") {
      throw new BatalhaInvalidaError(
        "Só é possível reorganizar o esquadrão na Taverna durante a exploração ou o Prólogo."
      );
    }

    gatoEntrando.restaurarParaNovaBatalha();
    this.sincronizarReliquiasNoGato(gatoEntrando);
    return this._esquadraoJogador.substituirGato(idSaindo, gatoEntrando);
  }

  /**
   * Inicia o próximo Ato principal pendente (`_atosConcluidos + 1`) a partir de `exploracao_bairro`.
   */
  public iniciarProximoAto(): BatalhaCampanha {
    const proximoNumero = (this._atosConcluidos + 1) as NumeroAtoCampanha;
    if (proximoNumero > ATOS_CAMPANHA.length) {
      throw new BatalhaInvalidaError("Todos os 5 Atos da Campanha já foram concluídos!");
    }
    return this.iniciarAto(proximoNumero);
  }

  /**
   * Inicia um Ato principal específico validando a ordem sequencial e a montagem do quarteto.
   */
  public iniciarAto(numeroAto: NumeroAtoCampanha): BatalhaCampanha {
    if (this._estado !== "exploracao_bairro") {
      throw new BatalhaInvalidaError(
        `Não é possível iniciar o Ato ${numeroAto} no estado atual (${this._estado}).`
      );
    }
    if (!this.quartetoMontado) {
      throw new BatalhaInvalidaError(
        "Complete o quarteto de 4 gatos na Taverna do Leite Morno antes de enfrentar o Ato I!"
      );
    }
    const esperado = this._atosConcluidos + 1;
    if (numeroAto !== esperado) {
      throw new BatalhaInvalidaError(
        numeroAto < esperado
          ? `O Ato ${numeroAto} já foi vencido! O próximo alvo é o Ato ${esperado}.`
          : `O Ato ${numeroAto} ainda está bloqueado! Vença o Ato ${esperado} primeiro.`
      );
    }

    this._indiceAtoAtual = numeroAto - 1;
    this._bonusPreLutaPendente = null;
    this._estado = "em_batalha";
    this._batalhaAtual = this.criarBatalhaParaAto(this._indiceAtoAtual);
    return this._batalhaAtual;
  }

  /**
   * Finaliza a batalha do Ato atual:
   * - **Derrota:** dispara **Fuga pra Varanda** (`R1`), restaura 100% HP e devolve ao `exploracao_bairro`
   *   mantendo Relíquias, missões e atos concluídos (zero Game Over punitivo).
   * - **Vitória (Atos I–IV):** entra em `pos_ato_recompensa` com Draft `1 de 3` Relíquias.
   * - **Vitória (Ato V):** encerra a Campanha com **Epílogo Oncinha + falas bônus progressivas**.
   */
  public concluirAtoAtual(): ResultadoConclusaoAto {
    if (this._estado !== "em_batalha" || !this._batalhaAtual) {
      throw new BatalhaInvalidaError("Não há ato em andamento para concluir.");
    }
    if (!this._batalhaAtual.encerrada) {
      throw new BatalhaInvalidaError("A batalha do ato atual ainda não foi encerrada.");
    }

    const ato = this.atoAtual;
    const venceu = this._batalhaAtual.ladoVencedor === "A";
    this._batalhaAtual = null;

    if (!venceu) {
      this._fugasParaVaranda += 1;
      for (const gato of this._esquadraoJogador.membros) {
        gato.restaurarParaNovaBatalha();
      }
      this._exploracao.executarFugaParaVaranda();
      this._estado = "exploracao_bairro";
      return {
        venceu: false,
        fugiuParaVaranda: true,
        ato,
        cena: CENA_FUGA_PRA_VARANDA,
        campanhaConcluida: false,
        opcoesDraft: [],
      };
    }

    this._atosConcluidos = Math.max(this._atosConcluidos, ato.numero);

    if (this._indiceAtoAtual >= ATOS_CAMPANHA.length - 1) {
      this._estado = "vitoria_campanha";
      return {
        venceu: true,
        fugiuParaVaranda: false,
        ato,
        cena: this.montarEpilogoCompleto(),
        campanhaConcluida: true,
        opcoesDraft: [],
      };
    }

    this._estado = "pos_ato_recompensa";
    this._reliquiaEscolhidaNoAto = false;
    this._opcoesDraftAtual = sortearOpcoesDraft(
      this._reliquiasAdquiridas.map((r) => r.codigo),
      3,
      this._geradorAleatorio
    );

    return {
      venceu: true,
      fugiuParaVaranda: false,
      ato,
      cena: ato.cenaVitoria,
      campanhaConcluida: false,
      opcoesDraft: this.opcoesDraftAtual,
    };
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
    this._reliquiasAdquiridas.push(reliquia);
    this._codigosReliquiasEquipadas.add(codigo);
    this.sincronizarReliquiasNoEsquadrao();
    this._reliquiaEscolhidaNoAto = true;
    return reliquia;
  }

  /**
   * Aplica a **Soneca no Muro (`50%`)**, desbloqueia as Missões Secundárias do território recém-liberado
   * e devolve o jogador ao **Mapa-Múndi (`exploracao_bairro`)**.
   */
  public retornarAoMapaAposAto(): ResultadoRetornoMapaAto {
    if (this._estado !== "pos_ato_recompensa") {
      throw new BatalhaInvalidaError("Finalize o ato atual antes de voltar ao Mapa-Múndi.");
    }
    if (this.precisaEscolherReliquia) {
      throw new BatalhaInvalidaError("Escolha 1 Relíquia do Draft antes de sair da tela de recompensa.");
    }

    const curaSonecaPorGato = new Map<number, number>();
    for (const gato of this._esquadraoJogador.membros) {
      const recuperado = gato.descansarEntreAtos(ModoCampanhaCidade.RECUPERACAO_SONECA_NO_MURO);
      curaSonecaPorGato.set(gato.id, recuperado);
    }

    this._indiceAtoAtual += 1;
    this._opcoesDraftAtual = [];
    this._estado = "exploracao_bairro";
    const missoesDesbloqueadas = this._missoes.atualizarDesbloqueios(this._atosConcluidos);

    return {
      curaSonecaPorGato,
      proximoAto: this.atoAtual,
      missoesDesbloqueadas,
    };
  }

  /**
   * Atalho direto (`retornarAoMapaAposAto` + `iniciarProximoAto`) para quem preferir
   * avançar de um Ato ao seguinte sem explorar o bairro no intervalo (`04` §3.3).
   */
  public avancarParaProximoAto(): {
    readonly ato: DefinicaoAtoCampanha;
    readonly curaSonecaPorGato: ReadonlyMap<number, number>;
    readonly missoesDesbloqueadas: readonly MissaoSecundaria[];
    readonly batalha: BatalhaCampanha;
  } {
    const retorno = this.retornarAoMapaAposAto();
    const batalha = this.iniciarProximoAto();
    return {
      ato: this.atoAtual,
      curaSonecaPorGato: retorno.curaSonecaPorGato,
      missoesDesbloqueadas: retorno.missoesDesbloqueadas,
      batalha,
    };
  }

  // === Slot Único `bonusPreLutaAtivo` (Módulos `03` e `05` — nunca empilha!) ===

  public oferecerBonusPreLuta(
    novoBonus: BonusPreLuta,
    substituirSeOcupado?: boolean
  ): ResultadoOfertaBonusPreLuta {
    const copia = { ...novoBonus };

    if (!this._bonusPreLutaAtivo || substituirSeOcupado === true) {
      this._bonusPreLutaAtivo = copia;
      this._bonusPreLutaPendente = null;
      return {
        aplicado: true,
        precisaDecisao: false,
        ativo: { ...this._bonusPreLutaAtivo },
        pendente: null,
      };
    }

    if (substituirSeOcupado === false) {
      this._bonusPreLutaPendente = null;
      return {
        aplicado: false,
        precisaDecisao: false,
        ativo: { ...this._bonusPreLutaAtivo },
        pendente: null,
      };
    }

    this._bonusPreLutaPendente = copia;
    return {
      aplicado: false,
      precisaDecisao: true,
      ativo: { ...this._bonusPreLutaAtivo },
      pendente: { ...this._bonusPreLutaPendente },
    };
  }

  public resolverBonusPreLutaPendente(decisao: "substituir" | "manter"): BonusPreLuta | null {
    if (!this._bonusPreLutaPendente) {
      throw new BatalhaInvalidaError("Não há bônus de pré-luta pendente para decidir.");
    }
    if (decisao === "substituir") {
      this._bonusPreLutaAtivo = this._bonusPreLutaPendente;
    }
    this._bonusPreLutaPendente = null;
    return this.bonusPreLutaAtivo;
  }

  // === Minigames & 5 Missões Secundárias (*Causos do Quarteirão*) ===

  public aceitarMissaoSecundaria(id: CodigoMissaoSecundaria): ResultadoAceiteMissao {
    this.exigirExploracaoBairro("aceitar missões secundárias");
    return this._missoes.aceitarMissao(id);
  }

  public entregarMissaoSecundaria(
    id: CodigoMissaoSecundaria,
    substituirBonusSeOcupado?: boolean,
    ignorarOfertaBonus: boolean = false
  ): ResultadoEntregaMissaoCampanha {
    this.exigirExploracaoBairro("entregar missões secundárias");
    const entrega = this._missoes.entregarMissao(id);

    let curaTotalAplicada = false;
    if (entrega.recompensa.curaTotalEsquadrao) {
      for (const gato of this._esquadraoJogador.membros) {
        gato.restaurarParaNovaBatalha();
      }
      curaTotalAplicada = true;
    }

    const bonusStatus =
      !ignorarOfertaBonus && entrega.bonusPreLuta
        ? this.oferecerBonusPreLuta(entrega.bonusPreLuta, substituirBonusSeOcupado)
        : null;

    return {
      entrega,
      curaTotalAplicada,
      bonusStatus,
    };
  }

  /**
   * Registra um minigame jogado **dentro desta Campanha**, oferecendo o `BonusPreLuta`
   * no slot único, salvando o rank para reconhecimento retroativo na mesma jornada e
   * entregando imediatamente (ritmo Sakurai) qualquer missão ativa satisfeita (`Rank A+`).
   */
  public registrarResultadoMinigameNaCampanha(
    resultado: ResultadoMinigame,
    opcoes: {
      readonly substituirBonusSeOcupado?: boolean;
      readonly entregarMissaoAutomaticamente?: boolean;
    } = {}
  ): ResultadoMinigameCampanha {
    this.exigirExploracaoBairro("registrar resultado de minigame da Campanha");

    const def = FabricaMinigames.obterDefinicao(resultado.minigameId);
    if (this._atosConcluidos < def.atoMinimoCampanha) {
      throw new BatalhaInvalidaError(
        `O minigame "${def.nomeHumano}" só desbloqueia na Campanha após vencer o Ato ${def.atoMinimoCampanha}.`
      );
    }

    const bonusStatus = this.oferecerBonusPreLuta(
      resultado.bonusPreLuta,
      opcoes.substituirBonusSeOcupado
    );

    const missoesProntas = this._missoes.registrarEvento({
      tipo: "minigame_concluido",
      minigameId: resultado.minigameId,
      rank: resultado.rank,
      naCampanhaAtual: true,
    });

    const entregasAutomaticas: ResultadoEntregaMissaoCampanha[] = [];
    if (opcoes.entregarMissaoAutomaticamente ?? true) {
      for (const missao of missoesProntas) {
        if (missao.estado === "pronta_para_entrega") {
          const mesmoBonusDoMinigame = missao.recompensa.bonusPreLutaId === resultado.minigameId;
          entregasAutomaticas.push(
            this.entregarMissaoSecundaria(
              missao.id,
              opcoes.substituirBonusSeOcupado,
              mesmoBonusDoMinigame
            )
          );
        }
      }
    }

    return {
      resultado,
      bonusStatus,
      missoesProntas,
      entregasAutomaticas,
    };
  }

  /**
   * Inicia o combate tático opcional da Missão #2 (`side_grama_desforra_varal`, IDs `9601–9603`).
   * Salva checkpoint pré-treino para restauração sem punição e **não** consome `bonusPreLutaAtivo`.
   */
  public iniciarCombateMissaoDesforraVaral(): BatalhaMissaoSecundaria {
    this.exigirExploracaoBairro("iniciar a Desforra Sagrada do Varal");
    const missao = this._missoes.obterMissao("side_grama_desforra_varal");
    if (missao.estado !== "ativa") {
      throw new BatalhaInvalidaError(
        `Aceite a missão "${missao.tituloHumano}" antes de iniciar o treino no gramado (estado: ${missao.estado}).`
      );
    }

    const checkpoint = new Map<number, SnapshotEstadoTreinoGato>();
    for (const gato of this._esquadraoJogador.membros) {
      checkpoint.set(gato.id, gato.criarSnapshotTreino());
    }
    this._checkpointTreino = checkpoint;

    const terreno = criarTerrenoPorCodigo("area_gramada", {
      periodoInicial: "dia",
      geradorAleatorio: this._geradorAleatorio,
    });
    const inimigos = FabricaMissoesSecundarias.criarEsquadraoDesforraVaral(this._geradorAleatorio);
    for (const inimigo of inimigos.membros) {
      inimigo.restaurarParaNovaBatalha();
    }

    const batalha = new BatalhaMissaoSecundaria(missao.id, missao.tituloFelino, {
      esquadraoA: this._esquadraoJogador,
      esquadraoB: inimigos,
      terreno,
      reliquiasA: this.reliquiasEquipadas,
      restaurarGatosAoIniciar: false,
      rodadaInicioTensao: 8,
    });

    this._batalhaMissaoAtual = batalha;
    this._estado = "em_batalha_missao";
    return batalha;
  }

  /**
   * Conclui o treino `side_grama_desforra_varal`:
   * - Se venceu **E** conquistou `carne_no_varal`: cumpre a missão (entrega imediata = Cura Total + *Guarda de Lata*).
   * - Caso contrário (derrota **OU** vitória sem `carne_no_varal`): **restaura o HP pré-treino** e
   *   mantém a missão `"ativa"` — **NUNCA** dispara *Fuga pra Varanda*!
   */
  public concluirCombateMissaoDesforraVaral(
    opcoes: {
      readonly substituirBonusSeOcupado?: boolean;
      readonly entregarAutomaticamente?: boolean;
    } = {}
  ): ResultadoCombateDesforraVaral {
    if (this._estado !== "em_batalha_missao" || !this._batalhaMissaoAtual) {
      throw new BatalhaInvalidaError("Não há combate de missão secundária em andamento.");
    }
    if (!this._batalhaMissaoAtual.encerrada) {
      throw new BatalhaInvalidaError("O treino tático do Varal ainda não foi encerrado.");
    }

    const batalha = this._batalhaMissaoAtual;
    const missao = this._missoes.obterMissao("side_grama_desforra_varal");
    const venceuCombate = batalha.ladoVencedor === "A";
    const elementosJogador = batalha.obterElementosUsados("A");
    const conquistouVaral = elementosJogador.includes("carne_no_varal");
    const aliadosCaidos = this._esquadraoJogador.membros.filter((g) => !g.estaVivo()).length;

    const checkpoint = this._checkpointTreino;
    this._batalhaMissaoAtual = null;
    this._checkpointTreino = null;
    this._estado = "exploracao_bairro";

    const prontas = this._missoes.registrarEvento({
      tipo: "combate_opcional_concluido",
      missaoId: "side_grama_desforra_varal",
      venceu: venceuCombate,
      elementosUsadosPeloJogador: elementosJogador,
      aliadosCaidos,
    });
    const objetivoCumprido = prontas.some((m) => m.id === "side_grama_desforra_varal");

    if (!objetivoCumprido) {
      if (checkpoint) {
        for (const gato of this._esquadraoJogador.membros) {
          const snap = checkpoint.get(gato.id);
          if (snap) {
            gato.restaurarSnapshotTreino(snap);
          }
        }
      }
      return {
        venceuCombate,
        conquistouVaral,
        objetivoCumprido: false,
        aliadosCaidos,
        hpPreTreinoRestaurado: true,
        cena: missao.cenas.retry ?? missao.cenas.abertura,
        entregaAutomatica: null,
      };
    }

    let entregaAutomatica: ResultadoEntregaMissaoCampanha | null = null;
    if (opcoes.entregarAutomaticamente ?? true) {
      entregaAutomatica = this.entregarMissaoSecundaria(
        "side_grama_desforra_varal",
        opcoes.substituirBonusSeOcupado
      );
    }

    return {
      venceuCombate,
      conquistouVaral,
      objetivoCumprido: true,
      aliadosCaidos,
      hpPreTreinoRestaurado: false,
      cena: entregaAutomatica?.entrega.cenaDesfecho ?? missao.cenas.desfecho,
      entregaAutomatica,
    };
  }

  /**
   * Conclui a sequência narrativa das 3 batidas *Like a Dragon* com `npc_chrono`
   * (`side_quintal_tregua_cerbero`), ativando `treguaChronoAtiva` para a Rodada 2 do Ato V.
   */
  public concluirInteracaoTreguaChrono(
    opcoes: { readonly entregarAutomaticamente?: boolean } = {}
  ): ResultadoEntregaMissaoCampanha | null {
    this.exigirExploracaoBairro("concluir a Trégua do Cérbero");
    const missao = this._missoes.obterMissao("side_quintal_tregua_cerbero");
    if (missao.estado !== "ativa") {
      throw new BatalhaInvalidaError(
        `Aceite a missão "${missao.tituloHumano}" antes de selar o pacto com Chrono (estado: ${missao.estado}).`
      );
    }

    this._missoes.registrarEvento({
      tipo: "interacao_narrativa_concluida",
      missaoId: "side_quintal_tregua_cerbero",
      etapaFinalAlcancada: true,
    });

    if (opcoes.entregarAutomaticamente ?? true) {
      return this.entregarMissaoSecundaria("side_quintal_tregua_cerbero");
    }
    return null;
  }

  // === Internos Encapsulados ===

  private exigirExploracaoBairro(acao: string): void {
    if (this._estado !== "exploracao_bairro") {
      throw new BatalhaInvalidaError(
        `Só é possível ${acao} durante a exploração do bairro (estado atual: ${this._estado}).`
      );
    }
  }

  private exigirForaDeCombate(acao: string): void {
    if (this._estado === "em_batalha" || this._estado === "em_batalha_missao") {
      throw new BatalhaInvalidaError(
        `Não é possível ${acao} durante um combate em andamento.`
      );
    }
  }

  private sincronizarReliquiasNoGato(gato: Gato): void {
    const bonusAtivos = this.reliquiasEquipadas.map((reliquia) => reliquia.bonusAtributos);
    gato.definirBonusReliquias(bonusAtivos);
  }

  private sincronizarReliquiasNoEsquadrao(): void {
    for (const gato of this._esquadraoJogador.membros) {
      this.sincronizarReliquiasNoGato(gato);
    }
  }

  private criarBatalhaParaAto(indice: number): BatalhaCampanha {
    const ato = ATOS_CAMPANHA[indice]!;
    const terreno = criarTerrenoPorCodigo(ato.codigoTerreno, {
      periodoInicial: ato.periodoInicial,
      geradorAleatorio: this._geradorAleatorio,
    });
    const inimigos = ato.criarInimigos(this._geradorAleatorio);

    for (const inimigo of inimigos.membros) {
      inimigo.restaurarParaNovaBatalha();
    }

    // Consome o slot único de Bônus de Pré-Luta ANTES de iniciarNovaRodada()
    // para que `turnosEfetivos + 1` proteja inclusive o gato mais rápido na Rodada 1!
    const eventosBonus = this.consumirEAplicarBonusPreLuta();

    return new BatalhaCampanha(ato, {
      esquadraoA: this._esquadraoJogador,
      esquadraoB: inimigos,
      terreno,
      reliquiasA: this.reliquiasEquipadas,
      restaurarGatosAoIniciar: false,
      rodadaInicioTensao: 8,
      ...(ato.numero === 5 ? { treguaChronoAtiva: this._missoes.treguaChronoAtiva } : {}),
      ...(eventosBonus.length > 0 ? { eventosIniciais: eventosBonus } : {}),
    });
  }

  private consumirEAplicarBonusPreLuta(): EventoCombate[] {
    const bonus = this._bonusPreLutaAtivo;
    if (!bonus) {
      return [];
    }
    this._bonusPreLutaAtivo = null;

    const eventos: EventoCombate[] = [];

    if (bonus.curaPercentualEsquadrao !== undefined && bonus.curaPercentualEsquadrao > 0) {
      const pct = bonus.curaPercentualEsquadrao;
      for (const gato of this._esquadraoJogador.membros) {
        let curaReal = 0;
        if (pct >= 1 || !gato.estaVivo()) {
          curaReal = gato.descansarEntreAtos(Math.min(1, pct));
        } else {
          curaReal = gato.recuperarVida(Math.max(1, Math.round(gato.vidaMaxima * pct)));
        }
        eventos.push({
          tipo: "RELIQUIA",
          atorId: gato.id,
          atorNome: gato.nome,
          alvoId: gato.id,
          alvoNome: gato.nome,
          cura: curaReal,
          mensagem: `${bonus.nome}: ${gato.nome} entrou revigorado (+${curaReal} HP)!`,
          mensagemHumana: bonus.descricaoHumana,
        });
      }
    }

    if (bonus.pontosGarraExtras && bonus.pontosGarraExtras.quantidade > 0) {
      const alvos = this.selecionarAlvosBonus(bonus.pontosGarraExtras.escopo);
      for (const gato of alvos) {
        const ganho = gato.ganharPontosHabilidade(bonus.pontosGarraExtras.quantidade);
        eventos.push({
          tipo: "RELIQUIA",
          atorId: gato.id,
          atorNome: gato.nome,
          alvoId: gato.id,
          alvoNome: gato.nome,
          pontosDelta: ganho,
          mensagem: `${bonus.nome}: ${gato.nome} começou com +${ganho} Ponto(s) de Garra!`,
          mensagemHumana: bonus.descricaoHumana,
        });
      }
    }

    if (bonus.furiaTurnos && bonus.furiaTurnos.turnosEfetivos > 0) {
      const alvos = this.selecionarAlvosBonus(bonus.furiaTurnos.escopo);
      // +1 turno compensa o consumirTurno() disparado no início da Rodada 1!
      const duracaoInterna = bonus.furiaTurnos.turnosEfetivos + 1;
      for (const gato of alvos) {
        const efeito = new FuriaEffect(duracaoInterna, 0.3);
        gato.aplicarEfeito(efeito);
        eventos.push({
          tipo: "RELIQUIA",
          atorId: gato.id,
          atorNome: gato.nome,
          alvoId: gato.id,
          alvoNome: gato.nome,
          statusAplicado: efeito.nome,
          mensagem: `${bonus.nome}: ${gato.nome} começou ${efeito.nome} (${bonus.furiaTurnos.turnosEfetivos} turno(s) efetivo(s))!`,
          mensagemHumana: bonus.descricaoHumana,
        });
      }
    }

    if (bonus.escudoPeloTurnos && bonus.escudoPeloTurnos.turnosEfetivos > 0) {
      const alvos = this.selecionarAlvosBonus(bonus.escudoPeloTurnos.escopo);
      // +1 turno compensa o consumirTurno() disparado no início da Rodada 1!
      const duracaoInterna = bonus.escudoPeloTurnos.turnosEfetivos + 1;
      for (const gato of alvos) {
        const efeito = new EscudoPeloEffect(duracaoInterna, 0.35);
        gato.aplicarEfeito(efeito);
        eventos.push({
          tipo: "RELIQUIA",
          atorId: gato.id,
          atorNome: gato.nome,
          alvoId: gato.id,
          alvoNome: gato.nome,
          statusAplicado: efeito.nome,
          mensagem: `${bonus.nome}: ${gato.nome} começou com ${efeito.nome} (${bonus.escudoPeloTurnos.turnosEfetivos} turno(s) efetivo(s))!`,
          mensagemHumana: bonus.descricaoHumana,
        });
      }
    }

    return eventos;
  }

  private selecionarAlvosBonus(escopo: EscopoAlvoBonusPreLuta): Gato[] {
    const vivos = this._esquadraoJogador.listarVivos();
    if (vivos.length === 0) {
      return [];
    }

    switch (escopo) {
      case "lider": {
        const lider = this._esquadraoJogador.membros[0];
        return lider && lider.estaVivo() ? [lider] : [vivos[0]!];
      }
      case "infantaria": {
        const frente = this._esquadraoJogador.listarLinha("infantaria", true);
        return frente.length > 0 ? frente : vivos.slice(0, 2);
      }
      case "dois_aliados":
        return vivos.slice(0, 2);
      case "esquadrao":
        return vivos;
    }
  }

  private montarEpilogoCompleto(): CenaNarrativa {
    const bonus = this._missoes.obterFalasBonusEpilogo();
    if (bonus.length === 0) {
      return EPILOGO_ONCINHA_CAMPANHA;
    }
    return {
      titulo: EPILOGO_ONCINHA_CAMPANHA.titulo,
      subtitulo:
        bonus.length >= 2
          ? `${EPILOGO_ONCINHA_CAMPANHA.subtitulo} · Festa do Portão (5/5 Causos!)`
          : EPILOGO_ONCINHA_CAMPANHA.subtitulo,
      falas: [...EPILOGO_ONCINHA_CAMPANHA.falas, ...bonus],
    };
  }
}
