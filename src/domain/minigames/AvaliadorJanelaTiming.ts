import { ValidacaoDominioError } from "../exceptions";
import type { ResultadoTiming } from "./MinigameTypes";

/**
 * Utilitário POO compartilhado entre os minigames de cadência, trajetória e ritmo
 * (`TreinoMalhadoMinigame`, `VigiliaSonecaMinigame`, `RebatidaBecoMinigame` e `SerenataTelhadoMinigame`).
 * Avalia desvios absolutos de posição ou tempo em `perfeito | bom | erro`.
 */
export class AvaliadorJanelaTiming {
  private readonly _toleranciaPerfeito: number;
  private readonly _toleranciaBom: number;

  constructor(toleranciaPerfeito: number, toleranciaBom: number) {
    if (
      !Number.isFinite(toleranciaPerfeito) ||
      !Number.isFinite(toleranciaBom) ||
      toleranciaPerfeito < 0 ||
      toleranciaBom < toleranciaPerfeito
    ) {
      throw new ValidacaoDominioError(
        "As janelas de timing devem satisfazer 0 <= toleranciaPerfeito <= toleranciaBom."
      );
    }
    this._toleranciaPerfeito = toleranciaPerfeito;
    this._toleranciaBom = toleranciaBom;
  }

  public get toleranciaPerfeito(): number {
    return this._toleranciaPerfeito;
  }

  public get toleranciaBom(): number {
    return this._toleranciaBom;
  }

  public avaliar(diferencaAbsoluta: number): ResultadoTiming {
    const abs = Math.abs(diferencaAbsoluta);
    if (abs <= this._toleranciaPerfeito) {
      return "perfeito";
    }
    if (abs <= this._toleranciaBom) {
      return "bom";
    }
    return "erro";
  }

  public avaliarPosicao(valorAtual: number, valorAlvo: number): ResultadoTiming {
    return this.avaliar(Math.abs(valorAtual - valorAlvo));
  }

  public estaNaJanela(valorAtual: number, valorAlvo: number): boolean {
    return this.avaliarPosicao(valorAtual, valorAlvo) !== "erro";
  }
}
