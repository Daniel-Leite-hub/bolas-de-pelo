import type { Gato } from "../entities/Gato";
import type { ContextoAtacanteTerritorio, EventoCombate } from "../types/CombateTypes";
import { CarneNoVaral, LixeiraDoBeco } from "./ElementoCenario";
import { TerrenoCidade, type OpcoesTerreno } from "./TerrenoCidade";

/**
 * Ato 5 (Arena do Chefão Don Bigode) — Quintal da Casa com Cachorro.
 * Em rodadas pares durante o DIA, o cachorro Rex late furiosamente na cerca,
 * disparando `reagirAoSusto()` em todos os gatos vivos da Infantaria.
 * Durante a NOITE, Rex dorme na casinha e o luar concede +10% de dano a todos!
 */
export class QuintalDoCachorro extends TerrenoCidade {
  constructor(opcoes?: OpcoesTerreno) {
    super({
      codigo: "quintal_do_cachorro",
      nome: "Quintal da Casa com Cachorro",
      descricao:
        "Território final de Don Bigode: varal farto, portão de lata e o temido cachorro Rex atrás da cerca!",
      regraResumo:
        "Rodadas pares de Dia: Rex late e assusta toda a Infantaria. À Noite: Rex dorme e todos ganham +10% de dano. Itens: Carne no Varal e Lixeira do Portão.",
      elementos: [new CarneNoVaral(), new LixeiraDoBeco("Lixeira do Portão")],
      ...(opcoes ? { opcoes } : {}),
    });
  }

  public override modificarDanoCausado(
    _atacante: ContextoAtacanteTerritorio,
    danoBase: number
  ): number {
    if (this.periodoAtual === "noite") {
      return Math.max(1, Math.round(danoBase * 1.1));
    }
    return danoBase;
  }

  protected override executarEventoDeRodada(
    gatosEmCampo: readonly Gato[],
    rodadaAtual: number
  ): EventoCombate[] {
    if (!this.ciclo.estadoAtual.cachorroAcordado || rodadaAtual % 2 !== 0) {
      return [];
    }

    const eventos: EventoCombate[] = [];
    for (const gato of gatosEmCampo) {
      if (gato.estaVivo() && gato.posicao === "infantaria") {
        eventos.push(gato.reagirAoSusto("Latido furioso do cachorro Rex na cerca", 1));
      }
    }
    return eventos;
  }

  protected override obterAlertaTerreno(rodadaAtual: number): string {
    if (!this.ciclo.estadoAtual.cachorroAcordado) {
      return "Rex está dormindo na casinha (sem latidos; +10% dano sob o luar).";
    }
    if (rodadaAtual % 2 === 0) {
      return "ALERTA: Rex vai latir na Infantaria ao fim desta rodada!";
    }
    return "Rex está rosnando na cerca — vai latir na Infantaria na próxima rodada!";
  }
}
