import type { Gato } from "../entities/Gato";
import type { EventoCombate } from "../types/CombateTypes";
import { LixeiraDoBeco, MulherQueAlimentaGatos } from "./ElementoCenario";
import { TerrenoCidade, type OpcoesTerreno } from "./TerrenoCidade";

/**
 * Ato 1 — Rua das Casas & Cruzamento.
 * Atravessar a rua em ataques `corpo_a_corpo` tem 25% de chance de susto não-letal
 * de carro ou moto buzinando (`reagirAoSusto`, jamais atropelamento!).
 * Ataques `distancia` da Retaguarda não atravessam a rua.
 */
export class RuaDasCasas extends TerrenoCidade {
  public static readonly CHANCE_SUSTO_TRANSITO = 0.25;

  constructor(opcoes?: OpcoesTerreno) {
    super({
      codigo: "rua_das_casas",
      nome: "Rua das Casas & Cruzamento",
      descricao:
        "Rua tranquila de cidade pequena com muros baixos, calçadas estreitas e motos passando de vez em quando.",
      regraResumo:
        "Atravessar a rua em golpe corpo a corpo tem 25% de chance de susto de carro/moto (sem dano). Itens: Lixeira da Calçada e Dona Lurdes (Dia).",
      elementos: [new LixeiraDoBeco("Lixeira da Calçada"), new MulherQueAlimentaGatos()],
      ...(opcoes ? { opcoes } : {}),
    });
  }

  public override aoRealizarAtaque(atacante: Gato, _alvo: Gato): EventoCombate | null {
    if (!atacante.estaVivo() || atacante.alcance !== "corpo_a_corpo") {
      return null;
    }

    if (this.gerarAleatorio() >= RuaDasCasas.CHANCE_SUSTO_TRANSITO) {
      return null;
    }

    const origem =
      this.gerarAleatorio() < 0.5
        ? "Moto barulhenta buzinando no cruzamento"
        : "Carro passando buzinando na rua";
    return atacante.reagirAoSusto(origem, 1);
  }

  protected override obterAlertaTerreno(): string {
    return "Trânsito leve na rua: golpes corpo a corpo têm 25% de chance de susto ao atravessar.";
  }
}
