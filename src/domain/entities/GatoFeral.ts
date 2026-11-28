import { SangramentoEffect } from "../effects";
import type {
  EventoCombate,
  GeradorAleatorio,
  ModificadorCombateTerritorio,
  PosicaoFormacao,
} from "../types/CombateTypes";
import { Gato } from "./Gato";
import type { RacaGato } from "./RacaGato";

export interface OpcoesGatoFeral {
  readonly id: number;
  readonly nome: string;
  readonly raca?: RacaGato;
  readonly taxaDreno?: number;
  readonly apelidoGangue?: string;
  readonly posicaoInicial?: PosicaoFormacao;
  readonly geradorAleatorio?: GeradorAleatorio;
}

/**
 * Berserker / Vampiro de Terreno Baldio (Infantaria):
 * Fica até +50% mais forte conforme perde vida (`override calcularAtaqueEfetivo`)
 * e drena vida proporcional ao dano real causado (`override atacar`), respeitando `_vidaMaxima`.
 */
export class GatoFeral extends Gato {
  public static readonly CUSTO_MORDIDA_SELVAGEM = 3;
  public static readonly TAXA_DRENO_ESPECIAL = 0.55;

  private _taxaDreno: number;

  constructor(opcoes: OpcoesGatoFeral) {
    super({
      id: opcoes.id,
      nome: opcoes.nome,
      vidaMaxima: 105,
      forca: 21,
      velocidade: 14,
      furtividade: 12,
      inteligencia: 6,
      alcance: "corpo_a_corpo",
      spriteId: "feral",
      ...(opcoes.raca ? { raca: opcoes.raca } : {}),
      ...(opcoes.apelidoGangue ? { apelidoGangue: opcoes.apelidoGangue } : {}),
      ...(opcoes.posicaoInicial ? { posicaoInicial: opcoes.posicaoInicial } : {}),
      ...(opcoes.geradorAleatorio ? { geradorAleatorio: opcoes.geradorAleatorio } : {}),
    });
    this._taxaDreno = this.limitarTaxa(opcoes.taxaDreno ?? 0.3);
  }

  private limitarTaxa(valor: number): number {
    return Math.min(0.7, Math.max(0.05, valor));
  }

  public get taxaDreno(): number {
    return this._taxaDreno;
  }

  public set taxaDreno(valor: number) {
    this._taxaDreno = this.limitarTaxa(valor);
  }

  public get classeNome(): string {
    return "Gato Feral";
  }

  public get nomeHabilidadeEspecial(): string {
    return "Mordida Selvagem";
  }

  public get descricaoHabilidadeEspecial(): string {
    return "Fica mais forte quanto menor sua vida; desfere mordida voraz que drena 55% do dano como cura e causa Arranhado (sangramento).";
  }

  public get custoPontosEspecial(): number {
    return GatoFeral.CUSTO_MORDIDA_SELVAGEM;
  }

  /**
   * Sobrescrita de `calcularAtaqueEfetivo()` com `super`:
   * ganha até +50% de poder ofensivo proporcional à fração de vida perdida.
   */
  protected override calcularAtaqueEfetivo(): number {
    const base = super.calcularAtaqueEfetivo();
    const fracaoPerdida = Math.max(0, (this.vidaMaxima - this.vida) / this.vidaMaxima);
    const multiplicadorFuria = 1 + fracaoPerdida * 0.5;
    return Math.max(1, Math.round(base * multiplicadorFuria));
  }

  /**
   * Sobrescrita de `atacar()` com `super.atacar()`:
   * recupera vida equivalente a `_taxaDreno` do dano efetivo causado (limitada por `_vidaMaxima`).
   */
  public override atacar(
    adversario: Gato,
    territorio?: ModificadorCombateTerritorio
  ): EventoCombate {
    const eventoBase = super.atacar(adversario, territorio);

    if (eventoBase.esquivou || !eventoBase.dano || eventoBase.dano <= 0) {
      return eventoBase;
    }

    const curaDesejada = Math.max(1, Math.round(eventoBase.dano * this._taxaDreno));
    const curaEfetiva = this.recuperarVida(curaDesejada);

    return {
      ...eventoBase,
      cura: curaEfetiva,
      mensagem: `${this.nome} atacou ferozmente ${adversario.nome} (${eventoBase.dano} de dano) e drenou +${curaEfetiva} de vida! (+${eventoBase.pontosDelta ?? 0} pt)`,
      mensagemHumana: `${this.nome} avançou rosnando sobre ${adversario.nome} e saiu do embate ainda mais disposto.`,
    };
  }

  public usarHabilidadeEspecial(
    alvo: Gato,
    _aliados?: Gato[],
    territorio?: ModificadorCombateTerritorio
  ): EventoCombate {
    this.validarPodeAgir("usar Mordida Selvagem");
    this.validarAlvoOfensivo(alvo);
    this.consumirPontosHabilidade(this.custoPontosEspecial);

    const bonusNoite = territorio?.periodoAtual === "noite" ? 1.15 : 1;
    const danoBruto = this.aplicarTerritorioNoDano(
      Math.round(this.calcularAtaqueEfetivo() * 1.35 * bonusNoite),
      territorio
    );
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
        mensagem: `${this.nome} tentou ${this.nomeHabilidadeEspecial}, mas ${alvo.nome} escapou das presas!`,
      };
    }

    const sangramento = new SangramentoEffect(2, 8);
    alvo.aplicarEfeito(sangramento);
    const curaDesejada = Math.max(1, Math.round(resultado.danoFinal * GatoFeral.TAXA_DRENO_ESPECIAL));
    const curaEfetiva = this.recuperarVida(curaDesejada);

    return {
      tipo: "HABILIDADE",
      atorId: this.id,
      atorNome: this.nome,
      alvoId: alvo.id,
      alvoNome: alvo.nome,
      dano: resultado.danoFinal,
      cura: curaEfetiva,
      pontosDelta: -this.custoPontosEspecial,
      statusAplicado: sangramento.nome,
      mensagem: `${this.nome} cravou ${this.nomeHabilidadeEspecial} em ${alvo.nome} (${resultado.danoFinal} de dano), aplicou ${sangramento.nome} e recuperou +${curaEfetiva} de vida!`,
      mensagemHumana: `${this.nome} deu uma mordida forte em ${alvo.nome} e arrepiou o pelo todo no terreno baldio!`,
    };
  }
}
