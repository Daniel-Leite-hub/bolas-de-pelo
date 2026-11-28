import { EscudoPeloEffect } from "../effects";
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

export interface OpcoesGatoGorducho {
  readonly id: number;
  readonly nome: string;
  readonly raca?: RacaGato;
  readonly reducaoDano?: number;
  readonly apelidoGangue?: string;
  readonly posicaoInicial?: PosicaoFormacao;
  readonly geradorAleatorio?: GeradorAleatorio;
}

/**
 * Tanque / Paladino de Sofá (Infantaria): reduz dano direto recebido via `override receberDano()`
 * chamando `super.receberDano()` e protege toda a equipe com Pelo Blindado.
 */
export class GatoGorducho extends Gato {
  public static readonly CUSTO_PULO_DE_PANCA = 2;

  private _reducaoDano: number;

  constructor(opcoes: OpcoesGatoGorducho) {
    super({
      id: opcoes.id,
      nome: opcoes.nome,
      vidaMaxima: 150,
      forca: 15,
      velocidade: 6,
      furtividade: 4,
      inteligencia: 8,
      alcance: "corpo_a_corpo",
      spriteId: "gorducho",
      ...(opcoes.raca ? { raca: opcoes.raca } : {}),
      ...(opcoes.apelidoGangue ? { apelidoGangue: opcoes.apelidoGangue } : {}),
      ...(opcoes.posicaoInicial ? { posicaoInicial: opcoes.posicaoInicial } : {}),
      ...(opcoes.geradorAleatorio ? { geradorAleatorio: opcoes.geradorAleatorio } : {}),
    });
    this._reducaoDano = this.limitarReducao(opcoes.reducaoDano ?? 0.25);
  }

  private limitarReducao(valor: number): number {
    return Math.min(0.5, Math.max(0, valor));
  }

  public get reducaoDano(): number {
    return this._reducaoDano;
  }

  public set reducaoDano(valor: number) {
    this._reducaoDano = this.limitarReducao(valor);
  }

  public get classeNome(): string {
    return "Gato Gorducho";
  }

  public get nomeHabilidadeEspecial(): string {
    return "Pulo de Pança";
  }

  public get descricaoHabilidadeEspecial(): string {
    return "Usa o próprio peso e defesa para causar dano ao inimigo e ativa Pelo Blindado (-35% dano) em si e em todos os aliados vivos!";
  }

  public get custoPontosEspecial(): number {
    return GatoGorducho.CUSTO_PULO_DE_PANCA;
  }

  /**
   * Sobrescrita de `receberDano()`: pelagem fofa e pança amortecem golpes diretos
   * antes de delegar o cálculo final a `super.receberDano()`.
   */
  public override receberDano(valorBruto: number, opcoes?: OpcoesDano): ResultadoDano {
    if (valorBruto <= 0 || !this.estaVivo() || opcoes?.ignorarEscudo) {
      return super.receberDano(valorBruto, opcoes);
    }

    const valorAmortecido = Math.max(1, Math.round(valorBruto * (1 - this._reducaoDano)));
    return super.receberDano(valorAmortecido, opcoes);
  }

  public usarHabilidadeEspecial(
    alvo: Gato,
    aliados?: Gato[],
    territorio?: ModificadorCombateTerritorio
  ): EventoCombate {
    this.validarPodeAgir("usar Pulo de Pança");
    this.validarAlvoOfensivo(alvo);
    this.consumirPontosHabilidade(this.custoPontosEspecial);

    const danoBruto = this.aplicarTerritorioNoDano(
      this.calcularAtaqueEfetivo() + Math.round(this.vidaMaxima * 0.08),
      territorio
    );
    const resultado = alvo.receberDano(danoBruto);

    // Protege a si mesmo e todos os aliados vivos da formação
    const grupoProtegido = new Set<Gato>([this, ...(aliados ?? [])]);
    let protegidos = 0;
    for (const aliado of grupoProtegido) {
      if (aliado.estaVivo()) {
        aliado.aplicarEfeito(new EscudoPeloEffect(2, 0.35));
        protegidos += 1;
      }
    }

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
        statusAplicado: "Pelo Blindado",
        mensagem: `${this.nome} saltou em ${this.nomeHabilidadeEspecial}, mas ${alvo.nome} desviou! Ainda assim, ${protegidos} gato(s) da gangue ganharam Pelo Blindado!`,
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
      statusAplicado: "Pelo Blindado",
      mensagem: `${this.nome} acertou ${this.nomeHabilidadeEspecial} em ${alvo.nome} (${resultado.danoFinal} de dano) e protegeu ${protegidos} gato(s) com Pelo Blindado!`,
      mensagemHumana: `${this.nome} deu um pulo pesado no meio do quintal e ficou na frente dos amigos bloqueando a passagem.`,
    };
  }
}
