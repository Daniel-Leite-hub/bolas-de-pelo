import { Jogador } from "./jogador.js";

export class Mago extends Jogador {
  private _mana: number;

  constructor(
    id: number,
    nome: string,
    vida: number,
    forcaAtaque: number,
    mana: number
  ) {
    super(id, nome, vida, forcaAtaque);
    this._mana = Math.min(100, Math.max(0, mana));
  }

  public get mana(): number {
    return this._mana;
  }

  public override atacar(adversario: Jogador): void {
    super.atacar(adversario);

    if (this._mana >= 10) {
      super.atacar(adversario);
      this._mana -= 10;
    }
  }

  public recuperarMana(valor: number): void {
    if (valor <= 0) {
      return;
    }

    this._mana = Math.min(100, this._mana + valor);
  }
}
