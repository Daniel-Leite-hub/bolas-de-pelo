import type { Gato } from "../entities/Gato";
import type { ContextoAtacanteTerritorio, EventoCombate } from "../types/CombateTypes";
import { ArvoreDaPraca } from "./ElementoCenario";
import { TerrenoCidade, type OpcoesTerreno } from "./TerrenoCidade";

/**
 * Ato 4 — Pequeno Córrego.
 * `ehTerrenoFrio: true` (ativa fraqueza +15% do Sphynx sem pelo!).
 * Gatos odeiam molhar as patas: Infantaria perde -3 de Velocidade na fila de turnos,
 * ataques à distância ganham +15% de dano, e a água lava `Arranhado` (Sangramento) na Infantaria.
 */
export class PequenoCorrego extends TerrenoCidade {
  public static readonly PENALIDADE_VELOCIDADE_AGUA = 3;

  constructor(opcoes?: OpcoesTerreno) {
    super({
      codigo: "pequeno_corrego",
      nome: "Pequeno Córrego",
      descricao:
        "Riacho gelado nos fundos do bairro com pedras escorregadias e uma árvore na margem.",
      regraResumo:
        "Água fria (Sphynx sofre +15% dano): Infantaria perde -3 de Velocidade, golpes à distância causam +15% de dano e a água lava Sangramento na Infantaria. Item: Árvore da Margem.",
      ehTerrenoFrio: true,
      elementos: [new ArvoreDaPraca("Árvore da Margem")],
      ...(opcoes ? { opcoes } : {}),
    });
  }

  public override modificarVelocidadeTurno(gato: Gato): number {
    if (gato.posicao === "infantaria") {
      return Math.max(1, gato.velocidade - PequenoCorrego.PENALIDADE_VELOCIDADE_AGUA);
    }
    return gato.velocidade;
  }

  public override modificarDanoCausado(
    atacante: ContextoAtacanteTerritorio,
    danoBase: number
  ): number {
    if (atacante.alcance === "distancia") {
      return Math.max(1, Math.round(danoBase * 1.15));
    }
    return danoBase;
  }

  protected override executarEventoDeRodada(gatosEmCampo: readonly Gato[]): EventoCombate[] {
    const eventos: EventoCombate[] = [];
    for (const gato of gatosEmCampo) {
      if (gato.estaVivo() && gato.posicao === "infantaria") {
        const lavou = gato.removerEfeitoPorId("sangramento");
        if (lavou) {
          eventos.push({
            tipo: "TERRITORIO",
            atorId: gato.id,
            atorNome: gato.nome,
            alvoId: gato.id,
            alvoNome: gato.nome,
            mensagem: `A água corrente do Pequeno Córrego lavou o Sangramento (Arranhado) de ${gato.nome}!`,
            mensagemHumana: `${gato.nome} pisou na poça do córrego sacudindo as patas molhadas.`,
          });
        }
      }
    }
    return eventos;
  }

  protected override obterAlertaTerreno(): string {
    return "Córrego gelado: Sphynx sofre +15% de dano, Infantaria perde -3 Vel e golpes à distância ganham +15%.";
  }
}
