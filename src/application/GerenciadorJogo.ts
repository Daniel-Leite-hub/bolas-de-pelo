import { Esquadrao } from "../domain/battle/Esquadrao";
import {
  FortalezaDeLata,
  Gato,
  GatoChefe,
  MagoNegroDeCaldeirao,
  RACAS_GATO,
  SacerdoteDoSache,
} from "../domain/entities";
import {
  BatalhaInvalidaError,
  JogadorDuplicadoError,
  JogadorNaoEncontradoError,
} from "../domain/exceptions";
import {
  obterPetiscoReliquiaPorCodigo,
  type CodigoPetiscoReliquia,
} from "../domain/items";
import {
  CODIGOS_MINIGAMES,
  FabricaMinigames,
  LISTA_MINIGAMES,
  META_TITULO_MINIGAMES,
  type CodigoMinigame,
  type RecordeMinigame,
  type ResultadoMinigame,
} from "../domain/minigames";
import {
  CATALOGO_DESAFIOS,
  ModoBatalha,
  ModoCampanhaCidade,
  ModoDesafiosTaticos,
  ModoDuelo,
  ModoMultiplayer,
  type CodigoDesafioTatico,
  type OpcoesModoDuelo,
  type OpcoesVizinhanca,
  type RankDesafio,
  type ResultadoDesafioTatico,
  type ResultadoMinigameCampanha,
  type SubformatoMultiplayer,
} from "../domain/modes";
import {
  CODIGOS_MISSOES_SECUNDARIAS,
  FabricaMissoesSecundarias,
  META_TITULO_MISSOES,
  TITULOS_MISSOES_SECUNDARIAS,
  type CodigoMissaoSecundaria,
} from "../domain/quests";
import type { CodigoTerreno } from "../domain/territories";
import type {
  CodigoEstrategiaIA,
  ControladorGato,
  GeradorAleatorio,
  LentePercepcao,
  PeriodoDia,
  PosicaoFormacao,
} from "../domain/types/CombateTypes";
import {
  criarGato,
  ELENCO_DEMO_PADRAO,
  serializarGato,
  type DadosCadastroGato,
} from "./FabricaGatos";
import {
  clampVolumeAudio,
  ESTATISTICAS_JOGO_PADRAO,
  PersistenciaService,
  VOLUME_MUSICA_PADRAO,
  VOLUME_SFX_PADRAO,
  type EstadoSalvoJogo,
  type EstatisticasJogo,
} from "./PersistenciaService";

export interface OpcoesGerenciadorJogo {
  readonly persistencia?: PersistenciaService;
  readonly restaurarAutomaticamente?: boolean;
  readonly geradorAleatorio?: GeradorAleatorio;
}

export interface OpcoesDueloPorId {
  readonly codigoTerreno?: CodigoTerreno;
  readonly periodoInicial?: PeriodoDia;
  readonly tipoControle?: OpcoesModoDuelo["tipoControle"];
  readonly estrategiaDesafianteIA?: CodigoEstrategiaIA;
  readonly estrategiaOponenteIA?: CodigoEstrategiaIA;
}

export interface OpcoesCampanhaPorId {
  readonly pularPrologo?: boolean;
}

export interface OpcoesDesafioPorId {
  readonly posicoesPorGato?: ReadonlyMap<number, PosicaoFormacao>;
  readonly reliquiasCodigos?: readonly CodigoPetiscoReliquia[];
}

export type PresetTimeBMultiplayer = "gangue_beco" | "corte_don_bigode";

export interface OpcoesMultiplayerPorId {
  readonly nomeTimeA?: string;
  readonly nomeTimeB?: string;
  readonly presetTimeB?: PresetTimeBMultiplayer;
  readonly codigoTerreno?: CodigoTerreno;
  readonly periodoInicial?: PeriodoDia;
  readonly controladoresCustomizados?: ReadonlyMap<number, ControladorGato>;
  readonly estrategiaTimeA?: CodigoEstrategiaIA;
  readonly estrategiaTimeB?: CodigoEstrategiaIA;
  readonly posicoesTimeA?: ReadonlyMap<number, PosicaoFormacao>;
  readonly posicoesTimeB?: ReadonlyMap<number, PosicaoFormacao>;
  readonly reliquiasTimeA?: readonly CodigoPetiscoReliquia[];
  readonly reliquiasTimeB?: readonly CodigoPetiscoReliquia[];
  readonly vizinhanca?: OpcoesVizinhanca;
}

export interface DadosAtualizacaoGato {
  readonly nome?: string;
  readonly apelidoGangue?: string;
  readonly posicaoInicial?: PosicaoFormacao;
}

export interface ResultadoRegistroMinigame {
  readonly novoRecorde: boolean;
  readonly recordeAtual: RecordeMinigame;
  readonly retornoCampanha: ResultadoMinigameCampanha | null;
}

export interface ResultadoLutaRapidaDuelo {
  readonly idDesafiante: number;
  readonly idOponente: number;
  readonly codigoTerreno: CodigoTerreno;
  readonly periodoInicial: PeriodoDia;
  readonly duelo: ModoDuelo;
}

export type CategoriaTituloOficial = "campanha" | "desafio" | "minigame" | "causo";

export interface DefinicaoTituloOficial {
  readonly titulo: string;
  readonly categoria: CategoriaTituloOficial;
  readonly supremo: boolean;
  readonly regra: string;
}

export interface StatusTituloOficial extends DefinicaoTituloOficial {
  readonly desbloqueado: boolean;
}

export const TITULO_CAMPANHA_CONCLUIDA = "Salvador do Quarteirão";
export const TITULO_DESAFIOS_CONCLUIDOS = "Estrategista do Beco";
export const META_TITULO_DESAFIOS = "Grão-Mestre dos Telhados";

/**
 * Catálogo fechado dos **16 Títulos Oficiais da `v1.0.0`** (`1:1` com `manifest.json["icones"]["titulosMapa"]`).
 */
export const CATALOGO_TITULOS_OFICIAIS: readonly DefinicaoTituloOficial[] = [
  {
    titulo: TITULO_CAMPANHA_CONCLUIDA,
    categoria: "campanha",
    supremo: false,
    regra: "Concluir a Campanha da Cidade (derrotar Don Bigode no Ato V).",
  },
  {
    titulo: TITULO_DESAFIOS_CONCLUIDOS,
    categoria: "desafio",
    supremo: false,
    regra: "Concluir todas as 5 Provas do Beco em qualquer Rank (B+).",
  },
  {
    titulo: META_TITULO_DESAFIOS,
    categoria: "desafio",
    supremo: true,
    regra: "Atingir Rank S em todas as 5 Provas do Beco.",
  },
  ...LISTA_MINIGAMES.map((def): DefinicaoTituloOficial => ({
    titulo: def.tituloRankS,
    categoria: "minigame",
    supremo: false,
    regra: `Atingir Rank S em ${def.nomeHumano}.`,
  })),
  {
    titulo: META_TITULO_MINIGAMES,
    categoria: "minigame",
    supremo: true,
    regra: "Atingir Rank S em todos os 6 Minigames do Bairro.",
  },
  ...CODIGOS_MISSOES_SECUNDARIAS.map((codigo): DefinicaoTituloOficial => ({
    titulo: TITULOS_MISSOES_SECUNDARIAS[codigo],
    categoria: "causo",
    supremo: false,
    regra: `Concluir o causo "${FabricaMissoesSecundarias.NOMES_CAUSOS[codigo]}" na Campanha.`,
  })),
  {
    titulo: META_TITULO_MISSOES,
    categoria: "causo",
    supremo: true,
    regra: "Concluir todos os 5 Causos do Quarteirão.",
  },
];

const TODOS_TERRENOS_DUELO: readonly CodigoTerreno[] = [
  "rua_das_casas",
  "area_gramada",
  "terreno_baldio",
  "pequeno_corrego",
  "quintal_do_cachorro",
];

const PESO_RANK_DESAFIO: Readonly<Record<RankDesafio, number>> = {
  B: 1,
  A: 2,
  S: 3,
};

/**
 * Fachada da camada de Aplicação que evolui a classe `Jogo` do baseline (`02`, `03`, `04`, `05`, `13`).
 * Centraliza:
 * - Cadastro, consulta, edição (`atualizarGato`), exclusão e ranking de gatos.
 * - Clonagem defensiva (`criarGato(serializarGato(gato))`) ao iniciar qualquer modo de batalha,
 *   garantindo **isolamento total da Campanha pausada**, Revanches com 100% HP e zero inflação de
 *   `vitorias` em simulações IA vs IA (`simulacao_ia` / `simulacao_equipe`).
 * - Presets de Time B (`gangue_beco` e `corte_don_bigode`) no Multiplayer (`4v4`).
 * - Registro explícito de resultados (`Duelo`, `Multiplayer`, `Desafios`, `Minigames`, `Causos`, `Campanha`).
 * - Derivação determinística dos **16/16 Títulos Oficiais** (`obterTitulosDesbloqueados()`).
 * - Persistência automática retrocompatível (`PersistenciaService`, `versao: 1`).
 */
export class GerenciadorJogo {
  private readonly _gatos: Map<number, Gato> = new Map();
  private readonly _persistencia: PersistenciaService;
  private readonly _geradorAleatorio: GeradorAleatorio;
  private readonly _melhoresRanksDesafios: Map<CodigoDesafioTatico, RankDesafio> = new Map();
  private readonly _recordesMinigames: Map<CodigoMinigame, RecordeMinigame> = new Map();
  private readonly _missoesSecundariasConcluidas: Set<CodigoMissaoSecundaria> = new Set();
  private readonly _batalhasRegistradas: WeakSet<ModoBatalha> = new WeakSet();
  private readonly _campanhasRegistradas: WeakSet<ModoCampanhaCidade> = new WeakSet();

  private _campanhasConcluidas: number = 0;
  private _lentePreferida: LentePercepcao = "felina";
  private _audioMudo: boolean = false;
  private _volumeMusica: number = VOLUME_MUSICA_PADRAO;
  private _volumeSfx: number = VOLUME_SFX_PADRAO;
  private _duelosVencidos: number = 0;
  private _partidasMultiplayerJogadas: number = 0;
  private _vitoriasCoop: number = 0;

  constructor(opcoes: OpcoesGerenciadorJogo = {}) {
    this._persistencia = opcoes.persistencia ?? new PersistenciaService();
    this._geradorAleatorio = opcoes.geradorAleatorio ?? Math.random;

    if (opcoes.restaurarAutomaticamente ?? true) {
      this.restaurarEstado();
    }
  }

  public get campanhasConcluidas(): number {
    return this._campanhasConcluidas;
  }

  public get lentePreferida(): LentePercepcao {
    return this._lentePreferida;
  }

  public set lentePreferida(lente: LentePercepcao) {
    this._lentePreferida = lente;
    this.salvarEstado();
  }

  public get audioMudo(): boolean {
    return this._audioMudo;
  }

  public set audioMudo(mudo: boolean) {
    this._audioMudo = mudo;
    this.salvarEstado();
  }

  public get volumeMusica(): number {
    return this._volumeMusica;
  }

  public set volumeMusica(valor: number) {
    this._volumeMusica = clampVolumeAudio(valor, this._volumeMusica);
    this.salvarEstado();
  }

  public get volumeSfx(): number {
    return this._volumeSfx;
  }

  public set volumeSfx(valor: number) {
    this._volumeSfx = clampVolumeAudio(valor, this._volumeSfx);
    this.salvarEstado();
  }

  public get estatisticas(): EstatisticasJogo {
    return {
      duelosVencidos: this._duelosVencidos,
      partidasMultiplayerJogadas: this._partidasMultiplayerJogadas,
      vitoriasCoop: this._vitoriasCoop,
    };
  }

  public cadastrarGato(dados: DadosCadastroGato): Gato {
    if (this._gatos.has(dados.id)) {
      throw new JogadorDuplicadoError(dados.id);
    }

    const gato = criarGato(dados, this._geradorAleatorio);
    this._gatos.set(gato.id, gato);
    this.salvarEstado();
    return gato;
  }

  /**
   * Edição rápida validada de um gato cadastrado (`MeusGatosView` — Módulo `13`),
   * preservando `id`, `raca`, `codigoJob` e contagem canônica de `vitorias`.
   */
  public atualizarGato(id: number, dados: DadosAtualizacaoGato): Gato {
    const gato = this.consultarGato(id);

    if (dados.nome !== undefined) {
      const nomeLimpo = dados.nome.trim();
      if (nomeLimpo.length === 0) {
        throw new BatalhaInvalidaError("O nome do gato não pode estar vazio.");
      }
      gato.nome = nomeLimpo;
    }

    if (dados.apelidoGangue !== undefined) {
      const apelidoLimpo = dados.apelidoGangue.trim();
      if (apelidoLimpo.length === 0) {
        throw new BatalhaInvalidaError("O apelido da gangue não pode estar vazio.");
      }
      gato.apelidoGangue = apelidoLimpo;
    }

    if (dados.posicaoInicial !== undefined) {
      if (dados.posicaoInicial !== "infantaria" && dados.posicaoInicial !== "retaguarda") {
        throw new BatalhaInvalidaError(
          `Posição de formação inválida: "${String(dados.posicaoInicial)}".`
        );
      }
      gato.posicao = dados.posicaoInicial;
    }

    this.salvarEstado();
    return gato;
  }

  public incluirGato(gato: Gato): void {
    if (this._gatos.has(gato.id)) {
      throw new JogadorDuplicadoError(gato.id);
    }

    this._gatos.set(gato.id, gato);
    this.salvarEstado();
  }

  public consultarGato(id: number): Gato {
    const encontrado = this._gatos.get(id);
    if (!encontrado) {
      throw new JogadorNaoEncontradoError(id);
    }
    return encontrado;
  }

  /**
   * Cria um clone isolado de um gato cadastrado (via `serializarGato` → `criarGato`),
   * útil para recrutamento/troca na *Taverna do Leite Morno* sem vazar mutações para o elenco base.
   */
  public clonarGatoDoElenco(id: number): Gato {
    return this.clonarGato(this.consultarGato(id));
  }

  public buscarGatoOpcional(id: number): Gato | null {
    return this._gatos.get(id) ?? null;
  }

  public excluirGato(id: number): void {
    if (!this._gatos.has(id)) {
      throw new JogadorNaoEncontradoError(id);
    }
    this._gatos.delete(id);
    this.salvarEstado();
  }

  public listarGatos(): Gato[] {
    return Array.from(this._gatos.values()).sort((a, b) => a.id - b.id);
  }

  public listarGatosVivos(): Gato[] {
    return this.listarGatos().filter((gato) => gato.estaVivo());
  }

  public contarGatosVivos(): number {
    return this.listarGatosVivos().length;
  }

  public consultarMaisForte(): Gato | null {
    const vivos = this.listarGatosVivos();
    if (vivos.length === 0) {
      return null;
    }
    return [...vivos].sort((a, b) => b.forca - a.forca || b.inteligencia - a.inteligencia)[0] ?? null;
  }

  public obterRanking(): Gato[] {
    return this.listarGatos().sort(
      (a, b) =>
        b.vitorias - a.vitorias ||
        b.forca + b.inteligencia - (a.forca + a.inteligencia) ||
        a.id - b.id
    );
  }

  public proximoIdDisponivel(): number {
    let maior = 100;
    for (const id of this._gatos.keys()) {
      if (id > maior) {
        maior = id;
      }
    }
    return maior + 1;
  }

  /**
   * Carrega o Elenco Demo completo (6 Raças × 6 Jobs) sem duplicar IDs já cadastrados.
   */
  public carregarElencoDemo(): Gato[] {
    const adicionados: Gato[] = [];
    for (const ficha of ELENCO_DEMO_PADRAO) {
      if (!this._gatos.has(ficha.id)) {
        const gato = criarGato(ficha, this._geradorAleatorio);
        this._gatos.set(gato.id, gato);
        adicionados.push(gato);
      }
    }
    if (adicionados.length > 0) {
      this.salvarEstado();
    }
    return adicionados;
  }

  // === Inicialização Isolada dos 4 Modos de Batalha (sempre com clones!) ===

  public iniciarDuelo(
    idDesafiante: number,
    idOponente: number,
    opcoes: OpcoesDueloPorId = {}
  ): ModoDuelo {
    const desafiante = this.clonarGato(this.consultarGato(idDesafiante));
    const oponente = this.clonarGato(this.consultarGato(idOponente));

    return new ModoDuelo({
      desafiante,
      oponente,
      geradorAleatorio: this._geradorAleatorio,
      ...(opcoes.codigoTerreno ? { codigoTerreno: opcoes.codigoTerreno } : {}),
      ...(opcoes.periodoInicial ? { periodoInicial: opcoes.periodoInicial } : {}),
      ...(opcoes.tipoControle ? { tipoControle: opcoes.tipoControle } : {}),
      ...(opcoes.estrategiaDesafianteIA
        ? { estrategiaDesafianteIA: opcoes.estrategiaDesafianteIA }
        : {}),
      ...(opcoes.estrategiaOponenteIA
        ? { estrategiaOponenteIA: opcoes.estrategiaOponenteIA }
        : {}),
    });
  }

  /**
   * Atalho 1-clique **Luta Rápida Aleatória** (`02` §3.1): carrega o Elenco Demo se houver `< 2`
   * gatos cadastrados, sorteia 2 distintos, 1 terreno e `Dia`/`Noite`.
   */
  public sortearLutaRapidaDuelo(
    tipoControle: OpcoesModoDuelo["tipoControle"] = "vs_ia"
  ): ResultadoLutaRapidaDuelo {
    if (this._gatos.size < 2) {
      this.carregarElencoDemo();
    }

    const todos = this.listarGatos();
    const idxA = this.sortearIndice(todos.length);
    const desafiante = todos[idxA]!;
    const restantes = todos.filter((g) => g.id !== desafiante.id);
    const oponente = restantes[this.sortearIndice(restantes.length)]!;
    const codigoTerreno = TODOS_TERRENOS_DUELO[this.sortearIndice(TODOS_TERRENOS_DUELO.length)]!;
    const periodoInicial: PeriodoDia = this._geradorAleatorio() < 0.5 ? "dia" : "noite";

    const duelo = this.iniciarDuelo(desafiante.id, oponente.id, {
      codigoTerreno,
      periodoInicial,
      tipoControle,
    });

    return {
      idDesafiante: desafiante.id,
      idOponente: oponente.id,
      codigoTerreno,
      periodoInicial,
      duelo,
    };
  }

  public iniciarCampanha(
    idsGatosIniciais: readonly number[],
    nomeEsquadrao?: string,
    opcoes: OpcoesCampanhaPorId = {}
  ): ModoCampanhaCidade {
    const gatos = idsGatosIniciais.map((id) => this.clonarGato(this.consultarGato(id)));
    return new ModoCampanhaCidade({
      gatosIniciais: gatos,
      geradorAleatorio: this._geradorAleatorio,
      ...(nomeEsquadrao ? { nomeEsquadrao } : {}),
      ...(opcoes.pularPrologo !== undefined ? { pularPrologo: opcoes.pularPrologo } : {}),
    });
  }

  public iniciarDesafioTatico(
    codigoDesafio: CodigoDesafioTatico,
    idsGatosJogador?: readonly number[],
    nomeEsquadrao?: string,
    opcoes: OpcoesDesafioPorId = {}
  ): ModoDesafiosTaticos {
    const gatosJogador =
      idsGatosJogador && idsGatosJogador.length > 0
        ? idsGatosJogador.map((id) => this.clonarGato(this.consultarGato(id)))
        : undefined;
    const reliquiasJogador =
      opcoes.reliquiasCodigos && opcoes.reliquiasCodigos.length > 0
        ? Array.from(new Set(opcoes.reliquiasCodigos)).map((cod) =>
            obterPetiscoReliquiaPorCodigo(cod)
          )
        : undefined;

    return new ModoDesafiosTaticos({
      codigoDesafio,
      geradorAleatorio: this._geradorAleatorio,
      ...(gatosJogador ? { gatosJogador } : {}),
      ...(nomeEsquadrao ? { nomeEsquadrao } : {}),
      ...(opcoes.posicoesPorGato ? { posicoesPorGato: opcoes.posicoesPorGato } : {}),
      ...(reliquiasJogador ? { reliquiasJogador } : {}),
    });
  }

  public iniciarMultiplayer(
    subformato: SubformatoMultiplayer,
    idsTimeA: readonly number[],
    idsTimeB: readonly number[],
    opcoes: OpcoesMultiplayerPorId = {}
  ): ModoMultiplayer {
    if (idsTimeA.length === 0) {
      throw new BatalhaInvalidaError("Selecione ao menos um gato para o Time A.");
    }
    if (idsTimeB.length === 0 && !opcoes.presetTimeB) {
      throw new BatalhaInvalidaError("Selecione gatos para ambos os lados da partida.");
    }

    const gatosA = idsTimeA.map((id) => {
      const clone = this.clonarGato(this.consultarGato(id));
      const pos = opcoes.posicoesTimeA?.get(id);
      if (pos) clone.posicao = pos;
      return clone;
    });
    const presetInfo = opcoes.presetTimeB
      ? this.criarPresetTimeB(opcoes.presetTimeB)
      : null;
    const gatosB = presetInfo
      ? presetInfo.membros
      : idsTimeB.map((id) => {
          const clone = this.clonarGato(this.consultarGato(id));
          const pos = opcoes.posicoesTimeB?.get(id);
          if (pos) clone.posicao = pos;
          return clone;
        });
    const reliquiasA =
      opcoes.reliquiasTimeA && opcoes.reliquiasTimeA.length > 0
        ? Array.from(new Set(opcoes.reliquiasTimeA)).map((cod) =>
            obterPetiscoReliquiaPorCodigo(cod)
          )
        : undefined;
    const reliquiasB =
      opcoes.reliquiasTimeB && opcoes.reliquiasTimeB.length > 0
        ? Array.from(new Set(opcoes.reliquiasTimeB)).map((cod) =>
            obterPetiscoReliquiaPorCodigo(cod)
          )
        : undefined;

    return new ModoMultiplayer({
      subformato,
      esquadraoA: new Esquadrao(opcoes.nomeTimeA ?? "Esquadrão A", gatosA),
      esquadraoB: new Esquadrao(opcoes.nomeTimeB ?? presetInfo?.nome ?? "Esquadrão B", gatosB),
      geradorAleatorio: this._geradorAleatorio,
      ...(opcoes.codigoTerreno ? { codigoTerreno: opcoes.codigoTerreno } : {}),
      ...(opcoes.periodoInicial ? { periodoInicial: opcoes.periodoInicial } : {}),
      ...(opcoes.controladoresCustomizados
        ? { controladoresCustomizados: opcoes.controladoresCustomizados }
        : {}),
      ...(opcoes.estrategiaTimeA ? { estrategiaTimeA: opcoes.estrategiaTimeA } : {}),
      ...(opcoes.estrategiaTimeB ? { estrategiaTimeB: opcoes.estrategiaTimeB } : {}),
      ...(reliquiasA ? { reliquiasA } : {}),
      ...(reliquiasB ? { reliquiasB } : {}),
      ...(opcoes.vizinhanca ? { vizinhanca: opcoes.vizinhanca } : {}),
    });
  }

  // === Registro Explícito de Resultados (Ranking, Estatísticas & Recordes) ===

  /**
   * Credita vitória canônica e `estatisticas.duelosVencidos` para Duelos concluídos (`02` §3.1):
   * - `vs_ia`: apenas quando o jogador humano (`ladoVencedor === "A"`) vence.
   * - `local_2p`: credita ao gato vencedor (`"A"` ou `"B"`).
   * - `simulacao_ia`: **nunca** contabiliza vitórias nem estatísticas.
   */
  public registrarResultadoDuelo(duelo: ModoDuelo): boolean {
    if (!duelo.encerrada || !duelo.ladoVencedor || this._batalhasRegistradas.has(duelo)) {
      return false;
    }
    this._batalhasRegistradas.add(duelo);

    if (duelo.tipoControle === "simulacao_ia") {
      return false;
    }
    if (duelo.tipoControle === "vs_ia" && duelo.ladoVencedor !== "A") {
      return false;
    }

    const vencedores = duelo.esquadraoVencedor?.membros ?? [];
    for (const cloneVencedor of vencedores) {
      this._gatos.get(cloneVencedor.id)?.registrarVitoria();
    }
    this._duelosVencidos += 1;
    this.salvarEstado();
    return true;
  }

  /**
   * Credita vitórias canônicas e `estatisticas` em partidas Multiplayer (`02` §3.3 / §3.4):
   * - `simulacao_equipe`: **nunca** contabiliza vitórias nem `estatisticas`.
   * - `coop_equipe`: soma `partidasMultiplayerJogadas`; se Time A vencer, soma `vitoriasCoop` + vitórias do Time A.
   * - `pvp_solo` / `pvp_equipe`: soma `partidasMultiplayerJogadas` + vitórias dos gatos do lado vencedor.
   */
  public registrarResultadoMultiplayer(partida: ModoMultiplayer): boolean {
    if (!partida.encerrada || !partida.ladoVencedor || this._batalhasRegistradas.has(partida)) {
      return false;
    }
    this._batalhasRegistradas.add(partida);

    if (partida.subformato === "simulacao_equipe") {
      return false;
    }

    this._partidasMultiplayerJogadas += 1;

    if (partida.subformato === "coop_equipe") {
      if (partida.ladoVencedor === "A") {
        this._vitoriasCoop += 1;
        for (const membro of partida.esquadraoA.membros) {
          this._gatos.get(membro.id)?.registrarVitoria();
        }
      }
    } else {
      const vencedores = partida.esquadraoVencedor?.membros ?? [];
      for (const membro of vencedores) {
        this._gatos.get(membro.id)?.registrarVitoria();
      }
    }

    this.salvarEstado();
    return true;
  }

  public registrarResultadoDesafio(resultado: ResultadoDesafioTatico): void {
    if (!resultado.concluido || !resultado.rank) {
      return;
    }

    const anterior = this._melhoresRanksDesafios.get(resultado.codigoDesafio);
    if (!anterior || PESO_RANK_DESAFIO[resultado.rank] > PESO_RANK_DESAFIO[anterior]) {
      this._melhoresRanksDesafios.set(resultado.codigoDesafio, resultado.rank);
    }
    this.salvarEstado();
  }

  public obterMelhorRankDesafio(codigo: CodigoDesafioTatico): RankDesafio | null {
    return this._melhoresRanksDesafios.get(codigo) ?? null;
  }

  /**
   * Salva o recorde persistente do Minigame (`recordesMinigames`).
   * **Somente** quando `campanhaAtiva` é fornecida (jogado no `exploracao_bairro`) o resultado
   * alimenta `bonusPreLutaAtivo` e o progresso/entrega das Missões Secundárias da Campanha!
   */
  public registrarResultadoMinigame(
    resultado: ResultadoMinigame,
    campanhaAtiva?: ModoCampanhaCidade,
    opcoesCampanha?: {
      readonly substituirBonusSeOcupado?: boolean;
      readonly entregarMissaoAutomaticamente?: boolean;
    }
  ): ResultadoRegistroMinigame {
    const anterior = this._recordesMinigames.get(resultado.minigameId);
    const melhorRank =
      anterior && FabricaMinigames.compararRank(anterior.melhorRank, resultado.rank) > 0
        ? anterior.melhorRank
        : resultado.rank;
    const melhorPontuacao = Math.max(
      anterior?.melhorPontuacao ?? 0,
      Math.max(0, Math.floor(resultado.pontuacao))
    );
    const novoRecorde =
      !anterior ||
      resultado.pontuacao > anterior.melhorPontuacao ||
      FabricaMinigames.compararRank(resultado.rank, anterior.melhorRank) > 0;

    const recordeAtual: RecordeMinigame = {
      melhorPontuacao,
      melhorRank,
      vezesJogadas: (anterior?.vezesJogadas ?? 0) + 1,
    };
    this._recordesMinigames.set(resultado.minigameId, recordeAtual);

    let retornoCampanha: ResultadoMinigameCampanha | null = null;
    if (campanhaAtiva) {
      retornoCampanha = campanhaAtiva.registrarResultadoMinigameNaCampanha(
        resultado,
        opcoesCampanha
      );
      this.absorverMissoesCampanha(campanhaAtiva);
    }

    this.salvarEstado();
    return {
      novoRecorde,
      recordeAtual,
      retornoCampanha,
    };
  }

  public obterRecordeMinigame(id: CodigoMinigame): RecordeMinigame | null {
    const rec = this._recordesMinigames.get(id);
    return rec ? { ...rec } : null;
  }

  public listarRecordesMinigames(): Partial<Record<CodigoMinigame, RecordeMinigame>> {
    const obj: Partial<Record<CodigoMinigame, RecordeMinigame>> = {};
    for (const [codigo, recorde] of this._recordesMinigames.entries()) {
      obj[codigo] = { ...recorde };
    }
    return obj;
  }

  public registrarMissaoSecundariaConcluida(missaoId: CodigoMissaoSecundaria): boolean {
    if (this._missoesSecundariasConcluidas.has(missaoId)) {
      return false;
    }
    this._missoesSecundariasConcluidas.add(missaoId);
    this.salvarEstado();
    return true;
  }

  public sincronizarMissoesCampanha(campanha: ModoCampanhaCidade): number {
    const adicionadas = this.absorverMissoesCampanha(campanha);
    if (adicionadas > 0) {
      this.salvarEstado();
    }
    return adicionadas;
  }

  public listarMissoesSecundariasConcluidas(): readonly CodigoMissaoSecundaria[] {
    return CODIGOS_MISSOES_SECUNDARIAS.filter((id) =>
      this._missoesSecundariasConcluidas.has(id)
    );
  }

  public registrarConclusaoCampanha(campanha: ModoCampanhaCidade): boolean {
    if (
      campanha.estado !== "vitoria_campanha" ||
      this._campanhasRegistradas.has(campanha)
    ) {
      return false;
    }
    this._campanhasRegistradas.add(campanha);
    this._campanhasConcluidas += 1;
    this.absorverMissoesCampanha(campanha);
    this.salvarEstado();
    return true;
  }

  // === Derivação Determinística dos 16/16 Títulos Oficiais (`02` §3.4) ===

  public obterTitulosDesbloqueados(): readonly string[] {
    const titulos: string[] = [];

    if (this._campanhasConcluidas >= 1) {
      titulos.push(TITULO_CAMPANHA_CONCLUIDA);
    }

    const ranksDesafios = CATALOGO_DESAFIOS.map((d) => this._melhoresRanksDesafios.get(d.codigo));
    const todosDesafiosConcluidos = ranksDesafios.every(
      (r) => r === "B" || r === "A" || r === "S"
    );
    const todosDesafiosRankS = ranksDesafios.every((r) => r === "S");

    if (todosDesafiosConcluidos) {
      titulos.push(TITULO_DESAFIOS_CONCLUIDOS);
    }
    if (todosDesafiosRankS) {
      titulos.push(META_TITULO_DESAFIOS);
    }

    titulos.push(...FabricaMinigames.obterTitulosDesbloqueados(this.listarRecordesMinigames()));
    titulos.push(
      ...FabricaMissoesSecundarias.obterTitulosDesbloqueados(
        this.listarMissoesSecundariasConcluidas()
      )
    );

    return titulos;
  }

  public obterCatalogoTitulos(): readonly StatusTituloOficial[] {
    const desbloqueados = new Set(this.obterTitulosDesbloqueados());
    return CATALOGO_TITULOS_OFICIAIS.map((def) => ({
      ...def,
      desbloqueado: desbloqueados.has(def.titulo),
    }));
  }

  // === Persistência (`versao: 1`, 100% Retrocompatível) ===

  public salvarEstado(): boolean {
    const ranksObj: Partial<Record<CodigoDesafioTatico, RankDesafio>> = {};
    for (const [codigo, rank] of this._melhoresRanksDesafios.entries()) {
      ranksObj[codigo] = rank;
    }

    const estado: EstadoSalvoJogo = {
      versao: 1,
      gatos: this.listarGatos().map((gato) => serializarGato(gato)),
      melhoresRanksDesafios: ranksObj,
      campanhasConcluidas: this._campanhasConcluidas,
      lentePreferida: this._lentePreferida,
      audioMudo: this._audioMudo,
      recordesMinigames: this.listarRecordesMinigames(),
      missoesSecundariasConcluidas: this.listarMissoesSecundariasConcluidas(),
      volumeMusica: this._volumeMusica,
      volumeSfx: this._volumeSfx,
      estatisticas: this.estatisticas,
    };

    return this._persistencia.salvar(estado);
  }

  public restaurarEstado(): boolean {
    const salvo = this._persistencia.carregar();
    if (!salvo) {
      return false;
    }

    this._gatos.clear();
    for (const ficha of salvo.gatos) {
      try {
        const gato = criarGato(ficha, this._geradorAleatorio);
        const totalVitorias = Math.max(0, Math.floor(ficha.vitorias ?? 0));
        for (let i = 0; i < totalVitorias; i++) {
          gato.registrarVitoria();
        }
        this._gatos.set(gato.id, gato);
      } catch {
        // Ignora entrada corrompida individual sem perder o resto do save
      }
    }

    this._melhoresRanksDesafios.clear();
    for (const [codigo, rank] of Object.entries(salvo.melhoresRanksDesafios)) {
      if (rank === "S" || rank === "A" || rank === "B") {
        this._melhoresRanksDesafios.set(codigo as CodigoDesafioTatico, rank);
      }
    }

    this._recordesMinigames.clear();
    for (const codigo of CODIGOS_MINIGAMES) {
      const rec = salvo.recordesMinigames[codigo];
      if (rec) {
        this._recordesMinigames.set(codigo, { ...rec });
      }
    }

    this._missoesSecundariasConcluidas.clear();
    for (const missaoId of salvo.missoesSecundariasConcluidas) {
      this._missoesSecundariasConcluidas.add(missaoId);
    }

    this._campanhasConcluidas = salvo.campanhasConcluidas;
    this._lentePreferida = salvo.lentePreferida;
    this._audioMudo = salvo.audioMudo;
    this._volumeMusica = clampVolumeAudio(salvo.volumeMusica, VOLUME_MUSICA_PADRAO);
    this._volumeSfx = clampVolumeAudio(salvo.volumeSfx, VOLUME_SFX_PADRAO);
    this._duelosVencidos = salvo.estatisticas.duelosVencidos;
    this._partidasMultiplayerJogadas = salvo.estatisticas.partidasMultiplayerJogadas;
    this._vitoriasCoop = salvo.estatisticas.vitoriasCoop;
    return true;
  }

  public limparDadosSalvos(): void {
    this._gatos.clear();
    this._melhoresRanksDesafios.clear();
    this._recordesMinigames.clear();
    this._missoesSecundariasConcluidas.clear();
    this._campanhasConcluidas = 0;
    this._duelosVencidos = ESTATISTICAS_JOGO_PADRAO.duelosVencidos;
    this._partidasMultiplayerJogadas = ESTATISTICAS_JOGO_PADRAO.partidasMultiplayerJogadas;
    this._vitoriasCoop = ESTATISTICAS_JOGO_PADRAO.vitoriasCoop;
    this._volumeMusica = VOLUME_MUSICA_PADRAO;
    this._volumeSfx = VOLUME_SFX_PADRAO;
    this._persistencia.limpar();
  }

  // === Internos Encapsulados ===

  private clonarGato(gato: Gato): Gato {
    const ficha = serializarGato(gato);
    const clone = criarGato(ficha, this._geradorAleatorio);
    for (let i = 0; i < ficha.vitorias; i++) {
      clone.registrarVitoria();
    }
    return clone;
  }

  private absorverMissoesCampanha(campanha: ModoCampanhaCidade): number {
    let adicionadas = 0;
    for (const id of campanha.missoes.listarConcluidas()) {
      if (!this._missoesSecundariasConcluidas.has(id)) {
        this._missoesSecundariasConcluidas.add(id);
        adicionadas += 1;
      }
    }
    return adicionadas;
  }

  private sortearIndice(tamanho: number): number {
    if (tamanho <= 1) {
      return 0;
    }
    const bruto = this._geradorAleatorio();
    const seguro = Number.isFinite(bruto) ? Math.max(0, Math.min(0.999999, bruto)) : 0;
    return Math.floor(seguro * tamanho);
  }

  /**
   * Presets oficiais de Time B para Multiplayer (`4v4`, 100% nas 13 combinações blindadas),
   * permitindo jogar Co-op ou Simulação 4v4 mesmo apenas com os 6 gatos do `ELENCO_DEMO_PADRAO`.
   */
  private criarPresetTimeB(preset: PresetTimeBMultiplayer): {
    readonly nome: string;
    readonly membros: Gato[];
  } {
    const rng = this._geradorAleatorio;
    if (preset === "gangue_beco") {
      return {
        nome: "Gangue do Beco",
        membros: [
          criarGato(
            {
              id: 9701,
              nome: "Bolinha da Esquina",
              codigoRaca: "vira_lata",
              codigoJob: "guerreiro_luz_poste",
              apelidoGangue: "Gangue do Beco",
              posicaoInicial: "infantaria",
            },
            rng
          ),
          criarGato(
            {
              id: 9702,
              nome: "Sombra de Veludo",
              codigoRaca: "bombaim",
              codigoJob: "cavaleiro_sombrio_beco",
              apelidoGangue: "Gangue do Beco",
              posicaoInicial: "infantaria",
            },
            rng
          ),
          criarGato(
            {
              id: 9703,
              nome: "Fumaça Agourenta",
              codigoRaca: "siames",
              codigoJob: "mago_negro_caldeirao",
              apelidoGangue: "Gangue do Beco",
              posicaoInicial: "retaguarda",
            },
            rng
          ),
          criarGato(
            {
              id: 9704,
              nome: "Irmã Mingau",
              codigoRaca: "persa",
              codigoJob: "sacerdote_sache",
              apelidoGangue: "Gangue do Beco",
              posicaoInicial: "retaguarda",
            },
            rng
          ),
        ],
      };
    }

    return {
      nome: "Corte de Don Bigode",
      membros: [
        new GatoChefe({
          id: 9800,
          nome: "Don Bigode",
          posicaoInicial: "infantaria",
          geradorAleatorio: rng,
        }),
        new FortalezaDeLata({
          id: 9801,
          nome: "Guarda Real Latão",
          raca: RACAS_GATO.vira_lata,
          apelidoGangue: "Corte de Don Bigode",
          posicaoInicial: "infantaria",
          geradorAleatorio: rng,
        }),
        new SacerdoteDoSache({
          id: 9802,
          nome: "Mordomo do Rei",
          raca: RACAS_GATO.persa,
          apelidoGangue: "Corte de Don Bigode",
          posicaoInicial: "retaguarda",
          geradorAleatorio: rng,
        }),
        new MagoNegroDeCaldeirao({
          id: 9803,
          nome: "Arcano da Garoa",
          raca: RACAS_GATO.sphynx,
          apelidoGangue: "Corte de Don Bigode",
          posicaoInicial: "retaguarda",
          geradorAleatorio: rng,
        }),
      ],
    };
  }
}
