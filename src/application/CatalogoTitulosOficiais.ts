import {
  FabricaMinigames,
  LISTA_MINIGAMES,
  META_TITULO_MINIGAMES,
  type CodigoMinigame,
  type RecordeMinigame,
} from "../domain/minigames";
import {
  CATALOGO_DESAFIOS,
  type CodigoDesafioTatico,
  type RankDesafio,
} from "../domain/modes";
import {
  CODIGOS_MISSOES_SECUNDARIAS,
  FabricaMissoesSecundarias,
  META_TITULO_MISSOES,
  TITULOS_MISSOES_SECUNDARIAS,
  type CodigoMissaoSecundaria,
} from "../domain/quests";

export type CategoriaTituloOficial = "campanha" | "desafio" | "minigame" | "causo";

export interface DefinicaoTituloOficial {
  readonly titulo: string;
  readonly categoria: CategoriaTituloOficial;
  readonly supremo: boolean;
  readonly regra: string;
}

export interface StatusTituloOficial extends DefinicaoTituloOficial {
  readonly desbloqueado: boolean;
}

export const TITULO_CAMPANHA_CONCLUIDA = "Salvador do Quarteirão";
export const TITULO_DESAFIOS_CONCLUIDOS = "Estrategista do Beco";
export const META_TITULO_DESAFIOS = "Grão-Mestre dos Telhados";

/**
 * Catálogo fechado dos **16 Títulos Oficiais da `v1.0.0`** (`1:1` com `manifest.json["icones"]["titulosMapa"]`).
 */
export const CATALOGO_TITULOS_OFICIAIS: readonly DefinicaoTituloOficial[] = [
  {
    titulo: TITULO_CAMPANHA_CONCLUIDA,
    categoria: "campanha",
    supremo: false,
    regra: "Concluir a Campanha da Cidade (derrotar Don Bigode no Ato V).",
  },
  {
    titulo: TITULO_DESAFIOS_CONCLUIDOS,
    categoria: "desafio",
    supremo: false,
    regra: "Concluir todas as 5 Provas do Beco em qualquer Rank (B+).",
  },
  {
    titulo: META_TITULO_DESAFIOS,
    categoria: "desafio",
    supremo: true,
    regra: "Atingir Rank S em todas as 5 Provas do Beco.",
  },
  ...LISTA_MINIGAMES.map((def): DefinicaoTituloOficial => ({
    titulo: def.tituloRankS,
    categoria: "minigame",
    supremo: false,
    regra: `Atingir Rank S em ${def.nomeHumano}.`,
  })),
  {
    titulo: META_TITULO_MINIGAMES,
    categoria: "minigame",
    supremo: true,
    regra: "Atingir Rank S em todos os 6 Minigames do Bairro.",
  },
  ...CODIGOS_MISSOES_SECUNDARIAS.map((codigo): DefinicaoTituloOficial => ({
    titulo: TITULOS_MISSOES_SECUNDARIAS[codigo],
    categoria: "causo",
    supremo: false,
    regra: `Concluir o causo "${FabricaMissoesSecundarias.NOMES_CAUSOS[codigo]}" na Campanha.`,
  })),
  {
    titulo: META_TITULO_MISSOES,
    categoria: "causo",
    supremo: true,
    regra: "Concluir todos os 5 Causos do Quarteirão.",
  },
];

export interface EntradaDerivacaoTitulos {
  readonly campanhasConcluidas: number;
  readonly melhoresRanksDesafios: ReadonlyMap<CodigoDesafioTatico, RankDesafio>;
  readonly recordesMinigames: Partial<Record<CodigoMinigame, RecordeMinigame>>;
  readonly missoesConcluidas: readonly CodigoMissaoSecundaria[];
}

export function derivarTitulosDesbloqueados(entrada: EntradaDerivacaoTitulos): readonly string[] {
  const titulos: string[] = [];

  if (entrada.campanhasConcluidas >= 1) {
    titulos.push(TITULO_CAMPANHA_CONCLUIDA);
  }

  const ranksDesafios = CATALOGO_DESAFIOS.map((d) =>
    entrada.melhoresRanksDesafios.get(d.codigo)
  );
  const todosDesafiosConcluidos = ranksDesafios.every(
    (r) => r === "B" || r === "A" || r === "S"
  );
  const todosDesafiosRankS = ranksDesafios.every((r) => r === "S");

  if (todosDesafiosConcluidos) {
    titulos.push(TITULO_DESAFIOS_CONCLUIDOS);
  }
  if (todosDesafiosRankS) {
    titulos.push(META_TITULO_DESAFIOS);
  }

  titulos.push(...FabricaMinigames.obterTitulosDesbloqueados(entrada.recordesMinigames));
  titulos.push(...FabricaMissoesSecundarias.obterTitulosDesbloqueados(entrada.missoesConcluidas));

  return titulos;
}

export function montarCatalogoTitulos(
  entrada: EntradaDerivacaoTitulos
): readonly StatusTituloOficial[] {
  const desbloqueados = new Set(derivarTitulosDesbloqueados(entrada));
  return CATALOGO_TITULOS_OFICIAIS.map((def) => ({
    ...def,
    desbloqueado: desbloqueados.has(def.titulo),
  }));
}
