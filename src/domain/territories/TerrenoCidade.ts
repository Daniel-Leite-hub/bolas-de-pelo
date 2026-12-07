import type { Gato } from "../entities/Gato";
import { BatalhaInvalidaError } from "../exceptions";
import { CicloDiaNoite } from "../perspective/CicloDiaNoite";
import type {
  ContextoAtacanteTerritorio,
  EventoCombate,
  GeradorAleatorio,
  ModificadorCombateTerritorio,
  PeriodoDia,
} from "../types/CombateTypes";
import type { ElementoCenario } from "./ElementoCenario";

export type CodigoTerreno =
  | "rua_das_casas"
  | "area_gramada"
  | "terreno_baldio"
  | "pequeno_corrego"
  | "quintal_do_cachorro";

export interface OpcoesTerreno {
  readonly periodoInicial?: PeriodoDia;
  readonly rodadasPorPeriodo?: number;
  readonly geradorAleatorio?: GeradorAleatorio;
}

export interface ContextoFimDeRodadaTerreno {
  readonly treguaChronoAtiva?: boolean;
  readonly idsAliadosProtegidos?: ReadonlySet<number>;
}

export interface PropsTerrenoCidade {
  readonly codigo: CodigoTerreno;
  readonly nome: string;
  readonly descricao: string;
  readonly regraResumo: string;
  readonly ehTerrenoFrio?: boolean;
  readonly elementos: ElementoCenario[];
  readonly opcoes?: OpcoesTerreno;
}

/**
 * Superclasse abstrata dos 5 cenários da cidade pequena.
 * Implementa `ModificadorCombateTerritorio`, integra o `CicloDiaNoite` (State Pattern)
 * e gerencia os `ElementoCenario` disputáveis pelos esquadrões.
 */
export abstract class TerrenoCidade implements ModificadorCombateTerritorio {
  private readonly _codigo: CodigoTerreno;
  private readonly _nome: string;
  private readonly _descricao: string;
  private readonly _regraResumo: string;
  private readonly _ehTerrenoFrio: boolean;
  private readonly _elementos: ElementoCenario[];
  private readonly _ciclo: CicloDiaNoite;
  private readonly _geradorAleatorio: GeradorAleatorio;

  protected constructor(props: PropsTerrenoCidade) {
    this._codigo = props.codigo;
    this._nome = props.nome;
    this._descricao = props.descricao;
    this._regraResumo = props.regraResumo;
    this._ehTerrenoFrio = props.ehTerrenoFrio ?? false;
    this._elementos = props.elementos;
    this._ciclo = new CicloDiaNoite(
      props.opcoes?.periodoInicial ?? "dia",
      props.opcoes?.rodadasPorPeriodo ?? CicloDiaNoite.RODADAS_POR_PERIODO_PADRAO
    );
    this._geradorAleatorio = props.opcoes?.geradorAleatorio ?? Math.random;
  }

  public get codigo(): CodigoTerreno {
    return this._codigo;
  }

  public get nome(): string {
    return this._nome;
  }

  public get descricao(): string {
    return this._descricao;
  }

  public get regraResumo(): string {
    return this._regraResumo;
  }

  public get ehTerrenoFrio(): boolean {
    return this._ehTerrenoFrio;
  }

  public get periodoAtual(): PeriodoDia {
    return this._ciclo.periodoAtual;
  }

  public get ciclo(): CicloDiaNoite {
    return this._ciclo;
  }

  public get elementos(): readonly ElementoCenario[] {
    return [...this._elementos];
  }

  protected gerarAleatorio(): number {
    return this._geradorAleatorio();
  }

  public listarElementosDisponiveis(): ElementoCenario[] {
    return this._elementos.filter((elemento) => elemento.estaDisponivel(this.periodoAtual));
  }

  public obterElementoPorId(elementoId: string): ElementoCenario | undefined {
    return this._elementos.find((elemento) => elemento.id === elementoId);
  }

  public explorarElemento(gato: Gato, elementoId: string): EventoCombate {
    const elemento = this.obterElementoPorId(elementoId);
    if (!elemento) {
      throw new BatalhaInvalidaError(
        `O elemento "${elementoId}" não existe no terreno ${this._nome}.`
      );
    }
    return elemento.interagir(gato, this.periodoAtual, this._geradorAleatorio);
  }

  public calcularCuraExtraCochilo(): number {
    return this._ciclo.estadoAtual.curaExtraCochilo;
  }

  public modificarVelocidadeTurno(gato: Gato): number {
    return gato.velocidade;
  }

  public modificarDanoCausado(_atacante: ContextoAtacanteTerritorio, danoBase: number): number {
    return danoBase;
  }

  /**
   * Gancho disparado quando um gato realiza ataque (ex: atravessar a rua em `RuaDasCasas`).
   */
  public aoRealizarAtaque(_atacante: Gato, _alvo: Gato): EventoCombate | null {
    return null;
  }

  /**
   * Executa eventos do terreno ao fim de uma rodada completa e avança o ciclo Dia ↔ Noite.
   */
  public processarFimDeRodada(
    gatosEmCampo: readonly Gato[],
    rodadaAtual: number,
    contexto?: ContextoFimDeRodadaTerreno
  ): EventoCombate[] {
    const eventos: EventoCombate[] = [];
    const eventosTerreno = this.executarEventoDeRodada(gatosEmCampo, rodadaAtual, contexto);
    eventos.push(...eventosTerreno);

    const eventoHorario = this._ciclo.avancarRodada();
    if (eventoHorario) {
      eventos.push(eventoHorario);
    }
    return eventos;
  }

  protected executarEventoDeRodada(
    _gatosEmCampo: readonly Gato[],
    _rodadaAtual: number,
    _contexto?: ContextoFimDeRodadaTerreno
  ): EventoCombate[] {
    return [];
  }

  protected obterAlertaTerreno(
    _rodadaAtual: number,
    _contexto?: ContextoFimDeRodadaTerreno
  ): string | null {
    return null;
  }

  public obterPrevisaoHumana(
    rodadaAtual: number,
    contexto?: ContextoFimDeRodadaTerreno
  ): string {
    const previsaoHorario = this._ciclo.obterPrevisaoHumana();
    const alerta = this.obterAlertaTerreno(rodadaAtual, contexto);
    return alerta ? `${alerta} | ${previsaoHorario}` : previsaoHorario;
  }

  public reiniciar(): void {
    this._ciclo.reiniciar();
    for (const elemento of this._elementos) {
      elemento.reiniciar();
    }
  }
}
