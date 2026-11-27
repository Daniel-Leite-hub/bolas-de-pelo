import { Jogador } from "./jogador.js";
import { Mago } from "./mago.js";

export class Jogo {
  private _jogadores: Jogador[] = [];

  public incluir(jogador: Jogador): boolean {
    if (this.consultar(jogador.id) !== null) {
      return false;
    }

    this._jogadores.push(jogador);
    return true;
  }

  public consultar(id: number): Jogador | null {
    for (const jogador of this._jogadores) {
      if (jogador.id === id) {
        return jogador;
      }
    }

    return null;
  }

  public excluir(id: number): boolean {
    const indice = this._jogadores.findIndex((jogador) => jogador.id === id);
    if (indice === -1) {
      return false;
    }

    this._jogadores.splice(indice, 1);
    return true;
  }

  public batalhar(idAtacante: number, idAdversario: number): void {
    if (idAtacante === idAdversario) {
      return;
    }

    const atacante = this.consultar(idAtacante);
    const adversario = this.consultar(idAdversario);

    if (atacante === null || adversario === null) {
      return;
    }

    if (!atacante.estaVivo() || !adversario.estaVivo()) {
      return;
    }

    atacante.atacar(adversario);
  }

  public contarJogadoresVivos(): number {
    let total = 0;

    for (const jogador of this._jogadores) {
      if (jogador.estaVivo()) {
        total++;
      }
    }

    return total;
  }

  public listarJogadoresVivos(): Jogador[] {
    return this._jogadores.filter((jogador) => jogador.estaVivo());
  }

  public recuperarMana(id: number, valor: number): void {
    const jogador = this.consultar(id);

    if (jogador instanceof Mago) {
      jogador.recuperarMana(valor);
    }
  }

  public consultarMaisForte(): Jogador | null {
    let maisForte: Jogador | null = null;

    for (const jogador of this._jogadores) {
      if (!jogador.estaVivo()) {
        continue;
      }

      if (maisForte === null || jogador.forcaAtaque > maisForte.forcaAtaque) {
        maisForte = jogador;
      }
    }

    return maisForte;
  }

  // Desafio adicional (Seção 9)
  public duelar(id1: number, id2: number): Jogador | null {
    if (id1 === id2) {
      return null;
    }

    const jogador1 = this.consultar(id1);
    const jogador2 = this.consultar(id2);

    if (jogador1 === null || jogador2 === null) {
      return null;
    }

    if (!jogador1.estaVivo() || !jogador2.estaVivo()) {
      return null;
    }

    while (jogador1.estaVivo() && jogador2.estaVivo()) {
      const vidaAntes1 = jogador1.vida;
      const vidaAntes2 = jogador2.vida;

      jogador1.atacar(jogador2);

      if (jogador2.estaVivo()) {
        jogador2.atacar(jogador1);
      }

      if (jogador1.vida === vidaAntes1 && jogador2.vida === vidaAntes2) {
        return null;
      }
    }

    return jogador1.estaVivo() ? jogador1 : jogador2;
  }
}
