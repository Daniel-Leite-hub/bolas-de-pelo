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
 * Suporte / Curandeiro de Sachê (Retaguarda).
 * Identidade única: Único especialista em curar aliados e remover debuffs com `_estoquePetiscos`
 * escalando com Inteligência; contra inimigos (1v1), usa *Miar Fofo* (dano leve + auto-cura + 1 ponto de retorno),
 * sem sobrepor o debuff Adoentado do GatoDeBruxa.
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
      alcance: "distancia",
      ajustePontosIniciais: 1,
      ajustePontosMaximos: 1,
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
    return "Suporte exclusivo: em aliados (ou em si) gasta 1 petisco para curar (escala com Inteligência) e limpar debuffs; contra inimigos usa Miar Fofo (dano + auto-cura + 1 pt de retorno).";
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

    // Contra inimigo (Duelo 1v1): Miar Fofo — distrai com charme, bate leve, se cura e recupera 1 pt!
    const danoBruto = this.aplicarTerritorioNoDano(
      Math.round(this.inteligencia * 0.9 + this.forca * 0.4),
      territorio
    );
    const resultado = alvo.receberDano(danoBruto);
    const autoCura = this.recuperarVida(Math.round(12 + this.inteligencia * 0.4));
    const retornoPt = this.ganharPontosHabilidade(1);

    return {
      tipo: resultado.esquivou ? "ESQUIVA" : "HABILIDADE",
      atorId: this.id,
      atorNome: this.nome,
      alvoId: alvo.id,
      alvoNome: alvo.nome,
      dano: resultado.danoFinal,
      cura: autoCura,
      pontosDelta: -this.custoPontosEspecial + retornoPt,
      esquivou: resultado.esquivou,
      mensagem: `${this.nome} usou Miar Fofo distraindo ${alvo.nome} (${resultado.danoFinal} de dano), recuperou +${autoCura} de vida e reaveu +${retornoPt} pt!`,
      mensagemHumana: `${this.nome} fez olhinhos pidões para desconcentrar ${alvo.nome} e aproveitou pra comer um petisco escondido.`,
    };
  }
}
