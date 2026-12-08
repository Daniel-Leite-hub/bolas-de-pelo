import type { TerrenoCidade } from "../territories/TerrenoCidade";
import type {
  ContextoAtacanteTerritorio,
  ModificadorCombateTerritorio,
  PeriodoDia,
} from "../types/CombateTypes";

/**
 * Decorator que combina o `TerrenoCidade` real com a tensão crescente
 * ("Hora da Ração") e os bônus passivos das Relíquias do esquadrão atacante.
 */
export class ModificadorCombateComposto implements ModificadorCombateTerritorio {
  private readonly _terreno: TerrenoCidade;
  private readonly _nivelHoraDaRacao: number;
  private readonly _bonusCuraCochiloReliquias: number;

  constructor(
    terreno: TerrenoCidade,
    nivelHoraDaRacao: number,
    bonusCuraCochiloReliquias: number
  ) {
    this._terreno = terreno;
    this._nivelHoraDaRacao = nivelHoraDaRacao;
    this._bonusCuraCochiloReliquias = bonusCuraCochiloReliquias;
  }

  public get nome(): string {
    return this._terreno.nome;
  }

  public get periodoAtual(): PeriodoDia {
    return this._terreno.periodoAtual;
  }

  public get ehTerrenoFrio(): boolean {
    return this._terreno.ehTerrenoFrio;
  }

  public modificarDanoCausado(atacante: ContextoAtacanteTerritorio, danoBase: number): number {
    const aposTerreno = this._terreno.modificarDanoCausado(atacante, danoBase);
    if (this._nivelHoraDaRacao <= 0) {
      return aposTerreno;
    }
    const multiplicadorTensao = 1 + this._nivelHoraDaRacao * 0.25;
    return Math.max(1, Math.round(aposTerreno * multiplicadorTensao));
  }

  public calcularCuraExtraCochilo(): number {
    return this._terreno.calcularCuraExtraCochilo() + this._bonusCuraCochiloReliquias;
  }
}
