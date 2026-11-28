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
  readonly fatorRebote?: number;
  readonly apelidoGangue?: string;
  readonly posicaoInicial?: PosicaoFormacao;
  readonly geradorAleatorio?: GeradorAleatorio;
}

/**
 * Guarda-Corpo da Gangue (Infantaria).
 * Identidade única: Contra-Ataque Elástico de barriga (devolve dano proporcional à própria Defesa
 * quando atacado corpo a corpo) + único capaz de dar `Pelo Blindado` em toda a gangue aliada (`Pulo de Pança`).
 */
export class GatoGorducho extends Gato {
  public static readonly CUSTO_PULO_DE_PANCA = 2;

  private _fatorRebote: number;

  constructor(opcoes: OpcoesGatoGorducho) {
    super({
      id: opcoes.id,
      nome: opcoes.nome,
      alcance: "corpo_a_corpo",
      spriteId: "gorducho",
      ...(opcoes.raca ? { raca: opcoes.raca } : {}),
      ...(opcoes.apelidoGangue ? { apelidoGangue: opcoes.apelidoGangue } : {}),
      ...(opcoes.posicaoInicial ? { posicaoInicial: opcoes.posicaoInicial } : {}),
      ...(opcoes.geradorAleatorio ? { geradorAleatorio: opcoes.geradorAleatorio } : {}),
    });
    this._fatorRebote = this.limitarRebote(opcoes.fatorRebote ?? 0.6);
  }

  private limitarRebote(valor: number): number {
    return Math.min(1.2, Math.max(0.1, valor));
  }

  public get fatorRebote(): number {
    return this._fatorRebote;
  }

  public set fatorRebote(valor: number) {
    this._fatorRebote = this.limitarRebote(valor);
  }

  public get classeNome(): string {
    return "Gato Gorducho";
  }

  public get nomeHabilidadeEspecial(): string {
    return "Pulo de Pança";
  }

  public get descricaoHabilidadeEspecial(): string {
    return "Guarda-Corpo exclusivo: devolve contra-ataque elástico contra golpes corpo a corpo e protege toda a gangue aliada com Pelo Blindado (-35% dano) por 2 turnos!";
  }

  public get custoPontosEspecial(): number {
    return GatoGorducho.CUSTO_PULO_DE_PANCA;
  }

  /**
   * Sobrescrita de `receberDano()` usando `super`:
   * após absorver o golpe com sua Defesa, se for ataque corpo a corpo e sobreviver,
   * devolve um contra-ataque elástico de barriga no atacante!
   */
  public override receberDano(valorBruto: number, opcoes?: OpcoesDano): ResultadoDano {
    const resultado = super.receberDano(valorBruto, opcoes);

    if (
      resultado.danoFinal > 0 &&
      this.estaVivo() &&
      opcoes?.ataqueCorpoACorpo &&
      opcoes.atacante &&
      opcoes.atacante.id !== this.id &&
      opcoes.atacante.estaVivo()
    ) {
      const danoRebote = Math.max(4, Math.round(this.defesa * this._fatorRebote));
      const retorno = opcoes.atacante.receberDano(danoRebote, { ignorarDefesa: true });
      return {
        ...resultado,
        contraAtaqueDano: retorno.danoFinal,
      };
    }

    return resultado;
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
      this.calcularAtaqueEfetivo() + Math.round(this.defesa * 0.8),
      territorio
    );
    const resultado = alvo.receberDano(danoBruto, {
      atacante: this,
      ataqueCorpoACorpo: true,
    });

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
