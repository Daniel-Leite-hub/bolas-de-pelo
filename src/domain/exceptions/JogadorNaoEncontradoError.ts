import { DominioError } from "./DominioError";

export class JogadorNaoEncontradoError extends DominioError {
  private readonly _idBuscado: number;

  constructor(id: number) {
    super(
      "JOGADOR_NAO_ENCONTRADO",
      "Gato não encontrado",
      `Nenhum gato com ID ${id} foi encontrado no elenco do bairro.`
    );
    this._idBuscado = id;
  }

  public get idBuscado(): number {
    return this._idBuscado;
  }
}
