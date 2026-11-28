import { DoenteEffect } from "../effects";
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
  readonly armaduraLata?: number;
  readonly apelidoGangue?: string;
  readonly posicaoInicial?: PosicaoFormacao;
  readonly geradorAleatorio?: GeradorAleatorio;
}

/**
 * 7ª classe jogável — Gato Vira-Lixo (um gato vivendo dentro de uma lixeira de metal!).
 * - Passiva 1 (`override receberDano`): Tampa de Lata reduz 30% do dano direto recebido.
 * - Passiva 2 (`override reagirAoSusto`): Fecha a tampa da lixeira e ignora sustos de carros, motos e cachorros!
 * - Especial (`Revirar a Lixeira`, custo 2 pts): escala com Inteligência — encontra comida quando está ferido (<50% HP),
 *   arremessa espinha podre (Adoentado) ou tampa metálica contundente!
 */
export class GatoViraLixo extends Gato {
  public static readonly CUSTO_REVIRAR_LIXEIRA = 2;

  private _armaduraLata: number;

  constructor(opcoes: OpcoesGatoViraLixo) {
    super({
      id: opcoes.id,
      nome: opcoes.nome,
      vidaMaxima: 130,
      forca: 16,
      velocidade: 8,
      furtividade: 10,
      inteligencia: 14,
      alcance: "corpo_a_corpo",
      spriteId: "vira-lixo",
      ...(opcoes.raca ? { raca: opcoes.raca } : {}),
      ...(opcoes.apelidoGangue ? { apelidoGangue: opcoes.apelidoGangue } : {}),
      ...(opcoes.posicaoInicial ? { posicaoInicial: opcoes.posicaoInicial } : {}),
      ...(opcoes.geradorAleatorio ? { geradorAleatorio: opcoes.geradorAleatorio } : {}),
    });
    this._armaduraLata = this.limitarArmadura(opcoes.armaduraLata ?? 0.3);
  }

  private limitarArmadura(valor: number): number {
    return Math.min(0.5, Math.max(0.05, valor));
  }

  public get armaduraLata(): number {
    return this._armaduraLata;
  }

  public set armaduraLata(valor: number) {
    this._armaduraLata = this.limitarArmadura(valor);
  }

  public get classeNome(): string {
    return "Gato Vira-Lixo";
  }

  public get nomeHabilidadeEspecial(): string {
    return "Revirar a Lixeira";
  }

  public get descricaoHabilidadeEspecial(): string {
    return "Dentro da lixeira, ignora sustos e reduz 30% do dano direto. Ao revirar a lata (escala com Inteligência), cura se estiver ferido (<50% HP) ou arremessa espinha/tampa deixando o rival Adoentado!";
  }

  public get custoPontosEspecial(): number {
    return GatoViraLixo.CUSTO_REVIRAR_LIXEIRA;
  }

  /**
   * Sobrescrita de `receberDano()`: a lata de metal amortece golpes diretos
   * antes de delegar o cálculo a `super.receberDano()`.
   */
  public override receberDano(valorBruto: number, opcoes?: OpcoesDano): ResultadoDano {
    if (valorBruto <= 0 || !this.estaVivo() || opcoes?.ignorarEscudo) {
      return super.receberDano(valorBruto, opcoes);
    }

    const danoAmortecido = Math.max(1, Math.round(valorBruto * (1 - this._armaduraLata)));
    return super.receberDano(danoAmortecido, opcoes);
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
      mensagem: `${origem}! Mas ${this.nome} simplesmente fechou a tampa da lixeira e não levou susto nenhum!`,
      mensagemHumana: `${origem} — a tampa da lixeira bateu por dentro; ${this.nome} nem colocou a cabeça pra fora.`,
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

    // Se estiver abaixo de 50% de vida, usa a inteligência para encontrar um resto de comida bom e ainda bate com a tampa
    const estaFerido = this.vida <= Math.floor(this.vidaMaxima * 0.5);
    if (estaFerido) {
      const curaAchado = this.recuperarVida(18 + Math.round(this.inteligencia * 0.8));
      const danoTampa = this.aplicarTerritorioNoDano(
        Math.round(this.calcularAtaqueEfetivo() * 0.9),
        territorio
      );
      const resultado = alvo.receberDano(danoTampa);

      return {
        tipo: "HABILIDADE",
        atorId: this.id,
        atorNome: this.nome,
        alvoId: alvo.id,
        alvoNome: alvo.nome,
        dano: resultado.danoFinal,
        cura: curaAchado,
        pontosDelta: -this.custoPontosEspecial,
        mensagem: `${this.nome} revirou a lixeira, achou um resto de sardinha (+${curaAchado} vida) e ainda acertou ${alvo.nome} com a tampa (${resultado.danoFinal} de dano)!`,
        mensagemHumana: `${this.nome} mastigou algo dentro da lixeira e empurrou a tampa de metal contra ${alvo.nome}.`,
      };
    }

    // Com vida saudável, decide pelo RNG influenciado por Inteligência entre Espinha Duvidosa (Adoentado) ou Tampa Voadora (alto dano)
    const jogouEspinha = this.gerarAleatorio() < 0.55;
    if (jogouEspinha) {
      const danoBase = Math.round(this.forca * 0.8 + this.inteligencia * 0.9);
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
          mensagem: `${this.nome} jogou uma espinha de peixe velha da lixeira, mas ${alvo.nome} desviou!`,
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
        mensagem: `${this.nome} sacou uma Espinha Duvidosa da lixeira em ${alvo.nome} (${resultado.danoFinal} de dano) e deixou o alvo ${doente.nome}!`,
        mensagemHumana: `${this.nome} jogou resto de lixo da lata bem em cima de ${alvo.nome}!`,
      };
    }

    const danoTampaForte = this.aplicarTerritorioNoDano(
      Math.round(this.calcularAtaqueEfetivo() + this.inteligencia * 0.85),
      territorio
    );
    const resultado = alvo.receberDano(danoTampaForte);

    return {
      tipo: resultado.esquivou ? "ESQUIVA" : "HABILIDADE",
      atorId: this.id,
      atorNome: this.nome,
      alvoId: alvo.id,
      alvoNome: alvo.nome,
      dano: resultado.danoFinal,
      pontosDelta: -this.custoPontosEspecial,
      esquivou: resultado.esquivou,
      mensagem: resultado.esquivou
        ? `${this.nome} arremessou a tampa da lixeira, mas ${alvo.nome} desviou!`
        : `${this.nome} disparou a Tampa Voadora de metal contra ${alvo.nome} causando ${resultado.danoFinal} de dano!`,
      mensagemHumana: `${this.nome} fez um barulhão derrubando a tampa metálica da lixeira em cima de ${alvo.nome}!`,
    };
  }
}
