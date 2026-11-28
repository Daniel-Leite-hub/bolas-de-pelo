import type {
  EventoCombate,
  GeradorAleatorio,
  ModificadorCombateTerritorio,
  OpcoesDano,
  PosicaoFormacao,
  ResultadoDano,
} from "../types/CombateTypes";
import { Gato } from "./Gato";
import type { RacaGato } from "./RacaGato";

export interface OpcoesGatoViraLixo {
  readonly id: number;
  readonly nome: string;
  readonly raca?: RacaGato;
  readonly cargasTampaIniciais?: number;
  readonly apelidoGangue?: string;
  readonly posicaoInicial?: PosicaoFormacao;
  readonly geradorAleatorio?: GeradorAleatorio;
}

/**
 * 7ª classe jogável — Gato Vira-Lixo (gato vivendo dentro de uma lixeira de metal!).
 * Identidade 100% única:
 * - **Tampa de Lata com cargas (`_cargasTampa`):** enquanto tiver cargas, absorve 50% do golpe direto
 *   (e `override afiarGarras()` conserta +1 carga da tampa!).
 * - **Imunidade a sustos (`override reagirAoSusto`):** fecha a tampa e ignora motos, carros e cachorros!
 * - **Único que CAUSA susto (`Revirar a Lixeira`):** quando saudável, arremessa uma Lata Barulhenta
 *   que aciona `alvo.reagirAoSusto()` (espantando o rival para a Retaguarda e drenando ponto!);
 *   quando ferido (<= 50% HP), acha sardinha na lata, se cura e conserta a tampa!
 */
export class GatoViraLixo extends Gato {
  public static readonly CUSTO_REVIRAR_LIXEIRA = 2;
  public static readonly CARGAS_TAMPA_MAX = 3;

  private readonly _cargasTampaIniciais: number;
  private _cargasTampa: number;

  constructor(opcoes: OpcoesGatoViraLixo) {
    super({
      id: opcoes.id,
      nome: opcoes.nome,
      alcance: "corpo_a_corpo",
      spriteId: "vira-lixo",
      ...(opcoes.raca ? { raca: opcoes.raca } : {}),
      ...(opcoes.apelidoGangue ? { apelidoGangue: opcoes.apelidoGangue } : {}),
      ...(opcoes.posicaoInicial ? { posicaoInicial: opcoes.posicaoInicial } : {}),
      ...(opcoes.geradorAleatorio ? { geradorAleatorio: opcoes.geradorAleatorio } : {}),
    });
    const cargas = Math.min(
      GatoViraLixo.CARGAS_TAMPA_MAX,
      Math.max(1, Math.floor(opcoes.cargasTampaIniciais ?? 2))
    );
    this._cargasTampaIniciais = cargas;
    this._cargasTampa = cargas;
  }

  public get cargasTampa(): number {
    return this._cargasTampa;
  }

  public get classeNome(): string {
    return "Gato Vira-Lixo";
  }

  public get nomeHabilidadeEspecial(): string {
    return "Revirar a Lixeira";
  }

  public get descricaoHabilidadeEspecial(): string {
    return "Fortaleza exclusiva: Tampa de Lata absorve 50% de golpes por carga e ignora sustos. Revirar a Lixeira (escala com Inteligência) arremessa lata barulhenta que ASSUSTA o rival — ou encontra comida e conserta a tampa quando ferido!";
  }

  public get custoPontosEspecial(): number {
    return GatoViraLixo.CUSTO_REVIRAR_LIXEIRA;
  }

  public override restaurarParaNovaBatalha(): void {
    super.restaurarParaNovaBatalha();
    this._cargasTampa = this._cargasTampaIniciais;
  }

  /**
   * Sobrescrita de `afiarGarras()`: além de +2 pts e Pelo Blindado,
   * bate a pata na lata e conserta +1 carga da Tampa de Lata!
   */
  public override afiarGarras(): EventoCombate {
    const eventoBase = super.afiarGarras();
    const consertou = this._cargasTampa < GatoViraLixo.CARGAS_TAMPA_MAX;
    if (consertou) {
      this._cargasTampa += 1;
    }

    return {
      ...eventoBase,
      mensagem: `${this.nome} afiou as garras na lata de lixo (+${eventoBase.pontosDelta ?? 0} pts, Pelo Blindado)${
        consertou ? ` e ajeitou a Tampa de Lata (${this._cargasTampa}/${GatoViraLixo.CARGAS_TAMPA_MAX})!` : "!"
      }`,
    };
  }

  /**
   * Sobrescrita de `receberDano()`: enquanto houver cargas na Tampa de Lata,
   * absorve 50% do dano direto e consome 1 carga antes de delegar a `super.receberDano()`.
   */
  public override receberDano(valorBruto: number, opcoes?: OpcoesDano): ResultadoDano {
    if (valorBruto > 0 && this.estaVivo() && !opcoes?.ignorarEscudo && this._cargasTampa > 0) {
      this._cargasTampa -= 1;
      const danoAmortecido = Math.max(1, Math.round(valorBruto * 0.5));
      const resultado = super.receberDano(danoAmortecido, opcoes);
      return {
        ...resultado,
        absorvidoPorTampa: true,
      };
    }

    return super.receberDano(valorBruto, opcoes);
  }

  /**
   * Sobrescrita de `reagirAoSusto()`: simplesmente fecha a tampa da lixeira e ignora
   * completamente sustos de carros, motos e latidos de cachorro!
   */
  public override reagirAoSusto(origem: string, _penalidadePontos?: number): EventoCombate {
    return {
      tipo: "SUSTO",
      atorId: this.id,
      atorNome: this.nome,
      esquivou: true,
      mensagem: `${origem}! Mas ${this.nome} fechou a tampa da lixeira por dentro e nem piscou!`,
      mensagemHumana: `${origem} — a tampa da lixeira bateu por dentro; ${this.nome} continuou seguro lá dentro.`,
    };
  }

  public usarHabilidadeEspecial(
    alvo: Gato,
    _aliados?: Gato[],
    territorio?: ModificadorCombateTerritorio
  ): EventoCombate {
    this.validarPodeAgir("revirar a lixeira");
    this.validarAlvoOfensivo(alvo);
    this.consumirPontosHabilidade(this.custoPontosEspecial);

    // Ferido (<= 50% vida): encontra comida boa com Inteligência, conserta a tampa e bate leve
    const estaFerido = this.vida <= Math.floor(this.vidaMaxima * 0.5);
    if (estaFerido) {
      const curaAchado = this.recuperarVida(18 + Math.round(this.inteligencia * 0.8));
      if (this._cargasTampa < GatoViraLixo.CARGAS_TAMPA_MAX) {
        this._cargasTampa += 1;
      }
      const danoTampa = this.aplicarTerritorioNoDano(
        Math.round(this.calcularAtaqueEfetivo() * 0.85),
        territorio
      );
      const resultado = alvo.receberDano(danoTampa, {
        atacante: this,
        ataqueCorpoACorpo: true,
      });

      return {
        tipo: "HABILIDADE",
        atorId: this.id,
        atorNome: this.nome,
        alvoId: alvo.id,
        alvoNome: alvo.nome,
        dano: resultado.danoFinal,
        cura: curaAchado,
        pontosDelta: -this.custoPontosEspecial,
        mensagem: `${this.nome} revirou a lixeira, achou sardinha (+${curaAchado} vida), reforçou a tampa (${this._cargasTampa} cargas) e bateu em ${alvo.nome} (${resultado.danoFinal} de dano)!`,
        mensagemHumana: `${this.nome} comeu um petisco perdido dentro da lata e empurrou a tampa de metal contra ${alvo.nome}.`,
      };
    }

    // Saudável: arremessa Lata Barulhenta causando dano por Inteligência + Força e provocando SUSTO no alvo!
    const danoBase = Math.round(this.forca * 0.85 + this.inteligencia * 0.9);
    const danoBruto = this.aplicarTerritorioNoDano(danoBase, territorio);
    const resultado = alvo.receberDano(danoBruto);

    if (resultado.esquivou) {
      return {
        tipo: "ESQUIVA",
        atorId: this.id,
        atorNome: this.nome,
        alvoId: alvo.id,
        alvoNome: alvo.nome,
        dano: 0,
        pontosDelta: -this.custoPontosEspecial,
        esquivou: true,
        mensagem: `${this.nome} arremessou uma Lata Barulhenta, mas ${alvo.nome} desviou!`,
      };
    }

    let assustouAlvo = false;
    if (alvo.estaVivo()) {
      const reacao = alvo.reagirAoSusto(`Lata barulhenta arremessada por ${this.nome}`, 1);
      assustouAlvo = !reacao.esquivou;
    }

    return {
      tipo: "HABILIDADE",
      atorId: this.id,
      atorNome: this.nome,
      alvoId: alvo.id,
      alvoNome: alvo.nome,
      dano: resultado.danoFinal,
      pontosDelta: -this.custoPontosEspecial,
      inverterFlancoAlvo: assustouAlvo,
      mensagem: `${this.nome} arremessou uma Lata Barulhenta em ${alvo.nome} (${resultado.danoFinal} de dano)${
        assustouAlvo ? " — CLANG! O barulhão assustou o rival para a Retaguarda (-1 pt)!" : "!"
      }`,
      mensagemHumana: `${this.nome} jogou uma latinha vazia fazendo um barulhão no asfalto para espantar ${alvo.nome}!`,
    };
  }
}
