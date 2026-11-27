import { DominioError } from "./DominioError";

export class EnergiaInsuficienteError extends DominioError {
  private readonly _nomeGato: string;
  private readonly _energiaAtual: number;
  private readonly _energiaNecessaria: number;

  constructor(nomeGato: string, energiaAtual: number, energiaNecessaria: number) {
    super(
      "ENERGIA_INSUFICIENTE",
      "Pontos de Garra insuficientes",
      `${nomeGato} precisa de ${energiaNecessaria} ponto(s) de habilidade, mas possui apenas ${energiaAtual}. Use ataque básico (+1), Afiar Garras (+2) ou Cochilo da Tarde (+3).`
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

  public get pontosAtuais(): number {
    return this._energiaAtual;
  }

  public get pontosNecessarios(): number {
    return this._energiaNecessaria;
  }
}
