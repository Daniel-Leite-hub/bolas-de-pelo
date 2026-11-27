export class Jogador {
  private _id: number;
  private _nome: string;
  private _vida: number;
  private _forcaAtaque: number;

  constructor(id: number, nome: string, vida: number, forcaAtaque: number) {
    this._id = id;
    this._nome = nome;
    this._vida = Math.min(100, Math.max(0, vida));
    this._forcaAtaque = forcaAtaque > 0 ? forcaAtaque : 1;
  }

  public get id(): number {
    return this._id;
  }

  public get nome(): string {
    return this._nome;
  }

  public set nome(nome: string) {
    this._nome = nome;
  }

  public get vida(): number {
    return this._vida;
  }

  public get forcaAtaque(): number {
    return this._forcaAtaque;
  }

  public atacar(adversario: Jogador): void {
    adversario.receberDano(this._forcaAtaque);
  }

  public receberDano(valor: number): void {
    if (valor <= 0) {
      return;
    }

    this._vida = Math.max(0, this._vida - valor);
  }

  public estaVivo(): boolean {
    return this._vida > 0;
  }

  public recuperarVida(valor: number): void {
    if (valor <= 0) {
      return;
    }

    this._vida = Math.min(100, this._vida + valor);
  }
}
