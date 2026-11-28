import { FuriaEffect } from "../effects";
import type {
  EventoCombate,
  GeradorAleatorio,
  ModificadorCombateTerritorio,
  PosicaoFormacao,
} from "../types/CombateTypes";
import { Gato } from "./Gato";
import type { RacaGato } from "./RacaGato";

export interface OpcoesBriguentoDeBeco {
  readonly id: number;
  readonly nome: string;
  readonly raca?: RacaGato;
  readonly bonusAtaque?: number;
  readonly apelidoGangue?: string;
  readonly posicaoInicial?: PosicaoFormacao;
  readonly geradorAleatorio?: GeradorAleatorio;
}

/**
 * Evolução direta da classe `Guerreiro` do baseline.
 * Identidade única: Quebra-Guarda & Pressão na Infantaria — soma `_bonusAtaque` via `super.atacar()`,
 * e sua habilidade **Pata Pesada** despedaça `Pelo Blindado` do alvo antes de atingir e ativa `Arrepiado`.
 */
export class BriguentoDeBeco extends Gato {
  public static readonly CUSTO_PATA_PESADA = 2;

  private _bonusAtaque: number;

  constructor(opcoes: OpcoesBriguentoDeBeco) {
    super({
      id: opcoes.id,
      nome: opcoes.nome,
      alcance: "corpo_a_corpo",
      spriteId: "briguento",
      ...(opcoes.raca ? { raca: opcoes.raca } : {}),
      ...(opcoes.apelidoGangue ? { apelidoGangue: opcoes.apelidoGangue } : {}),
      ...(opcoes.posicaoInicial ? { posicaoInicial: opcoes.posicaoInicial } : {}),
      ...(opcoes.geradorAleatorio ? { geradorAleatorio: opcoes.geradorAleatorio } : {}),
    });
    const bonus = opcoes.bonusAtaque ?? 6;
    this._bonusAtaque = bonus >= 0 ? Math.round(bonus) : 0;
  }

  public get bonusAtaque(): number {
    return this._bonusAtaque;
  }

  public set bonusAtaque(valor: number) {
    if (valor >= 0) {
      this._bonusAtaque = Math.round(valor);
    }
  }

  public get classeNome(): string {
    return "Briguento de Beco";
  }

  public get nomeHabilidadeEspecial(): string {
    return "Pata Pesada";
  }

  public get descricaoHabilidadeEspecial(): string {
    return "Quebra-Guarda exclusivo: despedaça Pelo Blindado do alvo, desfere golpe bruto com o dobro do bônus de ataque e ativa Arrepiado (+30% ataque) em si.";
  }

  public get custoPontosEspecial(): number {
    return BriguentoDeBeco.CUSTO_PATA_PESADA;
  }

  public override atacar(
    adversario: Gato,
    territorio?: ModificadorCombateTerritorio
  ): EventoCombate {
    const eventoBase = super.atacar(adversario, territorio);

    if (eventoBase.esquivou || this._bonusAtaque <= 0 || !adversario.estaVivo()) {
      return eventoBase;
    }

    const extra = adversario.receberDano(this._bonusAtaque, { ignorarDefesa: true });
    const danoTotal = (eventoBase.dano ?? 0) + extra.danoFinal;

    return {
      ...eventoBase,
      dano: danoTotal,
      mensagem: `${this.nome} acertou ${adversario.nome} com fúria de beco causando ${danoTotal} de dano (inclui +${extra.danoFinal} de bônus)! (+${eventoBase.pontosDelta ?? 0} pt)`,
    };
  }

  public usarHabilidadeEspecial(
    alvo: Gato,
    _aliados?: Gato[],
    territorio?: ModificadorCombateTerritorio
  ): EventoCombate {
    this.validarPodeAgir("usar Pata Pesada");
    this.validarAlvoOfensivo(alvo);
    this.consumirPontosHabilidade(this.custoPontosEspecial);

    // Identidade única: quebra Pelo Blindado do inimigo antes do impacto!
    const quebrouEscudo = alvo.removerEfeitoPorId("escudo_pelo");

    const danoBruto = this.aplicarTerritorioNoDano(
      this.calcularAtaqueEfetivo() + this._bonusAtaque * 2,
      territorio
    );
    const resultado = alvo.receberDano(danoBruto, {
      atacante: this,
      ataqueCorpoACorpo: true,
    });
    const furia = new FuriaEffect(2, 0.3);
    this.aplicarEfeito(furia);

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
        statusAplicado: furia.nome,
        mensagem: `${this.nome} disparou ${this.nomeHabilidadeEspecial}, mas ${alvo.nome} escapou! Ainda assim ${this.nome} ficou ${furia.nome}!`,
      };
    }

    return {
      tipo: "HABILIDADE",
      atorId: this.id,
      atorNome: this.nome,
      alvoId: alvo.id,
      alvoNome: alvo.nome,
      dano: resultado.danoFinal,
      pontosDelta: -this.custoPontosEspecial,
      statusAplicado: furia.nome,
      mensagem: `${this.nome} esmagou ${alvo.nome} com ${this.nomeHabilidadeEspecial} (${resultado.danoFinal} de dano)${
        quebrouEscudo ? " quebrando o Pelo Blindado do alvo" : ""
      } e ficou ${furia.nome} por 2 turnos!`,
      mensagemHumana: `${this.nome} deu um tapão firme que abriu a guarda de ${alvo.nome} no meio do beco!`,
    };
  }
}
