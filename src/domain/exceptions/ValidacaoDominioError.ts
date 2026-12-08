import { DominioError } from "./DominioError";

/**
 * Exceção de validação de regras de negócio fora do combate em si
 * (cadastro de gatos, pré-condições de minigames, narrativa/diálogos,
 * mapa do bairro, missões secundárias, canal de partida e fluxo da campanha).
 */
export class ValidacaoDominioError extends DominioError {
  private readonly _motivo: string;

  constructor(motivo: string) {
    super("VALIDACAO_DOMINIO", "Validação de domínio", motivo);
    this._motivo = motivo;
  }

  public get motivo(): string {
    return this._motivo;
  }
}
