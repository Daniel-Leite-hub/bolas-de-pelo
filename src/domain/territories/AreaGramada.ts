import type { ContextoAtacanteTerritorio } from "../types/CombateTypes";
import { ArvoreDaPraca, CarneNoVaral } from "./ElementoCenario";
import { TerrenoCidade, type OpcoesTerreno } from "./TerrenoCidade";

/**
 * Ato 2 — Área Gramada & Árvores.
 * A sombra fresca reforça o Cochilo da Tarde (+10 HP extras) e a grama dá tração
 * (+10% de dano para atacantes na Infantaria).
 */
export class AreaGramada extends TerrenoCidade {
  public static readonly CURA_EXTRA_SOMBRA = 10;

  constructor(opcoes?: OpcoesTerreno) {
    super({
      codigo: "area_gramada",
      nome: "Área Gramada & Árvores",
      descricao:
        "Pracinha arborizada com grama fofa, sombra refrescante e um varal apetitoso no quintal vizinho.",
      regraResumo:
        "Cochilo da Tarde recupera +10 HP extras na sombra e Infantaria ganha +10% de dano. Itens: Árvore da Praça e Carne no Varal.",
      elementos: [new ArvoreDaPraca("Árvore da Praça"), new CarneNoVaral()],
      ...(opcoes ? { opcoes } : {}),
    });
  }

  public override calcularCuraExtraCochilo(): number {
    return super.calcularCuraExtraCochilo() + AreaGramada.CURA_EXTRA_SOMBRA;
  }

  public override modificarDanoCausado(
    atacante: ContextoAtacanteTerritorio,
    danoBase: number
  ): number {
    if (atacante.posicao === "infantaria") {
      return Math.max(1, Math.round(danoBase * 1.1));
    }
    return danoBase;
  }

  protected override obterAlertaTerreno(): string {
    return "Sombra agradável: Cochilo da Tarde cura +10 HP extras e Infantaria causa +10% de dano.";
  }
}
