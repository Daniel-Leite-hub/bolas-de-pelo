import { AvaliadorJanelaTiming } from "./AvaliadorJanelaTiming";
import { MinigameBairro } from "./MinigameBairro";
import type {
  BonusPreLuta,
  ComandoMinigame,
  EventoMinigame,
  ExercicioAcademia,
  OpcoesMinigame,
  RankMinigame,
  SnapshotTreinoMalhado,
} from "./MinigameTypes";

const EXERCICIOS_SERIE: readonly ExercicioAcademia[] = [
  "supino_lata",
  "barra_muro",
  "agachamento_caixa",
];

const VELOCIDADE_CURSOR_POR_SERIE: readonly number[] = [0.78, 0.94, 1.12];

/**
 * Minigame 2 (`rua_das_casas`): **Templo do Ferro do Mestre Malhado** (*RIZAP Gym* — *Yakuza 6*).
 * 3 séries × 4 repetições (*Supino de Lata*, *Barra no Muro*, *Agachamento na Caixa*)
 * na cadência verde/dourada + clímax **`NO PAIN, NO SACHÊ!`** nos últimos 4s (ou ao completar
 * as 12 repetições) com Pose de Fisiculturismo de Anime (`+400` pts).
 */
export class TreinoMalhadoMinigame extends MinigameBairro {
  public static readonly DURACAO_MS = 30_000;
  public static readonly LIMIAR_RANK_A = 1300;
  public static readonly LIMIAR_RANK_S = 2100;
  public static readonly TITULO_RANK_S = "Gato Maromba";
  public static readonly TOTAL_SERIES = 3;
  public static readonly REPS_POR_SERIE = 4;

  private static readonly ALVO_CENTRO = 0.5;
  private static readonly TOLERANCIA_PERFEITO = 0.085;
  private static readonly TOLERANCIA_BOM = 0.21;
  private static readonly DURACAO_CAIMBRA_MS = 500;
  private static readonly LIMIAR_CLIMAX_MS = 4000;

  private readonly _avaliador: AvaliadorJanelaTiming;
  private _fase: "serie" | "climax_final" = "serie";
  private _serieAtual: 1 | 2 | 3 = 1;
  private _repeticaoAtual: number = 1;
  private _totalRepeticoesFeitas: number = 0;
  private _cursorPosicao: number = 0.15;
  private _direcaoCursor: 1 | -1 = 1;
  private _caimbraMs: number = 0;
  private _progressoClimax: number = 0;
  private _poseFinalAlcancada: boolean = false;

  constructor(opcoes: OpcoesMinigame = {}) {
    super({
      id: "mini_treino_malhado",
      terreno: "rua_das_casas",
      duracaoTotalMs: TreinoMalhadoMinigame.DURACAO_MS,
      limiarRankA: TreinoMalhadoMinigame.LIMIAR_RANK_A,
      limiarRankS: TreinoMalhadoMinigame.LIMIAR_RANK_S,
      tituloRankS: TreinoMalhadoMinigame.TITULO_RANK_S,
      opcoes,
    });
    this._avaliador = new AvaliadorJanelaTiming(
      TreinoMalhadoMinigame.TOLERANCIA_PERFEITO,
      TreinoMalhadoMinigame.TOLERANCIA_BOM
    );
  }

  protected override aoIniciar(): EventoMinigame[] {
    this._fase = "serie";
    this._serieAtual = 1;
    this._repeticaoAtual = 1;
    this._totalRepeticoesFeitas = 0;
    this._cursorPosicao = 0.15;
    this._direcaoCursor = 1;
    this._caimbraMs = 0;
    this._progressoClimax = 0;
    this._poseFinalAlcancada = false;
    return [];
  }

  protected override aoAvancarTempo(deltaMs: number): EventoMinigame[] {
    const eventos: EventoMinigame[] = [];

    if (this._caimbraMs > 0) {
      this._caimbraMs = Math.max(0, this._caimbraMs - deltaMs);
    }

    if (
      this._fase === "serie" &&
      this.tempoRestanteMs <= TreinoMalhadoMinigame.LIMIAR_CLIMAX_MS
    ) {
      eventos.push(this.ativarClimaxFinal());
    }

    if (this._fase === "serie") {
      const vel = VELOCIDADE_CURSOR_POR_SERIE[this._serieAtual - 1] ?? 0.9;
      this._cursorPosicao += this._direcaoCursor * vel * (deltaMs / 1000);
      if (this._cursorPosicao >= 1) {
        this._cursorPosicao = 1;
        this._direcaoCursor = -1;
      } else if (this._cursorPosicao <= 0) {
        this._cursorPosicao = 0;
        this._direcaoCursor = 1;
      }
    } else if (!this._poseFinalAlcancada) {
      // Decaimento leve exige cadência ativa de toques no clímax
      this._progressoClimax = Math.max(0, this._progressoClimax - 6 * (deltaMs / 1000));
    }

    return eventos;
  }

  protected override aoProcessarComando(comando: ComandoMinigame): EventoMinigame[] {
    if (comando !== "acao_principal" && comando !== "especial") {
      return [];
    }

    if (this._fase === "climax_final") {
      if (this._poseFinalAlcancada) {
        return [];
      }

      this._progressoClimax = Math.min(100, this._progressoClimax + 14);
      const ptsToque = this.registrarAcerto("bom", 25);

      if (this._progressoClimax >= 100) {
        this._poseFinalAlcancada = true;
        const ptsPose = this.registrarAcerto("perfeito", 400);
        return [
          this.criarEvento(
            "combo_especial",
            ptsToque + ptsPose,
            "NO PAIN, NO SACHÊ!! POSE DE FISICULTURISMO FELINO COM BRILHO DE ANIME! (+425)",
            "O gato esticou as costas inteirinhas num espreguiçamento monumental de respeito! (+425)",
            "sfx_peso_pose"
          ),
        ];
      }

      return [
        this.criarEvento(
          "acerto_bom",
          ptsToque,
          `FORÇA!! Erguendo a última repetição! (${Math.round(this._progressoClimax)}%)`,
          `Amassando pãozinho com determinação! (${Math.round(this._progressoClimax)}%)`,
          "sfx_mini_hit_bom"
        ),
      ];
    }

    if (this._caimbraMs > 0) {
      return [];
    }

    const avaliacao = this._avaliador.avaliarPosicao(
      this._cursorPosicao,
      TreinoMalhadoMinigame.ALVO_CENTRO
    );

    if (avaliacao === "erro") {
      this._caimbraMs = TreinoMalhadoMinigame.DURACAO_CAIMBRA_MS;
      this.registrarErro(0);
      return [
        this.criarEvento(
          "erro",
          0,
          "Câimbra de pata! Respira e pega o ritmo da barra!",
          "Errou o tempo e tropeçou no tapete — sacudindo a patinha...",
          "sfx_mini_erro"
        ),
      ];
    }

    const comboBonus = Math.min(this.combo, 8) * (avaliacao === "perfeito" ? 15 : 10);
    const pontosBase = avaliacao === "perfeito" ? 160 : 100;
    const deltaPts = this.registrarAcerto(avaliacao, pontosBase + comboBonus);

    this._totalRepeticoesFeitas += 1;
    const eventos: EventoMinigame[] = [
      this.criarEvento(
        avaliacao === "perfeito" ? "acerto_perfeito" : "acerto_bom",
        deltaPts,
        avaliacao === "perfeito"
          ? `CONTRAÇÃO PERFEITA! Mestre Malhado aprova! (+${deltaPts})`
          : `Boa repetição! Sente a fibra felina! (+${deltaPts})`,
        avaliacao === "perfeito"
          ? `Alongamento perfeito na calçada! (+${deltaPts})`
          : `Boa espreguiçada! (+${deltaPts})`,
        avaliacao === "perfeito" ? "sfx_mini_hit_perfeito" : "sfx_mini_hit_bom"
      ),
    ];

    if (this._repeticaoAtual < TreinoMalhadoMinigame.REPS_POR_SERIE) {
      this._repeticaoAtual += 1;
    } else if (this._serieAtual < TreinoMalhadoMinigame.TOTAL_SERIES) {
      this._serieAtual = (this._serieAtual + 1) as 1 | 2 | 3;
      this._repeticaoAtual = 1;
    } else {
      eventos.push(this.ativarClimaxFinal());
    }

    return eventos;
  }

  protected override obterSnapshotEspecifico(): SnapshotTreinoMalhado {
    return {
      minigameId: "mini_treino_malhado",
      fase: this._fase,
      serieAtual: this._serieAtual,
      exercicioAtual: EXERCICIOS_SERIE[this._serieAtual - 1] ?? "supino_lata",
      repeticaoAtual: this._repeticaoAtual,
      totalRepeticoesFeitas: this._totalRepeticoesFeitas,
      cursorPosicao: Number(this._cursorPosicao.toFixed(3)),
      alvoCentro: TreinoMalhadoMinigame.ALVO_CENTRO,
      toleranciaPerfeito: TreinoMalhadoMinigame.TOLERANCIA_PERFEITO,
      toleranciaBom: TreinoMalhadoMinigame.TOLERANCIA_BOM,
      caimbraMs: this._caimbraMs,
      progressoClimax: Math.round(this._progressoClimax),
      poseFinalAlcancada: this._poseFinalAlcancada,
    };
  }

  protected override criarBonusPreLuta(rank: RankMinigame): BonusPreLuta {
    if (rank === "S") {
      return {
        origemId: "mini_treino_malhado",
        rankOrigem: "S",
        nome: "Shape em Dia (Rank S)",
        descricaoFelina: "Esquadrão inteiro começa Arrepiado (Fúria) por 2 turnos efetivos!",
        descricaoHumana: "Todo o grupo entra com o pelo arrepiado e energia extra por 2 turnos!",
        furiaTurnos: { escopo: "esquadrao", turnosEfetivos: 2 },
      };
    }
    if (rank === "A") {
      return {
        origemId: "mini_treino_malhado",
        rankOrigem: "A",
        nome: "Shape em Dia (Rank A)",
        descricaoFelina: "Infantaria começa Arrepiada (Fúria) por 1 turno efetivo!",
        descricaoHumana: "A linha de frente entra super empolgada na luta!",
        furiaTurnos: { escopo: "infantaria", turnosEfetivos: 1 },
      };
    }
    return {
      origemId: "mini_treino_malhado",
      rankOrigem: "B",
      nome: "Shape em Dia (Rank B)",
      descricaoFelina: "Líder começa Arrepiado (Fúria) por 1 turno efetivo!",
      descricaoHumana: "O líder já entra na luta aquecido pelo treino!",
      furiaTurnos: { escopo: "lider", turnosEfetivos: 1 },
    };
  }

  private ativarClimaxFinal(): EventoMinigame {
    this._fase = "climax_final";
    this._caimbraMs = 0;
    this.definirCamadaEspecial(true);
    return this.criarEvento(
      "combo_especial",
      0,
      "ÚLTIMA REPETIÇÃO!! NO PAIN, NO SACHÊ! Aperte rápido para a Pose Suprema!",
      "Reta final do treino! Toque rápido para completar a pose!",
      "sfx_mini_combo_fever"
    );
  }
}
