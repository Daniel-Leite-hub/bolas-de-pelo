import { ValidacaoDominioError } from "../exceptions";
import { FabricaMinigames } from "../minigames/FabricaMinigames";
import type { CodigoMinigame, RankMinigame } from "../minigames/MinigameTypes";
import type { FalaDialogo } from "../narrative/DialogoTypes";
import type { CodigoTerreno } from "../territories/TerrenoCidade";
import {
  CODIGOS_MISSOES_SECUNDARIAS,
  FabricaMissoesSecundarias,
} from "./FabricaMissoesSecundarias";
import type { MissaoSecundaria } from "./MissaoSecundaria";
import type {
  CodigoMissaoSecundaria,
  EventoProgressoMissao,
  ResultadoAceiteMissao,
  ResultadoEntregaMissao,
  ResumoMissaoSecundaria,
} from "./MissaoTypes";

/**
 * Orquestrador POO das 5 Missões Secundárias (*Causos do Quarteirão*) no escopo
 * exclusivo da **Campanha atual** (`exploracao_bairro`).
 * - Controla `_ranksMinigamesCampanha` para reconhecimento retroativo **na mesma Campanha**
 *   (recordes do Menu Principal com `naCampanhaAtual: false` nunca fecham missões!).
 * - Expõe `treguaChronoAtiva`, pins do mapa, títulos derivados e falas bônus do Epílogo.
 */
export class GerenciadorMissoes {
  private readonly _missoes: Map<CodigoMissaoSecundaria, MissaoSecundaria> = new Map();
  private readonly _ranksMinigamesCampanha: Map<CodigoMinigame, RankMinigame> = new Map();

  constructor(atosConcluidosIniciais: number = 0) {
    for (const missao of FabricaMissoesSecundarias.criarTodas()) {
      this._missoes.set(missao.id, missao);
    }
    if (atosConcluidosIniciais > 0) {
      this.atualizarDesbloqueios(atosConcluidosIniciais);
    }
  }

  public get treguaChronoAtiva(): boolean {
    return this.obterMissao("side_quintal_tregua_cerbero").concluida;
  }

  public obterMissao(id: CodigoMissaoSecundaria): MissaoSecundaria {
    const encontrada = this._missoes.get(id);
    if (!encontrada) {
      throw new ValidacaoDominioError(`Missão secundária desconhecida: "${id}".`);
    }
    return encontrada;
  }

  public listarTodas(): readonly MissaoSecundaria[] {
    return CODIGOS_MISSOES_SECUNDARIAS.map((id) => this.obterMissao(id));
  }

  public listarResumos(): readonly ResumoMissaoSecundaria[] {
    return this.listarTodas().map((missao) => missao.obterResumo());
  }

  public listarPorTerreno(terreno: CodigoTerreno): readonly MissaoSecundaria[] {
    return this.listarTodas().filter((missao) => missao.terreno === terreno);
  }

  public listarConcluidas(): readonly CodigoMissaoSecundaria[] {
    return this.listarTodas()
      .filter((missao) => missao.concluida)
      .map((missao) => missao.id);
  }

  public contarConcluidas(): number {
    return this.listarConcluidas().length;
  }

  public atualizarDesbloqueios(atosConcluidos: number): readonly MissaoSecundaria[] {
    const recemDesbloqueadas: MissaoSecundaria[] = [];
    for (const missao of this.listarTodas()) {
      if (missao.desbloquearSeElegivel(atosConcluidos)) {
        recemDesbloqueadas.push(missao);
      }
    }
    return recemDesbloqueadas;
  }

  public obterRankMinigameNaCampanha(minigameId: CodigoMinigame): RankMinigame | null {
    return this._ranksMinigamesCampanha.get(minigameId) ?? null;
  }

  public jaCumpreRetroativamente(id: CodigoMissaoSecundaria): boolean {
    const missao = this.obterMissao(id);
    const minigameId = missao.objetivo.minigameAlvo;
    if (!minigameId) {
      return false;
    }
    const rank = this._ranksMinigamesCampanha.get(minigameId);
    return rank !== undefined && FabricaMinigames.rankAtendeMinimo(rank, "A");
  }

  /**
   * Aceita uma missão disponível, reconhecendo automaticamente eventual Rank `A+`
   * já obtido no respectivo minigame **dentro desta mesma Campanha**.
   */
  public aceitarMissao(id: CodigoMissaoSecundaria): ResultadoAceiteMissao {
    const missao = this.obterMissao(id);
    const minigameId = missao.objetivo.minigameAlvo;
    const rankSalvo = minigameId ? this._ranksMinigamesCampanha.get(minigameId) : undefined;

    if (minigameId && rankSalvo && FabricaMinigames.rankAtendeMinimo(rankSalvo, "A")) {
      const estado = missao.aceitar(true, {
        tipo: "minigame_concluido",
        minigameId,
        rank: rankSalvo,
        naCampanhaAtual: true,
      });
      return {
        missaoId: id,
        estado,
        reconhecidaRetroativamente: true,
        rankRetroativo: rankSalvo,
      };
    }

    const estado = missao.aceitar(false);
    return {
      missaoId: id,
      estado,
      reconhecidaRetroativamente: false,
    };
  }

  /**
   * Processa um evento de progresso. Retorna as missões que atingiram (ou atualizaram
   * destaque extra em) `"pronta_para_entrega"` com este evento.
   */
  public registrarEvento(evento: EventoProgressoMissao): readonly MissaoSecundaria[] {
    if (evento.tipo === "minigame_concluido" && evento.naCampanhaAtual) {
      const anterior = this._ranksMinigamesCampanha.get(evento.minigameId);
      if (!anterior || FabricaMinigames.compararRank(evento.rank, anterior) > 0) {
        this._ranksMinigamesCampanha.set(evento.minigameId, evento.rank);
      }
    }

    const prontas: MissaoSecundaria[] = [];
    for (const missao of this.listarTodas()) {
      if (missao.registrarEvento(evento)) {
        prontas.push(missao);
      }
    }
    return prontas;
  }

  public entregarMissao(id: CodigoMissaoSecundaria): ResultadoEntregaMissao {
    return this.obterMissao(id).entregar();
  }

  public obterTitulosDesbloqueados(): readonly string[] {
    return FabricaMissoesSecundarias.obterTitulosDesbloqueados(this.listarConcluidas());
  }

  public obterFalasBonusEpilogo(): readonly FalaDialogo[] {
    return FabricaMissoesSecundarias.obterFalasBonusEpilogo(this.listarConcluidas());
  }
}
