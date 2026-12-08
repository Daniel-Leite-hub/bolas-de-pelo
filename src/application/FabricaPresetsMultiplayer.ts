import {
  FortalezaDeLata,
  Gato,
  GatoChefe,
  MagoNegroDeCaldeirao,
  RACAS_GATO,
  SacerdoteDoSache,
} from "../domain/entities";
import type { GeradorAleatorio } from "../domain/types/CombateTypes";
import { criarGato } from "./FabricaGatos";

export type PresetTimeBMultiplayer = "gangue_beco" | "corte_don_bigode";

export interface PresetTimeBMontado {
  readonly nome: string;
  readonly membros: Gato[];
}

/**
 * Presets oficiais de Time B para Multiplayer (`4v4`, 100% nas 13 combinações blindadas),
 * permitindo jogar Co-op ou Simulação 4v4 mesmo apenas com os 6 gatos do `ELENCO_DEMO_PADRAO`.
 */
export function criarPresetTimeBMultiplayer(
  preset: PresetTimeBMultiplayer,
  rng: GeradorAleatorio
): PresetTimeBMontado {
  if (preset === "gangue_beco") {
    return {
      nome: "Gangue do Beco",
      membros: [
        criarGato(
          {
            id: 9701,
            nome: "Bolinha da Esquina",
            codigoRaca: "vira_lata",
            codigoJob: "guerreiro_luz_poste",
            apelidoGangue: "Gangue do Beco",
            posicaoInicial: "infantaria",
            npcId: "npc_bolinha",
          },
          rng
        ),
        criarGato(
          {
            id: 9702,
            nome: "Sombra de Veludo",
            codigoRaca: "bombaim",
            codigoJob: "cavaleiro_sombrio_beco",
            apelidoGangue: "Gangue do Beco",
            posicaoInicial: "infantaria",
            npcId: "npc_sombra_veludo",
          },
          rng
        ),
        criarGato(
          {
            id: 9703,
            nome: "Fumaça Agourenta",
            codigoRaca: "siames",
            codigoJob: "mago_negro_caldeirao",
            apelidoGangue: "Gangue do Beco",
            posicaoInicial: "retaguarda",
          },
          rng
        ),
        criarGato(
          {
            id: 9704,
            nome: "Irmã Mingau",
            codigoRaca: "persa",
            codigoJob: "sacerdote_sache",
            apelidoGangue: "Gangue do Beco",
            posicaoInicial: "retaguarda",
          },
          rng
        ),
      ],
    };
  }

  return {
    nome: "Corte de Don Bigode",
    membros: [
      new GatoChefe({
        id: 9800,
        nome: "Don Bigode",
        posicaoInicial: "infantaria",
        geradorAleatorio: rng,
      }),
      new FortalezaDeLata({
        id: 9801,
        nome: "Guarda Real Latão",
        raca: RACAS_GATO.vira_lata,
        apelidoGangue: "Corte de Don Bigode",
        posicaoInicial: "infantaria",
        geradorAleatorio: rng,
      }),
      new SacerdoteDoSache({
        id: 9802,
        nome: "Mordomo do Rei",
        raca: RACAS_GATO.persa,
        apelidoGangue: "Corte de Don Bigode",
        posicaoInicial: "retaguarda",
        geradorAleatorio: rng,
      }),
      new MagoNegroDeCaldeirao({
        id: 9803,
        nome: "Arcano da Garoa",
        raca: RACAS_GATO.sphynx,
        apelidoGangue: "Corte de Don Bigode",
        posicaoInicial: "retaguarda",
        geradorAleatorio: rng,
      }),
    ],
  };
}
