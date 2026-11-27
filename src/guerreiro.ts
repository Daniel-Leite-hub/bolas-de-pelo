import { Jogador } from "./jogador.js";

export class Guerreiro extends Jogador {
  private _bonusAtaque: number;

  constructor(
    id: number,
    nome: string,
    vida: number,
    forcaAtaque: number,
    bonusAtaque: number
  ) {
    super(id, nome, vida, forcaAtaque);
    this._bonusAtaque = bonusAtaque >= 0 ? bonusAtaque : 0;
  }

  public get bonusAtaque(): number {
    return this._bonusAtaque;
  }

  public set bonusAtaque(valor: number) {
    if (valor >= 0) {
      this._bonusAtaque = valor;
    }
  }

  public override atacar(adversario: Jogador): void {
    super.atacar(adversario);
    adversario.receberDano(this._bonusAtaque);
  }
}
