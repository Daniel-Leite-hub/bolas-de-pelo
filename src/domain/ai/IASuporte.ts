import { FortalezaDeLata } from "../entities/FortalezaDeLata";
import { SacerdoteDoSache } from "../entities/SacerdoteDoSache";
import type { ComandoTurno } from "../types/CombateTypes";
import { EstrategiaIA, type ContextoDecisaoIA } from "./EstrategiaIA";

/**
 * Estratégia de Suporte e Sobrevivência (paródia de Gambit "Healer / Tank"):
 * prioriza curar/purificar aliados, segurar a linha com Pelo Blindado / Tampa de Lata
 * e explorar Dona Lurdes ou Árvores antes de partir para o ataque.
 */
export class IASuporte extends EstrategiaIA {
  public get codigo() {
    return "suporte" as const;
  }

  public get nome(): string {
    return "IA Suporte";
  }

  public get descricao(): string {
    return "Prioriza cura de aliados, purificação de debuffs, escudos defensivos e recursos seguros do cenário.";
  }

  public escolherAcao(contexto: ContextoDecisaoIA): ComandoTurno {
    const { ator, aliados, inimigos, terreno } = contexto;

    // 1. Sacerdote do Sachê prioriza qualquer aliado abaixo de 80% HP ou com debuff
    if (ator instanceof SacerdoteDoSache) {
      const aliadoNecessitado = this.escolherAliadoFerido(aliados, 0.8);
      if (aliadoNecessitado && this.podeUsarEspecial(ator)) {
        return { tipo: "ESPECIAL", atorId: ator.id, alvoId: aliadoNecessitado.id };
      }
      if (aliadoNecessitado && !this.podeUsarEspecial(ator)) {
        return { tipo: "AFIAR_GARRAS", atorId: ator.id };
      }
    }

    // 2. Se machucado, busca Dona Lurdes ou Cochilo no Dia/Persa
    if (ator.vida <= ator.vidaMaxima * 0.6) {
      const donaLurdes = this.encontrarElementoDisponivel(terreno, ["mulher_gatos"]);
      if (donaLurdes) {
        return { tipo: "EXPLORAR_CENARIO", atorId: ator.id, elementoId: donaLurdes.id };
      }
      if (
        (terreno.periodoAtual === "dia" || (ator.raca.peculiaridade.curaExtraCochilo ?? 0) > 0) &&
        ator.pontosHabilidade <= 2
      ) {
        return { tipo: "COCHILO_DA_TARDE", atorId: ator.id };
      }
    }

    // 3. Fortaleza de Lata mantém cargas de tampa altas
    if (ator instanceof FortalezaDeLata && ator.cargasTampa <= 1 && !this.podeUsarEspecial(ator)) {
      return { tipo: "AFIAR_GARRAS", atorId: ator.id };
    }

    // 4. Sem escudo e com poucos pontos, prioriza Afiar Garras defensivo
    const temEscudo = ator.efeitos.some((efeito) => efeito.id === "escudo_pelo");
    if (!temEscudo && ator.pontosHabilidade < ator.custoPontosEspecial) {
      return { tipo: "AFIAR_GARRAS", atorId: ator.id };
    }

    const alvosValidos = inimigos.listarAlvosValidos(ator);
    const alvo = this.escolherAlvoPrioritario(alvosValidos);
    if (!alvo) {
      return { tipo: "AFIAR_GARRAS", atorId: ator.id };
    }

    if (this.podeUsarEspecial(ator)) {
      return { tipo: "ESPECIAL", atorId: ator.id, alvoId: alvo.id };
    }

    return { tipo: "ATACAR", atorId: ator.id, alvoId: alvo.id };
  }
}
