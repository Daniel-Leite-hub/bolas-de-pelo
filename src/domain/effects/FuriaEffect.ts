import { EfeitoStatus } from "./EfeitoStatus";

/**
 * Arrepiado (Fúria): aumenta o poder de ataque em porcentagem durante os turnos ativos.
 */
export class FuriaEffect extends EfeitoStatus {
  private readonly _bonusPercentual: number;

  constructor(turnos: number = 2, bonusPercentual: number = 0.3) {
    const bonusValidado = Math.max(0.05, bonusPercentual);
    super(
      "furia",
      "Arrepiado",
      `Pelo eriçado de raiva: aumenta o ataque em +${Math.round(bonusValidado * 100)}%.`,
      "buff",
      turnos
    );
    this._bonusPercentual = bonusValidado;
  }

  public get bonusPercentual(): number {
    return this._bonusPercentual;
  }

  public override modificarAtaque(valorAtual: number): number {
    return valorAtual * (1 + this._bonusPercentual);
  }
}
