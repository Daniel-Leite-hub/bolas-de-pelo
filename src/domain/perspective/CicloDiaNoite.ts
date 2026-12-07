import type { EventoCombate, PeriodoDia } from "../types/CombateTypes";

/**
 * Estado abstrato do padrão State para o ciclo Dia ↔ Noite da Perspectiva do Bairro.
 */
export abstract class EstadoHorario {
  public abstract get periodo(): PeriodoDia;
  public abstract get titulo(): string;
  public abstract get descricao(): string;
  public abstract get curaExtraCochilo(): number;
  public abstract get cachorroAcordado(): boolean;
  public abstract get tiaDosGatosAtiva(): boolean;
  public abstract proximoEstado(): EstadoHorario;
}

export class EstadoDia extends EstadoHorario {
  public get periodo(): PeriodoDia {
    return "dia";
  }

  public get titulo(): string {
    return "Tarde de Sol (Dia)";
  }

  public get descricao(): string {
    return "Cochilo da Tarde ao sol cura +8 HP, Sacerdote do Sachê ganha +10% cura, Dona Lurdes está na janela e o cachorro Chrono está acordado.";
  }

  public get curaExtraCochilo(): number {
    return 8;
  }

  public get cachorroAcordado(): boolean {
    return true;
  }

  public get tiaDosGatosAtiva(): boolean {
    return true;
  }

  public proximoEstado(): EstadoHorario {
    return new EstadoNoite();
  }
}

export class EstadoNoite extends EstadoHorario {
  public get periodo(): PeriodoDia {
    return "noite";
  }

  public get titulo(): string {
    return "Madrugada dos Telhados (Noite)";
  }

  public get descricao(): string {
    return "Visão Noturna fortalece Ninja do Telhado, Mago Negro e Cavaleiro Sombrio; Dona Lurdes recolhe-se e o cachorro Chrono dorme.";
  }

  public get curaExtraCochilo(): number {
    return 0;
  }

  public get cachorroAcordado(): boolean {
    return false;
  }

  public get tiaDosGatosAtiva(): boolean {
    return false;
  }

  public proximoEstado(): EstadoHorario {
    return new EstadoDia();
  }
}

/**
 * Gerencia o ciclo Dia ↔ Noite (padrão: alterna a cada 2 rodadas completas),
 * fornecendo previsões claras para a Lente Humana.
 */
export class CicloDiaNoite {
  public static readonly RODADAS_POR_PERIODO_PADRAO = 2;

  private readonly _rodadasPorPeriodo: number;
  private readonly _periodoInicial: PeriodoDia;
  private _estadoAtual: EstadoHorario;
  private _rodadasNoPeriodoAtual: number = 0;

  constructor(
    periodoInicial: PeriodoDia = "dia",
    rodadasPorPeriodo: number = CicloDiaNoite.RODADAS_POR_PERIODO_PADRAO
  ) {
    this._periodoInicial = periodoInicial;
    this._rodadasPorPeriodo = Math.max(1, Math.floor(rodadasPorPeriodo));
    this._estadoAtual = periodoInicial === "noite" ? new EstadoNoite() : new EstadoDia();
  }

  public get estadoAtual(): EstadoHorario {
    return this._estadoAtual;
  }

  public get periodoAtual(): PeriodoDia {
    return this._estadoAtual.periodo;
  }

  public get rodadasPorPeriodo(): number {
    return this._rodadasPorPeriodo;
  }

  public get rodadasAteProximaVirada(): number {
    return Math.max(1, this._rodadasPorPeriodo - this._rodadasNoPeriodoAtual);
  }

  public obterPrevisaoHumana(): string {
    const faltam = this.rodadasAteProximaVirada;
    const unidade = faltam === 1 ? "rodada" : "rodadas";
    if (this._estadoAtual.periodo === "dia") {
      return `Sol da tarde: anoitece em ${faltam} ${unidade}.`;
    }
    return `Madrugada no bairro: amanhece em ${faltam} ${unidade}.`;
  }

  public avancarRodada(): EventoCombate | null {
    this._rodadasNoPeriodoAtual += 1;
    if (this._rodadasNoPeriodoAtual < this._rodadasPorPeriodo) {
      return null;
    }

    this._rodadasNoPeriodoAtual = 0;
    this._estadoAtual = this._estadoAtual.proximoEstado();
    return this.criarEventoMudancaHorario();
  }

  public alternarManualmente(): EventoCombate {
    this._rodadasNoPeriodoAtual = 0;
    this._estadoAtual = this._estadoAtual.proximoEstado();
    return this.criarEventoMudancaHorario();
  }

  public reiniciar(): void {
    this._rodadasNoPeriodoAtual = 0;
    this._estadoAtual = this._periodoInicial === "noite" ? new EstadoNoite() : new EstadoDia();
  }

  private criarEventoMudancaHorario(): EventoCombate {
    const ehNoite = this._estadoAtual.periodo === "noite";
    return {
      tipo: "TERRITORIO",
      atorId: 0,
      atorNome: "Perspectiva do Bairro",
      mensagem: ehNoite
        ? `ANOITECEU! ${this._estadoAtual.titulo} começou — ${this._estadoAtual.descricao}`
        : `AMANHECEU! ${this._estadoAtual.titulo} começou — ${this._estadoAtual.descricao}`,
      mensagemHumana: ehNoite
        ? "Os postes da rua acenderam e o bairro entrou na madrugada silenciosa."
        : "O sol voltou a iluminar os muros e quintais da vizinhança.",
    };
  }
}
