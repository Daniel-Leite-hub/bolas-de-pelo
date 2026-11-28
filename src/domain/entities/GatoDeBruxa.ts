import { DoenteEffect } from "../effects";
import type {
  EventoCombate,
  GeradorAleatorio,
  ModificadorCombateTerritorio,
  PosicaoFormacao,
} from "../types/CombateTypes";
import { Gato } from "./Gato";
import type { RacaGato } from "./RacaGato";

export interface OpcoesGatoDeBruxa {
  readonly id: number;
  readonly nome: string;
  readonly raca?: RacaGato;
  readonly nivelAzar?: number;
  readonly apelidoGangue?: string;
  readonly posicaoInicial?: PosicaoFormacao;
  readonly geradorAleatorio?: GeradorAleatorio;
}

/**
 * Evolução direta da classe `Mago` do baseline, adaptada à superstição de gato preto / gato de bruxa.
 * Especialista de Retaguarda (alcance à distância) com teto maior de Pontos de Garra,
 * capaz de dar azar (drenar pontos do alvo) e lançar Sexta-Feira 13 ignorando defesa.
 */
export class GatoDeBruxa extends Gato {
  public static readonly CUSTO_SEXTA_FEIRA_13 = 2;
  public static readonly CHANCE_MAU_OLHADO = 0.3;

  private _nivelAzar: number;

  constructor(opcoes: OpcoesGatoDeBruxa) {
    super({
      id: opcoes.id,
      nome: opcoes.nome,
      vidaMaxima: 95,
      forca: 12,
      velocidade: 12,
      furtividade: 10,
      inteligencia: 18,
      alcance: "distancia",
      pontosHabilidadeIniciais: 3,
      pontosHabilidadeMaximos: 6,
      spriteId: "bruxa",
      ...(opcoes.raca ? { raca: opcoes.raca } : {}),
      ...(opcoes.apelidoGangue ? { apelidoGangue: opcoes.apelidoGangue } : {}),
      ...(opcoes.posicaoInicial ? { posicaoInicial: opcoes.posicaoInicial } : {}),
      ...(opcoes.geradorAleatorio ? { geradorAleatorio: opcoes.geradorAleatorio } : {}),
    });
    const azar = opcoes.nivelAzar ?? 8;
    this._nivelAzar = azar >= 0 ? Math.round(azar) : 0;
  }

  public get nivelAzar(): number {
    return this._nivelAzar;
  }

  public set nivelAzar(valor: number) {
    if (valor >= 0) {
      this._nivelAzar = Math.round(valor);
    }
  }

  public get classeNome(): string {
    return "Gato de Bruxa";
  }

  public get nomeHabilidadeEspecial(): string {
    return "Sexta-Feira 13";
  }

  public get descricaoHabilidadeEspecial(): string {
    return "Lança um agouro à distância que ignora defesa e cobertura de Infantaria, aplicando Adoentado (-20% ataque, -40% cura, +15% dano sofrido).";
  }

  public get custoPontosEspecial(): number {
    return GatoDeBruxa.CUSTO_SEXTA_FEIRA_13;
  }

  /**
   * Sobrescrita de `afiarGarras()` usando `super`: sob a superstição da lua,
   * recupera +1 Ponto de Garra adicional (+3 no total + Pelo Blindado por 1 turno).
   */
  public override afiarGarras(): EventoCombate {
    const eventoBase = super.afiarGarras();
    const extra = this.ganharPontosHabilidade(1);
    const totalGanho = (eventoBase.pontosDelta ?? 0) + extra;

    return {
      ...eventoBase,
      pontosDelta: totalGanho,
      mensagem: `${this.nome} afiou as garras sob o caldeirão da lua (+${totalGanho} pts de habilidade) e ativou Pelo Blindado!`,
    };
  }

  /**
   * Sobrescrita de `atacar()` usando `super.atacar()`:
   * Se o alvo já estiver com algum debuff OU cair no azar (30% controlável pelo RNG),
   * dispara "Mau-Olhado", causando dano supersticioso extra e drenando 1 Ponto de Garra do alvo.
   */
  public override atacar(
    adversario: Gato,
    territorio?: ModificadorCombateTerritorio
  ): EventoCombate {
    const eventoBase = super.atacar(adversario, territorio);

    if (eventoBase.esquivou || !adversario.estaVivo()) {
      return eventoBase;
    }

    const alvoComDebuff = adversario.efeitos.some((efeito) => efeito.tipo === "debuff");
    const disparouAzar = alvoComDebuff || this.gerarAleatorio() < GatoDeBruxa.CHANCE_MAU_OLHADO;

    if (!disparouAzar) {
      return eventoBase;
    }

    const danoAgouro =
      this._nivelAzar > 0
        ? adversario.receberDano(this._nivelAzar, { ignorarDefesa: true }).danoFinal
        : 0;
    const pontosPerdidos = adversario.perderPontosHabilidade(1);
    const danoTotal = (eventoBase.dano ?? 0) + danoAgouro;

    return {
      ...eventoBase,
      dano: danoTotal,
      mensagem: `${this.nome} cruzou o caminho de ${adversario.nome} com Mau-Olhado! Causou ${danoTotal} de dano${
        pontosPerdidos > 0 ? ` e deu azar (-${pontosPerdidos} pt de habilidade do alvo)` : ""
      }!`,
    };
  }

  public usarHabilidadeEspecial(
    alvo: Gato,
    _aliados?: Gato[],
    territorio?: ModificadorCombateTerritorio
  ): EventoCombate {
    this.validarPodeAgir("lançar Sexta-Feira 13");
    this.validarAlvoOfensivo(alvo);
    this.consumirPontosHabilidade(this.custoPontosEspecial);

    const poderMistico = Math.round(this.inteligencia * this.calcularMultiplicadorPosicao());
    const danoBruto = this.aplicarTerritorioNoDano(
      Math.round(poderMistico + this._nivelAzar * 1.5),
      territorio
    );
    const resultado = alvo.receberDano(danoBruto, { ignorarEscudo: true });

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
        mensagem: `${this.nome} lançou ${this.nomeHabilidadeEspecial}, mas ${alvo.nome} conseguiu fugir do agouro!`,
      };
    }

    const doente = new DoenteEffect(3);
    alvo.aplicarEfeito(doente);

    return {
      tipo: "HABILIDADE",
      atorId: this.id,
      atorNome: this.nome,
      alvoId: alvo.id,
      alvoNome: alvo.nome,
      dano: resultado.danoFinal,
      pontosDelta: -this.custoPontosEspecial,
      statusAplicado: doente.nome,
      mensagem: `${this.nome} jogou ${this.nomeHabilidadeEspecial} em ${alvo.nome}: ${resultado.danoFinal} de dano (ignorou defesa) e deixou o alvo ${doente.nome} por 3 turnos!`,
    };
  }
}
