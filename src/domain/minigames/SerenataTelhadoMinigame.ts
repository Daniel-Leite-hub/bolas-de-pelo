import { AvaliadorJanelaTiming } from "./AvaliadorJanelaTiming";
import { MinigameBairro } from "./MinigameBairro";
import type {
  BonusPreLuta,
  ComandoMinigame,
  EventoMinigame,
  NotaSerenataVisivel,
  OpcoesMinigame,
  RankMinigame,
  SnapshotSerenataTelhado,
} from "./MinigameTypes";

interface NotaPartituraInterna {
  readonly id: number;
  readonly faixa: 0 | 1 | 2;
  readonly tempoAlvoMs: number;
  estado: "pendente" | "acertada" | "perdida";
}

/**
 * Partitura determinística de **26 notas** cravada na grade de `bgm_serenata_telhado`
 * (`90 BPM × 12 compassos = 32.000 ms`, `1 batida ≈ 666,67 ms`).
 */
const PARTITURA_SERENATA_MS: readonly { readonly tempoAlvoMs: number; readonly faixa: 0 | 1 | 2 }[] = [
  // 1ª metade (compassos 1–6: 0..16.000 ms — preparação lírica)
  { tempoAlvoMs: 2000, faixa: 0 },
  { tempoAlvoMs: 3000, faixa: 1 },
  { tempoAlvoMs: 4000, faixa: 2 },
  { tempoAlvoMs: 5333, faixa: 1 },
  { tempoAlvoMs: 6333, faixa: 0 },
  { tempoAlvoMs: 7333, faixa: 2 },
  { tempoAlvoMs: 8667, faixa: 0 },
  { tempoAlvoMs: 9667, faixa: 1 },
  { tempoAlvoMs: 10667, faixa: 1 },
  { tempoAlvoMs: 12000, faixa: 2 },
  { tempoAlvoMs: 13000, faixa: 0 },
  { tempoAlvoMs: 14333, faixa: 1 },
  { tempoAlvoMs: 15333, faixa: 2 },
  // 2ª metade (compassos 7–12: 16.000..32.000 ms — elegível ao Modo Paixão Felina 1,5×!)
  { tempoAlvoMs: 16667, faixa: 0 },
  { tempoAlvoMs: 17667, faixa: 2 },
  { tempoAlvoMs: 18667, faixa: 1 },
  { tempoAlvoMs: 19667, faixa: 0 },
  { tempoAlvoMs: 20667, faixa: 2 },
  { tempoAlvoMs: 21667, faixa: 1 },
  { tempoAlvoMs: 22667, faixa: 0 },
  { tempoAlvoMs: 23667, faixa: 1 },
  { tempoAlvoMs: 24667, faixa: 2 },
  { tempoAlvoMs: 26000, faixa: 0 },
  { tempoAlvoMs: 27000, faixa: 2 },
  { tempoAlvoMs: 28333, faixa: 1 },
  { tempoAlvoMs: 29667, faixa: 2 },
];

/**
 * Minigame 5 (`terreno_baldio`): **Serenata do Telhado** (*Karaoke / Baka Mitai* — *Yakuza*).
 * Trilho rítmico de 3 notas (*Miado Agudo / Ronrom Grave / Uivo Dramático*) em `32.000 ms`
 * sincronizado a `bgm_serenata_telhado` (`90 BPM × 12` compassos). Combo `≥ 5` na 2ª metade
 * ativa o **Modo Paixão Felina** (`1,5×` pontos + flashback P&B da tigela vazia); 4 erros
 * seguidos acendem a janela do vizinho (*"XÔ, GATO!"*, `-100` pts e quebra o Modo Paixão).
 */
export class SerenataTelhadoMinigame extends MinigameBairro {
  public static readonly DURACAO_MS = 32_000;
  public static readonly LIMIAR_RANK_A = 1400;
  public static readonly LIMIAR_RANK_S = 2400;
  public static readonly TITULO_RANK_S = "Pavarotti de Telhado";
  public static readonly INICIO_SEGUNDA_METADE_MS = 16_000;
  public static readonly COMBO_MODO_PAIXAO = 5;
  public static readonly ERROS_SEGUIDOS_VIZINHO = 4;

  private static readonly TOLERANCIA_PERFEITO_MS = 95;
  private static readonly TOLERANCIA_BOM_MS = 195;
  private static readonly JANELA_VISIBILIDADE_MS = 2400;
  private static readonly DURACAO_JANELA_VIZINHO_MS = 2200;

  private readonly _avaliador: AvaliadorJanelaTiming;
  private _notas: NotaPartituraInterna[] = [];
  private _modoPaixaoAtivo: boolean = false;
  private _errosSeguidos: number = 0;
  private _janelaVizinhoAcesaMs: number = 0;
  private _vezesVizinhoGritou: number = 0;
  private _notasAcertadas: number = 0;

  constructor(opcoes: OpcoesMinigame = {}) {
    super({
      id: "mini_serenata_telhado",
      terreno: "terreno_baldio",
      duracaoTotalMs: SerenataTelhadoMinigame.DURACAO_MS,
      limiarRankA: SerenataTelhadoMinigame.LIMIAR_RANK_A,
      limiarRankS: SerenataTelhadoMinigame.LIMIAR_RANK_S,
      tituloRankS: SerenataTelhadoMinigame.TITULO_RANK_S,
      opcoes,
    });
    this._avaliador = new AvaliadorJanelaTiming(
      SerenataTelhadoMinigame.TOLERANCIA_PERFEITO_MS,
      SerenataTelhadoMinigame.TOLERANCIA_BOM_MS
    );
  }

  public static obterPartitura(): readonly { readonly tempoAlvoMs: number; readonly faixa: 0 | 1 | 2 }[] {
    return PARTITURA_SERENATA_MS;
  }

  protected override aoIniciar(): EventoMinigame[] {
    this._notas = PARTITURA_SERENATA_MS.map((nota, idx) => ({
      id: idx + 1,
      faixa: nota.faixa,
      tempoAlvoMs: nota.tempoAlvoMs,
      estado: "pendente",
    }));
    this._modoPaixaoAtivo = false;
    this._errosSeguidos = 0;
    this._janelaVizinhoAcesaMs = 0;
    this._vezesVizinhoGritou = 0;
    this._notasAcertadas = 0;
    return [];
  }

  protected override aoAvancarTempo(deltaMs: number): EventoMinigame[] {
    const eventos: EventoMinigame[] = [];

    if (this._janelaVizinhoAcesaMs > 0) {
      this._janelaVizinhoAcesaMs = Math.max(0, this._janelaVizinhoAcesaMs - deltaMs);
    }

    const agora = this.tempoDecorridoMs;

    for (const nota of this._notas) {
      if (
        nota.estado === "pendente" &&
        agora - nota.tempoAlvoMs > SerenataTelhadoMinigame.TOLERANCIA_BOM_MS
      ) {
        nota.estado = "perdida";
        eventos.push(...this.contabilizarErroSerenata("Nota perdida na madrugada!"));
      }
    }

    // Ativa Modo Paixão automaticamente ao cruzar 16s já com combo >= 5
    if (
      !this._modoPaixaoAtivo &&
      agora >= SerenataTelhadoMinigame.INICIO_SEGUNDA_METADE_MS &&
      this.combo >= SerenataTelhadoMinigame.COMBO_MODO_PAIXAO
    ) {
      eventos.push(this.ativarModoPaixao());
    }

    return eventos;
  }

  protected override aoProcessarComando(comando: ComandoMinigame): EventoMinigame[] {
    let faixa: 0 | 1 | 2 | null = null;
    if (comando === "faixa_0") {
      faixa = 0;
    } else if (comando === "faixa_1") {
      faixa = 1;
    } else if (comando === "faixa_2") {
      faixa = 2;
    }

    if (faixa === null) {
      return [];
    }

    const agora = this.tempoDecorridoMs;
    const candidata = this.encontrarNotaMaisProxima(faixa, agora);

    if (!candidata) {
      return this.contabilizarErroSerenata("Miado desafinado fora do compasso!");
    }

    const diferencaMs = Math.abs(agora - candidata.tempoAlvoMs);
    const timing = this._avaliador.avaliar(diferencaMs);
    if (timing === "erro") {
      return this.contabilizarErroSerenata("Miado fora do tempo da partitura!");
    }

    candidata.estado = "acertada";
    this._errosSeguidos = 0;
    this._notasAcertadas += 1;

    const eventos: EventoMinigame[] = [];
    const base = timing === "perfeito" ? 100 : 65;
    const bonusCombo = Math.min(this.combo, 10) * (timing === "perfeito" ? 6 : 3);
    const multiplicador = this._modoPaixaoAtivo ? 1.5 : 1;
    const pontos = Math.round((base + bonusCombo) * multiplicador);
    const deltaPts = this.registrarAcerto(timing, pontos);

    eventos.push(
      this.criarEvento(
        timing === "perfeito" ? "acerto_perfeito" : "acerto_bom",
        deltaPts,
        timing === "perfeito"
          ? `NOTA LÍRICA PERFEITA! A lua cheia chora emocionada! (+${deltaPts})`
          : `Miado afinado sob o luar! (+${deltaPts})`,
        timing === "perfeito"
          ? `Miado dramático cravado no ritmo! (+${deltaPts})`
          : `Miado no muro às 2h da manhã! (+${deltaPts})`,
        timing === "perfeito" ? "sfx_mini_hit_perfeito" : "sfx_mini_hit_bom"
      )
    );

    if (
      !this._modoPaixaoAtivo &&
      agora >= SerenataTelhadoMinigame.INICIO_SEGUNDA_METADE_MS &&
      this.combo >= SerenataTelhadoMinigame.COMBO_MODO_PAIXAO
    ) {
      eventos.push(this.ativarModoPaixao());
    }

    return eventos;
  }

  protected override obterSnapshotEspecifico(): SnapshotSerenataTelhado {
    const agora = this.tempoDecorridoMs;
    const notasVisiveis: NotaSerenataVisivel[] = this._notas
      .filter((nota) => {
        const dist = nota.tempoAlvoMs - agora;
        return (
          dist <= SerenataTelhadoMinigame.JANELA_VISIBILIDADE_MS &&
          dist >= -SerenataTelhadoMinigame.TOLERANCIA_BOM_MS - 150
        );
      })
      .map((nota) => ({
        id: nota.id,
        faixa: nota.faixa,
        tempoAlvoMs: nota.tempoAlvoMs,
        distanciaMs: Math.round(nota.tempoAlvoMs - agora),
        estado: nota.estado,
      }));

    return {
      minigameId: "mini_serenata_telhado",
      tempoDecorridoMs: Math.round(agora),
      modoPaixaoAtivo: this._modoPaixaoAtivo,
      errosSeguidos: this._errosSeguidos,
      janelaVizinhoAcesaMs: this._janelaVizinhoAcesaMs,
      vezesVizinhoGritou: this._vezesVizinhoGritou,
      notasAcertadas: this._notasAcertadas,
      totalNotas: this._notas.length,
      notasVisiveis,
    };
  }

  protected override criarBonusPreLuta(rank: RankMinigame): BonusPreLuta {
    if (rank === "S") {
      return {
        origemId: "mini_serenata_telhado",
        rankOrigem: "S",
        nome: "Moral da Ópera (Rank S)",
        descricaoFelina: "Esquadrão inteiro começa com Pelo Blindado por 2 turnos efetivos!",
        descricaoHumana: "O grupo todo entra protegido e embalado pela serenata (2 turnos)!",
        escudoPeloTurnos: { escopo: "esquadrao", turnosEfetivos: 2 },
      };
    }
    if (rank === "A") {
      return {
        origemId: "mini_serenata_telhado",
        rankOrigem: "A",
        nome: "Moral da Ópera (Rank A)",
        descricaoFelina: "Esquadrão inteiro começa com Pelo Blindado por 1 turno efetivo!",
        descricaoHumana: "Todo o grupo começa protegido por 1 turno!",
        escudoPeloTurnos: { escopo: "esquadrao", turnosEfetivos: 1 },
      };
    }
    return {
      origemId: "mini_serenata_telhado",
      rankOrigem: "B",
      nome: "Moral da Ópera (Rank B)",
      descricaoFelina: "Líder começa com Pelo Blindado por 1 turno efetivo!",
      descricaoHumana: "O líder começa com Pelo Blindado por 1 turno.",
      escudoPeloTurnos: { escopo: "lider", turnosEfetivos: 1 },
    };
  }

  private encontrarNotaMaisProxima(
    faixa: 0 | 1 | 2,
    agoraMs: number
  ): NotaPartituraInterna | undefined {
    let melhor: NotaPartituraInterna | undefined;
    let menorDiff = Infinity;

    for (const nota of this._notas) {
      if (nota.estado !== "pendente" || nota.faixa !== faixa) {
        continue;
      }
      const diff = Math.abs(agoraMs - nota.tempoAlvoMs);
      if (diff <= SerenataTelhadoMinigame.TOLERANCIA_BOM_MS && diff < menorDiff) {
        menorDiff = diff;
        melhor = nota;
      }
    }

    return melhor;
  }

  private ativarModoPaixao(): EventoMinigame {
    this._modoPaixaoAtivo = true;
    this.definirCamadaEspecial(true);
    return this.criarEvento(
      "combo_especial",
      0,
      "MODO PAIXÃO FELINA!! Flashback da tigela vazia na chuva! Pontos 1,5×!",
      "Os 4 gatos estão fazendo pose dramática no muro sob a lua! Pontos 1,5×!",
      "sfx_mini_combo_fever"
    );
  }

  private contabilizarErroSerenata(motivo: string): EventoMinigame[] {
    this._errosSeguidos += 1;
    this.registrarErro(0);

    if (this._errosSeguidos >= SerenataTelhadoMinigame.ERROS_SEGUIDOS_VIZINHO) {
      this._errosSeguidos = 0;
      this._vezesVizinhoGritou += 1;
      this._janelaVizinhoAcesaMs = SerenataTelhadoMinigame.DURACAO_JANELA_VIZINHO_MS;
      this._modoPaixaoAtivo = false;
      this.definirCamadaEspecial(false);
      const deltaPts = this.adicionarPontos(-100);

      return [
        this.criarEvento(
          "vizinho_xo",
          deltaPts,
          'A LUZ DA JANELA ACENDEU! "XÔ, GATO!!" (-100 pts e fim do Modo Paixão!)',
          'O vizinho abriu a janela irritado: "XÔ, GATO! SÃO DUAS DA MANHÃ!" (-100 pts)',
          "sfx_vizinho_xo"
        ),
      ];
    }

    return [
      this.criarEvento("erro", 0, motivo, "Miou fora do tempo no muro!", "sfx_mini_erro"),
    ];
  }
}
