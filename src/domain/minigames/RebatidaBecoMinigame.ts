import { AvaliadorJanelaTiming } from "./AvaliadorJanelaTiming";
import { MinigameBairro } from "./MinigameBairro";
import type {
  BonusPreLuta,
  ComandoMinigame,
  EventoMinigame,
  OpcoesMinigame,
  RankMinigame,
  SnapshotRebatidaBeco,
  TipoArremessoRebatida,
} from "./MinigameTypes";

interface DefinicaoArremesso {
  readonly tipo: TipoArremessoRebatida;
  readonly zonaInicial: 0 | 1 | 2;
  readonly zonaFinal: 0 | 1 | 2;
  readonly duracaoVooMs: number;
}

const SEQUENCIA_ARREMESSOS: readonly DefinicaoArremesso[] = [
  { tipo: "reta", zonaInicial: 1, zonaFinal: 1, duracaoVooMs: 1300 },
  { tipo: "reta", zonaInicial: 0, zonaFinal: 0, duracaoVooMs: 1250 },
  { tipo: "folha_seca", zonaInicial: 2, zonaFinal: 2, duracaoVooMs: 1600 },
  { tipo: "curva_vento", zonaInicial: 0, zonaFinal: 1, duracaoVooMs: 1500 },
  { tipo: "reta", zonaInicial: 2, zonaFinal: 2, duracaoVooMs: 1150 },
  { tipo: "folha_seca", zonaInicial: 0, zonaFinal: 0, duracaoVooMs: 1550 },
  { tipo: "curva_vento", zonaInicial: 2, zonaFinal: 1, duracaoVooMs: 1450 },
  { tipo: "curva_vento", zonaInicial: 1, zonaFinal: 0, duracaoVooMs: 1350 },
];

/**
 * Minigame 4 (`area_gramada`): **Rebatida de Beco** (*Batting Center* — *Yakuza*).
 * 8 arremessos determinísticos em 3 zonas (*Alta / Média / Baixa*) com 3 trajetórias
 * telegrafadas (*Reta*, *Folha Seca* lenta no meio e *Curva de Vento* que muda 1 zona).
 */
export class RebatidaBecoMinigame extends MinigameBairro {
  public static readonly DURACAO_MS = 32_000;
  public static readonly LIMIAR_RANK_A = 1000;
  public static readonly LIMIAR_RANK_S = 1700;
  public static readonly TITULO_RANK_S = "Batedor do Beco";
  public static readonly TOTAL_ARREMESSOS = SEQUENCIA_ARREMESSOS.length;
  public static readonly SWEET_SPOT_VOO = 0.88;

  private static readonly DURACAO_TELEGRAFO_MS = 700;
  private static readonly DURACAO_RESULTADO_MS = 600;
  private static readonly TOLERANCIA_PERFEITO = 0.085;
  private static readonly TOLERANCIA_BOM = 0.2;

  private readonly _avaliador: AvaliadorJanelaTiming;
  private _indiceArremesso: number = 0;
  private _faseArremesso: "telegrafo" | "voo" | "resultado" = "telegrafo";
  private _tempoNaFaseMs: number = 0;
  private _zonaMira: 0 | 1 | 2 = 1;
  private _progressoVoo: number = 0;
  private _jaRebateuArremessoAtual: boolean = false;
  private _ultimoResultado: "home_run" | "rebateu" | "no_vento" | null = null;
  private _homeRuns: number = 0;
  private _rebatidas: number = 0;

  constructor(opcoes: OpcoesMinigame = {}) {
    super({
      id: "mini_rebatida_beco",
      terreno: "area_gramada",
      duracaoTotalMs: RebatidaBecoMinigame.DURACAO_MS,
      limiarRankA: RebatidaBecoMinigame.LIMIAR_RANK_A,
      limiarRankS: RebatidaBecoMinigame.LIMIAR_RANK_S,
      tituloRankS: RebatidaBecoMinigame.TITULO_RANK_S,
      opcoes,
    });
    this._avaliador = new AvaliadorJanelaTiming(
      RebatidaBecoMinigame.TOLERANCIA_PERFEITO,
      RebatidaBecoMinigame.TOLERANCIA_BOM
    );
  }

  protected override aoIniciar(): EventoMinigame[] {
    this._indiceArremesso = 0;
    this._faseArremesso = "telegrafo";
    this._tempoNaFaseMs = 0;
    this._zonaMira = 1;
    this._progressoVoo = 0;
    this._jaRebateuArremessoAtual = false;
    this._ultimoResultado = null;
    this._homeRuns = 0;
    this._rebatidas = 0;
    return [];
  }

  protected override aoAvancarTempo(deltaMs: number): EventoMinigame[] {
    const eventos: EventoMinigame[] = [];
    const arremesso = this.obterArremessoAtual();
    this._tempoNaFaseMs += deltaMs;

    if (this._faseArremesso === "telegrafo") {
      if (this._tempoNaFaseMs >= RebatidaBecoMinigame.DURACAO_TELEGRAFO_MS) {
        this._faseArremesso = "voo";
        this._tempoNaFaseMs = 0;
        this._progressoVoo = 0;
        this._jaRebateuArremessoAtual = false;
      }
    } else if (this._faseArremesso === "voo") {
      const fracaoTempo = Math.min(1, this._tempoNaFaseMs / arremesso.duracaoVooMs);
      this._progressoVoo = this.calcularProgressoCurva(arremesso.tipo, fracaoTempo);

      if (fracaoTempo >= 1) {
        if (!this._jaRebateuArremessoAtual) {
          this._ultimoResultado = "no_vento";
          this.registrarErro(0);
          this.definirCamadaEspecial(false);
          eventos.push(
            this.criarEvento(
              "erro",
              0,
              "NO VENTO! A bolinha passou zunindo pelo varal!",
              "Deixou a bolinha passar direto!",
              "sfx_mini_erro"
            )
          );
        }
        this._faseArremesso = "resultado";
        this._tempoNaFaseMs = 0;
      }
    } else if (this._faseArremesso === "resultado") {
      if (this._tempoNaFaseMs >= RebatidaBecoMinigame.DURACAO_RESULTADO_MS) {
        if (this._indiceArremesso >= SEQUENCIA_ARREMESSOS.length - 1) {
          this.concluirAntecipadamente();
        } else {
          this._indiceArremesso += 1;
          this._faseArremesso = "telegrafo";
          this._tempoNaFaseMs = 0;
          this._progressoVoo = 0;
          this._jaRebateuArremessoAtual = false;
        }
      }
    }

    return eventos;
  }

  protected override aoProcessarComando(comando: ComandoMinigame): EventoMinigame[] {
    if (comando === "faixa_0") {
      this._zonaMira = 0;
      return [];
    }
    if (comando === "faixa_1") {
      this._zonaMira = 1;
      return [];
    }
    if (comando === "faixa_2") {
      this._zonaMira = 2;
      return [];
    }
    if (comando === "direcao_cima" && this._zonaMira > 0) {
      this._zonaMira = (this._zonaMira - 1) as 0 | 1 | 2;
      return [];
    }
    if (comando === "direcao_baixo" && this._zonaMira < 2) {
      this._zonaMira = (this._zonaMira + 1) as 0 | 1 | 2;
      return [];
    }

    if (comando !== "acao_principal" && comando !== "especial") {
      return [];
    }

    if (this._faseArremesso !== "voo" || this._jaRebateuArremessoAtual) {
      return [];
    }

    this._jaRebateuArremessoAtual = true;
    const arremesso = this.obterArremessoAtual();
    const zonaCorreta = this._zonaMira === arremesso.zonaFinal;
    const timing = this._avaliador.avaliarPosicao(
      this._progressoVoo,
      RebatidaBecoMinigame.SWEET_SPOT_VOO
    );

    this._faseArremesso = "resultado";
    this._tempoNaFaseMs = 0;

    if (!zonaCorreta || timing === "erro") {
      this._ultimoResultado = "no_vento";
      this.registrarErro(0);
      this.definirCamadaEspecial(false);
      return [
        this.criarEvento(
          "erro",
          0,
          !zonaCorreta
            ? "NO VENTO! A mira estava na altura errada da trajetória!"
            : "NO VENTO! Patada fora do encaixe do anel!",
          "Errou a patada na bolinha de papel!",
          "sfx_mini_erro"
        ),
      ];
    }

    if (timing === "perfeito") {
      this._homeRuns += 1;
      this._ultimoResultado = "home_run";
      const pts = this.registrarAcerto("perfeito", 300 + Math.min(this.combo, 7) * 25);
      this.definirCamadaEspecial(this.combo >= 3);
      return [
        this.criarEvento(
          "acerto_perfeito",
          pts,
          `HOME RUN FELINO!! Alvo do varal derrubado em órbita! (+${pts})`,
          `Rebatida perfeita! A bolinha acertou a lata lá no varal! (+${pts})`,
          "sfx_homerun_patada"
        ),
      ];
    }

    this._rebatidas += 1;
    this._ultimoResultado = "rebateu";
    const pts = this.registrarAcerto("bom", 150 + Math.min(this.combo, 7) * 10);
    this.definirCamadaEspecial(this.combo >= 3);
    return [
      this.criarEvento(
        "acerto_bom",
        pts,
        `REBATEU! Patada limpa pelo corredor gramado! (+${pts})`,
        `Boa rebatida na bolinha! (+${pts})`,
        "sfx_mini_hit_bom"
      ),
    ];
  }

  protected override obterSnapshotEspecifico(): SnapshotRebatidaBeco {
    const arremesso = this.obterArremessoAtual();
    const zonaAtualBola =
      arremesso.tipo === "curva_vento" && this._progressoVoo >= 0.45
        ? arremesso.zonaFinal
        : arremesso.zonaInicial;

    return {
      minigameId: "mini_rebatida_beco",
      arremessoNumero: this._indiceArremesso + 1,
      totalArremessos: SEQUENCIA_ARREMESSOS.length,
      faseArremesso: this._faseArremesso,
      tipoArremesso: arremesso.tipo,
      zonaMira: this._zonaMira,
      zonaInicialBola: arremesso.zonaInicial,
      zonaAtualBola,
      zonaFinalBola: arremesso.zonaFinal,
      progressoVoo: Number(this._progressoVoo.toFixed(3)),
      jaRebateuArremessoAtual: this._jaRebateuArremessoAtual,
      ultimoResultado: this._ultimoResultado,
      homeRuns: this._homeRuns,
      rebatidas: this._rebatidas,
    };
  }

  protected override criarBonusPreLuta(rank: RankMinigame): BonusPreLuta {
    if (rank === "S") {
      return {
        origemId: "mini_rebatida_beco",
        rankOrigem: "S",
        nome: "Mira de Home Run (Rank S)",
        descricaoFelina: "+1 Ponto de Garra inicial em todos os 4 aliados!",
        descricaoHumana: "Todos os 4 gatos começam com reflexo afiado (+1 Garra)!",
        pontosGarraExtras: { escopo: "esquadrao", quantidade: 1 },
      };
    }
    if (rank === "A") {
      return {
        origemId: "mini_rebatida_beco",
        rankOrigem: "A",
        nome: "Mira de Home Run (Rank A)",
        descricaoFelina: "+1 Ponto de Garra inicial em 2 aliados!",
        descricaoHumana: "Dois gatos do grupo começam com +1 Ponto de Garra.",
        pontosGarraExtras: { escopo: "dois_aliados", quantidade: 1 },
      };
    }
    return {
      origemId: "mini_rebatida_beco",
      rankOrigem: "B",
      nome: "Mira de Home Run (Rank B)",
      descricaoFelina: "+1 Ponto de Garra inicial no Líder!",
      descricaoHumana: "O líder começa com +1 Ponto de Garra.",
      pontosGarraExtras: { escopo: "lider", quantidade: 1 },
    };
  }

  private obterArremessoAtual(): DefinicaoArremesso {
    return SEQUENCIA_ARREMESSOS[this._indiceArremesso] ?? SEQUENCIA_ARREMESSOS[0]!;
  }

  private calcularProgressoCurva(tipo: TipoArremessoRebatida, t: number): number {
    if (tipo === "folha_seca") {
      // Desacelera no trecho intermediário e acelera no final (efeito folha seca)
      return t + 0.14 * Math.sin(t * Math.PI * 2) * (1 - t);
    }
    return t;
  }
}
