import { DominioError } from "./DominioError";

export class JogadorDerrotadoError extends DominioError {
  private readonly _nomeGato: string;

  constructor(nomeGato: string, acao: string = "realizar ações na batalha") {
    super(
      "JOGADOR_DERROTADO",
      "Gato fora de combate",
      `${nomeGato} já foi derrotado e não pode ${acao}.`
    );
    this._nomeGato = nomeGato;
  }

  public get nomeGato(): string {
    return this._nomeGato;
  }
}
