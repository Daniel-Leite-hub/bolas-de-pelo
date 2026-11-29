import type { ContextoAtacanteTerritorio } from "../types/CombateTypes";
import { LixeiraDoBeco } from "./ElementoCenario";
import { TerrenoCidade, type OpcoesTerreno } from "./TerrenoCidade";

/**
 * Ato 3 — Terreno Baldio (Terra & Mato Alto).
 * Poeira e mato alto favorecem emboscadas: atacantes de alcance `furtivo`
 * ou posicionados na `retaguarda` ganham +15% de dano!
 */
export class TerrenoBaldio extends TerrenoCidade {
  constructor(opcoes?: OpcoesTerreno) {
    super({
      codigo: "terreno_baldio",
      nome: "Terreno Baldio (Terra & Mato Alto)",
      descricao:
        "Lote aberto de terra batida, mato alto e entulho antigo — território perfeito para emboscadas.",
      regraResumo:
        "Mato alto favorece emboscadas: ataques furtivos ou da Retaguarda causam +15% de dano. Item: Lixeira Enferrujada.",
      elementos: [new LixeiraDoBeco("Lixeira Enferrujada")],
      ...(opcoes ? { opcoes } : {}),
    });
  }

  public override modificarDanoCausado(
    atacante: ContextoAtacanteTerritorio,
    danoBase: number
  ): number {
    if (atacante.alcance === "furtivo" || atacante.posicao === "retaguarda") {
      return Math.max(1, Math.round(danoBase * 1.15));
    }
    return danoBase;
  }

  protected override obterAlertaTerreno(): string {
    return "Mato alto e poeira: golpes furtivos e da Retaguarda causam +15% de dano.";
  }
}
