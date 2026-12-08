import {
  CavaleiroSombrioDoBeco,
  FortalezaDeLata,
  Gato,
  GuerreiroDaLuzDePoste,
  LISTA_RACAS_GATO,
  MagoNegroDeCaldeirao,
  NinjaDoTelhado,
  obterRacaPorCodigo,
  SacerdoteDoSache,
  type CodigoRacaGato,
} from "../domain/entities";
import { BatalhaInvalidaError } from "../domain/exceptions";
import type {
  AlcanceAtaque,
  CodigoJobGato,
  GeradorAleatorio,
  PosicaoFormacao,
} from "../domain/types/CombateTypes";

export type { CodigoJobGato };

export interface CombinacaoRacaClasseInfo {
  readonly codigoRaca: CodigoRacaGato;
  readonly nomeRaca: string;
  readonly codigoJob: CodigoJobGato;
  readonly nomeJob: string;
  readonly spriteBaseId: string;
  readonly spriteVarianteId: string;
}

export interface MetadadosJobGato {
  readonly codigo: CodigoJobGato;
  readonly nome: string;
  readonly parodiaJRPG: string;
  readonly papel: string;
  readonly linhaIdeal: PosicaoFormacao;
  readonly alcance: AlcanceAtaque;
  readonly nomeEspecial: string;
  readonly custoEspecial: number;
  readonly resumoMecanica: string;
  readonly spriteId: string;
}

export interface DadosCadastroGato {
  readonly id: number;
  readonly nome: string;
  readonly codigoRaca: CodigoRacaGato;
  readonly codigoJob: CodigoJobGato;
  readonly apelidoGangue?: string;
  readonly posicaoInicial?: PosicaoFormacao;
}

export interface DadosGatoPersistido extends DadosCadastroGato {
  readonly vitorias: number;
}

export const JOBS_GATO: Readonly<Record<CodigoJobGato, MetadadosJobGato>> = {
  guerreiro_luz_poste: {
    codigo: "guerreiro_luz_poste",
    nome: "Guerreiro da Luz de Poste",
    parodiaJRPG: "Hero / Warrior of Light",
    papel: "Quebra-Guarda Ofensivo",
    linhaIdeal: "infantaria",
    alcance: "corpo_a_corpo",
    nomeEspecial: "Corte da Espinha Sagrada",
    custoEspecial: 2,
    resumoMecanica:
      "Soma bônus heroico em todo ataque; o Especial quebra Pelo Blindado do alvo e ativa Arrepiado (+30% ataque).",
    spriteId: "guerreiro-poste",
  },
  mago_negro_caldeirao: {
    codigo: "mago_negro_caldeirao",
    nome: "Mago Negro de Caldeirão",
    parodiaJRPG: "Black Mage / Hexer",
    papel: "Debuffer & Dreno de Energia",
    linhaIdeal: "retaguarda",
    alcance: "distancia",
    nomeEspecial: "Sexta-Feira 13",
    custoEspecial: 2,
    resumoMecanica:
      "Único especialista jogável em Adoentado (ignora Defesa e cobertura) + Mau-Olhado drena Pontos de Garra.",
    spriteId: "mago-caldeirao",
  },
  ninja_telhado: {
    codigo: "ninja_telhado",
    nome: "Ninja do Telhado",
    parodiaJRPG: "Ninja / Thief",
    papel: "Assassino Furtivo & Inversor de Linha",
    linhaIdeal: "infantaria",
    alcance: "furtivo",
    nomeEspecial: "Emboscada do Telhado",
    custoEspecial: 2,
    resumoMecanica:
      "Atravessa cobertura com esquiva, crítico (+1 pt bônus de ritmo) e inverte Infantaria ↔ Retaguarda do alvo.",
    spriteId: "ninja-telhado",
  },
  cavaleiro_sombrio_beco: {
    codigo: "cavaleiro_sombrio_beco",
    nome: "Cavaleiro Sombrio do Beco",
    parodiaJRPG: "Dark Knight / Berserker",
    papel: "Berserker Sanguinário",
    linhaIdeal: "infantaria",
    alcance: "corpo_a_corpo",
    nomeEspecial: "Mordida Carmesim",
    custoEspecial: 3,
    resumoMecanica:
      "Único especialista jogável em Arranhado (Sangramento 10/turno), escala até +55% ataque ferido e drena vida.",
    spriteId: "cavaleiro-sombrio",
  },
  sacerdote_sache: {
    codigo: "sacerdote_sache",
    nome: "Sacerdote do Sachê",
    parodiaJRPG: "White Mage / Cleric",
    papel: "Curandeiro & Purificador",
    linhaIdeal: "retaguarda",
    alcance: "distancia",
    nomeEspecial: "Bênção do Sachê",
    custoEspecial: 2,
    resumoMecanica:
      "Único curandeiro/purificador de aliados (3 sachês, escala com Inteligência); no 1v1 lança Miar Sagrado.",
    spriteId: "sacerdote-sache",
  },
  fortaleza_lata: {
    codigo: "fortaleza_lata",
    nome: "Fortaleza de Lata",
    parodiaJRPG: "Heavy Knight / Armored Paladin",
    papel: "Tanque Blindado & Causador de Susto",
    linhaIdeal: "infantaria",
    alcance: "corpo_a_corpo",
    nomeEspecial: "Revirar a Lixeira",
    custoEspecial: 2,
    resumoMecanica:
      "Tampa de Lata absorve 50% de golpes, ignora sustos e arremessa Lata Sônica que assusta o rival (ou acha sardinha ferido).",
    spriteId: "fortaleza-lata",
  },
};

export const LISTA_JOBS_GATO: readonly MetadadosJobGato[] = Object.values(JOBS_GATO);

export function obterMetadadosJob(codigo: CodigoJobGato): MetadadosJobGato {
  return JOBS_GATO[codigo];
}

export function listarJobsPermitidosParaRaca(codigoRaca: CodigoRacaGato): MetadadosJobGato[] {
  const raca = obterRacaPorCodigo(codigoRaca);
  return raca.classesPermitidas.map((codigoJob) => JOBS_GATO[codigoJob]);
}

export function listarCombinacoesRacaClasseValidas(): CombinacaoRacaClasseInfo[] {
  const combinacoes: CombinacaoRacaClasseInfo[] = [];
  for (const raca of LISTA_RACAS_GATO) {
    for (const codigoJob of raca.classesPermitidas) {
      const meta = JOBS_GATO[codigoJob];
      combinacoes.push({
        codigoRaca: raca.codigo,
        nomeRaca: raca.nome,
        codigoJob,
        nomeJob: meta.nome,
        spriteBaseId: meta.spriteId,
        spriteVarianteId: `${raca.codigo.replace(/_/g, "-")}-${meta.spriteId}`,
      });
    }
  }
  return combinacoes;
}

export function criarGato(
  dados: DadosCadastroGato,
  geradorAleatorio?: GeradorAleatorio
): Gato {
  if (!Number.isInteger(dados.id) || dados.id <= 0) {
    throw new BatalhaInvalidaError("O ID do gato deve ser um número inteiro positivo.");
  }

  const nomeLimpo = dados.nome.trim();
  if (nomeLimpo.length === 0) {
    throw new BatalhaInvalidaError("O nome do gato não pode estar vazio.");
  }

  const raca = obterRacaPorCodigo(dados.codigoRaca);
  raca.validarClassePermitida(dados.codigoJob);
  const opcoesBase = {
    id: dados.id,
    nome: nomeLimpo,
    raca,
    ...(dados.apelidoGangue ? { apelidoGangue: dados.apelidoGangue } : {}),
    ...(dados.posicaoInicial ? { posicaoInicial: dados.posicaoInicial } : {}),
    ...(geradorAleatorio ? { geradorAleatorio } : {}),
  };

  switch (dados.codigoJob) {
    case "guerreiro_luz_poste":
      return new GuerreiroDaLuzDePoste(opcoesBase);
    case "mago_negro_caldeirao":
      return new MagoNegroDeCaldeirao(opcoesBase);
    case "ninja_telhado":
      return new NinjaDoTelhado(opcoesBase);
    case "cavaleiro_sombrio_beco":
      return new CavaleiroSombrioDoBeco(opcoesBase);
    case "sacerdote_sache":
      return new SacerdoteDoSache(opcoesBase);
    case "fortaleza_lata":
      return new FortalezaDeLata(opcoesBase);
  }
}

export function obterCodigoJobDoGato(gato: Gato): CodigoJobGato {
  if (gato instanceof GuerreiroDaLuzDePoste) {
    return "guerreiro_luz_poste";
  }
  if (gato instanceof MagoNegroDeCaldeirao) {
    return "mago_negro_caldeirao";
  }
  if (gato instanceof NinjaDoTelhado) {
    return "ninja_telhado";
  }
  if (gato instanceof CavaleiroSombrioDoBeco) {
    return "cavaleiro_sombrio_beco";
  }
  if (gato instanceof SacerdoteDoSache) {
    return "sacerdote_sache";
  }
  if (gato instanceof FortalezaDeLata) {
    return "fortaleza_lata";
  }
  throw new BatalhaInvalidaError(
    `A classe "${gato.classeNome}" não faz parte dos 6 Jobs jogáveis serializáveis.`
  );
}

export function serializarGato(gato: Gato): DadosGatoPersistido {
  return {
    id: gato.id,
    nome: gato.nome,
    codigoRaca: gato.raca.codigo,
    codigoJob: obterCodigoJobDoGato(gato),
    apelidoGangue: gato.apelidoGangue,
    posicaoInicial: gato.posicao,
    vitorias: gato.vitorias,
  };
}

/**
 * Elenco de demonstração pronto em 1 clique cobrindo todas as 6 Raças × 6 Jobs JRPG!
 */
export const ELENCO_DEMO_PADRAO: readonly DadosCadastroGato[] = [
  {
    id: 101,
    nome: "Arthur de Poste",
    codigoRaca: "vira_lata",
    codigoJob: "guerreiro_luz_poste",
    apelidoGangue: "Ordem da Luz de Poste",
    posicaoInicial: "infantaria",
  },
  {
    id: 102,
    nome: "Morgana Caldeirão",
    codigoRaca: "sphynx",
    codigoJob: "mago_negro_caldeirao",
    apelidoGangue: "Ordem da Luz de Poste",
    posicaoInicial: "retaguarda",
  },
  {
    id: 103,
    nome: "Kuro da Telha",
    codigoRaca: "siames",
    codigoJob: "ninja_telhado",
    apelidoGangue: "Clã dos Telhados",
    posicaoInicial: "infantaria",
  },
  {
    id: 104,
    nome: "Pantera Carmesim",
    codigoRaca: "bombaim",
    codigoJob: "cavaleiro_sombrio_beco",
    apelidoGangue: "Fúria do Beco",
    posicaoInicial: "infantaria",
  },
  {
    id: 105,
    nome: "Frei Mingau",
    codigoRaca: "persa",
    codigoJob: "sacerdote_sache",
    apelidoGangue: "Catedral da Vovó",
    posicaoInicial: "retaguarda",
  },
  {
    id: 106,
    nome: "Sir Latão",
    codigoRaca: "maine_coon",
    codigoJob: "fortaleza_lata",
    apelidoGangue: "Bastião da Calçada",
    posicaoInicial: "infantaria",
  },
];
