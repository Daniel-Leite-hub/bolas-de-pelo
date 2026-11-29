import type { Esquadrao } from "../battle/Esquadrao";
import type { Gato } from "../entities/Gato";
import { SacerdoteDoSache } from "../entities/SacerdoteDoSache";
import type { ElementoCenario, TerrenoCidade } from "../territories";
import type {
  CodigoEstrategiaIA,
  ComandoTurno,
  PrevisaoAcaoIA,
} from "../types/CombateTypes";

export interface ContextoDecisaoIA {
  readonly ator: Gato;
  readonly aliados: Esquadrao;
  readonly inimigos: Esquadrao;
  readonly terreno: TerrenoCidade;
  readonly rodadaAtual: number;
}

/**
 * Superclasse abstrata do Padrão Strategy para Inteligência Artificial dos gatos.
 * Além de decidir a ação tática, expõe `preverProximaAcao(...)` para a **Lente Humana**,
 * revelando o plano exato do inimigo para que o jogador possa sabotá-lo!
 */
export abstract class EstrategiaIA {
  public abstract get codigo(): CodigoEstrategiaIA;
  public abstract get nome(): string;
  public abstract get descricao(): string;

  public abstract escolherAcao(contexto: ContextoDecisaoIA): ComandoTurno;

  public preverProximaAcao(contexto: ContextoDecisaoIA): PrevisaoAcaoIA {
    const comando = this.escolherAcao(contexto);
    const { ator, aliados, inimigos, terreno } = contexto;
    const todos = [...aliados.membros, ...inimigos.membros];
    const alvo = comando.alvoId !== undefined ? todos.find((g) => g.id === comando.alvoId) : undefined;
    const elemento = comando.elementoId ? terreno.obterElementoPorId(comando.elementoId) : undefined;

    const { resumoFelino, resumoHumano } = this.descreverComando(ator, comando, alvo, elemento);

    return {
      atorId: ator.id,
      atorNome: ator.nome,
      estrategiaNome: this.nome,
      comando,
      resumoFelino,
      resumoHumano,
    };
  }

  protected podeUsarEspecial(ator: Gato): boolean {
    return ator.pontosHabilidade >= ator.custoPontosEspecial;
  }

  protected escolherAlvoMaisFraco(alvosValidos: readonly Gato[]): Gato | undefined {
    if (alvosValidos.length === 0) {
      return undefined;
    }
    return [...alvosValidos].sort((a, b) => a.vida - b.vida || a.defesa - b.defesa)[0];
  }

  protected escolherAlvoPrioritario(alvosValidos: readonly Gato[]): Gato | undefined {
    if (alvosValidos.length === 0) {
      return undefined;
    }
    // Prioriza Sacerdote do Sachê ou quem já está pronto para soltar especial, depois menor HP
    return [...alvosValidos].sort((a, b) => {
      const pesoA =
        (a instanceof SacerdoteDoSache ? 30 : 0) +
        (a.pontosHabilidade >= a.custoPontosEspecial ? 15 : 0) +
        (a.posicao === "retaguarda" ? 10 : 0);
      const pesoB =
        (b instanceof SacerdoteDoSache ? 30 : 0) +
        (b.pontosHabilidade >= b.custoPontosEspecial ? 15 : 0) +
        (b.posicao === "retaguarda" ? 10 : 0);
      if (pesoB !== pesoA) {
        return pesoB - pesoA;
      }
      return a.vida - b.vida;
    })[0];
  }

  protected escolherAlvoComEscudo(alvosValidos: readonly Gato[]): Gato | undefined {
    return alvosValidos.find((alvo) =>
      alvo.efeitos.some((efeito) => efeito.id === "escudo_pelo")
    );
  }

  protected escolherAliadoFerido(aliados: Esquadrao, limitePercentual: number = 0.72): Gato | undefined {
    const candidatos = aliados
      .listarVivos()
      .filter(
        (membro) =>
          membro.vida / membro.vidaMaxima <= limitePercentual ||
          membro.efeitos.some((efeito) => efeito.tipo === "debuff")
      );
    if (candidatos.length === 0) {
      return undefined;
    }
    return [...candidatos].sort(
      (a, b) => a.vida / a.vidaMaxima - b.vida / b.vidaMaxima
    )[0];
  }

  protected encontrarElementoDisponivel(
    terreno: TerrenoCidade,
    idsPreferidos: readonly string[]
  ): ElementoCenario | undefined {
    const disponiveis = terreno.listarElementosDisponiveis();
    for (const idPreferido of idsPreferidos) {
      const encontrado = disponiveis.find(
        (elemento) => elemento.id === idPreferido || elemento.id.includes(idPreferido)
      );
      if (encontrado) {
        return encontrado;
      }
    }
    return undefined;
  }

  private descreverComando(
    ator: Gato,
    comando: ComandoTurno,
    alvo: Gato | undefined,
    elemento: ElementoCenario | undefined
  ): { resumoFelino: string; resumoHumano: string } {
    switch (comando.tipo) {
      case "ESPECIAL":
        return {
          resumoFelino: `Prepara ${ator.nomeHabilidadeEspecial}${alvo ? ` contra ${alvo.nome}` : ""}!`,
          resumoHumano: `${ator.nome} está mirando ${alvo ? alvo.nome : "o campo"} para usar ${ator.nomeHabilidadeEspecial} (${ator.custoPontosEspecial} pts).`,
        };
      case "ATACAR":
        return {
          resumoFelino: `Vai avançar em ataque direto${alvo ? ` contra ${alvo.nome}` : ""}.`,
          resumoHumano: `${ator.nome} parece pronto para dar uma patada em ${alvo ? alvo.nome : "quem estiver na frente"}.`,
        };
      case "AFIAR_GARRAS":
        return {
          resumoFelino: "Vai afiar as garras para recarregar energia e levantar defesa.",
          resumoHumano: `${ator.nome} está encostando no muro para afiar as unhas e se defender.`,
        };
      case "COCHILO_DA_TARDE":
        return {
          resumoFelino: "Vai arriscar um Cochilo da Tarde para encher os Pontos de Garra.",
          resumoHumano: `${ator.nome} está bocejando e procurando um cantinho para cochilar (guarda aberta!).`,
        };
      case "EXPLORAR_CENARIO":
        return {
          resumoFelino: `Vai disputar ${elemento?.nome ?? "o cenário"} para ganhar vantagem!`,
          resumoHumano: `${ator.nome} está de olho em ${elemento?.nome ?? "algo no quintal"} — dá para chegar lá antes!`,
        };
      case "REPOSICIONAR":
        return {
          resumoFelino: "Vai mudar de fileira na formação 2×2.",
          resumoHumano: `${ator.nome} está medindo um salto para trocar de lugar no muro.`,
        };
    }
  }
}
