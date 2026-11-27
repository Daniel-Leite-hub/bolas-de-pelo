import { DominioError } from "./DominioError";

export class EnergiaInsuficienteError extends DominioError {
  private readonly _nomeGato: string;
  private readonly _energiaAtual: number;
  private readonly _energiaNecessaria: number;

  constructor(nomeGato: string, energiaAtual: number, energiaNecessaria: number) {
    super(
      "ENERGIA_INSUFICIENTE",
      "Fôlego insuficiente",
      `${nomeGato} precisa de ${energiaNecessaria} de energia, mas possui apenas ${energiaAtual}. Use Ronronar ou ataque básico para recuperar fôlego.`
    );
    this._nomeGato = nomeGato;
    this._energiaAtual = energiaAtual;
    this._energiaNecessaria = energiaNecessaria;
  }

  public get nomeGato(): string {
    return this._nomeGato;
  }

  public get energiaAtual(): number {
    return this._energiaAtual;
  }

  public get energiaNecessaria(): number {
    return this._energiaNecessaria;
  }
}
