export { EstrategiaIA, type ContextoDecisaoIA } from "./EstrategiaIA";
export { IAAgressiva } from "./IAAgressiva";
export { IATatica } from "./IATatica";
export { IASuporte } from "./IASuporte";

import type { Gato } from "../entities/Gato";
import { GatoChefe } from "../entities/GatoChefe";
import { CavaleiroSombrioDoBeco } from "../entities/CavaleiroSombrioDoBeco";
import { FortalezaDeLata } from "../entities/FortalezaDeLata";
import { SacerdoteDoSache } from "../entities/SacerdoteDoSache";
import type { CodigoEstrategiaIA } from "../types/CombateTypes";
import type { EstrategiaIA } from "./EstrategiaIA";
import { IAAgressiva } from "./IAAgressiva";
import { IASuporte } from "./IASuporte";
import { IATatica } from "./IATatica";

export function criarEstrategiaIA(codigo: CodigoEstrategiaIA): EstrategiaIA {
  switch (codigo) {
    case "agressiva":
      return new IAAgressiva();
    case "tatica":
      return new IATatica();
    case "suporte":
      return new IASuporte();
  }
}

export function sugerirEstrategiaParaGato(gato: Gato): EstrategiaIA {
  if (gato instanceof SacerdoteDoSache || gato instanceof FortalezaDeLata) {
    return new IASuporte();
  }
  if (gato instanceof GatoChefe || gato instanceof CavaleiroSombrioDoBeco) {
    return new IAAgressiva();
  }
  return new IATatica();
}
