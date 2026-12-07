import { FabricaMinigames } from "../minigames/FabricaMinigames";
import type { CodigoMinigame, RankMinigame } from "../minigames/MinigameTypes";
import type {
  CodigoMissaoSecundaria,
  EventoProgressoMissao,
  TipoObjetivoMissao,
} from "./MissaoTypes";

/**
 * Superclasse abstrata polimórfica de objetivos das Missões Secundárias (*Causos do Quarteirão*).
 * Zero dependência de DOM/UI (`src/domain/quests/`).
 */
export abstract class ObjetivoMissao {
  private readonly _descricaoFelina: string;
  private readonly _descricaoHumana: string;
  private _concluido: boolean = false;
  private _destaqueExtra: boolean = false;

  protected constructor(descricaoFelina: string, descricaoHumana: string) {
    this._descricaoFelina = descricaoFelina;
    this._descricaoHumana = descricaoHumana;
  }

  public abstract get tipo(): TipoObjetivoMissao;

  public get descricaoFelina(): string {
    return this._descricaoFelina;
  }

  public get descricaoHumana(): string {
    return this._descricaoHumana;
  }

  public get concluido(): boolean {
    return this._concluido;
  }

  public get destaqueExtra(): boolean {
    return this._destaqueExtra;
  }

  public get minigameAlvo(): CodigoMinigame | null {
    return null;
  }

  public get rankAlcancado(): RankMinigame | null {
    return null;
  }

  public abstract avaliarEvento(evento: EventoProgressoMissao): boolean;

  /**
   * Marca o objetivo como concluído por reconhecimento retroativo dentro da mesma Campanha.
   */
  public marcarConcluidoRetroativamente(destaqueExtra: boolean = false): void {
    this.marcarConcluido(destaqueExtra);
  }

  public reiniciar(): void {
    this._concluido = false;
    this._destaqueExtra = false;
  }

  protected marcarConcluido(destaqueExtra: boolean = false): void {
    this._concluido = true;
    if (destaqueExtra) {
      this._destaqueExtra = true;
    }
  }
}

export interface PropsObjetivoMinigame {
  readonly minigameId: CodigoMinigame;
  readonly rankMinimo?: RankMinigame;
  readonly descricaoFelina: string;
  readonly descricaoHumana: string;
}

/**
 * Objetivo de Minigame (`Rank A+` na Campanha atual; `destaqueExtra = true` em `Rank S`).
 * Ignora explicitamente recordes obtidos no modo livre do Menu Principal (`naCampanhaAtual === false`).
 */
export class ObjetivoMinigame extends ObjetivoMissao {
  private readonly _minigameId: CodigoMinigame;
  private readonly _rankMinimo: RankMinigame;
  private _rankAlcancado: RankMinigame | null = null;

  constructor(props: PropsObjetivoMinigame) {
    super(props.descricaoFelina, props.descricaoHumana);
    this._minigameId = props.minigameId;
    this._rankMinimo = props.rankMinimo ?? "A";
  }

  public override get tipo(): TipoObjetivoMissao {
    return "minigame";
  }

  public get minigameId(): CodigoMinigame {
    return this._minigameId;
  }

  public get rankMinimo(): RankMinigame {
    return this._rankMinimo;
  }

  public override get minigameAlvo(): CodigoMinigame {
    return this._minigameId;
  }

  public override get rankAlcancado(): RankMinigame | null {
    return this._rankAlcancado;
  }

  public override avaliarEvento(evento: EventoProgressoMissao): boolean {
    if (evento.tipo !== "minigame_concluido") {
      return false;
    }
    if (!evento.naCampanhaAtual || evento.minigameId !== this._minigameId) {
      return false;
    }

    if (
      this._rankAlcancado === null ||
      FabricaMinigames.compararRank(evento.rank, this._rankAlcancado) > 0
    ) {
      this._rankAlcancado = evento.rank;
    }

    if (!FabricaMinigames.rankAtendeMinimo(evento.rank, this._rankMinimo)) {
      return this.concluido;
    }

    this.marcarConcluido(this._rankAlcancado === "S");
    return true;
  }

  public override marcarConcluidoRetroativamente(destaqueExtra: boolean = false): void {
    const rankInferido: RankMinigame = destaqueExtra ? "S" : this._rankMinimo;
    if (
      this._rankAlcancado === null ||
      FabricaMinigames.compararRank(rankInferido, this._rankAlcancado) > 0
    ) {
      this._rankAlcancado = rankInferido;
    }
    super.marcarConcluidoRetroativamente(destaqueExtra || this._rankAlcancado === "S");
  }

  public override reiniciar(): void {
    super.reiniciar();
    this._rankAlcancado = null;
  }
}

export interface PropsObjetivoCombateTatico {
  readonly missaoId: CodigoMissaoSecundaria;
  readonly elementoObrigatorioId: string;
  readonly descricaoFelina: string;
  readonly descricaoHumana: string;
}

/**
 * Objetivo de Combate Tático Opcional (ex.: vencer `side_grama_desforra_varal`
 * conquistando o elemento `carne_no_varal`).
 */
export class ObjetivoCombateTatico extends ObjetivoMissao {
  private readonly _missaoId: CodigoMissaoSecundaria;
  private readonly _elementoObrigatorioId: string;

  constructor(props: PropsObjetivoCombateTatico) {
    super(props.descricaoFelina, props.descricaoHumana);
    this._missaoId = props.missaoId;
    this._elementoObrigatorioId = props.elementoObrigatorioId;
  }

  public override get tipo(): TipoObjetivoMissao {
    return "combate_tatico";
  }

  public get missaoId(): CodigoMissaoSecundaria {
    return this._missaoId;
  }

  public get elementoObrigatorioId(): string {
    return this._elementoObrigatorioId;
  }

  public override avaliarEvento(evento: EventoProgressoMissao): boolean {
    if (evento.tipo !== "combate_opcional_concluido" || evento.missaoId !== this._missaoId) {
      return false;
    }
    if (!evento.venceu) {
      return false;
    }
    if (!evento.elementosUsadosPeloJogador.includes(this._elementoObrigatorioId)) {
      return false;
    }

    this.marcarConcluido(evento.aliadosCaidos === 0);
    return true;
  }
}

export interface PropsObjetivoInteracaoNpc {
  readonly missaoId: CodigoMissaoSecundaria;
  readonly descricaoFelina: string;
  readonly descricaoHumana: string;
}

/**
 * Objetivo Narrativo de Escolha estilo *Like a Dragon* (ex.: 3 batidas cômicas com `npc_chrono`).
 */
export class ObjetivoInteracaoNpc extends ObjetivoMissao {
  private readonly _missaoId: CodigoMissaoSecundaria;

  constructor(props: PropsObjetivoInteracaoNpc) {
    super(props.descricaoFelina, props.descricaoHumana);
    this._missaoId = props.missaoId;
  }

  public override get tipo(): TipoObjetivoMissao {
    return "interacao_npc";
  }

  public get missaoId(): CodigoMissaoSecundaria {
    return this._missaoId;
  }

  public override avaliarEvento(evento: EventoProgressoMissao): boolean {
    if (evento.tipo !== "interacao_narrativa_concluida" || evento.missaoId !== this._missaoId) {
      return false;
    }
    if (!evento.etapaFinalAlcancada) {
      return false;
    }

    this.marcarConcluido(false);
    return true;
  }
}
