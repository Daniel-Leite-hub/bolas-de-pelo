import { ValidacaoDominioError } from "../exceptions";
import { FabricaMinigames } from "../minigames/FabricaMinigames";
import type { BonusPreLuta } from "../minigames/MinigameTypes";
import type { CenaNarrativa, CodigoNpc } from "../narrative/DialogoTypes";
import type { CodigoTerreno } from "../territories/TerrenoCidade";
import type {
  CenasMissaoSecundaria,
  CodigoMissaoSecundaria,
  EstadoMissaoSecundaria,
  EventoProgressoMissao,
  PinMapaMissao,
  RecompensaMissaoSecundaria,
  ResultadoEntregaMissao,
  ResumoMissaoSecundaria,
} from "./MissaoTypes";
import type { ObjetivoMissao } from "./ObjetivoMissao";

/**
 * Bônus de Pré-Luta exclusivo da Missão Secundária #2 (`side_grama_desforra_varal`),
 * compartilhando o slot único `bonusPreLutaAtivo` dos Minigames (Módulo `05` §2.3).
 */
export const BONUS_PRE_LUTA_GUARDA_DE_LATA: BonusPreLuta = {
  origemId: "side_grama_desforra_varal",
  nome: "Guarda de Lata",
  descricaoFelina:
    "Disciplina do Varal: esquadrão inteiro começa com Pelo Blindado por 1 turno efetivo!",
  descricaoHumana:
    "Após o treino honroso na sombra do varal, o grupo inteiro entra mais protegido na próxima luta (1 turno).",
  escudoPeloTurnos: {
    escopo: "esquadrao",
    turnosEfetivos: 1,
  },
};

export interface PropsMissaoSecundaria {
  readonly id: CodigoMissaoSecundaria;
  readonly tituloFelino: string;
  readonly tituloHumano: string;
  readonly nomeAliadoEpilogo: string;
  readonly terreno: CodigoTerreno;
  readonly atoMinimoDesbloqueio: number;
  readonly npcId: CodigoNpc;
  readonly objetivo: ObjetivoMissao;
  readonly recompensa: RecompensaMissaoSecundaria;
  readonly cenas: CenasMissaoSecundaria;
}

/**
 * Entidade POO de uma Missão Secundária (*Causo do Quarteirão*), com máquina de estados
 * encapsulada: `bloqueada` → `disponivel` → `ativa` → `pronta_para_entrega` → `concluida`.
 */
export class MissaoSecundaria {
  private readonly _id: CodigoMissaoSecundaria;
  private readonly _tituloFelino: string;
  private readonly _tituloHumano: string;
  private readonly _nomeAliadoEpilogo: string;
  private readonly _terreno: CodigoTerreno;
  private readonly _atoMinimoDesbloqueio: number;
  private readonly _npcId: CodigoNpc;
  private readonly _objetivo: ObjetivoMissao;
  private readonly _recompensa: RecompensaMissaoSecundaria;
  private readonly _cenas: CenasMissaoSecundaria;

  private _estado: EstadoMissaoSecundaria = "bloqueada";

  constructor(props: PropsMissaoSecundaria) {
    this._id = props.id;
    this._tituloFelino = props.tituloFelino;
    this._tituloHumano = props.tituloHumano;
    this._nomeAliadoEpilogo = props.nomeAliadoEpilogo;
    this._terreno = props.terreno;
    this._atoMinimoDesbloqueio = Math.max(0, Math.floor(props.atoMinimoDesbloqueio));
    this._npcId = props.npcId;
    this._objetivo = props.objetivo;
    this._recompensa = { ...props.recompensa };
    this._cenas = props.cenas;
  }

  public get id(): CodigoMissaoSecundaria {
    return this._id;
  }

  public get tituloFelino(): string {
    return this._tituloFelino;
  }

  public get tituloHumano(): string {
    return this._tituloHumano;
  }

  public get nomeAliadoEpilogo(): string {
    return this._nomeAliadoEpilogo;
  }

  public get terreno(): CodigoTerreno {
    return this._terreno;
  }

  public get atoMinimoDesbloqueio(): number {
    return this._atoMinimoDesbloqueio;
  }

  public get npcId(): CodigoNpc {
    return this._npcId;
  }

  public get objetivo(): ObjetivoMissao {
    return this._objetivo;
  }

  public get recompensa(): RecompensaMissaoSecundaria {
    return { ...this._recompensa };
  }

  public get cenas(): CenasMissaoSecundaria {
    return this._cenas;
  }

  public get estado(): EstadoMissaoSecundaria {
    return this._estado;
  }

  public get concluida(): boolean {
    return this._estado === "concluida";
  }

  public desbloquearSeElegivel(atosConcluidos: number): boolean {
    if (this._estado !== "bloqueada") {
      return false;
    }
    if (atosConcluidos < this._atoMinimoDesbloqueio) {
      return false;
    }
    this._estado = "disponivel";
    return true;
  }

  /**
   * Aceita a missão quando estiver `"disponivel"`.
   * Se `jaCumpridaNaCampanha` for verdadeiro (ou se `eventoRetroativo` satisfizer o objetivo
   * dentro da mesma Campanha), já avança para `"pronta_para_entrega"` sem forçar repetição.
   */
  public aceitar(
    jaCumpridaNaCampanha: boolean = false,
    eventoRetroativo?: EventoProgressoMissao
  ): EstadoMissaoSecundaria {
    if (this._estado !== "disponivel") {
      throw new ValidacaoDominioError(
        `A missão "${this._tituloHumano}" não está disponível para aceite (estado atual: ${this._estado}).`
      );
    }

    if (eventoRetroativo && this._objetivo.avaliarEvento(eventoRetroativo)) {
      this._estado = "pronta_para_entrega";
      return this._estado;
    }

    if (jaCumpridaNaCampanha) {
      if (!this._objetivo.concluido) {
        this._objetivo.marcarConcluidoRetroativamente(false);
      }
      this._estado = "pronta_para_entrega";
      return this._estado;
    }

    this._estado = "ativa";
    return this._estado;
  }

  /**
   * Avalia um evento de progresso da Campanha atual.
   * Retorna `true` quando o objetivo é satisfeito (mantendo/movendo para `"pronta_para_entrega"`).
   */
  public registrarEvento(evento: EventoProgressoMissao): boolean {
    if (this._estado !== "ativa" && this._estado !== "pronta_para_entrega") {
      return false;
    }

    const cumpriu = this._objetivo.avaliarEvento(evento);
    if (cumpriu) {
      this._estado = "pronta_para_entrega";
    }
    return cumpriu;
  }

  /**
   * Conclui e entrega a missão, liberando título, cena final (com fala bônus de Rank `S` quando aplicável)
   * e o eventual `BonusPreLuta` para o slot único da Campanha.
   */
  public entregar(): ResultadoEntregaMissao {
    if (this._estado !== "pronta_para_entrega") {
      throw new ValidacaoDominioError(
        `A missão "${this._tituloHumano}" ainda não está pronta para entrega (estado atual: ${this._estado}).`
      );
    }

    this._estado = "concluida";
    const destaqueExtra = this._objetivo.destaqueExtra;
    const rankConquistado = this._objetivo.rankAlcancado ?? undefined;
    const bonusPreLuta = this.resolverBonusPreLuta();
    const cenaDesfecho = this.montarCenaDesfecho(destaqueExtra);

    return {
      missaoId: this._id,
      recompensa: this.recompensa,
      destaqueExtra,
      ...(rankConquistado !== undefined ? { rankConquistado } : {}),
      ...(bonusPreLuta !== undefined ? { bonusPreLuta } : {}),
      cenaDesfecho,
    };
  }

  public obterPinMapa(): PinMapaMissao {
    switch (this._estado) {
      case "bloqueada":
        return "oculto";
      case "disponivel":
        return "exclamacao_dourada";
      case "ativa":
        return "exclamacao_azul";
      case "pronta_para_entrega":
        return "interrogacao_dourada";
      case "concluida":
        return "concluida";
    }
  }

  public obterResumo(): ResumoMissaoSecundaria {
    const minigameId = this._objetivo.minigameAlvo ?? undefined;
    const rankConquistado = this._objetivo.rankAlcancado ?? undefined;

    return {
      id: this._id,
      tituloFelino: this._tituloFelino,
      tituloHumano: this._tituloHumano,
      terreno: this._terreno,
      atoMinimoDesbloqueio: this._atoMinimoDesbloqueio,
      npcId: this._npcId,
      tipoObjetivo: this._objetivo.tipo,
      descricaoObjetivoFelina: this._objetivo.descricaoFelina,
      descricaoObjetivoHumana: this._objetivo.descricaoHumana,
      estado: this._estado,
      pinMapa: this.obterPinMapa(),
      concluida: this.concluida,
      destaqueExtra: this._objetivo.destaqueExtra,
      recompensa: this.recompensa,
      ...(minigameId !== undefined ? { minigameId } : {}),
      ...(rankConquistado !== undefined ? { rankConquistado } : {}),
    };
  }

  private resolverBonusPreLuta(): BonusPreLuta | undefined {
    const origem = this._recompensa.bonusPreLutaId;
    if (!origem) {
      return undefined;
    }
    if (origem === "side_grama_desforra_varal") {
      return { ...BONUS_PRE_LUTA_GUARDA_DE_LATA };
    }
    const rank = this._objetivo.rankAlcancado ?? "A";
    return FabricaMinigames.obterBonusPreLuta(origem, rank);
  }

  private montarCenaDesfecho(destaqueExtra: boolean): CenaNarrativa {
    if (!destaqueExtra || !this._cenas.desfechoRankS) {
      return this._cenas.desfecho;
    }
    return {
      titulo: this._cenas.desfecho.titulo,
      subtitulo: `${this._cenas.desfecho.subtitulo} · Rank S!`,
      falas: [...this._cenas.desfecho.falas, ...this._cenas.desfechoRankS.falas],
    };
  }
}
