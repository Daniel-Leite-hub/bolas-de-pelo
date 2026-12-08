import { ValidacaoDominioError } from "../exceptions";
import type { CodigoTerreno } from "../territories/TerrenoCidade";
import type { GeradorAleatorio } from "../types/CombateTypes";
import type {
  BonusPreLuta,
  CodigoMinigame,
  ComandoMinigame,
  EstadoMinigame,
  EventoMinigame,
  OpcoesMinigame,
  RankMinigame,
  RecordeMinigame,
  ResultadoMinigame,
  SnapshotEspecificoMinigame,
  StatusMinigame,
  TipoEventoMinigame,
} from "./MinigameTypes";

export interface PropsMinigameBairro {
  readonly id: CodigoMinigame;
  readonly terreno: CodigoTerreno;
  readonly duracaoTotalMs: number;
  readonly limiarRankA: number;
  readonly limiarRankS: number;
  readonly tituloRankS: string;
  readonly opcoes?: OpcoesMinigame;
}

/**
 * Superclasse abstrata dos **6 Minigames do Bairro** (Módulo `03` — inspiração *Yakuza / Like a Dragon*).
 * 100% domínio puro (zero DOM/timers/Audio): toda progressão ocorre por ticks determinísticos
 * `avancarTempo(deltaMs)` e comandos semânticos `processarComando(comando)`.
 */
export abstract class MinigameBairro {
  private readonly _id: CodigoMinigame;
  private readonly _terreno: CodigoTerreno;
  private readonly _duracaoTotalMs: number;
  private readonly _limiarRankA: number;
  private readonly _limiarRankS: number;
  private readonly _tituloRankS: string;
  private readonly _recordeAnterior: RecordeMinigame | null;
  private readonly _geradorAleatorio: GeradorAleatorio;

  private _tempoRestanteMs: number;
  private _pontuacao: number = 0;
  private _combo: number = 0;
  private _maiorCombo: number = 0;
  private _status: StatusMinigame = "aguardando";
  private _camadaEspecialAtiva: boolean = false;
  private _acertosPerfeitos: number = 0;
  private _acertosBons: number = 0;
  private _erros: number = 0;
  private _encerramentoSolicitado: boolean = false;

  protected constructor(props: PropsMinigameBairro) {
    this._id = props.id;
    this._terreno = props.terreno;
    this._duracaoTotalMs = props.duracaoTotalMs;
    this._tempoRestanteMs = props.duracaoTotalMs;
    this._limiarRankA = props.limiarRankA;
    this._limiarRankS = props.limiarRankS;
    this._tituloRankS = props.tituloRankS;
    this._recordeAnterior = props.opcoes?.recordeAnterior
      ? { ...props.opcoes.recordeAnterior }
      : null;
    this._geradorAleatorio = props.opcoes?.geradorAleatorio ?? Math.random;
  }

  public get id(): CodigoMinigame {
    return this._id;
  }

  public get terreno(): CodigoTerreno {
    return this._terreno;
  }

  public get duracaoTotalMs(): number {
    return this._duracaoTotalMs;
  }

  public get tempoRestanteMs(): number {
    return this._tempoRestanteMs;
  }

  public get tempoDecorridoMs(): number {
    return Math.max(0, this._duracaoTotalMs - this._tempoRestanteMs);
  }

  public get pontuacao(): number {
    return this._pontuacao;
  }

  public get combo(): number {
    return this._combo;
  }

  public get maiorCombo(): number {
    return this._maiorCombo;
  }

  public get status(): StatusMinigame {
    return this._status;
  }

  public get camadaEspecialAtiva(): boolean {
    return this._camadaEspecialAtiva;
  }

  public get recordeAnterior(): RecordeMinigame | null {
    return this._recordeAnterior ? { ...this._recordeAnterior } : null;
  }

  public get limiarRankA(): number {
    return this._limiarRankA;
  }

  public get limiarRankS(): number {
    return this._limiarRankS;
  }

  public get rankAtual(): RankMinigame {
    if (this._pontuacao >= this._limiarRankS) {
      return "S";
    }
    if (this._pontuacao >= this._limiarRankA) {
      return "A";
    }
    return "B";
  }

  /**
   * Inicia o minigame a partir do estado `"aguardando"`.
   */
  public iniciar(): EventoMinigame[] {
    if (this._status !== "aguardando") {
      throw new ValidacaoDominioError(`O minigame "${this._id}" já foi iniciado ou concluído.`);
    }

    this._status = "em_andamento";
    this._tempoRestanteMs = this._duracaoTotalMs;
    this._pontuacao = 0;
    this._combo = 0;
    this._maiorCombo = 0;
    this._camadaEspecialAtiva = false;
    this._acertosPerfeitos = 0;
    this._acertosBons = 0;
    this._erros = 0;
    this._encerramentoSolicitado = false;

    const eventos: EventoMinigame[] = [
      this.criarEvento(
        "inicio",
        0,
        "Valendo! Mostre a destreza lendária do quarteirão!",
        "Minigame iniciado! Boa sorte!",
        "sfx_mini_start"
      ),
    ];

    eventos.push(...this.aoIniciar());
    return eventos;
  }

  /**
   * Avança o relógio determinístico do minigame em `deltaMs` milissegundos.
   */
  public avancarTempo(deltaMs: number): EventoMinigame[] {
    if (!Number.isFinite(deltaMs) || deltaMs < 0) {
      throw new ValidacaoDominioError("deltaMs precisa ser um número finito maior ou igual a zero.");
    }
    if (this._status !== "em_andamento" || deltaMs === 0) {
      return [];
    }

    const deltaEfetivo = Math.min(deltaMs, this._tempoRestanteMs);
    this._tempoRestanteMs = Math.max(0, this._tempoRestanteMs - deltaEfetivo);

    const eventos = this.aoAvancarTempo(deltaEfetivo);

    if (this._encerramentoSolicitado || this._tempoRestanteMs <= 0) {
      eventos.push(...this.finalizarMinigame());
    }

    return eventos;
  }

  /**
   * Processa um comando semântico do jogador (teclado/mouse/toque traduzido pela UI).
   */
  public processarComando(comando: ComandoMinigame): EventoMinigame[] {
    if (this._status !== "em_andamento") {
      return [];
    }

    const eventos = this.aoProcessarComando(comando);
    if (this._encerramentoSolicitado || this._tempoRestanteMs <= 0) {
      eventos.push(...this.finalizarMinigame());
    }
    return eventos;
  }

  public obterEstado(): EstadoMinigame {
    return {
      minigameId: this._id,
      terreno: this._terreno,
      status: this._status,
      duracaoTotalMs: this._duracaoTotalMs,
      tempoRestanteMs: this._tempoRestanteMs,
      tempoDecorridoMs: this.tempoDecorridoMs,
      pontuacao: this._pontuacao,
      combo: this._combo,
      maiorCombo: this._maiorCombo,
      rankAtual: this.rankAtual,
      limiarRankA: this._limiarRankA,
      limiarRankS: this._limiarRankS,
      camadaEspecialAtiva: this._camadaEspecialAtiva,
      recordeAnterior: this.recordeAnterior,
      especifico: this.obterSnapshotEspecifico(),
    };
  }

  public obterResultado(): ResultadoMinigame {
    if (this._status !== "concluido") {
      throw new ValidacaoDominioError(
        `O minigame "${this._id}" ainda não foi concluído para emitir resultado.`
      );
    }

    const rank = this.rankAtual;
    const novoRecorde =
      this._recordeAnterior === null || this._pontuacao > this._recordeAnterior.melhorPontuacao;
    const mensagensFinais = this.obterMensagensConclusao(rank);

    return {
      minigameId: this._id,
      pontuacao: this._pontuacao,
      rank,
      maiorCombo: this._maiorCombo,
      novoRecorde,
      tituloDesbloqueado: rank === "S" ? this._tituloRankS : null,
      bonusPreLuta: this.criarBonusPreLuta(rank),
      acertosPerfeitos: this._acertosPerfeitos,
      acertosBons: this._acertosBons,
      erros: this._erros,
      mensagemFinalFelina: mensagensFinais.felina,
      mensagemFinalHumana: mensagensFinais.humana,
    };
  }

  protected abstract aoIniciar(): EventoMinigame[];
  protected abstract aoAvancarTempo(deltaMs: number): EventoMinigame[];
  protected abstract aoProcessarComando(comando: ComandoMinigame): EventoMinigame[];
  protected abstract obterSnapshotEspecifico(): SnapshotEspecificoMinigame;
  protected abstract criarBonusPreLuta(rank: RankMinigame): BonusPreLuta;

  protected aoConcluir(): EventoMinigame[] {
    return [];
  }

  protected gerarAleatorio(): number {
    return this._geradorAleatorio();
  }

  protected adicionarPontos(delta: number): number {
    const arredondado = Math.round(delta);
    const anterior = this._pontuacao;
    this._pontuacao = Math.max(0, this._pontuacao + arredondado);
    return this._pontuacao - anterior;
  }

  protected registrarAcerto(qualidade: "perfeito" | "bom", pontos: number): number {
    this._combo += 1;
    if (this._combo > this._maiorCombo) {
      this._maiorCombo = this._combo;
    }
    if (qualidade === "perfeito") {
      this._acertosPerfeitos += 1;
    } else {
      this._acertosBons += 1;
    }
    return this.adicionarPontos(pontos);
  }

  protected registrarErro(penalidadePontos = 0): number {
    this._combo = 0;
    this._erros += 1;
    if (penalidadePontos > 0) {
      return this.adicionarPontos(-penalidadePontos);
    }
    return 0;
  }

  protected quebrarCombo(): void {
    this._combo = 0;
  }

  protected descontarTempoMs(penalidadeMs: number): void {
    this._tempoRestanteMs = Math.max(0, this._tempoRestanteMs - Math.max(0, penalidadeMs));
  }

  protected definirCamadaEspecial(ativa: boolean): void {
    this._camadaEspecialAtiva = ativa;
  }

  protected concluirAntecipadamente(): void {
    this._encerramentoSolicitado = true;
  }

  protected criarEvento(
    tipo: TipoEventoMinigame,
    pontosDelta: number,
    mensagemFelina: string,
    mensagemHumana: string,
    sfxId?: string
  ): EventoMinigame {
    const base: EventoMinigame = {
      tipo,
      pontosDelta,
      comboAtual: this._combo,
      mensagemFelina,
      mensagemHumana,
    };
    return sfxId !== undefined ? { ...base, sfxId } : base;
  }

  private finalizarMinigame(): EventoMinigame[] {
    if (this._status === "concluido") {
      return [];
    }

    const eventosExtras = this.aoConcluir();
    this._status = "concluido";
    this._camadaEspecialAtiva = false;

    const rank = this.rankAtual;
    const sfxRank =
      rank === "S"
        ? "sfx_mini_rank_s"
        : rank === "A"
          ? "sfx_mini_rank_a"
          : "sfx_mini_rank_b";
    const mensagens = this.obterMensagensConclusao(rank);

    return [
      ...eventosExtras,
      this.criarEvento("conclusao", 0, mensagens.felina, mensagens.humana, sfxRank),
    ];
  }

  private obterMensagensConclusao(rank: RankMinigame): {
    readonly felina: string;
    readonly humana: string;
  } {
    if (rank === "S") {
      return {
        felina: `RANK S!! Feito mítico digno do título "${this._tituloRankS}"!`,
        humana: `Rank S! Desempenho impecável — título "${this._tituloRankS}" desbloqueado!`,
      };
    }
    if (rank === "A") {
      return {
        felina: "RANK A! Honra do bairro preservada com excelência felina!",
        humana: "Rank A! Ótima rodada — bônus aprimorado garantido!",
      };
    }
    return {
      felina: "RANK B! Participação honrosa! Mesmo assim o quarteirão aplaude sua bravura!",
      humana: "Rank B! Rodada concluída — você ainda leva um bônus bacana pra próxima luta.",
    };
  }
}
