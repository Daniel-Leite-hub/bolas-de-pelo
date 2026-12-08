import { ValidacaoDominioError } from "../exceptions";
import type { CodigoNpc } from "../narrative/DialogoTypes";
import type { CodigoTerreno } from "../territories/TerrenoCidade";
import type { LentePercepcao } from "../types/CombateTypes";
import { BarreiraProgressao } from "./BarreiraProgressao";
import type {
  CodigoBarreiraMapa,
  CodigoPontoInteresse,
  MetadadosSetorMapa,
  ProgressoMapaBairro,
  RetanguloColisao,
  Vetor2D,
} from "./MapaTypes";
import { PontoInteresseMapa } from "./PontoInteresseMapa";

const SETORES_MAPA: Readonly<Record<CodigoTerreno, MetadadosSetorMapa>> = {
  rua_das_casas: {
    codigo: "rua_das_casas",
    nomeFelino: "Estrada dos Monstros de Ferro",
    nomeHumano: "Rua das Casas & Cruzamento",
    pontoViagemRapida: { x: 304, y: 1126 },
    atoMinimoDesbloqueio: 0,
    requerQuartetoParaViagemRapida: false,
  },
  area_gramada: {
    codigo: "area_gramada",
    nomeFelino: "Floresta da Sombra Eterna",
    nomeHumano: "Pracinha da Árvore & Varal",
    pontoViagemRapida: { x: 656, y: 656 },
    atoMinimoDesbloqueio: 1,
    requerQuartetoParaViagemRapida: true,
  },
  terreno_baldio: {
    codigo: "terreno_baldio",
    nomeFelino: "Ruínas do Labirinto de Becos",
    nomeHumano: "Terreno Baldio & Muro dos Fundos",
    pontoViagemRapida: { x: 1440, y: 880 },
    atoMinimoDesbloqueio: 2,
    requerQuartetoParaViagemRapida: true,
  },
  pequeno_corrego: {
    codigo: "pequeno_corrego",
    nomeFelino: "Abismo do Rio da Perdição",
    nomeHumano: "Córrego Raso de 20 cm",
    pontoViagemRapida: { x: 2032, y: 960 },
    atoMinimoDesbloqueio: 3,
    requerQuartetoParaViagemRapida: true,
  },
  quintal_do_cachorro: {
    codigo: "quintal_do_cachorro",
    nomeFelino: "Fortaleza de Cérbero e do Rei Demônio",
    nomeHumano: "Quintal da Casa do Fundo",
    pontoViagemRapida: { x: 2208, y: 496 },
    atoMinimoDesbloqueio: 4,
    requerQuartetoParaViagemRapida: true,
  },
};

const PONTOS_INTERESSE_PADRAO: readonly PontoInteresseMapa[] = [
  // === Setor 1: Rua das Casas (R1–R7) ===
  new PontoInteresseMapa({
    id: "R1",
    setor: "rua_das_casas",
    tipo: "varanda_spawn",
    posicao: { x: 184, y: 1036 },
    representacao: "sprite_overworld",
    ambienteDescricao: "Varanda com caixa de papelão",
    rotuloFelino: "Falar com o Soberano Rei Ronrom I",
    rotuloHumano: "Falar com o gatão da caixa na varanda",
    npcIds: ["npc_rei_ronrom"],
    atoMinimoAtivacao: 0,
  }),
  new PontoInteresseMapa({
    id: "R2",
    setor: "rua_das_casas",
    tipo: "taverna",
    posicao: { x: 418, y: 1032 },
    representacao: "sprite_overworld",
    ambienteDescricao: "Janela com pires de leite morno",
    rotuloFelino: "Taverna do Leite Morno (Dona Mimi)",
    rotuloHumano: "Janela do pires de leite — trocar grupo",
    npcIds: ["npc_dona_mimi"],
    atoMinimoAtivacao: 0,
  }),
  new PontoInteresseMapa({
    id: "R3",
    setor: "rua_das_casas",
    tipo: "npc_morador",
    posicao: { x: 880, y: 1036 },
    representacao: "sprite_overworld",
    ambienteDescricao: "Janela florida da Casa 42 + tigela",
    rotuloFelino: "Ouvir a Oráculo Dona Lurdes",
    rotuloHumano: "Cumprimentar Dona Lurdes na Casa 42",
    npcIds: ["npc_dona_lurdes"],
    atoMinimoAtivacao: 0,
  }),
  new PontoInteresseMapa({
    id: "R4",
    setor: "rua_das_casas",
    tipo: "npc_morador",
    posicao: { x: 974, y: 1042 },
    representacao: "sprite_overworld",
    ambienteDescricao: "Vaso de planta junto à mureta lateral",
    rotuloFelino: "Espiar a Sentinela Homura",
    rotuloHumano: "Aproximar-se devagar da gatinha Homura",
    npcIds: ["npc_homura"],
    atoMinimoAtivacao: 0,
    requerQuarteto: true,
  }),
  new PontoInteresseMapa({
    id: "R5",
    setor: "rua_das_casas",
    tipo: "ato_principal",
    posicao: { x: 656, y: 904 },
    representacao: "sprite_overworld",
    ambienteDescricao: "Cruzamento do Poste Sagrado + lixeira",
    rotuloFelino: "Ato I: Confrontar Bolinha da Esquina",
    rotuloHumano: "Ato I: Encarar o gatinho folgado do poste",
    npcIds: ["npc_bolinha"],
    atoNumero: 1,
    atoMinimoAtivacao: 0,
    requerQuarteto: true,
  }),
  new PontoInteresseMapa({
    id: "R6",
    setor: "rua_das_casas",
    tipo: "minigame_e_missao",
    posicao: { x: 672, y: 1322 },
    representacao: "sprite_overworld",
    ambienteDescricao: "Recuo de calçada com latas e caixotes",
    rotuloFelino: "Templo do Ferro — Mestre Malhado",
    rotuloHumano: "Academia da Calçada — Gato Malhado",
    npcIds: ["npc_mestre_malhado"],
    minigameId: "mini_treino_malhado",
    missaoSecundariaId: "side_rua_templo_ferro",
    atoMinimoAtivacao: 1,
    requerQuarteto: true,
  }),
  new PontoInteresseMapa({
    id: "R7",
    setor: "rua_das_casas",
    tipo: "minigame",
    posicao: { x: 1440, y: 1288 },
    representacao: "arquitetura",
    ambienteDescricao: "Trecho reto muro + calçada + meio-fio",
    rotuloFelino: "Grande Corrida das Relíquias Metálicas",
    rotuloHumano: "Corrida das Latas na Calçada",
    minigameId: "mini_corrida_latas",
    atoMinimoAtivacao: 1,
    requerQuarteto: true,
  }),

  // === Setor 2: Área Gramada (G1–G4) ===
  new PontoInteresseMapa({
    id: "G1",
    setor: "area_gramada",
    tipo: "npc_morador",
    posicao: { x: 316, y: 422 },
    raioInteracao: 96,
    representacao: "sprite_overworld",
    ambienteDescricao: "Mancha de sol no gramado da praça",
    rotuloFelino: "Sábio Thorfinn & Arauto Tifa",
    rotuloHumano: "Thorfinn cochilando e Tifa pulando no sol",
    npcIds: ["npc_thorfinn", "npc_tifa"],
    ancorasNpc: {
      npc_thorfinn: { x: 284, y: 418 },
      npc_tifa: { x: 348, y: 426 },
    },
    atoMinimoAtivacao: 1,
    requerQuarteto: true,
  }),
  new PontoInteresseMapa({
    id: "G2",
    setor: "area_gramada",
    tipo: "minigame",
    posicao: { x: 672, y: 256 },
    representacao: "arquitetura",
    ambienteDescricao: "Banco ensolarado vizinho ao gramado",
    rotuloFelino: "Vigília Contra os Demônios do Torpor",
    rotuloHumano: "Resistindo à Soneca no Sol",
    minigameId: "mini_vigilia_soneca",
    atoMinimoAtivacao: 2,
    requerQuarteto: true,
  }),
  new PontoInteresseMapa({
    id: "G3",
    setor: "area_gramada",
    tipo: "ato_e_missao",
    posicao: { x: 928, y: 640 },
    representacao: "sprite_overworld",
    ambienteDescricao: "Sombra da árvore + muro do Varal",
    rotuloFelino: "Capitão Lata-Velha — Guardião do Varal",
    rotuloHumano: "Gatão na lata vigiando a sombra do varal",
    npcIds: ["npc_capitao_lata"],
    atoNumero: 2,
    missaoSecundariaId: "side_grama_desforra_varal",
    atoMinimoAtivacao: 1,
    requerQuarteto: true,
  }),
  new PontoInteresseMapa({
    id: "G4",
    setor: "area_gramada",
    tipo: "minigame",
    posicao: { x: 320, y: 584 },
    representacao: "arquitetura",
    ambienteDescricao: "Corredor gramado de frente pro varal",
    rotuloFelino: "Torneio de Esgrima das Patas Relâmpago",
    rotuloHumano: "Rebatida de Bolinha no Quintal",
    minigameId: "mini_rebatida_beco",
    atoMinimoAtivacao: 2,
    requerQuarteto: true,
  }),

  // === Setor 3: Terreno Baldio (B1–B4) ===
  new PontoInteresseMapa({
    id: "B1",
    setor: "terreno_baldio",
    tipo: "ato_e_missao",
    posicao: { x: 1600, y: 912 },
    representacao: "sprite_overworld",
    ambienteDescricao: "Pilha de tijolos / ruína central",
    rotuloFelino: "Sombra de Veludo — Rival do Beco",
    rotuloHumano: "Gato preto dramático nos tijolos",
    npcIds: ["npc_sombra_veludo"],
    atoNumero: 3,
    missaoSecundariaId: "side_baldio_opera_rival",
    atoMinimoAtivacao: 2,
    requerQuarteto: true,
  }),
  new PontoInteresseMapa({
    id: "B2",
    setor: "terreno_baldio",
    tipo: "minigame",
    posicao: { x: 1320, y: 744 },
    representacao: "arquitetura",
    ambienteDescricao: "Muro e beiral sob janela de vizinho",
    rotuloFelino: "Ópera Trágica da Lua Cheia",
    rotuloHumano: "Serenata no Muro às 2h da Manhã",
    minigameId: "mini_serenata_telhado",
    atoMinimoAtivacao: 3,
    requerQuarteto: true,
  }),
  new PontoInteresseMapa({
    id: "B3",
    setor: "terreno_baldio",
    tipo: "npc_morador",
    posicao: { x: 1536, y: 656 },
    representacao: "sprite_overworld",
    ambienteDescricao: "Muro Norte da divisa com Casa do Fundo",
    rotuloFelino: "Príncipe Rebelde do Muro (Gatinho)",
    rotuloHumano: "Gatinho emburrado espiando a casa",
    npcIds: ["npc_gatinho"],
    atoMinimoAtivacao: 2,
    requerQuarteto: true,
  }),
  new PontoInteresseMapa({
    id: "B4",
    setor: "terreno_baldio",
    tipo: "easter_egg",
    posicao: { x: 1224, y: 920 },
    representacao: "sprite_overworld",
    ambienteDescricao: "Beco Secreto do Entulho junto ao barraco",
    rotuloFelino: "Entidade Gelatinosa do Beco Secreto",
    rotuloHumano: "Bolinha azul peluda no barraco de zinco",
    npcIds: ["npc_slime_felino"],
    atoMinimoAtivacao: 2,
    requerQuarteto: true,
  }),

  // === Setor 4: Pequeno Córrego (C1–C3) ===
  new PontoInteresseMapa({
    id: "C1",
    setor: "pequeno_corrego",
    tipo: "ato_e_missao",
    posicao: { x: 2208, y: 884 },
    representacao: "sprite_overworld",
    ambienteDescricao: "Cabeceira seca da pontezinha de madeira",
    rotuloFelino: "General Paçoca — Guarda da Ponte",
    rotuloHumano: "Gatão com medo de molhar a pata na ponte",
    npcIds: ["npc_general_pacoca"],
    atoNumero: 4,
    missaoSecundariaId: "side_corrego_leviata_sardinha",
    atoMinimoAtivacao: 3,
    requerQuarteto: true,
  }),
  new PontoInteresseMapa({
    id: "C2",
    setor: "pequeno_corrego",
    tipo: "minigame",
    posicao: { x: 2324, y: 1044 },
    representacao: "arquitetura",
    ambienteDescricao: "Deck de pedras rasas na beira da água",
    rotuloFelino: "Duelo Contra o Leviatã Abissal",
    rotuloHumano: "Pesca no Córrego de 20 cm",
    minigameId: "mini_pesca_corrego",
    atoMinimoAtivacao: 4,
    requerQuarteto: true,
  }),
  new PontoInteresseMapa({
    id: "C3",
    setor: "pequeno_corrego",
    tipo: "npc_morador",
    posicao: { x: 2072, y: 1288 },
    representacao: "sprite_overworld",
    ambienteDescricao: "Barranco e poça de lama na margem Sul",
    rotuloFelino: "Cavaleiro do Pântano (Bill)",
    rotuloHumano: "Bill rolando feliz na lama",
    npcIds: ["npc_bill"],
    atoMinimoAtivacao: 3,
    requerQuarteto: true,
  }),

  // === Setor 5: Quintal do Cachorro (Q1–Q5) ===
  new PontoInteresseMapa({
    id: "Q1",
    setor: "quintal_do_cachorro",
    tipo: "missao_secundaria",
    posicao: { x: 2004, y: 488 },
    representacao: "sprite_overworld",
    ambienteDescricao: "Grade da cerca + vaso com graveto fora",
    rotuloFelino: "Cérbero da Cerca (Chrono)",
    rotuloHumano: "Falar com Chrono junto ao vaso",
    npcIds: ["npc_chrono"],
    missaoSecundariaId: "side_quintal_tregua_cerbero",
    atoMinimoAtivacao: 4,
    requerQuarteto: true,
  }),
  new PontoInteresseMapa({
    id: "Q2",
    setor: "quintal_do_cachorro",
    tipo: "npc_morador",
    posicao: { x: 1760, y: 488 },
    representacao: "sprite_overworld",
    ambienteDescricao: "Cantinho da cerca ao lado de Chrono",
    rotuloFelino: "Dama Alegre da Cerca (Bell)",
    rotuloHumano: "Falar com a poodle Bell na cerca",
    npcIds: ["npc_bell"],
    atoMinimoAtivacao: 4,
    requerQuarteto: true,
  }),
  new PontoInteresseMapa({
    id: "Q3",
    setor: "quintal_do_cachorro",
    tipo: "npc_morador",
    posicao: { x: 1248, y: 488 },
    representacao: "sprite_overworld",
    ambienteDescricao: "Mureta e varandinha lateral da casa",
    rotuloFelino: "Imperatriz de Ferro (Querem)",
    rotuloHumano: "Falar com Querem na mureta lateral",
    npcIds: ["npc_querem"],
    atoMinimoAtivacao: 4,
    requerQuarteto: true,
  }),
  new PontoInteresseMapa({
    id: "Q4",
    setor: "quintal_do_cachorro",
    tipo: "chefe_final",
    posicao: { x: 1610, y: 348 },
    zonaGatilho: { x0: 1536, y0: 368, x1: 1664, y1: 512 },
    representacao: "sprite_overworld",
    ambienteDescricao: "Portão Principal do Quintal → Casinha-Trono",
    rotuloFelino: "Ato V: Entrar no Trono de Don Bigode!",
    rotuloHumano: "Ato V: Portão do Quintal (Aviso Pré-Chefe)",
    npcIds: ["npc_don_bigode"],
    atoNumero: 5,
    atoMinimoAtivacao: 4,
    requerQuarteto: true,
  }),
  new PontoInteresseMapa({
    id: "Q5",
    setor: "quintal_do_cachorro",
    tipo: "arquitetura_narrativa",
    posicao: { x: 1856, y: 152 },
    representacao: "arquitetura",
    ambienteDescricao: "Porta e Janela da Cozinha da Casa do Fundo",
    rotuloFelino: "Portal Dourado da Cozinha Suprema",
    rotuloHumano: "Porta e Janela da Cozinha",
    npcIds: ["npc_dono"],
    atoMinimoAtivacao: 0,
    interativoNoMapa: false,
  }),
];

const BARREIRAS_PADRAO: readonly BarreiraProgressao[] = [
  new BarreiraProgressao({
    id: "BAR_01A",
    grupoLogico: "BAR_01",
    nome: "Prólogo — Subida do Poste",
    retangulo: { id: "BAR_01A", x0: 576, y0: 1020, x1: 736, y1: 1044 },
    requerQuartetoParaLiberar: true,
    atosNecessariosParaLiberar: 0,
    avisoFelino:
      "Alto lá, jovem herói! Visite a Taverna do Leite Morno (Dona Mimi) e forme sua irmandade de 4 gatos antes de marchar ao Poste!",
    avisoHumano:
      "Passe na janela da Dona Mimi (com o pires de leite) para reunir o grupo de 4 gatos antes de subir a rua.",
  }),
  new BarreiraProgressao({
    id: "BAR_01B",
    grupoLogico: "BAR_01",
    nome: "Prólogo — Entrada da Avenida",
    retangulo: { id: "BAR_01B", x0: 1064, y0: 1168, x1: 1096, y1: 1384 },
    requerQuartetoParaLiberar: true,
    atosNecessariosParaLiberar: 0,
    avisoFelino:
      "Um herói solitário não desbrava a Estrada dos Monstros de Ferro! Recrute seus 3 aliados na Taverna do Leite Morno primeiro.",
    avisoHumano:
      "Monte o esquadrão completo na Taverna da Dona Mimi antes de sair do quarteirão inicial.",
  }),
  new BarreiraProgressao({
    id: "BAR_02",
    grupoLogico: "BAR_02",
    nome: "Ato I — Subida da Praça (Bolinha)",
    retangulo: { id: "BAR_02", x0: 576, y0: 804, x1: 736, y1: 836 },
    requerQuartetoParaLiberar: true,
    atosNecessariosParaLiberar: 1,
    avisoFelino:
      "Bolinha da Esquina barra a subida para a Floresta da Sombra Eterna! Vença o Ato I no Poste Sagrado para abrir caminho.",
    avisoHumano:
      "O gatinho folgado do poste está bloqueando a passagem pra pracinha — vença o Ato I primeiro.",
  }),
  new BarreiraProgressao({
    id: "BAR_03",
    grupoLogico: "BAR_03",
    nome: "Loop 1 — Portão Sul do Baldio (Beco da Lixeira)",
    retangulo: { id: "BAR_03", x0: 1472, y0: 1088, x1: 1632, y1: 1184 },
    requerQuartetoParaLiberar: true,
    atosNecessariosParaLiberar: 2,
    avisoFelino:
      "O Portão do Beco da Lixeira está trancado a cadeado dourado! Conquiste a Floresta da Sombra Eterna (Ato II) para abrir este atalho.",
    avisoHumano:
      "O portãozinho de ferro do terreno baldio está trancado; libere o setor vencendo o Ato II na pracinha.",
    propAssetKey: "bar-03-cadeado",
    propVisivelQuando: "bloqueada",
  }),
  new BarreiraProgressao({
    id: "BAR_04",
    grupoLogico: "BAR_04",
    nome: "Ato II — Passagem do Muro (Praça ↔ Baldio)",
    retangulo: { id: "BAR_04", x0: 1064, y0: 608, x1: 1112, y1: 736 },
    requerQuartetoParaLiberar: true,
    atosNecessariosParaLiberar: 2,
    avisoFelino:
      "Capitão Lata-Velha guarda a Passagem do Muro! Derrote a Guarda do Varal (Ato II) para erguer a rampa até as Ruínas.",
    avisoHumano:
      "O muro para o terreno baldio ainda está alto demais sem os caixotes — vença o Ato II com o Capitão Lata-Velha.",
    propAssetKey: "bar-04-passagem-muro",
    propVisivelQuando: "desbloqueada",
  }),
  new BarreiraProgressao({
    id: "BAR_05",
    grupoLogico: "BAR_05",
    nome: "Ato III — Trilha de Terra (Baldio ↔ Córrego)",
    retangulo: { id: "BAR_05", x0: 1828, y0: 848, x1: 1880, y1: 976 },
    requerQuartetoParaLiberar: true,
    atosNecessariosParaLiberar: 3,
    avisoFelino:
      "Sombra de Veludo sela a Trilha de Terra rumo ao Abismo Molhado! Enfrente o Rival Sombrio (Ato III) para seguir adiante.",
    avisoHumano:
      "Resolva o impasse dramático com Sombra de Veludo (Ato III) antes de seguir para o córrego.",
  }),
  new BarreiraProgressao({
    id: "BAR_06",
    grupoLogico: "BAR_06",
    nome: "Loop 2 — Poça Gigante da Avenida",
    retangulo: { id: "BAR_06", x0: 1752, y0: 1216, x1: 1848, y1: 1368 },
    requerQuartetoParaLiberar: true,
    atosNecessariosParaLiberar: 3,
    avisoFelino:
      "HISS!! Um oceano de água de mangueira inunda a Avenida! Jamais molharemos as patas — avance pelo Ato III até o sol secar este abismo!",
    avisoHumano:
      "Alguém lavou a calçada e deixou uma poça d'água que os gatos se recusam a pisar. Ela seca depois do Ato III!",
    propAssetKey: "bar-06-poca-avenida",
    propVisivelQuando: "bloqueada",
  }),
  new BarreiraProgressao({
    id: "BAR_07",
    grupoLogico: "BAR_07",
    nome: "Ato IV — Ponte do Córrego (General Paçoca)",
    retangulo: { id: "BAR_07", x0: 2144, y0: 748, x1: 2272, y1: 796 },
    requerQuartetoParaLiberar: true,
    atosNecessariosParaLiberar: 4,
    avisoFelino:
      "General Paçoca mantém a Ponte da Perdição sob guarda cerrada! Vença o Ato IV para ascender à Fortaleza de Cérbero!",
    avisoHumano:
      "General Paçoca não deixa ninguém cruzar a pontezinha de madeira antes da disputa do Ato IV.",
  }),
];

/**
 * Paredes e limites arquitetônicos estáticos calibrados à planta `2560×1440` (Módulo `08`).
 * Garantem estanqueidade total das 8 barreiras orgânicas (zero quebra de sequência)
 * preservando corredores amplos para todos os 23 POIs e 5 pontos de Viagem Rápida.
 */
const COLISOES_ESTATICAS_PADRAO: readonly RetanguloColisao[] = [
  // Bordas externas do mapa
  { id: "borda_norte", x0: 0, y0: 0, x1: 2560, y1: 32 },
  { id: "borda_sul", x0: 0, y0: 1368, x1: 2560, y1: 1440 },
  { id: "borda_oeste", x0: 0, y0: 0, x1: 32, y1: 1440 },
  { id: "borda_leste", x0: 2528, y0: 0, x1: 2560, y1: 1440 },

  // Fachadas das casas entre Rua das Casas e Praça (abertura Subida da Praça em x: 576..736)
  { id: "casas_oeste", x0: 32, y0: 768, x1: 576, y1: 1020 },
  { id: "casas_leste", x0: 736, y0: 768, x1: 1064, y1: 1020 },

  // Muro vertical Oeste do Terreno Baldio / Quintal (abertura BAR_04 em y: 608..736; Avenida abaixo de y=1184)
  { id: "muro_oeste_norte", x0: 1064, y0: 32, x1: 1112, y1: 608 },
  { id: "muro_oeste_sul", x0: 1064, y0: 736, x1: 1112, y1: 1184 },

  // Muro Sul do Terreno Baldio (abertura BAR_03 Portão Sul em x: 1472..1632)
  { id: "muro_baldio_sul_oeste", x0: 1112, y0: 1120, x1: 1472, y1: 1184 },
  { id: "muro_baldio_sul_leste", x0: 1632, y0: 1120, x1: 1828, y1: 1184 },

  // Muro Norte divisório entre Terreno Baldio e Calçada da Cerca do Quintal
  { id: "muro_divisa_quintal", x0: 1112, y0: 544, x1: 1856, y1: 584 },

  // Divisa Leste do Terreno Baldio com Escadaria / Córrego (abertura BAR_05 em y: 848..976; BAR_06 em y: 1216..1368)
  { id: "muro_baldio_leste_norte", x0: 1828, y0: 544, x1: 1880, y1: 848 },
  { id: "muro_baldio_leste_sul", x0: 1828, y0: 976, x1: 1880, y1: 1216 },

  // Canal do Pequeno Córrego sob a Ponte (abertura BAR_07 em x: 2144..2272)
  { id: "canal_margem_oeste", x0: 1880, y0: 748, x1: 2144, y1: 796 },
  { id: "canal_margem_leste", x0: 2272, y0: 748, x1: 2528, y1: 796 },

  // Grade do Quintal do Cachorro (separa Calçada da Cerca y: 424..544 do interior com Casinha-Trono Q4 e Casa Q5)
  { id: "grade_quintal", x0: 1112, y0: 384, x1: 2528, y1: 424 },
];

/**
 * Catálogo imutável da planta lógica `2560×1440` (`80×45` tiles de `32×32`) do Bairro.
 * Centraliza setores bilíngues, `23` POIs (`R1–Q5`), `7` barreiras lógicas em `8` retângulos,
 * paredes estáticas e os `5` pontos de chegada de Viagem Rápida sincronizados ao `manifest.json`.
 */
export class PlantaBairro {
  public static readonly LARGURA_MUNDO = 2560;
  public static readonly ALTURA_MUNDO = 1440;
  public static readonly TAMANHO_TILE = 32;
  public static readonly COLUNAS = 80;
  public static readonly LINHAS = 45;
  public static readonly PONTO_SPAWN_VARANDA: Vetor2D = { x: 184, y: 1092 };

  private readonly _setores: Readonly<Record<CodigoTerreno, MetadadosSetorMapa>>;
  private readonly _pontos: readonly PontoInteresseMapa[];
  private readonly _pontosPorId: ReadonlyMap<CodigoPontoInteresse, PontoInteresseMapa>;
  private readonly _barreiras: readonly BarreiraProgressao[];
  private readonly _barreirasPorId: ReadonlyMap<CodigoBarreiraMapa, BarreiraProgressao>;
  private readonly _colisoesEstaticas: readonly RetanguloColisao[];

  constructor() {
    this._setores = SETORES_MAPA;
    this._pontos = [...PONTOS_INTERESSE_PADRAO];
    this._pontosPorId = new Map(this._pontos.map((p) => [p.id, p]));
    this._barreiras = [...BARREIRAS_PADRAO];
    this._barreirasPorId = new Map(this._barreiras.map((b) => [b.id, b]));
    this._colisoesEstaticas = COLISOES_ESTATICAS_PADRAO.map((r) => ({ ...r }));
  }

  public get pontos(): readonly PontoInteresseMapa[] {
    return [...this._pontos];
  }

  public get barreiras(): readonly BarreiraProgressao[] {
    return [...this._barreiras];
  }

  public get colisoesEstaticas(): readonly RetanguloColisao[] {
    return this._colisoesEstaticas.map((r) => ({ ...r }));
  }

  public get setores(): readonly MetadadosSetorMapa[] {
    return Object.values(this._setores);
  }

  public obterSetor(codigo: CodigoTerreno): MetadadosSetorMapa {
    return this._setores[codigo];
  }

  public obterNomeSetor(codigo: CodigoTerreno, lente: LentePercepcao): string {
    const setor = this._setores[codigo];
    return lente === "humana" ? setor.nomeHumano : setor.nomeFelino;
  }

  public obterPontoViagemRapida(codigo: CodigoTerreno): Vetor2D {
    return { ...this._setores[codigo].pontoViagemRapida };
  }

  public setorEstaDesbloqueado(codigo: CodigoTerreno, progresso: ProgressoMapaBairro): boolean {
    const meta = this._setores[codigo];
    if (meta.requerQuartetoParaViagemRapida && !progresso.quartetoMontado) {
      return false;
    }
    return progresso.atosConcluidos >= meta.atoMinimoDesbloqueio;
  }

  public listarSetoresDesbloqueados(progresso: ProgressoMapaBairro): readonly CodigoTerreno[] {
    return this.setores
      .filter((setor) => this.setorEstaDesbloqueado(setor.codigo, progresso))
      .map((setor) => setor.codigo);
  }

  public obterPonto(id: CodigoPontoInteresse): PontoInteresseMapa {
    const encontrado = this._pontosPorId.get(id);
    if (!encontrado) {
      throw new ValidacaoDominioError(`Ponto de interesse "${id}" não existe na planta do bairro.`);
    }
    return encontrado;
  }

  public obterBarreira(id: CodigoBarreiraMapa): BarreiraProgressao {
    const encontrada = this._barreirasPorId.get(id);
    if (!encontrada) {
      throw new ValidacaoDominioError(`Barreira "${id}" não existe na planta do bairro.`);
    }
    return encontrada;
  }

  public obterPontoPorNpc(npcId: CodigoNpc): PontoInteresseMapa | undefined {
    return this._pontos.find((ponto) => ponto.npcIds.includes(npcId));
  }

  public listarPontosPorSetor(setor: CodigoTerreno): readonly PontoInteresseMapa[] {
    return this._pontos.filter((ponto) => ponto.setor === setor);
  }

  public listarPontosAtivos(progresso: ProgressoMapaBairro): readonly PontoInteresseMapa[] {
    return this._pontos.filter((ponto) => ponto.estaAtivo(progresso));
  }

  /**
   * Identifica o setor (`CodigoTerreno`) de qualquer coordenada lógica `2560×1440`,
   * seguindo exatamente a divisão geométrica sem sobreposição do Módulo `08` (§2.4).
   */
  public identificarSetor(posicao: Vetor2D): CodigoTerreno {
    const { x, y } = posicao;

    if (x < 1088) {
      return y < 768 ? "area_gramada" : "rua_das_casas";
    }

    if (y < 576) {
      return "quintal_do_cachorro";
    }

    if (x < 1856) {
      return y < 1184 ? "terreno_baldio" : "rua_das_casas";
    }

    return y < 672 ? "quintal_do_cachorro" : "pequeno_corrego";
  }
}

export const PLANTA_BAIRRO_PADRAO = new PlantaBairro();
