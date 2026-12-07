import { MinigameBairro } from "./MinigameBairro";
import type {
  BonusPreLuta,
  ComandoMinigame,
  EventoMinigame,
  OpcoesMinigame,
  RankMinigame,
  SnapshotPescaCorrego,
  TipoOndulacaoCorrego,
  TipoPeixeCorrego,
} from "./MinigameTypes";

const ORDEM_PEIXES_CORREGO: readonly {
  readonly tipo: TipoPeixeCorrego;
  readonly nome: string;
  readonly pontos: number;
  readonly puxaoPeixe: number;
}[] = [
  { tipo: "lambari", nome: "Lambari Prateado", pontos: 320, puxaoPeixe: 0.1 },
  { tipo: "sardinha", nome: "Sardinha Fresca", pontos: 450, puxaoPeixe: 0.12 },
  { tipo: "sardinha", nome: "Sardinha Real", pontos: 480, puxaoPeixe: 0.14 },
  { tipo: "leviata_dourado", nome: "Leviatã Dourado", pontos: 750, puxaoPeixe: 0.16 },
];

/**
 * Minigame 6 (`pequeno_corrego`): **Pesca no Córrego de 20 cm** (*Pesca Dramática* — *Yakuza*).
 * Ciclo em 2 tempos (até 4 fisgadas em `35s`):
 * 1) **Espreita:** ignorar fintas (folha/chinelo — errar dá respingo na pata e `-2s`) e reagir no `!` dourado;
 * 2) **Micro Cabo-de-Guerra (`4s`):** segurar/soltar para manter o cursor na zona verde até `100%`
 *    e puxar *Lambari*, *Sardinha* ou o raro ***Leviatã Dourado***.
 */
export class PescaCorregoMinigame extends MinigameBairro {
  public static readonly DURACAO_MS = 35_000;
  public static readonly LIMIAR_RANK_A = 900;
  public static readonly LIMIAR_RANK_S = 1600;
  public static readonly TITULO_RANK_S = "Caçador de Leviatã";
  public static readonly LIMITE_CAPTURAS = 4;

  private static readonly DURACAO_ESPERA_MS = 1000;
  private static readonly DURACAO_FINTA_MS = 950;
  private static readonly DURACAO_FISGADA_REAL_MS = 1350;
  private static readonly DURACAO_CABO_DE_GUERRA_MS = 4000;
  private static readonly DURACAO_CELEBRACAO_MS = 650;
  private static readonly PENALIDADE_RESPINGO_MS = 2000;
  private static readonly ZONA_VERDE_MIN = 0.34;
  private static readonly ZONA_VERDE_MAX = 0.66;

  private _fase: "espreita" | "cabo_de_guerra" | "captura_celebracao" = "espreita";
  private _ondulacaoAtual: TipoOndulacaoCorrego = "nenhuma";
  private _tempoFaseMs: number = 0;
  private _fintaExibidaNoCiclo: boolean = false;
  private _contadorFintas: number = 0;
  private _fintasCaidas: number = 0;

  private _peixeAtual: TipoPeixeCorrego | null = null;
  private _cursorEquilibrio: number = 0.5;
  private _segurandoBotao: boolean = false;
  private _progressoCaptura: number = 0;
  private _tempoCaboRestanteMs: number = 0;
  private _peixesCapturados: TipoPeixeCorrego[] = [];

  constructor(opcoes: OpcoesMinigame = {}) {
    super({
      id: "mini_pesca_corrego",
      terreno: "pequeno_corrego",
      duracaoTotalMs: PescaCorregoMinigame.DURACAO_MS,
      limiarRankA: PescaCorregoMinigame.LIMIAR_RANK_A,
      limiarRankS: PescaCorregoMinigame.LIMIAR_RANK_S,
      tituloRankS: PescaCorregoMinigame.TITULO_RANK_S,
      opcoes,
    });
  }

  protected override aoIniciar(): EventoMinigame[] {
    this._fase = "espreita";
    this._ondulacaoAtual = "nenhuma";
    this._tempoFaseMs = 0;
    this._fintaExibidaNoCiclo = false;
    this._contadorFintas = 0;
    this._fintasCaidas = 0;
    this._peixeAtual = null;
    this._cursorEquilibrio = 0.5;
    this._segurandoBotao = false;
    this._progressoCaptura = 0;
    this._tempoCaboRestanteMs = 0;
    this._peixesCapturados = [];
    return [];
  }

  protected override aoAvancarTempo(deltaMs: number): EventoMinigame[] {
    const eventos: EventoMinigame[] = [];
    this._tempoFaseMs += deltaMs;

    if (this._fase === "espreita") {
      if (this._ondulacaoAtual === "nenhuma") {
        if (this._tempoFaseMs >= PescaCorregoMinigame.DURACAO_ESPERA_MS) {
          this._tempoFaseMs = 0;
          if (!this._fintaExibidaNoCiclo) {
            this._fintaExibidaNoCiclo = true;
            this._contadorFintas += 1;
            this._ondulacaoAtual =
              this._contadorFintas % 2 === 1 ? "finta_folha" : "finta_chinelo";
          } else {
            this._ondulacaoAtual = "fisgada_real";
            eventos.push(
              this.criarEvento(
                "aviso_perigo",
                0,
                "!! FISGADA REAL NAS ÁGUAS ABISSAIS! Dê a patada AGORA!",
                "A boia afundou de verdade (!)! Aperte agora para fisgar!",
                "sfx_peixe_fisgado"
              )
            );
          }
        }
      } else if (
        this._ondulacaoAtual === "finta_folha" ||
        this._ondulacaoAtual === "finta_chinelo"
      ) {
        if (this._tempoFaseMs >= PescaCorregoMinigame.DURACAO_FINTA_MS) {
          this._ondulacaoAtual = "nenhuma";
          this._tempoFaseMs = 0;
        }
      } else if (this._ondulacaoAtual === "fisgada_real") {
        if (this._tempoFaseMs >= PescaCorregoMinigame.DURACAO_FISGADA_REAL_MS) {
          this._ondulacaoAtual = "nenhuma";
          this._tempoFaseMs = 0;
          this._fintaExibidaNoCiclo = false;
          this.registrarErro(0);
          eventos.push(
            this.criarEvento(
              "erro",
              0,
              "O peixe escapuliu das ondas antes da patada!",
              "Demorou demais e o peixinho nadou pra longe...",
              "sfx_respingo_agua"
            )
          );
        }
      }
      return eventos;
    }

    if (this._fase === "cabo_de_guerra") {
      const dtSeg = deltaMs / 1000;
      const spec = this.obterSpecPeixeAtual();
      const forcaJogador = this._segurandoBotao ? 0.56 : -0.46;
      const ondaPeixe = Math.sin(this._tempoFaseMs / 280) * spec.puxaoPeixe;

      this._cursorEquilibrio = Math.max(
        0,
        Math.min(1, this._cursorEquilibrio + (forcaJogador + ondaPeixe) * dtSeg)
      );

      const naZonaVerde =
        this._cursorEquilibrio >= PescaCorregoMinigame.ZONA_VERDE_MIN &&
        this._cursorEquilibrio <= PescaCorregoMinigame.ZONA_VERDE_MAX;

      if (naZonaVerde) {
        this._progressoCaptura = Math.min(100, this._progressoCaptura + 44 * dtSeg);
      } else {
        this._progressoCaptura = Math.max(0, this._progressoCaptura - 12 * dtSeg);
      }

      this._tempoCaboRestanteMs = Math.max(0, this._tempoCaboRestanteMs - deltaMs);

      if (this._progressoCaptura >= 100) {
        eventos.push(this.concluirCapturaPeixe());
      } else if (this._tempoCaboRestanteMs <= 0) {
        this._fase = "espreita";
        this._ondulacaoAtual = "nenhuma";
        this._tempoFaseMs = 0;
        this._fintaExibidaNoCiclo = false;
        this._peixeAtual = null;
        this._segurandoBotao = false;
        this.definirCamadaEspecial(false);
        this.registrarErro(0);
        eventos.push(
          this.criarEvento(
            "erro",
            0,
            "O Leviatã escapou com um respingo traiçoeiro! Pata seca por pouco!",
            "O peixe escapou da linha no córrego raso!",
            "sfx_respingo_agua"
          )
        );
      }
      return eventos;
    }

    // fase === "captura_celebracao"
    if (this._tempoFaseMs >= PescaCorregoMinigame.DURACAO_CELEBRACAO_MS) {
      if (this._peixesCapturados.length >= PescaCorregoMinigame.LIMITE_CAPTURAS) {
        this.concluirAntecipadamente();
      } else {
        this._fase = "espreita";
        this._ondulacaoAtual = "nenhuma";
        this._tempoFaseMs = 0;
        this._fintaExibidaNoCiclo = false;
        this._peixeAtual = null;
      }
    }

    return eventos;
  }

  protected override aoProcessarComando(comando: ComandoMinigame): EventoMinigame[] {
    if (comando === "segurar_fim") {
      this._segurandoBotao = false;
      return [];
    }

    if (this._fase === "cabo_de_guerra") {
      if (comando === "segurar_inicio") {
        this._segurandoBotao = true;
      } else if (comando === "acao_principal" || comando === "especial") {
        // Pulso acessível para quem prefere toques curtos no cabo-de-guerra
        this._cursorEquilibrio = Math.min(1, this._cursorEquilibrio + 0.14);
      }
      return [];
    }

    if (this._fase !== "espreita") {
      return [];
    }

    if (
      comando !== "acao_principal" &&
      comando !== "segurar_inicio" &&
      comando !== "especial"
    ) {
      return [];
    }

    if (this._ondulacaoAtual === "fisgada_real") {
      const spec = this.obterSpecPeixeAtual();
      this._fase = "cabo_de_guerra";
      this._peixeAtual = spec.tipo;
      this._ondulacaoAtual = "nenhuma";
      this._tempoFaseMs = 0;
      this._cursorEquilibrio = 0.5;
      this._progressoCaptura = 12;
      this._tempoCaboRestanteMs = PescaCorregoMinigame.DURACAO_CABO_DE_GUERRA_MS;
      this._segurandoBotao = comando === "segurar_inicio";
      this.definirCamadaEspecial(true);

      const ptsFisgada = this.registrarAcerto("bom", 100);
      return [
        this.criarEvento(
          "combo_especial",
          ptsFisgada,
          `FISGOU!! Equilibre o cabo-de-guerra sem molhar a pata! (+${ptsFisgada})`,
          `Peixe fisgado no córrego! Segure e solte na faixa verde! (+${ptsFisgada})`,
          "sfx_peixe_fisgado"
        ),
      ];
    }

    // Finta (folha / chinelo) ou água parada -> respingo na pata (-2s)
    this._fintasCaidas += 1;
    this._ondulacaoAtual = "nenhuma";
    this._tempoFaseMs = 0;
    this.descontarTempoMs(PescaCorregoMinigame.PENALIDADE_RESPINGO_MS);
    this.registrarErro(0);

    return [
      this.criarEvento(
        "erro",
        0,
        "SPLASH!! Era uma finta! Respingo gelado na pata! (-2s)",
        "Caiu na finta da folha/chinelo e molhou a patinha! (-2s)",
        "sfx_respingo_agua"
      ),
    ];
  }

  protected override obterSnapshotEspecifico(): SnapshotPescaCorrego {
    const janelaFisgadaRestanteMs =
      this._fase === "espreita" && this._ondulacaoAtual === "fisgada_real"
        ? Math.max(0, PescaCorregoMinigame.DURACAO_FISGADA_REAL_MS - this._tempoFaseMs)
        : 0;

    return {
      minigameId: "mini_pesca_corrego",
      fase: this._fase,
      ondulacaoAtual: this._ondulacaoAtual,
      janelaFisgadaRestanteMs: Math.round(janelaFisgadaRestanteMs),
      peixeAtual: this._peixeAtual,
      cursorEquilibrio: Number(this._cursorEquilibrio.toFixed(3)),
      zonaVerdeMin: PescaCorregoMinigame.ZONA_VERDE_MIN,
      zonaVerdeMax: PescaCorregoMinigame.ZONA_VERDE_MAX,
      segurandoBotao: this._segurandoBotao,
      progressoCaptura: Math.round(this._progressoCaptura),
      tempoCaboRestanteMs: Math.round(this._tempoCaboRestanteMs),
      peixesCapturados: [...this._peixesCapturados],
      limiteCapturas: PescaCorregoMinigame.LIMITE_CAPTURAS,
      fintasCaidas: this._fintasCaidas,
    };
  }

  protected override criarBonusPreLuta(rank: RankMinigame): BonusPreLuta {
    if (rank === "S") {
      return {
        origemId: "mini_pesca_corrego",
        rankOrigem: "S",
        nome: "Sardinha Fresca (Rank S)",
        descricaoFelina: "Restaura 100% do HP do esquadrão + +1 Ponto de Garra no Líder!",
        descricaoHumana: "Banquete de peixe fresco: 100% HP no grupo e +1 Garra no líder!",
        curaPercentualEsquadrao: 1.0,
        pontosGarraExtras: { escopo: "lider", quantidade: 1 },
      };
    }
    if (rank === "A") {
      return {
        origemId: "mini_pesca_corrego",
        rankOrigem: "A",
        nome: "Sardinha Fresca (Rank A)",
        descricaoFelina: "Restaura +75% do HP do esquadrão antes da batalha!",
        descricaoHumana: "Lanche caprichado de sardinha (+75% HP do grupo).",
        curaPercentualEsquadrao: 0.75,
      };
    }
    return {
      origemId: "mini_pesca_corrego",
      rankOrigem: "B",
      nome: "Sardinha Fresca (Rank B)",
      descricaoFelina: "Restaura +40% do HP do esquadrão antes da batalha!",
      descricaoHumana: "Petisco de lambari recupera +40% HP do grupo.",
      curaPercentualEsquadrao: 0.4,
    };
  }

  private obterSpecPeixeAtual() {
    const idx = Math.min(this._peixesCapturados.length, ORDEM_PEIXES_CORREGO.length - 1);
    return ORDEM_PEIXES_CORREGO[idx] ?? ORDEM_PEIXES_CORREGO[0]!;
  }

  private concluirCapturaPeixe(): EventoMinigame {
    const spec = this.obterSpecPeixeAtual();
    this._peixesCapturados.push(spec.tipo);
    this._fase = "captura_celebracao";
    this._tempoFaseMs = 0;
    this._segurandoBotao = false;
    this.definirCamadaEspecial(false);

    const bonusCombo = Math.min(this.combo, 6) * 30;
    const pts = this.registrarAcerto("perfeito", spec.pontos + bonusCombo);

    return this.criarEvento(
      "captura_peixe",
      pts,
      spec.tipo === "leviata_dourado"
        ? `LENDA DO CÓRREGO!! ${spec.nome} erguido sem molhar a pata! (+${pts})`
        : `${spec.nome} pescado com honra seca! (+${pts})`,
      `Pesca concluída: ${spec.nome}! (+${pts})`,
      "sfx_peixe_fisgado"
    );
  }
}
