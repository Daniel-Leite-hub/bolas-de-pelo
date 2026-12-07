import { Esquadrao } from "../domain/battle/Esquadrao";
import type { Gato } from "../domain/entities/Gato";
import {
  BatalhaInvalidaError,
  JogadorDuplicadoError,
  JogadorNaoEncontradoError,
} from "../domain/exceptions";
import {
  ModoCampanhaCidade,
  ModoDesafiosTaticos,
  ModoDuelo,
  ModoMultiplayer,
  type CodigoDesafioTatico,
  type OpcoesModoDuelo,
  type OpcoesVizinhanca,
  type RankDesafio,
  type ResultadoDesafioTatico,
  type SubformatoMultiplayer,
} from "../domain/modes";
import type { CodigoTerreno } from "../domain/territories";
import type {
  CodigoEstrategiaIA,
  ControladorGato,
  GeradorAleatorio,
  LentePercepcao,
  PeriodoDia,
} from "../domain/types/CombateTypes";
import {
  criarGato,
  ELENCO_DEMO_PADRAO,
  serializarGato,
  type DadosCadastroGato,
} from "./FabricaGatos";
import { PersistenciaService, type EstadoSalvoJogo } from "./PersistenciaService";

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

export interface OpcoesMultiplayerPorId {
  readonly nomeTimeA?: string;
  readonly nomeTimeB?: string;
  readonly codigoTerreno?: CodigoTerreno;
  readonly periodoInicial?: PeriodoDia;
  readonly controladoresCustomizados?: ReadonlyMap<number, ControladorGato>;
  readonly estrategiaTimeA?: CodigoEstrategiaIA;
  readonly estrategiaTimeB?: CodigoEstrategiaIA;
  readonly vizinhanca?: OpcoesVizinhanca;
}

const PESO_RANK_DESAFIO: Readonly<Record<RankDesafio, number>> = {
  B: 1,
  A: 2,
  S: 3,
};

/**
 * Fachada da camada de Aplicação que substitui e evolui a classe `Jogo` do baseline.
 * Centraliza:
 * - Cadastro, consulta, exclusão e ranking de gatos (`JogadorDuplicadoError` / `JogadorNaoEncontradoError`).
 * - Carregamento do Elenco Demo (6 Raças × 6 Jobs prontos em 1 clique).
 * - Inicialização dos 4 Modos de Jogo (`ModoDuelo`, `ModoCampanhaCidade`, `ModoDesafiosTaticos`, `ModoMultiplayer`).
 * - Persistência automática (`PersistenciaService`) de elenco, vitórias, ranks de desafios e preferências.
 */
export class GerenciadorJogo {
  private readonly _gatos: Map<number, Gato> = new Map();
  private readonly _persistencia: PersistenciaService;
  private readonly _geradorAleatorio: GeradorAleatorio;
  private readonly _melhoresRanksDesafios: Map<CodigoDesafioTatico, RankDesafio> = new Map();

  private _campanhasConcluidas: number = 0;
  private _lentePreferida: LentePercepcao = "felina";
  private _audioMudo: boolean = false;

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

  public cadastrarGato(dados: DadosCadastroGato): Gato {
    if (this._gatos.has(dados.id)) {
      throw new JogadorDuplicadoError(dados.id);
    }

    const gato = criarGato(dados, this._geradorAleatorio);
    this._gatos.set(gato.id, gato);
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

  public iniciarDuelo(
    idDesafiante: number,
    idOponente: number,
    opcoes: OpcoesDueloPorId = {}
  ): ModoDuelo {
    const desafiante = this.consultarGato(idDesafiante);
    const oponente = this.consultarGato(idOponente);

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

  public iniciarCampanha(
    idsGatosIniciais: readonly number[],
    nomeEsquadrao?: string
  ): ModoCampanhaCidade {
    const gatos = idsGatosIniciais.map((id) => this.consultarGato(id));
    return new ModoCampanhaCidade({
      gatosIniciais: gatos,
      geradorAleatorio: this._geradorAleatorio,
      ...(nomeEsquadrao ? { nomeEsquadrao } : {}),
    });
  }

  public iniciarDesafioTatico(
    codigoDesafio: CodigoDesafioTatico,
    idsGatosJogador?: readonly number[],
    nomeEsquadrao?: string
  ): ModoDesafiosTaticos {
    const gatosJogador =
      idsGatosJogador && idsGatosJogador.length > 0
        ? idsGatosJogador.map((id) => this.consultarGato(id))
        : undefined;

    return new ModoDesafiosTaticos({
      codigoDesafio,
      geradorAleatorio: this._geradorAleatorio,
      ...(gatosJogador ? { gatosJogador } : {}),
      ...(nomeEsquadrao ? { nomeEsquadrao } : {}),
    });
  }

  public iniciarMultiplayer(
    subformato: SubformatoMultiplayer,
    idsTimeA: readonly number[],
    idsTimeB: readonly number[],
    opcoes: OpcoesMultiplayerPorId = {}
  ): ModoMultiplayer {
    if (idsTimeA.length === 0 || idsTimeB.length === 0) {
      throw new BatalhaInvalidaError("Selecione gatos para ambos os lados da partida.");
    }

    const gatosA = idsTimeA.map((id) => this.consultarGato(id));
    const gatosB = idsTimeB.map((id) => this.consultarGato(id));

    return new ModoMultiplayer({
      subformato,
      esquadraoA: new Esquadrao(opcoes.nomeTimeA ?? "Esquadrão A", gatosA),
      esquadraoB: new Esquadrao(opcoes.nomeTimeB ?? "Esquadrão B", gatosB),
      geradorAleatorio: this._geradorAleatorio,
      ...(opcoes.codigoTerreno ? { codigoTerreno: opcoes.codigoTerreno } : {}),
      ...(opcoes.periodoInicial ? { periodoInicial: opcoes.periodoInicial } : {}),
      ...(opcoes.controladoresCustomizados
        ? { controladoresCustomizados: opcoes.controladoresCustomizados }
        : {}),
      ...(opcoes.estrategiaTimeA ? { estrategiaTimeA: opcoes.estrategiaTimeA } : {}),
      ...(opcoes.estrategiaTimeB ? { estrategiaTimeB: opcoes.estrategiaTimeB } : {}),
      ...(opcoes.vizinhanca ? { vizinhanca: opcoes.vizinhanca } : {}),
    });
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

  public registrarConclusaoCampanha(campanha: ModoCampanhaCidade): boolean {
    if (campanha.estado !== "vitoria_campanha") {
      return false;
    }
    this._campanhasConcluidas += 1;
    this.salvarEstado();
    return true;
  }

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

    this._campanhasConcluidas = salvo.campanhasConcluidas;
    this._lentePreferida = salvo.lentePreferida;
    this._audioMudo = salvo.audioMudo;
    return true;
  }

  public limparDadosSalvos(): void {
    this._gatos.clear();
    this._melhoresRanksDesafios.clear();
    this._campanhasConcluidas = 0;
    this._persistencia.limpar();
  }
}
