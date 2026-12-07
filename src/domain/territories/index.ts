export {
  ElementoCenario,
  CarneNoVaral,
  LixeiraDoBeco,
  ArvoreDaPraca,
  MulherQueAlimentaGatos,
} from "./ElementoCenario";
export {
  TerrenoCidade,
  type CodigoTerreno,
  type ContextoFimDeRodadaTerreno,
  type OpcoesTerreno,
  type PropsTerrenoCidade,
} from "./TerrenoCidade";
export { RuaDasCasas } from "./RuaDasCasas";
export { AreaGramada } from "./AreaGramada";
export { TerrenoBaldio } from "./TerrenoBaldio";
export { PequenoCorrego } from "./PequenoCorrego";
export { QuintalDoCachorro } from "./QuintalDoCachorro";

import { AreaGramada } from "./AreaGramada";
import { PequenoCorrego } from "./PequenoCorrego";
import { QuintalDoCachorro } from "./QuintalDoCachorro";
import { RuaDasCasas } from "./RuaDasCasas";
import type { CodigoTerreno, OpcoesTerreno, TerrenoCidade } from "./TerrenoCidade";
import { TerrenoBaldio } from "./TerrenoBaldio";

export function criarTerrenoPorCodigo(
  codigo: CodigoTerreno,
  opcoes?: OpcoesTerreno
): TerrenoCidade {
  switch (codigo) {
    case "rua_das_casas":
      return new RuaDasCasas(opcoes);
    case "area_gramada":
      return new AreaGramada(opcoes);
    case "terreno_baldio":
      return new TerrenoBaldio(opcoes);
    case "pequeno_corrego":
      return new PequenoCorrego(opcoes);
    case "quintal_do_cachorro":
      return new QuintalDoCachorro(opcoes);
  }
}

export const ORDEM_TERRENOS_CAMPANHA: readonly CodigoTerreno[] = [
  "rua_das_casas",
  "area_gramada",
  "terreno_baldio",
  "pequeno_corrego",
  "quintal_do_cachorro",
];
