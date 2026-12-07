import type { LentePercepcao } from "../types/CombateTypes";
import type {
  CodigoBarreiraMapa,
  EstadoBarreiraMapa,
  GrupoBarreiraLogica,
  ProgressoMapaBairro,
  RetanguloColisao,
} from "./MapaTypes";

export type VisibilidadePropBarreira = "bloqueada" | "desbloqueada";

export interface PropsBarreiraProgressao {
  readonly id: CodigoBarreiraMapa;
  readonly grupoLogico: GrupoBarreiraLogica;
  readonly nome: string;
  readonly retangulo: RetanguloColisao;
  readonly requerQuartetoParaLiberar?: boolean;
  readonly atosNecessariosParaLiberar: number;
  readonly avisoFelino: string;
  readonly avisoHumano: string;
  readonly propAssetKey?: string;
  readonly propVisivelQuando?: VisibilidadePropBarreira;
}

/**
 * Encapsula uma barreira orgânica de progressão do bairro (7 barreiras lógicas em 8 retângulos:
 * `BAR_01A/B`, `BAR_02`, `BAR_03`, `BAR_04`, `BAR_05`, `BAR_06`, `BAR_07`), impedindo quebra de
 * sequência e destrancando os 2 loops de atalho conforme os Atos I–IV são vencidos.
 */
export class BarreiraProgressao {
  private readonly _id: CodigoBarreiraMapa;
  private readonly _grupoLogico: GrupoBarreiraLogica;
  private readonly _nome: string;
  private readonly _retangulo: RetanguloColisao;
  private readonly _requerQuartetoParaLiberar: boolean;
  private readonly _atosNecessariosParaLiberar: number;
  private readonly _avisoFelino: string;
  private readonly _avisoHumano: string;
  private readonly _propAssetKey: string | undefined;
  private readonly _propVisivelQuando: VisibilidadePropBarreira | undefined;

  constructor(props: PropsBarreiraProgressao) {
    this._id = props.id;
    this._grupoLogico = props.grupoLogico;
    this._nome = props.nome;
    this._retangulo = { ...props.retangulo };
    this._requerQuartetoParaLiberar = props.requerQuartetoParaLiberar ?? false;
    this._atosNecessariosParaLiberar = props.atosNecessariosParaLiberar;
    this._avisoFelino = props.avisoFelino;
    this._avisoHumano = props.avisoHumano;
    this._propAssetKey = props.propAssetKey;
    this._propVisivelQuando = props.propVisivelQuando;
  }

  public get id(): CodigoBarreiraMapa {
    return this._id;
  }

  public get grupoLogico(): GrupoBarreiraLogica {
    return this._grupoLogico;
  }

  public get nome(): string {
    return this._nome;
  }

  public get retangulo(): RetanguloColisao {
    return { ...this._retangulo };
  }

  public get atosNecessariosParaLiberar(): number {
    return this._atosNecessariosParaLiberar;
  }

  public get avisoFelino(): string {
    return this._avisoFelino;
  }

  public get avisoHumano(): string {
    return this._avisoHumano;
  }

  public get propAssetKey(): string | undefined {
    return this._propAssetKey;
  }

  public get propVisivelQuando(): VisibilidadePropBarreira | undefined {
    return this._propVisivelQuando;
  }

  public estaBloqueada(progresso: ProgressoMapaBairro): boolean {
    if (this._requerQuartetoParaLiberar && !progresso.quartetoMontado) {
      return true;
    }
    return progresso.atosConcluidos < this._atosNecessariosParaLiberar;
  }

  public propEstaVisivel(progresso: ProgressoMapaBairro): boolean {
    if (!this._propAssetKey || !this._propVisivelQuando) {
      return false;
    }
    const bloqueada = this.estaBloqueada(progresso);
    return this._propVisivelQuando === "bloqueada" ? bloqueada : !bloqueada;
  }

  public obterAviso(lente: LentePercepcao): string {
    return lente === "humana" ? this._avisoHumano : this._avisoFelino;
  }

  public obterEstado(progresso: ProgressoMapaBairro): EstadoBarreiraMapa {
    const base: EstadoBarreiraMapa = {
      id: this._id,
      grupoLogico: this._grupoLogico,
      bloqueada: this.estaBloqueada(progresso),
      retangulo: { ...this._retangulo },
      propVisivel: this.propEstaVisivel(progresso),
      avisoFelino: this._avisoFelino,
      avisoHumano: this._avisoHumano,
    };

    if (this._propAssetKey !== undefined) {
      return { ...base, propAssetKey: this._propAssetKey };
    }
    return base;
  }
}
