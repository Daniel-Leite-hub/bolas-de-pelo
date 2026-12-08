import { criarEstrategiaIA, type EstrategiaIA } from "../ai";
import { Esquadrao } from "../battle/Esquadrao";
import { FuriaEffect } from "../effects";
import type { Gato } from "../entities/Gato";
import { BatalhaInvalidaError } from "../exceptions";
import type { PetiscoReliquia } from "../items/PetiscoReliquia";
import { criarTerrenoPorCodigo, type CodigoTerreno, type TerrenoCidade } from "../territories";
import type {
  CodigoEstrategiaIA,
  ControladorGato,
  EventoCombate,
  EventoVizinhanca,
  GeradorAleatorio,
  PeriodoDia,
} from "../types/CombateTypes";
import { ModoBatalha } from "./ModoBatalha";

export type SubformatoMultiplayer =
  | "pvp_solo"
  | "pvp_equipe"
  | "coop_equipe"
  | "simulacao_equipe";

export interface OpcoesVizinhanca {
  readonly ativa: boolean;
  readonly rodadaInicial?: number;
  readonly cooldownRodadas?: number;
  readonly limiteEventosPorPartida?: number;
  readonly proibirRepeticaoConsecutiva?: boolean;
}

export type MotivoVizinhancaIndisponivel =
  | "desativada"
  | "batalha_encerrada"
  | "rodada_inicial"
  | "cooldown"
  | "limite_atingido";

export interface StatusVizinhanca {
  readonly ativa: boolean;
  readonly disponivelAgora: boolean;
  readonly motivoIndisponivel: MotivoVizinhancaIndisponivel | null;
  readonly rodadasRestantes: number;
  readonly eventosUsados: number;
  readonly limiteEventos: number;
  readonly ultimoEvento: EventoVizinhanca | null;
}

export interface OpcoesModoMultiplayer {
  readonly subformato: SubformatoMultiplayer;
  readonly esquadraoA: Esquadrao;
  readonly esquadraoB: Esquadrao;
  readonly terreno?: TerrenoCidade;
  readonly codigoTerreno?: CodigoTerreno;
  readonly periodoInicial?: PeriodoDia;
  readonly controladoresCustomizados?: ReadonlyMap<number, ControladorGato>;
  readonly estrategiaTimeA?: CodigoEstrategiaIA;
  readonly estrategiaTimeB?: CodigoEstrategiaIA;
  readonly reliquiasA?: readonly PetiscoReliquia[];
  readonly reliquiasB?: readonly PetiscoReliquia[];
  readonly vizinhanca?: OpcoesVizinhanca;
  readonly geradorAleatorio?: GeradorAleatorio;
}

/**
 * Modo 4: **Arena Multiplayer (Solo 1v1 e Equipe 2×2 — Local, Co-op, Simulação e Online)**.
 * - `pvp_solo`: 1v1 entre Jogador 1 e Jogador 2.
 * - `pvp_equipe`: Briga de Gangues 2×2 (1v1 de esquadrões ou 2v2 jogadores dividindo gatos).
 * - `coop_equipe`: 2 a 4 jogadores dividindo o mesmo esquadrão 2×2 contra Gangue IA / Don Bigode!
 * - `simulacao_equipe`: IA vs IA em equipe com estratégias configuráveis (homenagem aos Gambits de FFXII).
 *
 * Também expõe `aplicarEventoVizinhanca(...)` pronto para a sala Online com votação da plateia (`CanalPartida`).
 */
export class ModoMultiplayer extends ModoBatalha {
  public static readonly RODADA_INICIAL_VIZINHANCA_PADRAO = 2;
  public static readonly COOLDOWN_VIZINHANCA_PADRAO = 2;
  public static readonly LIMITE_EVENTOS_VIZINHANCA_PADRAO = 3;

  private readonly _subformato: SubformatoMultiplayer;
  private readonly _vizinhancaAtiva: boolean;
  private readonly _rodadaInicialVizinhanca: number;
  private readonly _cooldownRodadasVizinhanca: number;
  private readonly _limiteEventosVizinhanca: number;
  private readonly _proibirRepeticaoConsecutiva: boolean;

  private _ultimaRodadaVizinhanca: number | null = null;
  private _eventosVizinhancaUsados: number = 0;
  private _ultimoEventoVizinhanca: EventoVizinhanca | null = null;

  constructor(opcoes: OpcoesModoMultiplayer) {
    ModoMultiplayer.validarTamanhos(opcoes.subformato, opcoes.esquadraoA, opcoes.esquadraoB);

    const terreno =
      opcoes.terreno ??
      criarTerrenoPorCodigo(opcoes.codigoTerreno ?? "area_gramada", {
        ...(opcoes.periodoInicial ? { periodoInicial: opcoes.periodoInicial } : {}),
        ...(opcoes.geradorAleatorio ? { geradorAleatorio: opcoes.geradorAleatorio } : {}),
      });

    const controladores =
      opcoes.controladoresCustomizados ??
      ModoMultiplayer.montarControladoresPadrao(
        opcoes.subformato,
        opcoes.esquadraoA,
        opcoes.esquadraoB
      );

    const estrategias = new Map<number, EstrategiaIA>();
    if (opcoes.estrategiaTimeA) {
      for (const gato of opcoes.esquadraoA.membros) {
        estrategias.set(gato.id, criarEstrategiaIA(opcoes.estrategiaTimeA));
      }
    }
    if (opcoes.estrategiaTimeB) {
      for (const gato of opcoes.esquadraoB.membros) {
        estrategias.set(gato.id, criarEstrategiaIA(opcoes.estrategiaTimeB));
      }
    }

    const reliquiasA = Array.from(
      new Map((opcoes.reliquiasA ?? []).map((rel) => [rel.codigo, rel])).values()
    );
    const reliquiasB = Array.from(
      new Map((opcoes.reliquiasB ?? []).map((rel) => [rel.codigo, rel])).values()
    );
    if (reliquiasA.length > 0) {
      const bonusA = reliquiasA.map((rel) => rel.bonusAtributos);
      for (const gato of opcoes.esquadraoA.membros) {
        gato.definirBonusReliquias(bonusA);
      }
    }
    if (reliquiasB.length > 0) {
      const bonusB = reliquiasB.map((rel) => rel.bonusAtributos);
      for (const gato of opcoes.esquadraoB.membros) {
        gato.definirBonusReliquias(bonusB);
      }
    }

    super({
      esquadraoA: opcoes.esquadraoA,
      esquadraoB: opcoes.esquadraoB,
      terreno,
      ...(reliquiasA.length > 0 ? { reliquiasA } : {}),
      ...(reliquiasB.length > 0 ? { reliquiasB } : {}),
      controladoresPorGato: controladores,
      estrategiasPorGato: estrategias,
      rodadaInicioTensao: opcoes.subformato === "pvp_solo" ? 6 : 8,
    });

    this._subformato = opcoes.subformato;
    const cfgViz = opcoes.vizinhanca;
    this._vizinhancaAtiva = cfgViz?.ativa ?? false;
    this._rodadaInicialVizinhanca = Math.max(
      1,
      Math.floor(cfgViz?.rodadaInicial ?? ModoMultiplayer.RODADA_INICIAL_VIZINHANCA_PADRAO)
    );
    this._cooldownRodadasVizinhanca = Math.max(
      0,
      Math.floor(cfgViz?.cooldownRodadas ?? ModoMultiplayer.COOLDOWN_VIZINHANCA_PADRAO)
    );
    this._limiteEventosVizinhanca = Math.max(
      1,
      Math.floor(
        cfgViz?.limiteEventosPorPartida ?? ModoMultiplayer.LIMITE_EVENTOS_VIZINHANCA_PADRAO
      )
    );
    this._proibirRepeticaoConsecutiva = cfgViz?.proibirRepeticaoConsecutiva ?? true;
  }

  public get subformato(): SubformatoMultiplayer {
    return this._subformato;
  }

  public get nomeModo(): string {
    switch (this._subformato) {
      case "pvp_solo":
        return "Multiplayer Solo (PvP 1v1)";
      case "pvp_equipe":
        return "Multiplayer em Equipe (Briga de Gangues 2×2)";
      case "coop_equipe":
        return "Multiplayer Co-op (Esquadrão Unido vs IA)";
      case "simulacao_equipe":
        return "Simulação de Gangues (IA vs IA)";
    }
  }

  public get descricaoModo(): string {
    switch (this._subformato) {
      case "pvp_solo":
        return "Dois jogadores duelam 1 contra 1 usando Lente Humana como Radar do Bairro e Alerta de Ameaças.";
      case "pvp_equipe":
        return "Briga de Gangues 2×2 entre jogadores humanos, com cobertura de linha, Pulo em Bando e reposicionamento tático.";
      case "coop_equipe":
        return "De 2 a 4 jogadores assumem cada um o seu gato no mesmo Esquadrão 2×2 para vencer a gangue inimiga em equipe!";
      case "simulacao_equipe":
        return "Assista gangues completas se enfrentando com estratégias de IA configuráveis.";
    }
  }

  /**
   * Retorna um snapshot imutável do estado atual da **Vizinhança Interativa (Modo Festa)**
   * (ADR-017), permitindo à UI renderizar o botão `🎉 Vizinhança` sem nenhum `instanceof`.
   */
  public obterStatusVizinhanca(): StatusVizinhanca {
    if (!this._vizinhancaAtiva) {
      return {
        ativa: false,
        disponivelAgora: false,
        motivoIndisponivel: "desativada",
        rodadasRestantes: 0,
        eventosUsados: this._eventosVizinhancaUsados,
        limiteEventos: this._limiteEventosVizinhanca,
        ultimoEvento: this._ultimoEventoVizinhanca,
      };
    }

    if (this.encerrada) {
      return {
        ativa: true,
        disponivelAgora: false,
        motivoIndisponivel: "batalha_encerrada",
        rodadasRestantes: 0,
        eventosUsados: this._eventosVizinhancaUsados,
        limiteEventos: this._limiteEventosVizinhanca,
        ultimoEvento: this._ultimoEventoVizinhanca,
      };
    }

    if (this._eventosVizinhancaUsados >= this._limiteEventosVizinhanca) {
      return {
        ativa: true,
        disponivelAgora: false,
        motivoIndisponivel: "limite_atingido",
        rodadasRestantes: 0,
        eventosUsados: this._eventosVizinhancaUsados,
        limiteEventos: this._limiteEventosVizinhanca,
        ultimoEvento: this._ultimoEventoVizinhanca,
      };
    }

    if (this.rodadaAtual < this._rodadaInicialVizinhanca) {
      return {
        ativa: true,
        disponivelAgora: false,
        motivoIndisponivel: "rodada_inicial",
        rodadasRestantes: this._rodadaInicialVizinhanca - this.rodadaAtual,
        eventosUsados: this._eventosVizinhancaUsados,
        limiteEventos: this._limiteEventosVizinhanca,
        ultimoEvento: this._ultimoEventoVizinhanca,
      };
    }

    if (this._ultimaRodadaVizinhanca !== null) {
      const decorridas = this.rodadaAtual - this._ultimaRodadaVizinhanca;
      if (decorridas < this._cooldownRodadasVizinhanca) {
        return {
          ativa: true,
          disponivelAgora: false,
          motivoIndisponivel: "cooldown",
          rodadasRestantes: this._cooldownRodadasVizinhanca - decorridas,
          eventosUsados: this._eventosVizinhancaUsados,
          limiteEventos: this._limiteEventosVizinhanca,
          ultimoEvento: this._ultimoEventoVizinhanca,
        };
      }
    }

    return {
      ativa: true,
      disponivelAgora: true,
      motivoIndisponivel: null,
      rodadasRestantes: 0,
      eventosUsados: this._eventosVizinhancaUsados,
      limiteEventos: this._limiteEventosVizinhanca,
      ultimoEvento: this._ultimoEventoVizinhanca,
    };
  }

  /**
   * Aplica um evento votado pela plateia (**Vizinhança Interativa**) ou Modo Festa,
   * respeitando integralmente as travas de cadência da ADR-017 (Rodada 2, cooldown 2r,
   * teto 3/3 e proibição de repetição consecutiva).
   */
  public aplicarEventoVizinhanca(evento: EventoVizinhanca): EventoCombate[] {
    if (this.encerrada) {
      throw new BatalhaInvalidaError(
        "Não é possível disparar evento da vizinhança em batalha encerrada."
      );
    }
    if (!this._vizinhancaAtiva) {
      throw new BatalhaInvalidaError(
        "A Vizinhança Interativa (Modo Festa) não está ativada nesta partida."
      );
    }
    if (this._eventosVizinhancaUsados >= this._limiteEventosVizinhanca) {
      throw new BatalhaInvalidaError(
        `Limite de ${this._limiteEventosVizinhanca} eventos da Vizinhança Interativa já foi atingido nesta partida.`
      );
    }
    if (this.rodadaAtual < this._rodadaInicialVizinhanca) {
      throw new BatalhaInvalidaError(
        `A Vizinhança Interativa só é liberada a partir da Rodada ${this._rodadaInicialVizinhanca} (rodada atual: ${this.rodadaAtual}).`
      );
    }
    if (
      this._ultimaRodadaVizinhanca !== null &&
      this.rodadaAtual - this._ultimaRodadaVizinhanca < this._cooldownRodadasVizinhanca
    ) {
      const faltam =
        this._cooldownRodadasVizinhanca - (this.rodadaAtual - this._ultimaRodadaVizinhanca);
      throw new BatalhaInvalidaError(
        `A Vizinhança Interativa está em recarga: aguarde mais ${faltam} rodada(s) para o próximo evento.`
      );
    }
    if (this._proibirRepeticaoConsecutiva && this._ultimoEventoVizinhanca === evento) {
      throw new BatalhaInvalidaError(
        `Não é permitido repetir o evento "${evento}" duas vezes seguidas na Vizinhança Interativa.`
      );
    }

    this._ultimaRodadaVizinhanca = this.rodadaAtual;
    this._eventosVizinhancaUsados += 1;
    this._ultimoEventoVizinhanca = evento;

    const gerados: EventoCombate[] = [];
    const todosVivos = this.listarTodosOsGatos().filter((g) => g.estaVivo());

    switch (evento) {
      case "soltar_cachorro": {
        const aviso: EventoCombate = {
          tipo: "VIZINHANCA",
          atorId: 0,
          atorNome: "Vizinhança Interativa",
          mensagem: "VOTO DA VIZINHANÇA: Alguém abriu o portão e o cachorro latiu para toda a Infantaria!",
          mensagemHumana: "O cachorro da rua começou a latir no portão assustando os gatos da frente!",
        };
        gerados.push(aviso);
        this.registrarEventoExterno(aviso);

        const posicoesAntes = this.capturarPosicoesEsquadroes();
        for (const gato of todosVivos.filter((g) => g.posicao === "infantaria")) {
          const susto = gato.reagirAoSusto("Latido da Vizinhança", 1);
          gerados.push(susto);
          this.registrarEventoExterno(susto);
        }
        for (const evRebalance of this.rebalancearEsquadroesAposDeslocamento(posicoesAntes)) {
          gerados.push(evRebalance);
          this.registrarEventoExterno(evRebalance);
        }
        break;
      }

      case "jogar_sardinha": {
        const aviso: EventoCombate = {
          tipo: "VIZINHANCA",
          atorId: 0,
          atorNome: "Vizinhança Interativa",
          mensagem: "VOTO DA VIZINHANÇA: Choveu sardinha da janela! Todos os gatos vivos recuperaram +10 HP e ganharam +1 pt!",
          mensagemHumana: "Um vizinho jogou petiscos da sacada e os gatos fizeram festa!",
        };
        gerados.push(aviso);
        for (const gato of todosVivos) {
          gato.recuperarVida(10);
          gato.ganharPontosHabilidade(1);
        }
        this.registrarEventoExterno(aviso);
        break;
      }

      case "pancada_chuva": {
        const aviso: EventoCombate = {
          tipo: "VIZINHANCA",
          atorId: 0,
          atorNome: "Vizinhança Interativa",
          mensagem: "VOTO DA VIZINHANÇA: Pancada de chuva rápida! Lavou Arranhado de todos os gatos e deixou a Infantaria Arrepiada de frio!",
          mensagemHumana: "Caiu uma garoa de verão — os gatos chacoalharam o pelo furiosos!",
        };
        gerados.push(aviso);
        for (const gato of todosVivos) {
          gato.removerEfeitoPorId("sangramento");
          if (gato.posicao === "infantaria") {
            gato.aplicarEfeito(new FuriaEffect(1, 0.3));
          }
        }
        this.registrarEventoExterno(aviso);
        break;
      }

      case "virar_horario": {
        const virada = this.terreno.ciclo.alternarManualmente();
        gerados.push(virada);
        this.registrarEventoExterno(virada);
        break;
      }
    }

    return gerados;
  }

  private static validarTamanhos(
    subformato: SubformatoMultiplayer,
    esquadraoA: Esquadrao,
    esquadraoB: Esquadrao
  ): void {
    if (subformato === "pvp_solo") {
      if (esquadraoA.membros.length !== 1 || esquadraoB.membros.length !== 1) {
        throw new BatalhaInvalidaError(
          "O Multiplayer Solo (PvP 1v1) exige exatamente 1 gato em cada lado."
        );
      }
      return;
    }

    if (esquadraoA.membros.length < 2 || esquadraoB.membros.length < 1) {
      throw new BatalhaInvalidaError(
        "O Multiplayer em Equipe exige ao menos 2 gatos no Esquadrão A e ao menos 1 adversário no Esquadrão B."
      );
    }
  }

  private static montarControladoresPadrao(
    subformato: SubformatoMultiplayer,
    esquadraoA: Esquadrao,
    esquadraoB: Esquadrao
  ): Map<number, ControladorGato> {
    const mapa = new Map<number, ControladorGato>();
    const jogadoresHumanos: readonly ControladorGato[] = [
      "jogador_1",
      "jogador_2",
      "jogador_3",
      "jogador_4",
    ];

    switch (subformato) {
      case "pvp_solo":
      case "pvp_equipe": {
        for (const gato of esquadraoA.membros) {
          mapa.set(gato.id, "jogador_1");
        }
        for (const gato of esquadraoB.membros) {
          mapa.set(gato.id, "jogador_2");
        }
        break;
      }

      case "coop_equipe": {
        esquadraoA.membros.forEach((gato: Gato, indice: number) => {
          const controlador = jogadoresHumanos[indice % jogadoresHumanos.length] ?? "jogador_1";
          mapa.set(gato.id, controlador);
        });
        for (const gato of esquadraoB.membros) {
          mapa.set(gato.id, "ia");
        }
        break;
      }

      case "simulacao_equipe": {
        for (const gato of esquadraoA.membros) {
          mapa.set(gato.id, "ia");
        }
        for (const gato of esquadraoB.membros) {
          mapa.set(gato.id, "ia");
        }
        break;
      }
    }

    return mapa;
  }
}
