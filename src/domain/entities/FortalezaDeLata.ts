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

export interface OpcoesFortalezaDeLata {
  readonly id: number;
  readonly nome: string;
  readonly raca?: RacaGato;
  readonly cargasTampaIniciais?: number;
  readonly apelidoGangue?: string;
  readonly posicaoInicial?: PosicaoFormacao;
  readonly geradorAleatorio?: GeradorAleatorio;
}

/**
 * Paródia do *Heavy Knight / Armored Paladin* de JRPG — um gato vivendo dentro de uma lixeira de metal!
 * Identidade 100% única:
 * - **Tampa de Lata com cargas (`_cargasTampa`):** absorve 50% de cada golpe direto por carga
 *   (`override afiarGarras()` conserta +1 carga!).
 * - **Imunidade total a sustos (`override reagirAoSusto`):** fecha a tampa por dentro!
 * - **Único que CAUSA susto (`Revirar a Lixeira`):** saudável arremessa Lata Sônica acionando
 *   `alvo.reagirAoSusto()`; ferido (<= 50% HP) encontra sardinha e reforça a tampa!
 */
export class FortalezaDeLata extends Gato {
  public static readonly CUSTO_REVIRAR_LIXEIRA = 2;
  public static readonly CARGAS_TAMPA_MAX = 3;

  private readonly _cargasTampaIniciais: number;
  private _cargasTampa: number;

  constructor(opcoes: OpcoesFortalezaDeLata) {
    super({
      id: opcoes.id,
      nome: opcoes.nome,
      codigoJob: "fortaleza_lata",
      raca: opcoes.raca ?? RACAS_GATO.maine_coon,
      alcance: "corpo_a_corpo",
      spriteId: "fortaleza-lata",
      ...(opcoes.apelidoGangue ? { apelidoGangue: opcoes.apelidoGangue } : {}),
      ...(opcoes.posicaoInicial ? { posicaoInicial: opcoes.posicaoInicial } : {}),
      ...(opcoes.geradorAleatorio ? { geradorAleatorio: opcoes.geradorAleatorio } : {}),
    });
    const cargas = Math.min(
      FortalezaDeLata.CARGAS_TAMPA_MAX,
      Math.max(1, Math.floor(opcoes.cargasTampaIniciais ?? 2))
    );
    this._cargasTampaIniciais = cargas;
    this._cargasTampa = cargas;
  }

  public get cargasTampa(): number {
    return this._cargasTampa;
  }

  public get classeNome(): string {
    return "Fortaleza de Lata";
  }

  public get nomeHabilidadeEspecial(): string {
    return "Revirar a Lixeira";
  }

  public get descricaoHabilidadeEspecial(): string {
    return "Paródia do Cavaleiro de Armadura Pesada (dentro de uma lixeira!): Tampa de Lata absorve 50% de golpes por carga e ignora sustos. Revirar a Lixeira joga Lata Sônica que ASSUSTA o rival — ou acha sardinha e conserta a tampa quando ferido!";
  }

  public get custoPontosEspecial(): number {
    return FortalezaDeLata.CUSTO_REVIRAR_LIXEIRA;
  }

  public override restaurarParaNovaBatalha(): void {
    super.restaurarParaNovaBatalha();
    this._cargasTampa = this._cargasTampaIniciais;
  }

  public override descansarEntreAtos(percentual: number = 0.5): number {
    const recuperado = super.descansarEntreAtos(percentual);
    this._cargasTampa = this._cargasTampaIniciais;
    return recuperado;
  }

  public override afiarGarras(): EventoCombate {
    const eventoBase = super.afiarGarras();
    const consertou = this._cargasTampa < FortalezaDeLata.CARGAS_TAMPA_MAX;
    if (consertou) {
      this._cargasTampa += 1;
    }

    return {
      ...eventoBase,
      mensagem: `${this.nome} afiou as garras na lata de lixo (+${eventoBase.pontosDelta ?? 0} pts${
        eventoBase.statusAplicado ? `, ${eventoBase.statusAplicado}` : ""
      })${
        consertou
          ? ` e reforçou a Tampa de Lata (${this._cargasTampa}/${FortalezaDeLata.CARGAS_TAMPA_MAX})!`
          : "!"
      }`,
    };
  }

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

  public override reagirAoSusto(origem: string, _penalidadePontos?: number): EventoCombate {
    return {
      tipo: "SUSTO",
      atorId: this.id,
      atorNome: this.nome,
      esquivou: true,
      mensagem: `${origem}! Mas ${this.nome} bateu a tampa da lixeira por dentro e ignorou tudo como uma fortaleza!`,
      mensagemHumana: `${origem} — a tampa da lixeira fechou sozinha com um CLANG; ${this.nome} nem saiu lá de dentro.`,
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

    const multInt = this.calcularMultiplicadorInteligencia();
    const multPrimeiro = this.consumirBonusPrimeiroAtaque();

    // Ferido (<= 50% vida): encontra sardinha com Inteligência, reforça a tampa e dá tampada
    const estaFerido = this.vida <= Math.floor(this.vidaMaxima * 0.5);
    if (estaFerido) {
      const curaAchado = this.recuperarVida(Math.round((14 + this.inteligencia * 0.6) * multInt));
      if (this._cargasTampa < FortalezaDeLata.CARGAS_TAMPA_MAX) {
        this._cargasTampa += 1;
      }
      const danoTampa = this.aplicarTerritorioNoDano(
        Math.round(this.calcularAtaqueEfetivo() * 0.85 * multPrimeiro),
        territorio
      );
      const resultado = alvo.receberDano(danoTampa, {
        ataqueCorpoACorpo: true,
        ...(territorio?.ehTerrenoFrio ? { terrenoFrio: true } : {}),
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
        mensagem: `${this.nome} revirou a lixeira, achou sardinha (+${curaAchado} vida), reforçou a tampa (${this._cargasTampa} cargas) e acertou ${alvo.nome} (${resultado.danoFinal} de dano)!`,
        mensagemHumana: `${this.nome} encontrou um petisco dentro da lata e empurrou a tampa de metal contra ${alvo.nome}.`,
      };
    }

    // Saudável: arremessa Lata Sônica causando dano (Força + Inteligência) e provocando SUSTO no alvo!
    const danoBase = Math.round((this.forca * 0.75 + this.inteligencia * 0.85 * multInt) * multPrimeiro);
    const danoBruto = this.aplicarTerritorioNoDano(danoBase, territorio);
    const resultado = alvo.receberDano(danoBruto, {
      ataqueDistancia: true,
      ...(territorio?.ehTerrenoFrio ? { terrenoFrio: true } : {}),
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
        mensagem: `${this.nome} arremessou uma Lata Sônica, mas ${alvo.nome} desviou!`,
      };
    }

    let assustouAlvo = false;
    let reacaoSustoTexto = "!";
    if (alvo.estaVivo()) {
      const posicaoAntes = alvo.posicao;
      const reacao = alvo.reagirAoSusto(`Lata Sônica arremessada por ${this.nome}`, 1);
      assustouAlvo = !reacao.esquivou && alvo.posicao !== posicaoAntes;
      if (!reacao.esquivou) {
        reacaoSustoTexto =
          reacao.statusAplicado === "Arrepiado"
            ? ` — CLANG! Mas ${alvo.nome} ficou Arrepiado em vez de recuar!`
            : ` — CLANG! O barulhão assustou ${alvo.nome}!`;
      }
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
      mensagem: `${this.nome} arremessou uma Lata Sônica em ${alvo.nome} (${resultado.danoFinal} de dano)${reacaoSustoTexto}`,
      mensagemHumana: `${this.nome} jogou uma latinha vazia fazendo um barulhão no asfalto para espantar ${alvo.nome}!`,
    };
  }
}
