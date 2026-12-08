import type { CodigoRacaGato } from "../entities/RacaGato";
import { ValidacaoDominioError } from "../exceptions";
import type { CodigoTerreno } from "../territories/TerrenoCidade";
import type { CodigoJobGato, LentePercepcao } from "../types/CombateTypes";
import type {
  CategoriaNpc,
  CodigoNpc,
  ContextoExibicaoNpc,
  ExpressaoRetrato,
  OrigemArteRetrato,
  PropsNpcBairro,
  TemaMolduraNpc,
} from "./DialogoTypes";

/**
 * Entidade de domínio imutável que encapsula a ficha canônica de um dos 19 NPCs do bairro.
 * Garante resolução segura de expressões/chaves de retrato (`public/assets/manifest.json`)
 * e aplica a proteção anti-spoiler de **Oncinha** até o Epílogo.
 */
export class NpcBairro {
  private readonly _id: CodigoNpc;
  private readonly _slugRetrato: string;
  private readonly _nome: string;
  private readonly _nomeRealSecreto: string | null;
  private readonly _categoria: CategoriaNpc;
  private readonly _terrenoPadrao: CodigoTerreno;
  private readonly _tituloFelino: string;
  private readonly _tituloHumano: string;
  private readonly _tituloHumanoRevelado: string | null;
  private readonly _temaMoldura: TemaMolduraNpc;
  private readonly _expressoesDisponiveis: readonly ExpressaoRetrato[];
  private readonly _expressaoPadrao: ExpressaoRetrato;
  private readonly _origemArte: OrigemArteRetrato;
  private readonly _fallbackSpriteVarianteId: string | null;
  private readonly _racaCombate: CodigoRacaGato | null;
  private readonly _jobCombate: CodigoJobGato | null;

  constructor(props: PropsNpcBairro) {
    if (props.expressoesDisponiveis.length === 0) {
      throw new ValidacaoDominioError(
        `O NPC "${props.id}" precisa ter ao menos uma expressão de retrato cadastrada.`
      );
    }
    if (!props.expressoesDisponiveis.includes(props.expressaoPadrao)) {
      throw new ValidacaoDominioError(
        `A expressão padrão "${props.expressaoPadrao}" do NPC "${props.id}" não consta em expressoesDisponiveis.`
      );
    }

    this._id = props.id;
    this._slugRetrato = props.slugRetrato;
    this._nome = props.nome;
    this._nomeRealSecreto = props.nomeRealSecreto ?? null;
    this._categoria = props.categoria;
    this._terrenoPadrao = props.terrenoPadrao;
    this._tituloFelino = props.tituloFelino;
    this._tituloHumano = props.tituloHumano;
    this._tituloHumanoRevelado = props.tituloHumanoRevelado ?? null;
    this._temaMoldura = props.temaMoldura;
    this._expressoesDisponiveis = [...props.expressoesDisponiveis];
    this._expressaoPadrao = props.expressaoPadrao;
    this._origemArte = props.origemArte;
    this._fallbackSpriteVarianteId = props.fallbackSpriteVarianteId ?? null;
    this._racaCombate = props.racaCombate ?? null;
    this._jobCombate = props.jobCombate ?? null;
  }

  public get id(): CodigoNpc {
    return this._id;
  }

  public get slugRetrato(): string {
    return this._slugRetrato;
  }

  public get nome(): string {
    return this._nome;
  }

  public get categoria(): CategoriaNpc {
    return this._categoria;
  }

  public get terrenoPadrao(): CodigoTerreno {
    return this._terrenoPadrao;
  }

  public get tituloFelino(): string {
    return this._tituloFelino;
  }

  public get tituloHumano(): string {
    return this._tituloHumano;
  }

  public get temaMoldura(): TemaMolduraNpc {
    return this._temaMoldura;
  }

  public get expressoesDisponiveis(): readonly ExpressaoRetrato[] {
    return [...this._expressoesDisponiveis];
  }

  public get expressaoPadrao(): ExpressaoRetrato {
    return this._expressaoPadrao;
  }

  public get origemArte(): OrigemArteRetrato {
    return this._origemArte;
  }

  public get fallbackSpriteVarianteId(): string | null {
    return this._fallbackSpriteVarianteId;
  }

  public get racaCombate(): CodigoRacaGato | null {
    return this._racaCombate;
  }

  public get jobCombate(): CodigoJobGato | null {
    return this._jobCombate;
  }

  /**
   * Resolve uma expressão desejada garantindo que sempre pertença ao catálogo válido do NPC.
   */
  public resolverExpressao(desejada?: ExpressaoRetrato): ExpressaoRetrato {
    if (desejada && this._expressoesDisponiveis.includes(desejada)) {
      return desejada;
    }
    return this._expressaoPadrao;
  }

  /**
   * Retorna a chave exata em `public/assets/manifest.json["retratos"]` (`<slug>-<expressao>`),
   * mantendo o domínio 100% desacoplado de URLs ou `import.meta.env.BASE_URL`.
   */
  public obterChaveRetrato(expressao?: ExpressaoRetrato): string {
    return `${this._slugRetrato}-${this.resolverExpressao(expressao)}`;
  }

  /**
   * Retorna o nome exibido na caixa de diálogo/HUD respeitando a regra anti-spoiler de **Oncinha**.
   */
  public obterNomeExibicao(lente: LentePercepcao, contexto?: ContextoExibicaoNpc): string {
    if (lente === "humana" && contexto?.oncinhaRevelado && this._nomeRealSecreto) {
      return this._nomeRealSecreto;
    }
    return this._nome;
  }

  /**
   * Retorna o título reativo à Lente (*Felina* × *Humana*), ocultando `"Oncinha"` até o Epílogo.
   */
  public obterTitulo(lente: LentePercepcao, contexto?: ContextoExibicaoNpc): string {
    if (lente === "felina") {
      return this._tituloFelino;
    }
    if (contexto?.oncinhaRevelado && this._tituloHumanoRevelado) {
      return this._tituloHumanoRevelado;
    }
    return this._tituloHumano;
  }
}
