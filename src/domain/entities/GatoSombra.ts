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
 * Ninja de Telhado (alcance furtivo).
 * Identidade única: Único especialista em Esquiva, Crítico com ponto bônus de ritmo (Press Turn)
 * e Inversão de Flanco 180° (`Emboscada do Telhado`, com bônus extra contra alvos na Retaguarda!).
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
      alcance: "furtivo",
      spriteId: "sombra",
      ...(opcoes.raca ? { raca: opcoes.raca } : {}),
      ...(opcoes.apelidoGangue ? { apelidoGangue: opcoes.apelidoGangue } : {}),
      ...(opcoes.posicaoInicial ? { posicaoInicial: opcoes.posicaoInicial } : {}),
      ...(opcoes.geradorAleatorio ? { geradorAleatorio: opcoes.geradorAleatorio } : {}),
    });
    this._chanceEsquiva = this.limitarChance(
      opcoes.chanceEsquiva ?? 0.12 + this.furtividade * 0.01
    );
    this._chanceCritico = this.limitarChance(
      opcoes.chanceCritico ?? 0.12 + this.furtividade * 0.01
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
    return "Golpe furtivo exclusivo: atravessa cobertura com crítico garantido (+25% se o alvo estiver na Retaguarda) e inverte a linha do alvo (Infantaria ↔ Retaguarda)!";
  }

  public get custoPontosEspecial(): number {
    return GatoSombra.CUSTO_EMBOSCADA;
  }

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
    const resultado = adversario.receberDano(danoBruto, {
      atacante: this,
      ataqueCorpoACorpo: true,
    });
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
      mensagemHumana: `${this.nome} pulou silencioso do muro bem nas costas de ${adversario.nome}!`,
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

    const estavaNaRetaguarda = alvo.posicao === "retaguarda";
    const bonusRetaguarda = estavaNaRetaguarda ? 1.25 : 1;
    const bonusNoite = territorio?.periodoAtual === "noite" ? 1.15 : 1;
    const danoBase =
      (this.calcularAtaqueEfetivo() + Math.round(this.furtividade * 0.4)) *
      GatoSombra.MULTIPLICADOR_CRITICO *
      bonusRetaguarda *
      bonusNoite;

    const danoBruto = this.aplicarTerritorioNoDano(Math.round(danoBase), territorio);
    const resultado = alvo.receberDano(danoBruto, {
      atacante: this,
      ataqueCorpoACorpo: true,
    });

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

    // Inversão de perspectiva tática: vira Infantaria <-> Retaguarda do alvo
    alvo.posicao = estavaNaRetaguarda ? "infantaria" : "retaguarda";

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
      mensagem: `${this.nome} executou ${this.nomeHabilidadeEspecial} em ${alvo.nome} (${resultado.danoFinal} de dano crítico${
        estavaNaRetaguarda ? " com bônus de emboscada na Retaguarda" : ""
      }) e jogou o alvo para a ${alvo.posicao}!`,
      mensagemHumana: `${this.nome} surpreendeu ${alvo.nome} por trás do muro e fez o rival correr pro outro lado!`,
    };
  }
}
