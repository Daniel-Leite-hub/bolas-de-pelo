import { SangramentoEffect } from "../effects";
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

export interface OpcoesGatoSombra {
  readonly id: number;
  readonly nome: string;
  readonly raca?: RacaGato;
  readonly chanceEsquiva?: number;
  readonly chanceCritico?: number;
  readonly apelidoGangue?: string;
  readonly posicaoInicial?: PosicaoFormacao;
  readonly geradorAleatorio?: GeradorAleatorio;
}

/**
 * Ninja de Telhado (alcance furtivo): atravessa cobertura de Infantaria,
 * pode esquivar de golpes diretos, acertar críticos que geram +1 Ponto de Garra bônus
 * (inspirado em SMT IV) e inverter a posição do alvo na formação 2×2.
 */
export class GatoSombra extends Gato {
  public static readonly CUSTO_EMBOSCADA = 2;
  public static readonly MULTIPLICADOR_CRITICO = 1.75;

  private _chanceEsquiva: number;
  private _chanceCritico: number;

  constructor(opcoes: OpcoesGatoSombra) {
    super({
      id: opcoes.id,
      nome: opcoes.nome,
      vidaMaxima: 90,
      forca: 17,
      velocidade: 18,
      furtividade: 18,
      inteligencia: 10,
      alcance: "furtivo",
      spriteId: "sombra",
      ...(opcoes.raca ? { raca: opcoes.raca } : {}),
      ...(opcoes.apelidoGangue ? { apelidoGangue: opcoes.apelidoGangue } : {}),
      ...(opcoes.posicaoInicial ? { posicaoInicial: opcoes.posicaoInicial } : {}),
      ...(opcoes.geradorAleatorio ? { geradorAleatorio: opcoes.geradorAleatorio } : {}),
    });
    this._chanceEsquiva = this.limitarChance(
      opcoes.chanceEsquiva ?? 0.15 + this.furtividade * 0.008
    );
    this._chanceCritico = this.limitarChance(
      opcoes.chanceCritico ?? 0.15 + this.furtividade * 0.008
    );
  }

  private limitarChance(valor: number): number {
    return Math.min(0.65, Math.max(0, valor));
  }

  public get chanceEsquiva(): number {
    return this._chanceEsquiva;
  }

  public set chanceEsquiva(valor: number) {
    this._chanceEsquiva = this.limitarChance(valor);
  }

  public get chanceCritico(): number {
    return this._chanceCritico;
  }

  public set chanceCritico(valor: number) {
    this._chanceCritico = this.limitarChance(valor);
  }

  public get classeNome(): string {
    return "Gato Sombra";
  }

  public get nomeHabilidadeEspecial(): string {
    return "Emboscada do Telhado";
  }

  public get descricaoHabilidadeEspecial(): string {
    return "Golpe furtivo com crítico garantido, aplica Arranhado (sangramento) e inverte a posição do alvo (Infantaria ↔ Retaguarda)!";
  }

  public get custoPontosEspecial(): number {
    return GatoSombra.CUSTO_EMBOSCADA;
  }

  /**
   * Sobrescrita de `receberDano()`: golpes diretos (não-DoT) podem ser esquivados
   * graças ao reflexo felino, evitando chamar `super.receberDano()` quando esquiva.
   */
  public override receberDano(valorBruto: number, opcoes?: OpcoesDano): ResultadoDano {
    if (
      valorBruto > 0 &&
      this.estaVivo() &&
      !opcoes?.ignorarEscudo &&
      this.gerarAleatorio() < this._chanceEsquiva
    ) {
      return {
        danoBruto: valorBruto,
        danoFinal: 0,
        esquivou: true,
        vidaRestante: this.vida,
        derrotado: false,
      };
    }

    return super.receberDano(valorBruto, opcoes);
  }

  /**
   * Sobrescrita de `atacar()`: chance de acerto crítico (aumentada à noite),
   * concedendo +1 Ponto de Garra bônus em caso de crítico.
   */
  public override atacar(
    adversario: Gato,
    territorio?: ModificadorCombateTerritorio
  ): EventoCombate {
    this.validarPodeAgir("atacar");
    this.validarAlvoOfensivo(adversario);

    const bonusNoite = territorio?.periodoAtual === "noite" ? 0.1 : 0;
    const ehCritico = this.gerarAleatorio() < this.limitarChance(this._chanceCritico + bonusNoite);

    if (!ehCritico) {
      return super.atacar(adversario, territorio);
    }

    const danoBase = Math.round(this.calcularAtaqueEfetivo() * GatoSombra.MULTIPLICADOR_CRITICO);
    const danoBruto = this.aplicarTerritorioNoDano(danoBase, territorio);
    const resultado = adversario.receberDano(danoBruto);
    // Crítico concede +1 ponto normal do ataque + 1 ponto bônus de ritmo (Press Turn)
    const ganhoPontos = this.ganharPontosHabilidade(Gato.GANHO_PONTOS_ATAQUE + 1);

    if (resultado.esquivou) {
      return {
        tipo: "ESQUIVA",
        atorId: this.id,
        atorNome: this.nome,
        alvoId: adversario.id,
        alvoNome: adversario.nome,
        dano: 0,
        pontosDelta: ganhoPontos,
        esquivou: true,
        mensagem: `${this.nome} tentou um golpe cirúrgico, mas ${adversario.nome} esquivou!`,
        mensagemHumana: `${this.nome} deu um bote rápido no muro, mas ${adversario.nome} desviou pulando pro lado.`,
      };
    }

    return {
      tipo: "CRITICO",
      atorId: this.id,
      atorNome: this.nome,
      alvoId: adversario.id,
      alvoNome: adversario.nome,
      dano: resultado.danoFinal,
      pontosDelta: ganhoPontos,
      critico: true,
      mensagem: `CRÍTICO! ${this.nome} acertou um ponto vital de ${adversario.nome} causando ${resultado.danoFinal} de dano! (+${ganhoPontos} pts de ritmo)`,
      mensagemHumana: `${this.nome} pulou de surpresa do telhado bem nas costas de ${adversario.nome}!`,
    };
  }

  public usarHabilidadeEspecial(
    alvo: Gato,
    _aliados?: Gato[],
    territorio?: ModificadorCombateTerritorio
  ): EventoCombate {
    this.validarPodeAgir("usar Emboscada do Telhado");
    this.validarAlvoOfensivo(alvo);
    this.consumirPontosHabilidade(this.custoPontosEspecial);

    const bonusNoite = territorio?.periodoAtual === "noite" ? 1.15 : 1;
    const danoBruto = this.aplicarTerritorioNoDano(
      Math.round(this.calcularAtaqueEfetivo() * GatoSombra.MULTIPLICADOR_CRITICO * bonusNoite),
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
        mensagem: `${this.nome} mergulhou em ${this.nomeHabilidadeEspecial}, mas ${alvo.nome} escapou das sombras!`,
      };
    }

    const sangramento = new SangramentoEffect(2, 8);
    alvo.aplicarEfeito(sangramento);
    // Inversão de perspectiva tática: força o alvo a trocar de linha (Infantaria <-> Retaguarda)
    alvo.posicao = alvo.posicao === "infantaria" ? "retaguarda" : "infantaria";

    return {
      tipo: "HABILIDADE",
      atorId: this.id,
      atorNome: this.nome,
      alvoId: alvo.id,
      alvoNome: alvo.nome,
      dano: resultado.danoFinal,
      pontosDelta: -this.custoPontosEspecial,
      critico: true,
      inverterFlancoAlvo: true,
      statusAplicado: sangramento.nome,
      mensagem: `${this.nome} executou ${this.nomeHabilidadeEspecial} em ${alvo.nome} (${resultado.danoFinal} de dano crítico), aplicou ${sangramento.nome} e jogou o alvo para a ${alvo.posicao}!`,
      mensagemHumana: `${this.nome} surpreendeu ${alvo.nome} por trás da cerca e fez o coitado correr pro outro lado do quintal!`,
    };
  }
}
