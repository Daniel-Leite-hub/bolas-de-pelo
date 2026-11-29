import { criarEstrategiaIA } from "../ai";
import { Esquadrao } from "../battle/Esquadrao";
import type { Gato } from "../entities/Gato";
import { BatalhaInvalidaError } from "../exceptions";
import { criarTerrenoPorCodigo, type CodigoTerreno, type TerrenoCidade } from "../territories";
import type {
  CodigoEstrategiaIA,
  ControladorGato,
  GeradorAleatorio,
  PeriodoDia,
} from "../types/CombateTypes";
import { ModoBatalha } from "./ModoBatalha";

export type TipoControleDuelo = "vs_ia" | "local_2p" | "simulacao_ia";

export interface OpcoesModoDuelo {
  readonly desafiante: Gato;
  readonly oponente: Gato;
  readonly terreno?: TerrenoCidade;
  readonly codigoTerreno?: CodigoTerreno;
  readonly periodoInicial?: PeriodoDia;
  readonly tipoControle?: TipoControleDuelo;
  readonly estrategiaDesafianteIA?: CodigoEstrategiaIA;
  readonly estrategiaOponenteIA?: CodigoEstrategiaIA;
  readonly geradorAleatorio?: GeradorAleatorio;
}

/**
 * Modo 1 (Obrigatório no Edital): **Duelo de Muro (1v1)**.
 * Combate direto e rápido entre dois gatos no terreno escolhido (Dia/Noite + Cenário),
 * suportando **Jogador vs IA**, **2 Jogadores Local** ou **Simulação IA vs IA**.
 * "Hora da Ração" entra na Rodada 6 para garantir duelos ágeis de 3–5 turnos.
 */
export class ModoDuelo extends ModoBatalha {
  public static readonly RODADA_INICIO_TENSAO_DUELO = 6;

  private readonly _tipoControle: TipoControleDuelo;

  constructor(opcoes: OpcoesModoDuelo) {
    if (opcoes.desafiante.id === opcoes.oponente.id) {
      throw new BatalhaInvalidaError("Um gato não pode duelar contra si mesmo.");
    }

    const tipoControle = opcoes.tipoControle ?? "vs_ia";
    const terreno =
      opcoes.terreno ??
      criarTerrenoPorCodigo(opcoes.codigoTerreno ?? "rua_das_casas", {
        ...(opcoes.periodoInicial ? { periodoInicial: opcoes.periodoInicial } : {}),
        ...(opcoes.geradorAleatorio ? { geradorAleatorio: opcoes.geradorAleatorio } : {}),
      });

    const esquadraoA = new Esquadrao(opcoes.desafiante.nome, [opcoes.desafiante]);
    const esquadraoB = new Esquadrao(opcoes.oponente.nome, [opcoes.oponente]);

    const controladores = new Map<number, ControladorGato>();
    controladores.set(
      opcoes.desafiante.id,
      tipoControle === "simulacao_ia" ? "ia" : "jogador_1"
    );
    controladores.set(
      opcoes.oponente.id,
      tipoControle === "local_2p" ? "jogador_2" : "ia"
    );

    const estrategias = new Map();
    if (opcoes.estrategiaDesafianteIA) {
      estrategias.set(opcoes.desafiante.id, criarEstrategiaIA(opcoes.estrategiaDesafianteIA));
    }
    if (opcoes.estrategiaOponenteIA) {
      estrategias.set(opcoes.oponente.id, criarEstrategiaIA(opcoes.estrategiaOponenteIA));
    }

    super({
      esquadraoA,
      esquadraoB,
      terreno,
      controladoresPorGato: controladores,
      estrategiasPorGato: estrategias,
      rodadaInicioTensao: ModoDuelo.RODADA_INICIO_TENSAO_DUELO,
    });

    this._tipoControle = tipoControle;
  }

  public get tipoControle(): TipoControleDuelo {
    return this._tipoControle;
  }

  public get nomeModo(): string {
    return "Duelo de Muro (1v1)";
  }

  public get descricaoModo(): string {
    return "Confronto clássico 1 contra 1 em terreno da cidade com Ciclo Dia/Noite, Elementos de Cenário e opção vs IA, 2P Local ou Simulação IA vs IA.";
  }
}
