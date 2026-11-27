import { DominioError } from "./DominioError";

export class AlvoInvalidoError extends DominioError {
  private readonly _motivo: string;

  constructor(motivo: string) {
    super("ALVO_INVALIDO", "Alvo inválido", motivo);
    this._motivo = motivo;
  }

  public get motivo(): string {
    return this._motivo;
  }
}
