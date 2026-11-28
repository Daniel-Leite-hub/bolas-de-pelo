import { DoenteEffect, FuriaEffect, SangramentoEffect } from "../effects";
import type {
  EventoCombate,
  GeradorAleatorio,
  ModificadorCombateTerritorio,
  OpcoesDano,
  PosicaoFormacao,
  ResultadoDano,
} from "../types/CombateTypes";
import { Gato } from "./Gato";
import { RACAS_GATO, type RacaGato } from "./RacaGato";

export interface OpcoesGatoChefe {
  readonly id: number;
  readonly nome?: string;
  readonly raca?: RacaGato;
  readonly apelidoGangue?: string;
  readonly posicaoInicial?: PosicaoFormacao;
  readonly geradorAleatorio?: GeradorAleatorio;
}

/**
 * Chefão Final da Campanha — Don Bigode, O Rei do Beco.
 * Possui transição automática de fase ao cair abaixo de 50% da vida máxima em `override receberDano()`,
 * ativando Fúria do Rei e desbloqueando a versão completa de Miado do Chefão (com inversão de flanco).
 */
export class GatoChefe extends Gato {
  public static readonly CUSTO_MIADO_CHEFAO = 3;

  private _faseAtual: 1 | 2 = 1;
  private _eventoTransicaoPendente: EventoCombate | null = null;

  constructor(opcoes: OpcoesGatoChefe) {
    super({
      id: opcoes.id,
      nome: opcoes.nome ?? "Don Bigode",
      vidaMaxima: 230,
      forca: 22,
      velocidade: 13,
      furtividade: 12,
      inteligencia: 14,
      alcance: "corpo_a_corpo",
      pontosHabilidadeIniciais: 3,
      pontosHabilidadeMaximos: 6,
      raca: opcoes.raca ?? RACAS_GATO.maine_coon,
      apelidoGangue: opcoes.apelidoGangue ?? "Império do Beco",
      spriteId: "don-bigode",
      ...(opcoes.posicaoInicial ? { posicaoInicial: opcoes.posicaoInicial } : {}),
      ...(opcoes.geradorAleatorio ? { geradorAleatorio: opcoes.geradorAleatorio } : {}),
    });
  }

  public get faseAtual(): 1 | 2 {
    return this._faseAtual;
  }

  public consumirEventoTransicaoFase(): EventoCombate | null {
    const evento = this._eventoTransicaoPendente;
    this._eventoTransicaoPendente = null;
    return evento;
  }

  public get classeNome(): string {
    return "Chefão do Bairro";
  }

  public get nomeHabilidadeEspecial(): string {
    return this._faseAtual === 2 ? "Miado do Rei Furioso" : "Miado do Chefão";
  }

  public get descricaoHabilidadeEspecial(): string {
    return "Fase 1: intimida o alvo causando alto dano e Adoentado. Fase 2 (<50% vida): causa dano devastador, Arranhado e inverte a posição do alvo!";
  }

  public get custoPontosEspecial(): number {
    return GatoChefe.CUSTO_MIADO_CHEFAO;
  }

  public override restaurarParaNovaBatalha(): void {
    super.restaurarParaNovaBatalha();
    this._faseAtual = 1;
    this._eventoTransicaoPendente = null;
  }

  /**
   * Sobrescrita de `receberDano()` usando `super`:
   * ao cair para 50% ou menos da vida máxima (ainda vivo), desperta automaticamente a Fase 2!
   */
  public override receberDano(valorBruto: number, opcoes?: OpcoesDano): ResultadoDano {
    const resultado = super.receberDano(valorBruto, opcoes);

    if (
      this._faseAtual === 1 &&
      this.estaVivo() &&
      this.vida <= Math.floor(this.vidaMaxima * 0.5)
    ) {
      this._faseAtual = 2;
      this.aplicarEfeito(new FuriaEffect(4, 0.35));
      const pontosGanhos = this.ganharPontosHabilidade(2);
      this._eventoTransicaoPendente = {
        tipo: "MUDANCA_FASE",
        atorId: this.id,
        atorNome: this.nome,
        pontosDelta: pontosGanhos,
        faseDespertada: 2,
        statusAplicado: "Arrepiado",
        mensagem: `FASE 2! ${this.nome} eriçou todo o pelo em Fúria do Rei (+35% ataque por 4 turnos e +${pontosGanhos} pts de garra)!`,
        mensagemHumana: `${this.nome} subiu no muro arqueando as costas e soltou um miado que acordou a rua inteira!`,
      };
    }

    return resultado;
  }

  public usarHabilidadeEspecial(
    alvo: Gato,
    _aliados?: Gato[],
    territorio?: ModificadorCombateTerritorio
  ): EventoCombate {
    this.validarPodeAgir("usar Miado do Chefão");
    this.validarAlvoOfensivo(alvo);
    this.consumirPontosHabilidade(this.custoPontosEspecial);

    const multiplicadorFase = this._faseAtual === 2 ? 1.55 : 1.25;
    const danoBruto = this.aplicarTerritorioNoDano(
      Math.round(this.calcularAtaqueEfetivo() * multiplicadorFase),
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
        mensagem: `${this.nome} rugiu com ${this.nomeHabilidadeEspecial}, mas ${alvo.nome} escapou do impacto!`,
      };
    }

    if (this._faseAtual === 2) {
      const sangramento = new SangramentoEffect(2, 10);
      alvo.aplicarEfeito(sangramento);
      alvo.posicao = alvo.posicao === "infantaria" ? "retaguarda" : "infantaria";

      return {
        tipo: "HABILIDADE",
        atorId: this.id,
        atorNome: this.nome,
        alvoId: alvo.id,
        alvoNome: alvo.nome,
        dano: resultado.danoFinal,
        pontosDelta: -this.custoPontosEspecial,
        inverterFlancoAlvo: true,
        statusAplicado: sangramento.nome,
        mensagem: `${this.nome} devastou ${alvo.nome} com ${this.nomeHabilidadeEspecial} (${resultado.danoFinal} de dano), aplicou ${sangramento.nome} e arremessou o alvo para a ${alvo.posicao}!`,
        mensagemHumana: `${this.nome} deu uma corrida feroz espantando ${alvo.nome} para longe da cerca!`,
      };
    }

    const doente = new DoenteEffect(2);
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
      mensagem: `${this.nome} intimidou ${alvo.nome} com ${this.nomeHabilidadeEspecial} (${resultado.danoFinal} de dano) deixando o alvo ${doente.nome}!`,
      mensagemHumana: `${this.nome} encarou ${alvo.nome} com um miado grave que deixou o rival todo encolhido.`,
    };
  }
}
