import { Esquadrao } from "../domain/battle/Esquadrao";
import type { Gato } from "../domain/entities";
import {
  BatalhaInvalidaError,
  JogadorDuplicadoError,
  JogadorNaoEncontradoError,
  ValidacaoDominioError,
} from "../domain/exceptions";
import {
  obterPetiscoReliquiaPorCodigo,
  type CodigoPetiscoReliquia,
} from "../domain/items";
import type {
  CodigoMinigame,
  RecordeMinigame,
  ResultadoMinigame,
} from "../domain/minigames";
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
import type { CodigoMissaoSecundaria } from "../domain/quests";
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
  CATALOGO_TITULOS_OFICIAIS,
  META_TITULO_DESAFIOS,
  TITULO_CAMPANHA_CONCLUIDA,
  TITULO_DESAFIOS_CONCLUIDOS,
  type CategoriaTituloOficial,
  type DefinicaoTituloOficial,
  type StatusTituloOficial,
} from "./CatalogoTitulosOficiais";
import {
  ControladorProgressoJogo,
  type ResultadoRegistroMinigame,
} from "./ControladorProgressoJogo";
import {
  criarGato,
  ELENCO_DEMO_PADRAO,
  serializarGato,
  type DadosCadastroGato,
} from "./FabricaGatos";
import {
  criarPresetTimeBMultiplayer,
  type PresetTimeBMultiplayer,
} from "./FabricaPresetsMultiplayer";
import {
  clampVolumeAudio,
  PersistenciaService,
  VOLUME_MUSICA_PADRAO,
  VOLUME_SFX_PADRAO,
  type EstadoSalvoJogo,
  type EstatisticasJogo,
} from "./PersistenciaService";

export {
  CATALOGO_TITULOS_OFICIAIS,
  META_TITULO_DESAFIOS,
  TITULO_CAMPANHA_CONCLUIDA,
  TITULO_DESAFIOS_CONCLUIDOS,
  type CategoriaTituloOficial,
  type DefinicaoTituloOficial,
  type PresetTimeBMultiplayer,
  type ResultadoRegistroMinigame,
  type StatusTituloOficial,
};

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

export interface ResultadoLutaRapidaDuelo {
  readonly idDesafiante: number;
  readonly idOponente: number;
  readonly codigoTerreno: CodigoTerreno;
  readonly periodoInicial: PeriodoDia;
  readonly duelo: ModoDuelo;
}

const TODOS_TERRENOS_DUELO: readonly CodigoTerreno[] = [
  "rua_das_casas",
  "area_gramada",
  "terreno_baldio",
  "pequeno_corrego",
  "quintal_do_cachorro",
];

/**
 * Fachada da camada de Aplicação que evolui a classe `Jogo` do baseline (`02`, `03`, `04`, `05`, `13`).
 * Centraliza elenco CRUD, inicialização isolada de modos (com clonagem defensiva), preferências
 * e persistência, delegando recordes, estatísticas e títulos a `ControladorProgressoJogo`.
 */
export class GerenciadorJogo {
  private readonly _gatos: Map<number, Gato> = new Map();
  private readonly _persistencia: PersistenciaService;
  private readonly _geradorAleatorio: GeradorAleatorio;
  private readonly _progresso: ControladorProgressoJogo = new ControladorProgressoJogo();

  private _lentePreferida: LentePercepcao = "felina";
  private _audioMudo: boolean = false;
  private _volumeMusica: number = VOLUME_MUSICA_PADRAO;
  private _volumeSfx: number = VOLUME_SFX_PADRAO;

  constructor(opcoes: OpcoesGerenciadorJogo = {}) {
    this._persistencia = opcoes.persistencia ?? new PersistenciaService();
    this._geradorAleatorio = opcoes.geradorAleatorio ?? Math.random;

    if (opcoes.restaurarAutomaticamente ?? true) {
      this.restaurarEstado();
    }
  }

  public get campanhasConcluidas(): number {
    return this._progresso.campanhasConcluidas;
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
    return this._progresso.estatisticas;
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

  public atualizarGato(id: number, dados: DadosAtualizacaoGato): Gato {
    const gato = this.consultarGato(id);

    if (dados.nome !== undefined) {
      const nomeLimpo = dados.nome.trim();
      if (nomeLimpo.length === 0) {
        throw new ValidacaoDominioError("O nome do gato não pode estar vazio.");
      }
      gato.nome = nomeLimpo;
    }

    if (dados.apelidoGangue !== undefined) {
      const apelidoLimpo = dados.apelidoGangue.trim();
      if (apelidoLimpo.length === 0) {
        throw new ValidacaoDominioError("O apelido da gangue não pode estar vazio.");
      }
      gato.apelidoGangue = apelidoLimpo;
    }

    if (dados.posicaoInicial !== undefined) {
      if (dados.posicaoInicial !== "infantaria" && dados.posicaoInicial !== "retaguarda") {
        throw new ValidacaoDominioError(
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
      ? criarPresetTimeBMultiplayer(opcoes.presetTimeB, this._geradorAleatorio)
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

  // === Registro de Resultados, Recordes e 16 Títulos Oficiais (delegados a ControladorProgressoJogo) ===

  public registrarResultadoDuelo(duelo: ModoDuelo): boolean {
    const registrou = this._progresso.registrarResultadoDuelo(duelo, this._gatos);
    if (registrou) {
      this.salvarEstado();
    }
    return registrou;
  }

  public registrarResultadoMultiplayer(partida: ModoMultiplayer): boolean {
    const registrou = this._progresso.registrarResultadoMultiplayer(partida, this._gatos);
    if (registrou) {
      this.salvarEstado();
    }
    return registrou;
  }

  public registrarResultadoDesafio(resultado: ResultadoDesafioTatico): void {
    if (this._progresso.registrarResultadoDesafio(resultado)) {
      this.salvarEstado();
    }
  }

  public obterMelhorRankDesafio(codigo: CodigoDesafioTatico): RankDesafio | null {
    return this._progresso.obterMelhorRankDesafio(codigo);
  }

  public registrarResultadoMinigame(
    resultado: ResultadoMinigame,
    campanhaAtiva?: ModoCampanhaCidade,
    opcoesCampanha?: {
      readonly substituirBonusSeOcupado?: boolean;
      readonly entregarMissaoAutomaticamente?: boolean;
    }
  ): ResultadoRegistroMinigame {
    const registro = this._progresso.registrarResultadoMinigame(
      resultado,
      campanhaAtiva,
      opcoesCampanha
    );
    this.salvarEstado();
    return registro;
  }

  public obterRecordeMinigame(id: CodigoMinigame): RecordeMinigame | null {
    return this._progresso.obterRecordeMinigame(id);
  }

  public listarRecordesMinigames(): Partial<Record<CodigoMinigame, RecordeMinigame>> {
    return this._progresso.listarRecordesMinigames();
  }

  public registrarMissaoSecundariaConcluida(missaoId: CodigoMissaoSecundaria): boolean {
    const adicionou = this._progresso.registrarMissaoSecundariaConcluida(missaoId);
    if (adicionou) {
      this.salvarEstado();
    }
    return adicionou;
  }

  public sincronizarMissoesCampanha(campanha: ModoCampanhaCidade): number {
    const adicionadas = this._progresso.absorverMissoesCampanha(campanha);
    if (adicionadas > 0) {
      this.salvarEstado();
    }
    return adicionadas;
  }

  public listarMissoesSecundariasConcluidas(): readonly CodigoMissaoSecundaria[] {
    return this._progresso.listarMissoesSecundariasConcluidas();
  }

  public registrarConclusaoCampanha(campanha: ModoCampanhaCidade): boolean {
    const registrou = this._progresso.registrarConclusaoCampanha(campanha);
    if (registrou) {
      this.salvarEstado();
    }
    return registrou;
  }

  public obterTitulosDesbloqueados(): readonly string[] {
    return this._progresso.obterTitulosDesbloqueados();
  }

  public obterCatalogoTitulos(): readonly StatusTituloOficial[] {
    return this._progresso.obterCatalogoTitulos();
  }

  // === Persistência (`versao: 1`, 100% Retrocompatível) ===

  public salvarEstado(): boolean {
    const estado: EstadoSalvoJogo = {
      versao: 1,
      gatos: this.listarGatos().map((gato) => serializarGato(gato)),
      melhoresRanksDesafios: this._progresso.exportarRanksDesafios(),
      campanhasConcluidas: this._progresso.campanhasConcluidas,
      lentePreferida: this._lentePreferida,
      audioMudo: this._audioMudo,
      recordesMinigames: this._progresso.listarRecordesMinigames(),
      missoesSecundariasConcluidas: this._progresso.listarMissoesSecundariasConcluidas(),
      volumeMusica: this._volumeMusica,
      volumeSfx: this._volumeSfx,
      estatisticas: this._progresso.estatisticas,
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

    this._progresso.restaurarDeEstadoSalvo(salvo);
    this._lentePreferida = salvo.lentePreferida;
    this._audioMudo = salvo.audioMudo;
    this._volumeMusica = clampVolumeAudio(salvo.volumeMusica, VOLUME_MUSICA_PADRAO);
    this._volumeSfx = clampVolumeAudio(salvo.volumeSfx, VOLUME_SFX_PADRAO);
    return true;
  }

  public limparDadosSalvos(): void {
    this._gatos.clear();
    this._progresso.limpar();
    this._volumeMusica = VOLUME_MUSICA_PADRAO;
    this._volumeSfx = VOLUME_SFX_PADRAO;
    this._persistencia.limpar();
  }

  private clonarGato(gato: Gato): Gato {
    const ficha = serializarGato(gato);
    const clone = criarGato(ficha, this._geradorAleatorio);
    for (let i = 0; i < ficha.vitorias; i++) {
      clone.registrarVitoria();
    }
    return clone;
  }

  private sortearIndice(tamanho: number): number {
    if (tamanho <= 1) {
      return 0;
    }
    const bruto = this._geradorAleatorio();
    const seguro = Number.isFinite(bruto) ? Math.max(0, Math.min(0.999999, bruto)) : 0;
    return Math.floor(seguro * tamanho);
  }
}
