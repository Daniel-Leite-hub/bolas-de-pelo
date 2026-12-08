import { Esquadrao } from "../battle/Esquadrao";
import {
  CavaleiroSombrioDoBeco,
  FortalezaDeLata,
  GatoChefe,
  GuerreiroDaLuzDePoste,
  MagoNegroDeCaldeirao,
  NinjaDoTelhado,
  RACAS_GATO,
  SacerdoteDoSache,
} from "../entities";
import {
  CENAS_ATOS_CAMPANHA,
  EPILOGO_ONCINHA_CAMPANHA,
  type CenaNarrativa,
} from "../narrative";
import type { CodigoMissaoSecundaria } from "../quests";
import type { CodigoTerreno } from "../territories";
import type { GeradorAleatorio, PeriodoDia } from "../types/CombateTypes";
import { ModoBatalha, type OpcoesModoBatalha } from "./ModoBatalha";

export type NumeroAtoCampanha = 1 | 2 | 3 | 4 | 5;

export interface DefinicaoAtoCampanha {
  readonly numero: NumeroAtoCampanha;
  readonly titulo: string;
  readonly subtituloClice: string;
  readonly codigoTerreno: CodigoTerreno;
  readonly periodoInicial: PeriodoDia;
  readonly permiteRecrutamentoAposVitoria: boolean;
  readonly cenaAbertura: CenaNarrativa;
  readonly cenaVitoria: CenaNarrativa;
  readonly criarInimigos: (rng: GeradorAleatorio) => Esquadrao;
}

/**
 * Aviso amigável pré-Ato V no portão do Quintal do Cachorro (`04` §3.3).
 */
export const CENA_AVISO_PRE_CHEFE: CenaNarrativa = {
  titulo: "Portão do Trono de Cérbero",
  subtitulo: "Preparação Pré-Chefe — Ato V",
  falas: [
    {
      falante: "Narrador",
      papel: "Crônica do Quarteirão",
      textoFelino:
        "Além desta cerca aguarda o Rei Demônio Don Bigode (2 Fases!) sob os latidos de Chrono! Deseja avançar agora ou explorar os últimos causos e minigames do bairro?",
      textoHumano:
        "Último desafio antes do jantar! Você ainda pode conversar com Chrono na cerca, pescar no córrego ou trocar o time na janela da Dona Mimi antes de entrar.",
      opcoesResposta: [
        { id: "pre_chefe_avancar", rotulo: "Encarar Don Bigode!", efeito: "avancar" },
        { id: "pre_chefe_preparar", rotulo: "Explorar mais um pouco", efeito: "recusar_missao" },
      ],
    },
  ],
};

/**
 * Epílogo canônico pós-Módulos `04`, `06` e `11`: revelação de **Oncinha** + macarrão com sardinha.
 * Mantém o símbolo `EPILOGO_DONO_CAMPANHA` por retrocompatibilidade com o baseline.
 */
export const EPILOGO_DONO_CAMPANHA: CenaNarrativa = EPILOGO_ONCINHA_CAMPANHA;

/**
 * Os 5 Atos oficiais da Campanha (escalados para o quarteto completo montado no Prólogo DQ3,
 * 100% dentro das 13 combinações Raça × Classe blindadas).
 */
export const ATOS_CAMPANHA: readonly DefinicaoAtoCampanha[] = [
  {
    numero: 1,
    titulo: "Ato I: O Chamado do Poste Sagrado",
    subtituloClice: "O Início da Jornada — A Vila Natal Sob Ataque",
    codigoTerreno: "rua_das_casas",
    periodoInicial: "dia",
    permiteRecrutamentoAposVitoria: false,
    cenaAbertura: CENAS_ATOS_CAMPANHA[1].abertura,
    cenaVitoria: CENAS_ATOS_CAMPANHA[1].vitoria,
    criarInimigos: (rng) =>
      new Esquadrao("Patrulha da Calçada", [
        new GuerreiroDaLuzDePoste({
          id: 9101,
          nome: "Bolinha da Esquina",
          raca: RACAS_GATO.vira_lata,
          posicaoInicial: "infantaria",
          npcId: "npc_bolinha",
          geradorAleatorio: rng,
        }),
        new GuerreiroDaLuzDePoste({
          id: 9102,
          nome: "Faísca do Muro",
          raca: RACAS_GATO.bombaim,
          posicaoInicial: "infantaria",
          geradorAleatorio: rng,
        }),
        new MagoNegroDeCaldeirao({
          id: 9103,
          nome: "Fumaça Agourenta",
          raca: RACAS_GATO.siames,
          posicaoInicial: "retaguarda",
          geradorAleatorio: rng,
        }),
      ]),
  },
  {
    numero: 2,
    titulo: "Ato II: A Floresta da Sombra Eterna",
    subtituloClice: "O Guardião Orgulhoso e a Relíquia nos Céus",
    codigoTerreno: "area_gramada",
    periodoInicial: "dia",
    permiteRecrutamentoAposVitoria: false,
    cenaAbertura: CENAS_ATOS_CAMPANHA[2].abertura,
    cenaVitoria: CENAS_ATOS_CAMPANHA[2].vitoria,
    criarInimigos: (rng) =>
      new Esquadrao("Guarda do Varal", [
        new FortalezaDeLata({
          id: 9201,
          nome: "Capitão Lata-Velha",
          raca: RACAS_GATO.maine_coon,
          posicaoInicial: "infantaria",
          npcId: "npc_capitao_lata",
          geradorAleatorio: rng,
        }),
        new NinjaDoTelhado({
          id: 9202,
          nome: "Sussurro da Copa",
          raca: RACAS_GATO.siames,
          posicaoInicial: "infantaria",
          geradorAleatorio: rng,
        }),
        new SacerdoteDoSache({
          id: 9203,
          nome: "Irmã Mingau",
          raca: RACAS_GATO.persa,
          posicaoInicial: "retaguarda",
          geradorAleatorio: rng,
        }),
        new NinjaDoTelhado({
          id: 9204,
          nome: "Cabo Pregador",
          raca: RACAS_GATO.vira_lata,
          posicaoInicial: "retaguarda",
          geradorAleatorio: rng,
        }),
      ]),
  },
  {
    numero: 3,
    titulo: "Ato III: As Ruínas do Rival Sombrio",
    subtituloClice: "O Confronto Melodramático Sob a Lua",
    codigoTerreno: "terreno_baldio",
    periodoInicial: "noite",
    permiteRecrutamentoAposVitoria: false,
    cenaAbertura: CENAS_ATOS_CAMPANHA[3].abertura,
    cenaVitoria: CENAS_ATOS_CAMPANHA[3].vitoria,
    criarInimigos: (rng) =>
      new Esquadrao("Legião do Mato Alto", [
        new CavaleiroSombrioDoBeco({
          id: 9301,
          nome: "Sombra de Veludo",
          raca: RACAS_GATO.bombaim,
          posicaoInicial: "infantaria",
          npcId: "npc_sombra_veludo",
          geradorAleatorio: rng,
        }),
        new NinjaDoTelhado({
          id: 9302,
          nome: "Garras da Meia-Noite",
          raca: RACAS_GATO.siames,
          posicaoInicial: "infantaria",
          geradorAleatorio: rng,
        }),
        new MagoNegroDeCaldeirao({
          id: 9303,
          nome: "Bruxo da Poeira",
          raca: RACAS_GATO.sphynx,
          posicaoInicial: "retaguarda",
          geradorAleatorio: rng,
        }),
        new MagoNegroDeCaldeirao({
          id: 9304,
          nome: "Oráculo de Telha",
          raca: RACAS_GATO.persa,
          posicaoInicial: "retaguarda",
          geradorAleatorio: rng,
        }),
      ]),
  },
  {
    numero: 4,
    titulo: "Ato IV: A Travessia do Rio da Perdição",
    subtituloClice: "A Provação Mais Temida pelos Felinos (Água!)",
    codigoTerreno: "pequeno_corrego",
    periodoInicial: "noite",
    permiteRecrutamentoAposVitoria: false,
    cenaAbertura: CENAS_ATOS_CAMPANHA[4].abertura,
    cenaVitoria: CENAS_ATOS_CAMPANHA[4].vitoria,
    criarInimigos: (rng) =>
      new Esquadrao("Guarda Real do Córrego", [
        new CavaleiroSombrioDoBeco({
          id: 9401,
          nome: "General Paçoca",
          raca: RACAS_GATO.maine_coon,
          posicaoInicial: "infantaria",
          npcId: "npc_general_pacoca",
          geradorAleatorio: rng,
        }),
        new FortalezaDeLata({
          id: 9402,
          nome: "Escudeiro Balde",
          raca: RACAS_GATO.vira_lata,
          posicaoInicial: "infantaria",
          geradorAleatorio: rng,
        }),
        new MagoNegroDeCaldeirao({
          id: 9403,
          nome: "Arcano da Garoa",
          raca: RACAS_GATO.sphynx,
          posicaoInicial: "retaguarda",
          geradorAleatorio: rng,
        }),
        new SacerdoteDoSache({
          id: 9404,
          nome: "Clérigo do Atum",
          raca: RACAS_GATO.persa,
          posicaoInicial: "retaguarda",
          geradorAleatorio: rng,
        }),
      ]),
  },
  {
    numero: 5,
    titulo: "Ato V: O Trono de Cérbero e o Rei Demônio",
    subtituloClice: "A Batalha Final Apocalíptica (2 Fases!)",
    codigoTerreno: "quintal_do_cachorro",
    periodoInicial: "dia",
    permiteRecrutamentoAposVitoria: false,
    cenaAbertura: CENAS_ATOS_CAMPANHA[5].abertura,
    cenaVitoria: EPILOGO_ONCINHA_CAMPANHA,
    criarInimigos: (rng) =>
      new Esquadrao("Império do Quarteirão", [
        new GatoChefe({
          id: 9500,
          nome: "Don Bigode",
          posicaoInicial: "infantaria",
          geradorAleatorio: rng,
        }),
        new FortalezaDeLata({
          id: 9501,
          nome: "Guarda Real Latão",
          raca: RACAS_GATO.vira_lata,
          posicaoInicial: "infantaria",
          geradorAleatorio: rng,
        }),
        new SacerdoteDoSache({
          id: 9502,
          nome: "Mordomo do Rei",
          raca: RACAS_GATO.persa,
          posicaoInicial: "retaguarda",
          geradorAleatorio: rng,
        }),
      ]),
  },
];

/**
 * Batalha concreta de um Ato principal da Campanha (`ModoBatalha`).
 */
export class BatalhaCampanha extends ModoBatalha {
  private readonly _ato: DefinicaoAtoCampanha;

  constructor(ato: DefinicaoAtoCampanha, opcoes: OpcoesModoBatalha) {
    super(opcoes);
    this._ato = ato;
  }

  public get ato(): DefinicaoAtoCampanha {
    return this._ato;
  }

  public get nomeModo(): string {
    return `Campanha — ${this._ato.titulo}`;
  }

  public get descricaoModo(): string {
    return this._ato.subtituloClice;
  }
}

/**
 * Batalha de treino tático opcional de uma Missão Secundária (ex.: `side_grama_desforra_varal`),
 * sem punição de *Fuga pra Varanda* em caso de derrota ou falha na condição tática.
 */
export class BatalhaMissaoSecundaria extends ModoBatalha {
  private readonly _missaoId: CodigoMissaoSecundaria;
  private readonly _tituloMissao: string;

  constructor(
    missaoId: CodigoMissaoSecundaria,
    tituloMissao: string,
    opcoes: OpcoesModoBatalha
  ) {
    super(opcoes);
    this._missaoId = missaoId;
    this._tituloMissao = tituloMissao;
  }

  public get missaoId(): CodigoMissaoSecundaria {
    return this._missaoId;
  }

  public get nomeModo(): string {
    return `Causo do Quarteirão — ${this._tituloMissao}`;
  }

  public get descricaoModo(): string {
    return "Duelo honroso de treino tático: derrota ou ausência da condição restaura o HP pré-treino sem Fuga pra Varanda.";
  }
}
