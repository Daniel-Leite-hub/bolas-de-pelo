import { SacerdoteDoSache } from "../entities/SacerdoteDoSache";
import type { ComandoTurno } from "../types/CombateTypes";
import { EstrategiaIA, type ContextoDecisaoIA } from "./EstrategiaIA";

/**
 * Estratégia ofensiva (paródia de Gambit "Full Attack"):
 * prioriza abater o alvo mais vulnerável, disparando Especial sempre que disponível.
 */
export class IAAgressiva extends EstrategiaIA {
  public get codigo() {
    return "agressiva" as const;
  }

  public get nome(): string {
    return "IA Agressiva";
  }

  public get descricao(): string {
    return "Foca o alvo válido com menos vida e dispara Habilidades Especiais assim que acumular Pontos de Garra.";
  }

  public escolherAcao(contexto: ContextoDecisaoIA): ComandoTurno {
    const { ator, inimigos } = contexto;
    const alvosValidos = inimigos.listarAlvosValidos(ator);
    const alvo = this.escolherAlvoMaisFraco(alvosValidos);

    if (!alvo) {
      return { tipo: "AFIAR_GARRAS", atorId: ator.id };
    }

    if (this.podeUsarEspecial(ator)) {
      // Mesmo na estratégia agressiva, Sacerdote do Sachê usa Miar Sagrado ofensivamente no inimigo
      if (ator instanceof SacerdoteDoSache && ator.vida <= ator.vidaMaxima * 0.35) {
        return { tipo: "ESPECIAL", atorId: ator.id, alvoId: ator.id };
      }
      return { tipo: "ESPECIAL", atorId: ator.id, alvoId: alvo.id };
    }

    // Se está zerado de pontos e o alvo tem vida alta, afia garras para estourar no próximo turno
    if (ator.pontosHabilidade === 0 && alvo.vida > ator.forca * 1.4 && ator.vida > ator.vidaMaxima * 0.45) {
      return { tipo: "AFIAR_GARRAS", atorId: ator.id };
    }

    return { tipo: "ATACAR", atorId: ator.id, alvoId: alvo.id };
  }
}
