import type { Gato } from "../entities/Gato";
import type { ContextoAtacanteTerritorio, EventoCombate } from "../types/CombateTypes";
import { CarneNoVaral, LixeiraDoBeco } from "./ElementoCenario";
import {
  TerrenoCidade,
  type ContextoFimDeRodadaTerreno,
  type OpcoesTerreno,
} from "./TerrenoCidade";

/**
 * Ato 5 (Arena do Chefão Don Bigode) — Quintal da Casa com Cachorro.
 * Em rodadas pares durante o DIA, o cachorro Chrono late furiosamente na cerca,
 * disparando `reagirAoSusto()` em todos os gatos vivos da Infantaria.
 * Com `treguaChronoAtiva` (`side_quintal_tregua_cerbero`), somente na Rodada 2,
 * Chrono poupa os gatos presentes em `idsAliadosProtegidos` (Infantaria aliada) enquanto
 * os inimigos ainda sofrem o latido!
 * Durante a NOITE, Chrono dorme na casinha e o luar concede +10% de dano a todos!
 */
export class QuintalDoCachorro extends TerrenoCidade {
  constructor(opcoes?: OpcoesTerreno) {
    super({
      codigo: "quintal_do_cachorro",
      nome: "Quintal da Casa com Cachorro",
      descricao:
        "Território final de Don Bigode: varal farto, portão de lata e o temido cachorro Chrono atrás da cerca!",
      regraResumo:
        "Rodadas pares de Dia: Chrono late e assusta toda a Infantaria. À Noite: Chrono dorme e todos ganham +10% de dano. Itens: Carne no Varal e Lixeira do Portão.",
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
    rodadaAtual: number,
    contexto?: ContextoFimDeRodadaTerreno
  ): EventoCombate[] {
    if (!this.ciclo.estadoAtual.cachorroAcordado || rodadaAtual % 2 !== 0) {
      return [];
    }

    const treguaNestaRodada = rodadaAtual === 2 && Boolean(contexto?.treguaChronoAtiva);
    const idsProtegidos = treguaNestaRodada ? contexto?.idsAliadosProtegidos : undefined;

    const eventos: EventoCombate[] = [];
    if (treguaNestaRodada) {
      eventos.push({
        tipo: "TERRITORIO",
        atorId: 0,
        atorNome: "Chrono",
        mensagem:
          "PACTO DO CETRO DE MADEIRA! Chrono deu um latido amigável na Rodada 2 poupando a Infantaria aliada!",
        mensagemHumana:
          "Chrono reconheceu o graveto e piscou abanando o rabo pro grupo — latindo só pros rivais na cerca!",
      });
    }

    for (const gato of gatosEmCampo) {
      if (!gato.estaVivo() || gato.posicao !== "infantaria") {
        continue;
      }
      if (idsProtegidos?.has(gato.id)) {
        continue;
      }
      eventos.push(gato.reagirAoSusto("Latido furioso do cachorro Chrono na cerca", 1));
    }
    return eventos;
  }

  protected override obterAlertaTerreno(
    rodadaAtual: number,
    contexto?: ContextoFimDeRodadaTerreno
  ): string | null {
    if (!this.ciclo.estadoAtual.cachorroAcordado) {
      return "Chrono está dormindo na casinha (sem latidos; +10% dano sob o luar).";
    }
    const seloTregua =
      rodadaAtual <= 2 && contexto?.treguaChronoAtiva
        ? " (Trégua do Graveto ativa: aliados na Infantaria poupados na Rodada 2!)"
        : "";
    if (rodadaAtual % 2 === 0) {
      return `ALERTA: Chrono vai latir na Infantaria ao fim desta rodada!${seloTregua}`;
    }
    return `Chrono está rosnando na cerca — vai latir na Infantaria na próxima rodada!${seloTregua}`;
  }
}
