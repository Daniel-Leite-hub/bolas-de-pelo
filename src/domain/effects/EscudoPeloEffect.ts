import { EfeitoStatus } from "./EfeitoStatus";

/**
 * Pelo Blindado (Escudo): reduz o dano sofrido durante os turnos ativos.
 */
export class EscudoPeloEffect extends EfeitoStatus {
  private readonly _reducaoPercentual: number;

  constructor(turnos: number = 2, reducaoPercentual: number = 0.35) {
    const reducaoValidada = Math.min(0.75, Math.max(0.05, reducaoPercentual));
    super(
      "escudo_pelo",
      "Pelo Blindado",
      `Postura defensiva com pelo eriçado: reduz o dano recebido em ${Math.round(
        reducaoValidada * 100
      )}%.`,
      "buff",
      turnos
    );
    this._reducaoPercentual = reducaoValidada;
  }

  public get reducaoPercentual(): number {
    return this._reducaoPercentual;
  }

  public override modificarDanoRecebido(valorAtual: number): number {
    return valorAtual * (1 - this._reducaoPercentual);
  }
}
