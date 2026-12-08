import { SangramentoEffect } from "../effects";
import type { CodigoNpc } from "../narrative/DialogoTypes";
import type {
  EventoCombate,
  GeradorAleatorio,
  ModificadorCombateTerritorio,
  PosicaoFormacao,
} from "../types/CombateTypes";
import { Gato } from "./Gato";
import { RACAS_GATO, type RacaGato } from "./RacaGato";

export interface OpcoesCavaleiroSombrioDoBeco {
  readonly id: number;
  readonly nome: string;
  readonly raca?: RacaGato;
  readonly taxaDreno?: number;
  readonly apelidoGangue?: string;
  readonly posicaoInicial?: PosicaoFormacao;
  readonly npcId?: CodigoNpc;
  readonly geradorAleatorio?: GeradorAleatorio;
}

/**
 * Paródia do *Dark Knight / Berserker* de JRPG (Infantaria).
 * Identidade única: Único especialista jogável em `Arranhado` (Sangramento),
 * poder de ataque escalando até +55% conforme perde vida e roubo de vida em todo ataque!
 */
export class CavaleiroSombrioDoBeco extends Gato {
  public static readonly CUSTO_MORDIDA_CARMESIM = 3;
  public static readonly TAXA_DRENO_ESPECIAL = 0.5;

  private _taxaDreno: number;

  constructor(opcoes: OpcoesCavaleiroSombrioDoBeco) {
    super({
      id: opcoes.id,
      nome: opcoes.nome,
      codigoJob: "cavaleiro_sombrio_beco",
      raca: opcoes.raca ?? RACAS_GATO.bombaim,
      alcance: "corpo_a_corpo",
      spriteId: "cavaleiro-sombrio",
      ...(opcoes.apelidoGangue ? { apelidoGangue: opcoes.apelidoGangue } : {}),
      ...(opcoes.posicaoInicial ? { posicaoInicial: opcoes.posicaoInicial } : {}),
      ...(opcoes.npcId ? { npcId: opcoes.npcId } : {}),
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
    return "Cavaleiro Sombrio do Beco";
  }

  public get nomeHabilidadeEspecial(): string {
    return "Mordida Carmesim";
  }

  public get descricaoHabilidadeEspecial(): string {
    return "Fica até +55% mais forte ao perder vida, drena vida em todo ataque e crava Arranhado (10 de sangramento direto ignorando defesa)!";
  }

  public get custoPontosEspecial(): number {
    return CavaleiroSombrioDoBeco.CUSTO_MORDIDA_CARMESIM;
  }

  public override get estrategiaIASugerida() {
    return "agressiva" as const;
  }

  protected override calcularAtaqueEfetivo(): number {
    const base = super.calcularAtaqueEfetivo();
    const fracaoPerdida = Math.max(0, (this.vidaMaxima - this.vida) / this.vidaMaxima);
    const multiplicadorFuria = 1 + fracaoPerdida * 0.55;
    return Math.max(1, Math.round(base * multiplicadorFuria));
  }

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
      mensagem: `${this.nome} atacou sombriamente ${adversario.nome} (${eventoBase.dano} de dano) e drenou +${curaEfetiva} de vida! (+${eventoBase.pontosDelta ?? 0} pt)`,
      mensagemHumana: `${this.nome} avançou rosnando dramático sobre ${adversario.nome} no beco.`,
    };
  }

  public usarHabilidadeEspecial(
    alvo: Gato,
    _aliados?: Gato[],
    territorio?: ModificadorCombateTerritorio
  ): EventoCombate {
    this.validarPodeAgir(`usar ${this.nomeHabilidadeEspecial}`);
    this.validarAlvoOfensivo(alvo);
    this.consumirPontosHabilidade(this.custoPontosEspecial);

    const bonusNoite = territorio?.periodoAtual === "noite" ? 1.15 : 1;
    const multPrimeiro = this.consumirBonusPrimeiroAtaque();
    const danoBruto = this.aplicarTerritorioNoDano(
      Math.round(this.calcularAtaqueEfetivo() * 1.4 * bonusNoite * multPrimeiro),
      territorio
    );
    const resultado = alvo.receberDano(danoBruto, {
      ataqueCorpoACorpo: true,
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
        mensagem: `${this.nome} tentou ${this.nomeHabilidadeEspecial}, mas ${alvo.nome} escapou das presas!`,
      };
    }

    const sangramento = new SangramentoEffect(2, 10);
    alvo.aplicarEfeito(sangramento);
    const curaDesejada = Math.max(
      1,
      Math.round(resultado.danoFinal * CavaleiroSombrioDoBeco.TAXA_DRENO_ESPECIAL)
    );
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
      ...(resultado.absorvidoPorTampa ? { absorvidoPorTampa: true } : {}),
      mensagem: `${this.nome} cravou ${this.nomeHabilidadeEspecial} em ${alvo.nome} (${resultado.danoFinal} de dano), aplicou ${sangramento.nome} e drenou +${curaEfetiva} de vida!`,
      mensagemHumana: `${this.nome} deu uma mordida feroz em ${alvo.nome} e arrepiou o pelo todo no terreno baldio!`,
    };
  }
}
