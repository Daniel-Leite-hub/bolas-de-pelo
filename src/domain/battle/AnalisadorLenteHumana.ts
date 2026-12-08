import type { EstrategiaIA } from "../ai";
import type { Gato } from "../entities/Gato";
import type {
  ContextoFimDeRodadaTerreno,
  TerrenoCidade,
} from "../territories/TerrenoCidade";
import type {
  AmeacaPublicaPvP,
  ControladorGato,
  PainelLenteHumana,
  PrevisaoAcaoIA,
  StatusElementoCenario,
} from "../types/CombateTypes";
import type { Esquadrao } from "./Esquadrao";

export interface ContextoPainelLenteHumana {
  readonly esquadraoObservador: Esquadrao;
  readonly esquadraoOponente: Esquadrao;
  readonly terreno: TerrenoCidade;
  readonly rodadaAtual: number;
  readonly nivelHoraDaRacao: number;
  readonly contextoTerreno: ContextoFimDeRodadaTerreno | undefined;
  readonly obterControlador: (gatoId: number) => ControladorGato;
  readonly obterEstrategia: (gato: Gato) => EstrategiaIA;
}

/**
 * Subcontrolador especializado em compilar o `PainelLenteHumana`:
 * - Estado e cargas restantes de cada `ElementoCenario`;
 * - Previsão tática exata da IA no PvE (incluindo Telegraphing especial);
 * - Alerta de Ameaças Públicas no PvP.
 */
export class AnalisadorLenteHumana {
  public compilarPainel(ctx: ContextoPainelLenteHumana): PainelLenteHumana {
    const elementosCenario: StatusElementoCenario[] = ctx.terreno.elementos.map((el) => ({
      id: el.id,
      nome: el.nome,
      disponivelAgora: el.estaDisponivel(ctx.terreno.periodoAtual),
      usosRestantes: el.usosRestantes,
      descricao: el.descricao,
    }));

    const previsoesIA: PrevisaoAcaoIA[] = [];
    const ameacasPublicasPvP: AmeacaPublicaPvP[] = [];

    for (const inimigo of ctx.esquadraoOponente.listarVivos()) {
      const controlador = ctx.obterControlador(inimigo.id);
      if (controlador === "ia") {
        const estrategia = ctx.obterEstrategia(inimigo);
        const previsaoBase = estrategia.preverProximaAcao({
          ator: inimigo,
          aliados: ctx.esquadraoOponente,
          inimigos: ctx.esquadraoObservador,
          terreno: ctx.terreno,
          rodadaAtual: ctx.rodadaAtual,
        });
        const alertaEspecial = inimigo.obterAlertaEspecialTelegraph();
        previsoesIA.push(
          alertaEspecial ? { ...previsaoBase, alertaEspecial } : previsaoBase
        );
      } else {
        const pronto = inimigo.especialPronto;
        const alertaVip = inimigo.obterAlertaEspecialTelegraph();
        ameacasPublicasPvP.push({
          gatoId: inimigo.id,
          gatoNome: inimigo.nome,
          nomeEspecial: inimigo.nomeHabilidadeEspecial,
          pontosAtuais: inimigo.pontosHabilidade,
          custoEspecial: inimigo.custoPontosEspecial,
          prontoParaUsar: pronto,
          alerta:
            alertaVip ??
            (pronto
              ? `ALERTA: ${inimigo.nome} já tem ${inimigo.pontosHabilidade}/${inimigo.custoPontosEspecial} pts e pode usar ${inimigo.nomeHabilidadeEspecial}!`
              : `${inimigo.nome} precisa de mais ${inimigo.custoPontosEspecial - inimigo.pontosHabilidade} pt(s) para ${inimigo.nomeHabilidadeEspecial}.`),
        });
      }
    }

    return {
      rodadaAtual: ctx.rodadaAtual,
      periodoAtual: ctx.terreno.periodoAtual,
      nivelHoraDaRacao: ctx.nivelHoraDaRacao,
      previsaoTerreno: ctx.terreno.obterPrevisaoHumana(ctx.rodadaAtual, ctx.contextoTerreno),
      elementosCenario,
      previsoesIA,
      ameacasPublicasPvP,
    };
  }
}
