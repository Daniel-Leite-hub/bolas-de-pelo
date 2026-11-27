import { DominioError } from "./DominioError";

export class BatalhaInvalidaError extends DominioError {
  private readonly _motivo: string;

  constructor(motivo: string) {
    super("BATALHA_INVALIDA", "Batalha inválida", motivo);
    this._motivo = motivo;
  }

  public get motivo(): string {
    return this._motivo;
  }
}
