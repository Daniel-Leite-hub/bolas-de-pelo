import { CorridaLatasMinigame } from "./CorridaLatasMinigame";
import type { MinigameBairro } from "./MinigameBairro";
import type {
  BonusPreLuta,
  CodigoMinigame,
  DefinicaoMinigame,
  OpcoesMinigame,
  RankMinigame,
  RecordeMinigame,
} from "./MinigameTypes";
import { PescaCorregoMinigame } from "./PescaCorregoMinigame";
import { RebatidaBecoMinigame } from "./RebatidaBecoMinigame";
import { SerenataTelhadoMinigame } from "./SerenataTelhadoMinigame";
import { TreinoMalhadoMinigame } from "./TreinoMalhadoMinigame";
import { VigiliaSonecaMinigame } from "./VigiliaSonecaMinigame";

export const META_TITULO_MINIGAMES = "Lenda de Kamurobeco";

export const CATALOGO_MINIGAMES: Readonly<Record<CodigoMinigame, DefinicaoMinigame>> = {
  mini_corrida_latas: {
    id: "mini_corrida_latas",
    nomeFelino: "Grande Corrida das Relíquias Metálicas",
    nomeHumano: "Corrida das Latas na Calçada",
    terreno: "rua_das_casas",
    atoMinimoCampanha: 1,
    duracaoTotalMs: CorridaLatasMinigame.DURACAO_MS,
    limiarRankA: CorridaLatasMinigame.LIMIAR_RANK_A,
    limiarRankS: CorridaLatasMinigame.LIMIAR_RANK_S,
    tituloRankS: CorridaLatasMinigame.TITULO_RANK_S,
    bgmId: "bgm_mini_corrida",
    backgroundKey: "bg-corrida-latas",
    inspiracaoYakuza: "Can Quest (Like a Dragon)",
    generoMecanico: "Arcade 3 Faixas / Coleta & Desvio",
    resumoControlesTeclado: "↑ / ↓ (ou W / S) para trocar faixa + Espaço para Arrancada",
    resumoControlesMouse: "Clicar/tocar na faixa desejada + botão ARRANCADA",
  },
  mini_treino_malhado: {
    id: "mini_treino_malhado",
    nomeFelino: "Templo do Ferro do Mestre Malhado",
    nomeHumano: "Academia do Gato Malhado",
    terreno: "rua_das_casas",
    atoMinimoCampanha: 1,
    duracaoTotalMs: TreinoMalhadoMinigame.DURACAO_MS,
    limiarRankA: TreinoMalhadoMinigame.LIMIAR_RANK_A,
    limiarRankS: TreinoMalhadoMinigame.LIMIAR_RANK_S,
    tituloRankS: TreinoMalhadoMinigame.TITULO_RANK_S,
    bgmId: "bgm_mini_academia",
    backgroundKey: "bg-treino-malhado",
    inspiracaoYakuza: "RIZAP Gym (Yakuza 6)",
    generoMecanico: "Cadência de Repetições + Explosão Final",
    resumoControlesTeclado: "Espaço / Enter na cadência verde e toques rápidos no clímax",
    resumoControlesMouse: "Botão único FORÇA! no ritmo e toques rápidos no final",
  },
  mini_vigilia_soneca: {
    id: "mini_vigilia_soneca",
    nomeFelino: "Vigília Contra os Demônios do Torpor",
    nomeHumano: "Resistindo à Soneca no Sol",
    terreno: "area_gramada",
    atoMinimoCampanha: 2,
    duracaoTotalMs: VigiliaSonecaMinigame.DURACAO_MS,
    limiarRankA: VigiliaSonecaMinigame.LIMIAR_RANK_A,
    limiarRankS: VigiliaSonecaMinigame.LIMIAR_RANK_S,
    tituloRankS: VigiliaSonecaMinigame.TITULO_RANK_S,
    bgmId: "bgm_mini_soneca",
    backgroundKey: "bg-vigilia-soneca",
    inspiracaoYakuza: "Cinema / Luta Contra o Sono (Like a Dragon)",
    generoMecanico: "Reflexo / QTE contra ondas do sono",
    resumoControlesTeclado: "A / S / D (ou ← / ↓ / →) para espantar os novelos",
    resumoControlesMouse: "Clicar/tocar direto no novelo ou nos 3 botões fixos",
  },
  mini_rebatida_beco: {
    id: "mini_rebatida_beco",
    nomeFelino: "Torneio de Esgrima das Patas Relâmpago",
    nomeHumano: "Rebatida de Bolinha no Quintal",
    terreno: "area_gramada",
    atoMinimoCampanha: 2,
    duracaoTotalMs: RebatidaBecoMinigame.DURACAO_MS,
    limiarRankA: RebatidaBecoMinigame.LIMIAR_RANK_A,
    limiarRankS: RebatidaBecoMinigame.LIMIAR_RANK_S,
    tituloRankS: RebatidaBecoMinigame.TITULO_RANK_S,
    bgmId: "bgm_mini_rebatida",
    backgroundKey: "bg-rebatida-beco",
    inspiracaoYakuza: "Batting Center (Yakuza)",
    generoMecanico: "Timing + Leitura de Trajetória (8 arremessos)",
    resumoControlesTeclado: "↑ / ↓ (ou 1 / 2 / 3) para mirar + Espaço para rebater",
    resumoControlesMouse: "Clicar/tocar direto na zona na hora exata",
  },
  mini_serenata_telhado: {
    id: "mini_serenata_telhado",
    nomeFelino: "Ópera Trágica da Lua Cheia",
    nomeHumano: "Serenata no Muro às 2h da Manhã",
    terreno: "terreno_baldio",
    atoMinimoCampanha: 3,
    duracaoTotalMs: SerenataTelhadoMinigame.DURACAO_MS,
    limiarRankA: SerenataTelhadoMinigame.LIMIAR_RANK_A,
    limiarRankS: SerenataTelhadoMinigame.LIMIAR_RANK_S,
    tituloRankS: SerenataTelhadoMinigame.TITULO_RANK_S,
    bgmId: "bgm_serenata_telhado",
    backgroundKey: "bg-serenata-telhado",
    inspiracaoYakuza: "Karaoke — Baka Mitai (Yakuza)",
    generoMecanico: "Ritmo em Trilho + Modo Paixão Felina",
    resumoControlesTeclado: "A / S / D (ou ← / ↓ / →) no ritmo das 3 notas",
    resumoControlesMouse: "Tocar nos 3 botões musicais sincronizados à linha",
  },
  mini_pesca_corrego: {
    id: "mini_pesca_corrego",
    nomeFelino: "Duelo Contra o Leviatã Abissal",
    nomeHumano: "Pesca no Córrego de 20 cm",
    terreno: "pequeno_corrego",
    atoMinimoCampanha: 4,
    duracaoTotalMs: PescaCorregoMinigame.DURACAO_MS,
    limiarRankA: PescaCorregoMinigame.LIMIAR_RANK_A,
    limiarRankS: PescaCorregoMinigame.LIMIAR_RANK_S,
    tituloRankS: PescaCorregoMinigame.TITULO_RANK_S,
    bgmId: "bgm_mini_pesca",
    backgroundKey: "bg-pesca-corrego",
    inspiracaoYakuza: "Pesca Dramática (Yakuza)",
    generoMecanico: "Reflexo com Finta + Micro Cabo-de-Guerra",
    resumoControlesTeclado: "Espaço para fisgar no (!) e segurar/soltar no cabo-de-guerra",
    resumoControlesMouse: "Toque na água no (!) e segurar/soltar no cabo-de-guerra",
  },
};

export const LISTA_MINIGAMES: readonly DefinicaoMinigame[] = Object.values(CATALOGO_MINIGAMES);

export const CODIGOS_MINIGAMES: readonly CodigoMinigame[] = LISTA_MINIGAMES.map((m) => m.id);

export const ORDEM_RANKS_MINIGAME: Readonly<Record<RankMinigame, number>> = {
  B: 1,
  A: 2,
  S: 3,
};

/**
 * Fábrica polimórfica oficial dos 6 Minigames do Bairro (`src/domain/minigames/`).
 */
export class FabricaMinigames {
  public static criar(id: CodigoMinigame, opcoes: OpcoesMinigame = {}): MinigameBairro {
    switch (id) {
      case "mini_corrida_latas":
        return new CorridaLatasMinigame(opcoes);
      case "mini_treino_malhado":
        return new TreinoMalhadoMinigame(opcoes);
      case "mini_vigilia_soneca":
        return new VigiliaSonecaMinigame(opcoes);
      case "mini_rebatida_beco":
        return new RebatidaBecoMinigame(opcoes);
      case "mini_serenata_telhado":
        return new SerenataTelhadoMinigame(opcoes);
      case "mini_pesca_corrego":
        return new PescaCorregoMinigame(opcoes);
    }
  }

  public static obterDefinicao(id: CodigoMinigame): DefinicaoMinigame {
    return CATALOGO_MINIGAMES[id];
  }

  public static listarDefinicoes(): readonly DefinicaoMinigame[] {
    return LISTA_MINIGAMES;
  }

  public static compararRank(a: RankMinigame, b: RankMinigame): number {
    return ORDEM_RANKS_MINIGAME[a] - ORDEM_RANKS_MINIGAME[b];
  }

  public static rankAtendeMinimo(obtido: RankMinigame, minimo: RankMinigame): boolean {
    return ORDEM_RANKS_MINIGAME[obtido] >= ORDEM_RANKS_MINIGAME[minimo];
  }

  /**
   * Calcula o Bônus de Pré-Luta exato para qualquer `(minigameId, rank)` (Módulo `03` §2.3),
   * sem necessidade de executar uma rodada completa.
   */
  public static obterBonusPreLuta(id: CodigoMinigame, rank: RankMinigame): BonusPreLuta {
    return { ...BONUS_PRE_LUTA_CANONICOS[id][rank] };
  }

  /**
   * Deriva os títulos de Minigames desbloqueados a partir dos recordes salvos,
   * incluindo o meta-título supremo **"Lenda de Kamurobeco"** ao atingir `6× Rank S`.
   */
  public static obterTitulosDesbloqueados(
    recordes: Partial<Record<CodigoMinigame, RecordeMinigame>>
  ): readonly string[] {
    const titulos: string[] = [];
    let totalRankS = 0;

    for (const def of LISTA_MINIGAMES) {
      const rec = recordes[def.id];
      if (rec && rec.melhorRank === "S") {
        titulos.push(def.tituloRankS);
        totalRankS += 1;
      }
    }

    if (totalRankS === LISTA_MINIGAMES.length) {
      titulos.push(META_TITULO_MINIGAMES);
    }

    return titulos;
  }
}

const BONUS_PRE_LUTA_CANONICOS: Readonly<
  Record<CodigoMinigame, Readonly<Record<RankMinigame, BonusPreLuta>>>
> = {
  mini_corrida_latas: {
    B: {
      origemId: "mini_corrida_latas",
      rankOrigem: "B",
      nome: "Pata Ligeira (Rank B)",
      descricaoFelina: "+1 Ponto de Garra inicial no Líder!",
      descricaoHumana: "O líder já entra na briga com +1 Ponto de Garra.",
      pontosGarraExtras: { escopo: "lider", quantidade: 1 },
    },
    A: {
      origemId: "mini_corrida_latas",
      rankOrigem: "A",
      nome: "Pata Ligeira (Rank A)",
      descricaoFelina: "+1 Ponto de Garra inicial na Infantaria!",
      descricaoHumana: "A linha de frente começa animada com +1 Ponto de Garra.",
      pontosGarraExtras: { escopo: "infantaria", quantidade: 1 },
    },
    S: {
      origemId: "mini_corrida_latas",
      rankOrigem: "S",
      nome: "Pata Ligeira (Rank S)",
      descricaoFelina: "+1 Ponto de Garra no Esquadrão inteiro + Pelo Blindado (1 turno) no Líder!",
      descricaoHumana: "Todo o grupo começa aquecido (+1 Garra) e o líder ganha proteção extra!",
      pontosGarraExtras: { escopo: "esquadrao", quantidade: 1 },
      escudoPeloTurnos: { escopo: "lider", turnosEfetivos: 1 },
    },
  },
  mini_treino_malhado: {
    B: {
      origemId: "mini_treino_malhado",
      rankOrigem: "B",
      nome: "Shape em Dia (Rank B)",
      descricaoFelina: "Líder começa Arrepiado (Fúria) por 1 turno efetivo!",
      descricaoHumana: "O líder já entra na luta aquecido pelo treino!",
      furiaTurnos: { escopo: "lider", turnosEfetivos: 1 },
    },
    A: {
      origemId: "mini_treino_malhado",
      rankOrigem: "A",
      nome: "Shape em Dia (Rank A)",
      descricaoFelina: "Infantaria começa Arrepiada (Fúria) por 1 turno efetivo!",
      descricaoHumana: "A linha de frente entra super empolgada na luta!",
      furiaTurnos: { escopo: "infantaria", turnosEfetivos: 1 },
    },
    S: {
      origemId: "mini_treino_malhado",
      rankOrigem: "S",
      nome: "Shape em Dia (Rank S)",
      descricaoFelina: "Esquadrão inteiro começa Arrepiado (Fúria) por 2 turnos efetivos!",
      descricaoHumana: "Todo o grupo entra com o pelo arrepiado e energia extra por 2 turnos!",
      furiaTurnos: { escopo: "esquadrao", turnosEfetivos: 2 },
    },
  },
  mini_vigilia_soneca: {
    B: {
      origemId: "mini_vigilia_soneca",
      rankOrigem: "B",
      nome: "Olho Vivo (Rank B)",
      descricaoFelina: "Restaura +25% do HP do esquadrão antes da próxima batalha!",
      descricaoHumana: "Recupera 25% da energia do grupo antes da luta.",
      curaPercentualEsquadrao: 0.25,
    },
    A: {
      origemId: "mini_vigilia_soneca",
      rankOrigem: "A",
      nome: "Olho Vivo (Rank A)",
      descricaoFelina: "Restaura +50% do HP do esquadrão antes da próxima batalha!",
      descricaoHumana: "Recupera 50% da energia do grupo antes da luta.",
      curaPercentualEsquadrao: 0.5,
    },
    S: {
      origemId: "mini_vigilia_soneca",
      rankOrigem: "S",
      nome: "Olho Vivo (Rank S)",
      descricaoFelina: "Restaura 100% do HP do esquadrão antes da próxima batalha!",
      descricaoHumana: "Grupo inteirinho descansado com 100% de energia!",
      curaPercentualEsquadrao: 1.0,
    },
  },
  mini_rebatida_beco: {
    B: {
      origemId: "mini_rebatida_beco",
      rankOrigem: "B",
      nome: "Mira de Home Run (Rank B)",
      descricaoFelina: "+1 Ponto de Garra inicial no Líder!",
      descricaoHumana: "O líder começa com +1 Ponto de Garra.",
      pontosGarraExtras: { escopo: "lider", quantidade: 1 },
    },
    A: {
      origemId: "mini_rebatida_beco",
      rankOrigem: "A",
      nome: "Mira de Home Run (Rank A)",
      descricaoFelina: "+1 Ponto de Garra inicial em 2 aliados!",
      descricaoHumana: "Dois gatos do grupo começam com +1 Ponto de Garra.",
      pontosGarraExtras: { escopo: "dois_aliados", quantidade: 1 },
    },
    S: {
      origemId: "mini_rebatida_beco",
      rankOrigem: "S",
      nome: "Mira de Home Run (Rank S)",
      descricaoFelina: "+1 Ponto de Garra inicial em todos os 4 aliados!",
      descricaoHumana: "Todos os 4 gatos começam com reflexo afiado (+1 Garra)!",
      pontosGarraExtras: { escopo: "esquadrao", quantidade: 1 },
    },
  },
  mini_serenata_telhado: {
    B: {
      origemId: "mini_serenata_telhado",
      rankOrigem: "B",
      nome: "Moral da Ópera (Rank B)",
      descricaoFelina: "Líder começa com Pelo Blindado por 1 turno efetivo!",
      descricaoHumana: "O líder começa com Pelo Blindado por 1 turno.",
      escudoPeloTurnos: { escopo: "lider", turnosEfetivos: 1 },
    },
    A: {
      origemId: "mini_serenata_telhado",
      rankOrigem: "A",
      nome: "Moral da Ópera (Rank A)",
      descricaoFelina: "Esquadrão inteiro começa com Pelo Blindado por 1 turno efetivo!",
      descricaoHumana: "Todo o grupo começa protegido por 1 turno!",
      escudoPeloTurnos: { escopo: "esquadrao", turnosEfetivos: 1 },
    },
    S: {
      origemId: "mini_serenata_telhado",
      rankOrigem: "S",
      nome: "Moral da Ópera (Rank S)",
      descricaoFelina: "Esquadrão inteiro começa com Pelo Blindado por 2 turnos efetivos!",
      descricaoHumana: "O grupo todo entra protegido e embalado pela serenata (2 turnos)!",
      escudoPeloTurnos: { escopo: "esquadrao", turnosEfetivos: 2 },
    },
  },
  mini_pesca_corrego: {
    B: {
      origemId: "mini_pesca_corrego",
      rankOrigem: "B",
      nome: "Sardinha Fresca (Rank B)",
      descricaoFelina: "Restaura +40% do HP do esquadrão antes da batalha!",
      descricaoHumana: "Petisco de lambari recupera +40% HP do grupo.",
      curaPercentualEsquadrao: 0.4,
    },
    A: {
      origemId: "mini_pesca_corrego",
      rankOrigem: "A",
      nome: "Sardinha Fresca (Rank A)",
      descricaoFelina: "Restaura +75% do HP do esquadrão antes da batalha!",
      descricaoHumana: "Lanche caprichado de sardinha (+75% HP do grupo).",
      curaPercentualEsquadrao: 0.75,
    },
    S: {
      origemId: "mini_pesca_corrego",
      rankOrigem: "S",
      nome: "Sardinha Fresca (Rank S)",
      descricaoFelina: "Restaura 100% do HP do esquadrão + +1 Ponto de Garra no Líder!",
      descricaoHumana: "Banquete de peixe fresco: 100% HP no grupo e +1 Garra no líder!",
      curaPercentualEsquadrao: 1.0,
      pontosGarraExtras: { escopo: "lider", quantidade: 1 },
    },
  },
};
