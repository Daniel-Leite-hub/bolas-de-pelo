import { DominioError } from "./DominioError";

export class JogadorDuplicadoError extends DominioError {
  private readonly _idDuplicado: number;

  constructor(id: number) {
    super(
      "JOGADOR_DUPLICADO",
      "ID já cadastrado",
      `Já existe um gato cadastrado com o ID ${id} no bairro.`
    );
    this._idDuplicado = id;
  }

  public get idDuplicado(): number {
    return this._idDuplicado;
  }
}
