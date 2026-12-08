import type { Gato } from "../domain/entities";
import {
  CODIGOS_MINIGAMES,
  FabricaMinigames,
  type CodigoMinigame,
  type RecordeMinigame,
  type ResultadoMinigame,
} from "../domain/minigames";
import type {
  CodigoDesafioTatico,
  ModoBatalha,
  ModoCampanhaCidade,
  ModoDuelo,
  ModoMultiplayer,
  RankDesafio,
  ResultadoDesafioTatico,
  ResultadoMinigameCampanha,
} from "../domain/modes";
import { CODIGOS_MISSOES_SECUNDARIAS, type CodigoMissaoSecundaria } from "../domain/quests";
import {
  derivarTitulosDesbloqueados,
  montarCatalogoTitulos,
  type StatusTituloOficial,
} from "./CatalogoTitulosOficiais";
import {
  ESTATISTICAS_JOGO_PADRAO,
  type EstadoSalvoJogo,
  type EstatisticasJogo,
} from "./PersistenciaService";

export interface ResultadoRegistroMinigame {
  readonly novoRecorde: boolean;
  readonly recordeAtual: RecordeMinigame;
  readonly retornoCampanha: ResultadoMinigameCampanha | null;
}

const PESO_RANK_DESAFIO: Readonly<Record<RankDesafio, number>> = {
  B: 1,
  A: 2,
  S: 3,
};

/**
 * Subcontrolador responsável por estatísticas, recordes de minigames/desafios,
 * registro idempotente de partidas/campanhas e derivação dos 16 Títulos Oficiais.
 */
export class ControladorProgressoJogo {
  private readonly _melhoresRanksDesafios: Map<CodigoDesafioTatico, RankDesafio> = new Map();
  private readonly _recordesMinigames: Map<CodigoMinigame, RecordeMinigame> = new Map();
  private readonly _missoesSecundariasConcluidas: Set<CodigoMissaoSecundaria> = new Set();
  private readonly _batalhasRegistradas: WeakSet<ModoBatalha> = new WeakSet();
  private readonly _campanhasRegistradas: WeakSet<ModoCampanhaCidade> = new WeakSet();

  private _campanhasConcluidas: number = 0;
  private _duelosVencidos: number = 0;
  private _partidasMultiplayerJogadas: number = 0;
  private _vitoriasCoop: number = 0;

  public get campanhasConcluidas(): number {
    return this._campanhasConcluidas;
  }

  public get estatisticas(): EstatisticasJogo {
    return {
      duelosVencidos: this._duelosVencidos,
      partidasMultiplayerJogadas: this._partidasMultiplayerJogadas,
      vitoriasCoop: this._vitoriasCoop,
    };
  }

  public registrarResultadoDuelo(duelo: ModoDuelo, elenco: ReadonlyMap<number, Gato>): boolean {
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
      elenco.get(cloneVencedor.id)?.registrarVitoria();
    }
    this._duelosVencidos += 1;
    return true;
  }

  public registrarResultadoMultiplayer(
    partida: ModoMultiplayer,
    elenco: ReadonlyMap<number, Gato>
  ): boolean {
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
          elenco.get(membro.id)?.registrarVitoria();
        }
      }
    } else {
      const vencedores = partida.esquadraoVencedor?.membros ?? [];
      for (const membro of vencedores) {
        elenco.get(membro.id)?.registrarVitoria();
      }
    }

    return true;
  }

  public registrarResultadoDesafio(resultado: ResultadoDesafioTatico): boolean {
    if (!resultado.concluido || !resultado.rank) {
      return false;
    }

    const anterior = this._melhoresRanksDesafios.get(resultado.codigoDesafio);
    if (!anterior || PESO_RANK_DESAFIO[resultado.rank] > PESO_RANK_DESAFIO[anterior]) {
      this._melhoresRanksDesafios.set(resultado.codigoDesafio, resultado.rank);
    }
    return true;
  }

  public obterMelhorRankDesafio(codigo: CodigoDesafioTatico): RankDesafio | null {
    return this._melhoresRanksDesafios.get(codigo) ?? null;
  }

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
    return true;
  }

  public absorverMissoesCampanha(campanha: ModoCampanhaCidade): number {
    let adicionadas = 0;
    for (const id of campanha.missoes.listarConcluidas()) {
      if (!this._missoesSecundariasConcluidas.has(id)) {
        this._missoesSecundariasConcluidas.add(id);
        adicionadas += 1;
      }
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
    return true;
  }

  public obterTitulosDesbloqueados(): readonly string[] {
    return derivarTitulosDesbloqueados({
      campanhasConcluidas: this._campanhasConcluidas,
      melhoresRanksDesafios: this._melhoresRanksDesafios,
      recordesMinigames: this.listarRecordesMinigames(),
      missoesConcluidas: this.listarMissoesSecundariasConcluidas(),
    });
  }

  public obterCatalogoTitulos(): readonly StatusTituloOficial[] {
    return montarCatalogoTitulos({
      campanhasConcluidas: this._campanhasConcluidas,
      melhoresRanksDesafios: this._melhoresRanksDesafios,
      recordesMinigames: this.listarRecordesMinigames(),
      missoesConcluidas: this.listarMissoesSecundariasConcluidas(),
    });
  }

  public exportarRanksDesafios(): Partial<Record<CodigoDesafioTatico, RankDesafio>> {
    const ranksObj: Partial<Record<CodigoDesafioTatico, RankDesafio>> = {};
    for (const [codigo, rank] of this._melhoresRanksDesafios.entries()) {
      ranksObj[codigo] = rank;
    }
    return ranksObj;
  }

  public restaurarDeEstadoSalvo(salvo: EstadoSalvoJogo): void {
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
    this._duelosVencidos = salvo.estatisticas.duelosVencidos;
    this._partidasMultiplayerJogadas = salvo.estatisticas.partidasMultiplayerJogadas;
    this._vitoriasCoop = salvo.estatisticas.vitoriasCoop;
  }

  public limpar(): void {
    this._melhoresRanksDesafios.clear();
    this._recordesMinigames.clear();
    this._missoesSecundariasConcluidas.clear();
    this._campanhasConcluidas = 0;
    this._duelosVencidos = ESTATISTICAS_JOGO_PADRAO.duelosVencidos;
    this._partidasMultiplayerJogadas = ESTATISTICAS_JOGO_PADRAO.partidasMultiplayerJogadas;
    this._vitoriasCoop = ESTATISTICAS_JOGO_PADRAO.vitoriasCoop;
  }
}
