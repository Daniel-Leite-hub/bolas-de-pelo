import type { CodigoNpc } from "../narrative/DialogoTypes";
import type { CodigoTerreno } from "../territories/TerrenoCidade";
import type { LentePercepcao } from "../types/CombateTypes";
import type {
  CodigoMinigameMapa,
  CodigoMissaoSecundariaMapa,
  CodigoPontoInteresse,
  ProgressoMapaBairro,
  RepresentacaoVisualPonto,
  RetanguloColisao,
  TipoPontoInteresse,
  Vetor2D,
} from "./MapaTypes";

export interface PropsPontoInteresseMapa {
  readonly id: CodigoPontoInteresse;
  readonly setor: CodigoTerreno;
  readonly tipo: TipoPontoInteresse;
  readonly posicao: Vetor2D;
  readonly raioInteracao?: number;
  readonly zonaGatilho?: RetanguloColisao;
  readonly representacao: RepresentacaoVisualPonto;
  readonly ambienteDescricao: string;
  readonly rotuloFelino: string;
  readonly rotuloHumano: string;
  readonly npcIds?: readonly CodigoNpc[];
  readonly ancorasNpc?: Readonly<Partial<Record<CodigoNpc, Vetor2D>>>;
  readonly atoNumero?: 1 | 2 | 3 | 4 | 5;
  readonly minigameId?: CodigoMinigameMapa;
  readonly missaoSecundariaId?: CodigoMissaoSecundariaMapa;
  readonly atoMinimoAtivacao?: number;
  readonly requerQuarteto?: boolean;
  readonly interativoNoMapa?: boolean;
}

/**
 * Encapsula um dos **23 Pontos de Interesse (`R1`–`Q5`)** do Mapa-Múndi `2560×1440`
 * (Módulo `08`), com âncora calibrada, zona de gatilho opcional (ex.: Portão `Q4`),
 * regras de ativação por progresso e rótulos bilíngues (`Lente Felina` × `Lente Humana`).
 */
export class PontoInteresseMapa {
  public static readonly RAIO_INTERACAO_PADRAO = 88;

  private readonly _id: CodigoPontoInteresse;
  private readonly _setor: CodigoTerreno;
  private readonly _tipo: TipoPontoInteresse;
  private readonly _posicao: Vetor2D;
  private readonly _raioInteracao: number;
  private readonly _zonaGatilho: RetanguloColisao | undefined;
  private readonly _representacao: RepresentacaoVisualPonto;
  private readonly _ambienteDescricao: string;
  private readonly _rotuloFelino: string;
  private readonly _rotuloHumano: string;
  private readonly _npcIds: readonly CodigoNpc[];
  private readonly _ancorasNpc: Readonly<Partial<Record<CodigoNpc, Vetor2D>>>;
  private readonly _atoNumero: 1 | 2 | 3 | 4 | 5 | undefined;
  private readonly _minigameId: CodigoMinigameMapa | undefined;
  private readonly _missaoSecundariaId: CodigoMissaoSecundariaMapa | undefined;
  private readonly _atoMinimoAtivacao: number;
  private readonly _requerQuarteto: boolean;
  private readonly _interativoNoMapa: boolean;

  constructor(props: PropsPontoInteresseMapa) {
    this._id = props.id;
    this._setor = props.setor;
    this._tipo = props.tipo;
    this._posicao = { x: props.posicao.x, y: props.posicao.y };
    this._raioInteracao = props.raioInteracao ?? PontoInteresseMapa.RAIO_INTERACAO_PADRAO;
    this._zonaGatilho = props.zonaGatilho ? { ...props.zonaGatilho } : undefined;
    this._representacao = props.representacao;
    this._ambienteDescricao = props.ambienteDescricao;
    this._rotuloFelino = props.rotuloFelino;
    this._rotuloHumano = props.rotuloHumano;
    this._npcIds = [...(props.npcIds ?? [])];
    this._ancorasNpc = props.ancorasNpc ? { ...props.ancorasNpc } : {};
    this._atoNumero = props.atoNumero;
    this._minigameId = props.minigameId;
    this._missaoSecundariaId = props.missaoSecundariaId;
    this._atoMinimoAtivacao = props.atoMinimoAtivacao ?? 0;
    this._requerQuarteto = props.requerQuarteto ?? false;
    this._interativoNoMapa = props.interativoNoMapa ?? true;
  }

  public get id(): CodigoPontoInteresse {
    return this._id;
  }

  public get setor(): CodigoTerreno {
    return this._setor;
  }

  public get tipo(): TipoPontoInteresse {
    return this._tipo;
  }

  public get posicao(): Vetor2D {
    return { ...this._posicao };
  }

  public get raioInteracao(): number {
    return this._raioInteracao;
  }

  public get zonaGatilho(): RetanguloColisao | undefined {
    return this._zonaGatilho ? { ...this._zonaGatilho } : undefined;
  }

  public get representacao(): RepresentacaoVisualPonto {
    return this._representacao;
  }

  public get ambienteDescricao(): string {
    return this._ambienteDescricao;
  }

  public get rotuloFelino(): string {
    return this._rotuloFelino;
  }

  public get rotuloHumano(): string {
    return this._rotuloHumano;
  }

  public get npcIds(): readonly CodigoNpc[] {
    return [...this._npcIds];
  }

  public get atoNumero(): 1 | 2 | 3 | 4 | 5 | undefined {
    return this._atoNumero;
  }

  public get minigameId(): CodigoMinigameMapa | undefined {
    return this._minigameId;
  }

  public get missaoSecundariaId(): CodigoMissaoSecundariaMapa | undefined {
    return this._missaoSecundariaId;
  }

  public get atoMinimoAtivacao(): number {
    return this._atoMinimoAtivacao;
  }

  public get requerQuarteto(): boolean {
    return this._requerQuarteto;
  }

  public get interativoNoMapa(): boolean {
    return this._interativoNoMapa;
  }

  public obterRotulo(lente: LentePercepcao): string {
    return lente === "humana" ? this._rotuloHumano : this._rotuloFelino;
  }

  public obterAncoraNpc(npcId: CodigoNpc): Vetor2D {
    const especifica = this._ancorasNpc[npcId];
    return especifica ? { ...especifica } : { ...this._posicao };
  }

  public estaAtivo(progresso: ProgressoMapaBairro): boolean {
    if (this._requerQuarteto && !progresso.quartetoMontado) {
      return false;
    }
    return progresso.atosConcluidos >= this._atoMinimoAtivacao;
  }

  public calcularDistancia(origem: Vetor2D): number {
    if (this._zonaGatilho) {
      const clampX = Math.max(this._zonaGatilho.x0, Math.min(origem.x, this._zonaGatilho.x1));
      const clampY = Math.max(this._zonaGatilho.y0, Math.min(origem.y, this._zonaGatilho.y1));
      return Math.hypot(origem.x - clampX, origem.y - clampY);
    }
    return Math.hypot(origem.x - this._posicao.x, origem.y - this._posicao.y);
  }

  public estaAoAlcance(origem: Vetor2D, margemZonaGatilho = 14): boolean {
    if (!this._interativoNoMapa) {
      return false;
    }
    if (this._zonaGatilho) {
      return this.calcularDistancia(origem) <= margemZonaGatilho;
    }
    return this.calcularDistancia(origem) <= this._raioInteracao;
  }
}
