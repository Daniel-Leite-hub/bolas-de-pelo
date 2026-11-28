import { DoenteEffect } from "../effects";
import { JogadorDerrotadoError } from "../exceptions";
import type {
  EventoCombate,
  GeradorAleatorio,
  ModificadorCombateTerritorio,
  PosicaoFormacao,
} from "../types/CombateTypes";
import { Gato } from "./Gato";
import type { RacaGato } from "./RacaGato";

export interface OpcoesGatoDaVovo {
  readonly id: number;
  readonly nome: string;
  readonly raca?: RacaGato;
  readonly estoquePetiscos?: number;
  readonly apelidoGangue?: string;
  readonly posicaoInicial?: PosicaoFormacao;
  readonly geradorAleatorio?: GeradorAleatorio;
}

/**
 * Suporte / Alquimista de Sachê (Retaguarda):
 * Gerencia `_estoquePetiscos` para curar aliados e remover debuffs (Sachê Milagroso);
 * quando mira um inimigo (ou em Duelos 1v1), arremessa Bola de Pelo Indigesta causando Adoentado.
 */
export class GatoDaVovo extends Gato {
  public static readonly CUSTO_SACHE = 2;
  public static readonly CURA_COM_PETISCO = 35;
  public static readonly CURA_SEM_PETISCO = 15;

  private readonly _estoqueInicial: number;
  private _estoquePetiscos: number;

  constructor(opcoes: OpcoesGatoDaVovo) {
    super({
      id: opcoes.id,
      nome: opcoes.nome,
      vidaMaxima: 100,
      forca: 11,
      velocidade: 11,
      furtividade: 8,
      inteligencia: 16,
      alcance: "distancia",
      pontosHabilidadeIniciais: 3,
      pontosHabilidadeMaximos: 6,
      spriteId: "vovo",
      ...(opcoes.raca ? { raca: opcoes.raca } : {}),
      ...(opcoes.apelidoGangue ? { apelidoGangue: opcoes.apelidoGangue } : {}),
      ...(opcoes.posicaoInicial ? { posicaoInicial: opcoes.posicaoInicial } : {}),
      ...(opcoes.geradorAleatorio ? { geradorAleatorio: opcoes.geradorAleatorio } : {}),
    });
    const estoque = Math.max(1, Math.floor(opcoes.estoquePetiscos ?? 3));
    this._estoqueInicial = estoque;
    this._estoquePetiscos = estoque;
  }

  public get estoquePetiscos(): number {
    return this._estoquePetiscos;
  }

  public get classeNome(): string {
    return "Gato da Vovó";
  }

  public get nomeHabilidadeEspecial(): string {
    return "Sachê Milagroso";
  }

  public get descricaoHabilidadeEspecial(): string {
    return "Em aliados (ou em si): usa 1 petisco para curar 35 de vida (+15% na Retaguarda) e limpar debuffs. Em inimigos: aplica Adoentado.";
  }

  public get custoPontosEspecial(): number {
    return GatoDaVovo.CUSTO_SACHE;
  }

  public override restaurarParaNovaBatalha(): void {
    super.restaurarParaNovaBatalha();
    this._estoquePetiscos = this._estoqueInicial;
  }

  public usarHabilidadeEspecial(
    alvo: Gato,
    aliados?: Gato[],
    territorio?: ModificadorCombateTerritorio
  ): EventoCombate {
    this.validarPodeAgir("usar Sachê Milagroso");
    if (!alvo.estaVivo()) {
      throw new JogadorDerrotadoError(alvo.nome, "receber a habilidade");
    }

    const ehAliado =
      alvo.id === this.id || (aliados?.some((aliado) => aliado.id === alvo.id) ?? false);

    this.consumirPontosHabilidade(this.custoPontosEspecial);

    if (ehAliado) {
      const multiplicadorPosicao = this.posicao === "retaguarda" ? 1.15 : 1;
      const bonusDia = territorio?.periodoAtual === "dia" ? 1.1 : 1;

      if (this._estoquePetiscos > 0) {
        this._estoquePetiscos -= 1;
        const debuffsRemovidos = alvo.limparEfeitosNegativos();
        const curaBase = GatoDaVovo.CURA_COM_PETISCO + Math.round(this.inteligencia * 0.5);
        const curaPlanejada = Math.round(curaBase * multiplicadorPosicao * bonusDia);
        const curaReal = alvo.recuperarVida(curaPlanejada);

        return {
          tipo: "CURA",
          atorId: this.id,
          atorNome: this.nome,
          alvoId: alvo.id,
          alvoNome: alvo.nome,
          cura: curaReal,
          pontosDelta: -this.custoPontosEspecial,
          mensagem: `${this.nome} serviu ${this.nomeHabilidadeEspecial} para ${alvo.nome}: +${curaReal} de vida${
            debuffsRemovidos > 0 ? ` e removeu ${debuffsRemovidos} debuff(s)` : ""
          }! (Restam ${this._estoquePetiscos} petiscos)`,
          mensagemHumana: `${this.nome} dividiu um sachê fresquinho da cozinha da vovó com ${alvo.nome}.`,
        };
      }

      // Sem petiscos no bolso: faz lambida reconfortante de cura menor (evita soft-lock)
      const curaLeve = alvo.recuperarVida(
        Math.round(GatoDaVovo.CURA_SEM_PETISCO * multiplicadorPosicao)
      );
      return {
        tipo: "CURA",
        atorId: this.id,
        atorNome: this.nome,
        alvoId: alvo.id,
        alvoNome: alvo.nome,
        cura: curaLeve,
        pontosDelta: -this.custoPontosEspecial,
        mensagem: `${this.nome} estava sem petiscos, mas deu uma lambida reconfortante em ${alvo.nome} (+${curaLeve} de vida)!`,
        mensagemHumana: `${this.nome} lambeu a orelha de ${alvo.nome} para acalmar os ânimos.`,
      };
    }

    // Modo ofensivo (útil em Duelo 1v1 ou controle de alvo inimigo): Bola de Pelo Indigesta
    const danoBruto = this.aplicarTerritorioNoDano(
      Math.round(this.calcularAtaqueEfetivo() * 1.15),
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
        mensagem: `${this.nome} lançou uma Bola de Pelo Indigesta, mas ${alvo.nome} desviou!`,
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
      mensagem: `${this.nome} arremessou Bola de Pelo Indigesta em ${alvo.nome} (${resultado.danoFinal} de dano) e deixou o alvo ${doente.nome}!`,
      mensagemHumana: `${this.nome} tossiu uma bola de pelo bem na frente de ${alvo.nome}, que ficou com nojo.`,
    };
  }
}
