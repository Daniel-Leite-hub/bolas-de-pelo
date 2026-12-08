import type { Esquadrao } from "../battle/Esquadrao";
import type { SnapshotEstadoTreinoGato } from "../entities";
import { BatalhaInvalidaError, ValidacaoDominioError } from "../exceptions";
import type { PetiscoReliquia } from "../items";
import { FabricaMinigames, type ResultadoMinigame } from "../minigames";
import type { CenaNarrativa } from "../narrative";
import {
  FabricaMissoesSecundarias,
  type CodigoMissaoSecundaria,
  type GerenciadorMissoes,
  type MissaoSecundaria,
  type ResultadoAceiteMissao,
  type ResultadoEntregaMissao,
} from "../quests";
import { criarTerrenoPorCodigo } from "../territories";
import type { GeradorAleatorio } from "../types/CombateTypes";
import { BatalhaMissaoSecundaria } from "./CatalogoAtosCampanha";
import type {
  ControladorBonusPreLuta,
  ResultadoOfertaBonusPreLuta,
} from "./ControladorBonusPreLuta";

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
 * Subcontrolador das **5 Missões Secundárias (*Causos do Quarteirão*)** dentro da Campanha:
 * encapsula entrega/cura, integração com minigames da campanha, treino tático opcional
 * (`side_grama_desforra_varal` com checkpoint Memento) e Trégua de Chrono.
 */
export class ControladorMissoesCampanha {
  private readonly _esquadrao: Esquadrao;
  private readonly _missoes: GerenciadorMissoes;
  private readonly _bonusPreLuta: ControladorBonusPreLuta;
  private readonly _geradorAleatorio: GeradorAleatorio;

  private _batalhaMissaoAtual: BatalhaMissaoSecundaria | null = null;
  private _checkpointTreino: Map<number, SnapshotEstadoTreinoGato> | null = null;

  constructor(
    esquadrao: Esquadrao,
    missoes: GerenciadorMissoes,
    bonusPreLuta: ControladorBonusPreLuta,
    geradorAleatorio: GeradorAleatorio
  ) {
    this._esquadrao = esquadrao;
    this._missoes = missoes;
    this._bonusPreLuta = bonusPreLuta;
    this._geradorAleatorio = geradorAleatorio;
  }

  public get batalhaMissaoAtual(): BatalhaMissaoSecundaria | null {
    return this._batalhaMissaoAtual;
  }

  public aceitar(id: CodigoMissaoSecundaria): ResultadoAceiteMissao {
    return this._missoes.aceitarMissao(id);
  }

  public entregar(
    id: CodigoMissaoSecundaria,
    substituirBonusSeOcupado?: boolean,
    ignorarOfertaBonus: boolean = false
  ): ResultadoEntregaMissaoCampanha {
    const entrega = this._missoes.entregarMissao(id);

    let curaTotalAplicada = false;
    if (entrega.recompensa.curaTotalEsquadrao) {
      for (const gato of this._esquadrao.membros) {
        gato.restaurarParaNovaBatalha();
      }
      curaTotalAplicada = true;
    }

    const bonusStatus =
      !ignorarOfertaBonus && entrega.bonusPreLuta
        ? this._bonusPreLuta.oferecer(entrega.bonusPreLuta, substituirBonusSeOcupado)
        : null;

    return {
      entrega,
      curaTotalAplicada,
      bonusStatus,
    };
  }

  public registrarResultadoMinigame(
    resultado: ResultadoMinigame,
    atosConcluidos: number,
    opcoes: {
      readonly substituirBonusSeOcupado?: boolean;
      readonly entregarMissaoAutomaticamente?: boolean;
    } = {}
  ): ResultadoMinigameCampanha {
    const def = FabricaMinigames.obterDefinicao(resultado.minigameId);
    if (atosConcluidos < def.atoMinimoCampanha) {
      throw new ValidacaoDominioError(
        `O minigame "${def.nomeHumano}" só desbloqueia na Campanha após vencer o Ato ${def.atoMinimoCampanha}.`
      );
    }

    const bonusStatus = this._bonusPreLuta.oferecer(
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
            this.entregar(missao.id, opcoes.substituirBonusSeOcupado, mesmoBonusDoMinigame)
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

  public iniciarDesforraVaral(
    reliquiasEquipadas: readonly PetiscoReliquia[]
  ): BatalhaMissaoSecundaria {
    const missao = this._missoes.obterMissao("side_grama_desforra_varal");
    if (missao.estado !== "ativa") {
      throw new ValidacaoDominioError(
        `Aceite a missão "${missao.tituloHumano}" antes de iniciar o treino no gramado (estado: ${missao.estado}).`
      );
    }

    const checkpoint = new Map<number, SnapshotEstadoTreinoGato>();
    for (const gato of this._esquadrao.membros) {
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
      esquadraoA: this._esquadrao,
      esquadraoB: inimigos,
      terreno,
      reliquiasA: reliquiasEquipadas,
      restaurarGatosAoIniciar: false,
      rodadaInicioTensao: 8,
    });

    this._batalhaMissaoAtual = batalha;
    return batalha;
  }

  public concluirDesforraVaral(
    opcoes: {
      readonly substituirBonusSeOcupado?: boolean;
      readonly entregarAutomaticamente?: boolean;
    } = {}
  ): ResultadoCombateDesforraVaral {
    if (!this._batalhaMissaoAtual) {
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
    const aliadosCaidos = this._esquadrao.membros.filter((g) => !g.estaVivo()).length;

    const checkpoint = this._checkpointTreino;
    this._batalhaMissaoAtual = null;
    this._checkpointTreino = null;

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
        for (const gato of this._esquadrao.membros) {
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
      entregaAutomatica = this.entregar(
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

  public concluirTreguaChrono(
    opcoes: { readonly entregarAutomaticamente?: boolean } = {}
  ): ResultadoEntregaMissaoCampanha | null {
    const missao = this._missoes.obterMissao("side_quintal_tregua_cerbero");
    if (missao.estado !== "ativa") {
      throw new ValidacaoDominioError(
        `Aceite a missão "${missao.tituloHumano}" antes de selar o pacto com Chrono (estado: ${missao.estado}).`
      );
    }

    this._missoes.registrarEvento({
      tipo: "interacao_narrativa_concluida",
      missaoId: "side_quintal_tregua_cerbero",
      etapaFinalAlcancada: true,
    });

    if (opcoes.entregarAutomaticamente ?? true) {
      return this.entregar("side_quintal_tregua_cerbero");
    }
    return null;
  }
}
