import { FortalezaDeLata } from "../entities/FortalezaDeLata";
import { GuerreiroDaLuzDePoste } from "../entities/GuerreiroDaLuzDePoste";
import { MagoNegroDeCaldeirao } from "../entities/MagoNegroDeCaldeirao";
import { NinjaDoTelhado } from "../entities/NinjaDoTelhado";
import { SacerdoteDoSache } from "../entities/SacerdoteDoSache";
import type { ComandoTurno } from "../types/CombateTypes";
import { EstrategiaIA, type ContextoDecisaoIA } from "./EstrategiaIA";

/**
 * Estratégia Tática (paródia de Gambit balanceado de FFXII):
 * lê a formação 2×2, aproveita elementos do cenário (Carne no Varal, Dona Lurdes, Árvore),
 * quebra Pelo Blindado com Guerreiro e persegue a Retaguarda com Ninja/Mago Negro.
 */
export class IATatica extends EstrategiaIA {
  public get codigo() {
    return "tatica" as const;
  }

  public get nome(): string {
    return "IA Tática";
  }

  public get descricao(): string {
    return "Equilibra pressão, quebra de escudos, cura emergencial e disputa de elementos do cenário.";
  }

  public escolherAcao(contexto: ContextoDecisaoIA): ComandoTurno {
    const { ator, aliados, inimigos, terreno } = contexto;
    const alvosValidos = inimigos.listarAlvosValidos(ator);

    // 1. Sacerdote do Sachê cura aliado ferido antes de atacar
    if (ator instanceof SacerdoteDoSache && this.podeUsarEspecial(ator)) {
      const aliadoFerido = this.escolherAliadoFerido(aliados, 0.68);
      if (aliadoFerido) {
        return { tipo: "ESPECIAL", atorId: ator.id, alvoId: aliadoFerido.id };
      }
    }

    // 2. Se estiver machucado e Dona Lurdes estiver ativa (Dia), aproveita para curar + limpar debuff
    if (ator.vida <= ator.vidaMaxima * 0.55) {
      const donaLurdes = this.encontrarElementoDisponivel(terreno, ["mulher_gatos"]);
      if (donaLurdes) {
        return { tipo: "EXPLORAR_CENARIO", atorId: ator.id, elementoId: donaLurdes.id };
      }
    }

    // 3. Disputa Carne no Varal quando saudável ou sem Fúria ativa
    const temFuria = ator.efeitos.some((efeito) => efeito.id === "furia");
    if (!temFuria) {
      const carne = this.encontrarElementoDisponivel(terreno, ["carne_varal"]);
      if (carne && ator.alcance !== "distancia") {
        return { tipo: "EXPLORAR_CENARIO", atorId: ator.id, elementoId: carne.id };
      }
    }

    // 4. Fortaleza de Lata sem tampa reforça a tampa com Afiar Garras se não puder usar Especial
    if (
      ator instanceof FortalezaDeLata &&
      ator.cargasTampa === 0 &&
      !this.podeUsarEspecial(ator)
    ) {
      return { tipo: "AFIAR_GARRAS", atorId: ator.id };
    }

    if (alvosValidos.length === 0) {
      return { tipo: "AFIAR_GARRAS", atorId: ator.id };
    }

    // 5. Escolhe alvo de acordo com a identidade do Job
    let alvoEscolhido = this.escolherAlvoPrioritario(alvosValidos) ?? alvosValidos[0]!;

    if (ator instanceof GuerreiroDaLuzDePoste && this.podeUsarEspecial(ator)) {
      const alvoComEscudo = this.escolherAlvoComEscudo(alvosValidos);
      if (alvoComEscudo) {
        alvoEscolhido = alvoComEscudo;
      }
      return { tipo: "ESPECIAL", atorId: ator.id, alvoId: alvoEscolhido.id };
    }

    if (ator instanceof NinjaDoTelhado && this.podeUsarEspecial(ator)) {
      const alvoRetaguarda = alvosValidos.find((inimigo) => inimigo.posicao === "retaguarda");
      if (alvoRetaguarda) {
        alvoEscolhido = alvoRetaguarda;
      }
      return { tipo: "ESPECIAL", atorId: ator.id, alvoId: alvoEscolhido.id };
    }

    if (ator instanceof MagoNegroDeCaldeirao && this.podeUsarEspecial(ator)) {
      const semDoente = alvosValidos.find(
        (inimigo) => !inimigo.efeitos.some((efeito) => efeito.id === "doente")
      );
      if (semDoente) {
        alvoEscolhido = semDoente;
      }
      return { tipo: "ESPECIAL", atorId: ator.id, alvoId: alvoEscolhido.id };
    }

    if (this.podeUsarEspecial(ator)) {
      return { tipo: "ESPECIAL", atorId: ator.id, alvoId: alvoEscolhido.id };
    }

    // 6. Se tem poucos pontos e está na Retaguarda sem escudo, afia garras ou sobe na árvore
    if (ator.pontosHabilidade <= 1 && ator.posicao === "retaguarda" && ator.alcance === "distancia") {
      const arvore = this.encontrarElementoDisponivel(terreno, ["arvore"]);
      if (arvore && !ator.efeitos.some((efeito) => efeito.id === "escudo_pelo")) {
        return { tipo: "EXPLORAR_CENARIO", atorId: ator.id, elementoId: arvore.id };
      }
      return { tipo: "AFIAR_GARRAS", atorId: ator.id };
    }

    return { tipo: "ATACAR", atorId: ator.id, alvoId: alvoEscolhido.id };
  }
}
