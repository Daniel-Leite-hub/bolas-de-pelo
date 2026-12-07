import type {
  BarkLineCombate,
  CenaNarrativa,
  CodigoNpc,
  ContextoInterpolacaoDialogo,
  FalaMapaNpc,
  GatilhoBarkCombate,
} from "./DialogoTypes";
import { SessaoDialogo } from "./SessaoDialogo";

/**
 * Prólogo DQ3 — Audiência com Rei Ronrom I na Varanda (inclui Foreshadowing 1/6 e loop "Mas tu deves!").
 */
export const CENA_PROLOGO_VARANDA: CenaNarrativa = {
  titulo: "Prólogo: A Audiência na Varanda",
  subtitulo: "Rua das Casas — Caixa de Papelão Real",
  falas: [
    {
      falante: "Rei Ronrom I",
      papel: "Soberano da Varanda",
      npcId: "npc_rei_ronrom",
      expressao: "neutro",
      tituloFelino: "Soberano da Varanda",
      tituloHumano: "Gatão Idoso da Caixa",
      textoFelino:
        "Aproxima-te, {nomeLider}! Don Bigode selou o Sachê Dourado, e o Grande Relógio da Cozinha já avança! Aceitas salvar o quarteirão?",
      textoHumano:
        "Um gatão idoso deitado numa caixa de papelão na varanda encara {nomeLider} enquanto uma voz infantil grita lá dentro: 'Mãeee, falta muito pro jantar?!'",
      opcoesResposta: [
        {
          id: "aceitar_profecia",
          rotulo: "Sim!",
          efeito: "avancar",
        },
        {
          id: "recusar_profecia",
          rotulo: "Não...",
          efeito: "loop_fala",
          reacaoImediata: {
            falante: "Rei Ronrom I",
            papel: "Soberano da Varanda",
            npcId: "npc_rei_ronrom",
            expressao: "dramatico",
            tituloFelino: "Soberano da Varanda",
            tituloHumano: "Gatão Idoso da Caixa",
            textoFelino: "Mas tu deves!! A profecia não aceita recusas!",
            textoHumano:
              "O gatão bateu a patinha indignado na caixa até {nomeLider} concordar.",
          },
        },
      ],
    },
    {
      falante: "Rei Ronrom I",
      papel: "Soberano da Varanda",
      npcId: "npc_rei_ronrom",
      expressao: "neutro",
      tituloFelino: "Soberano da Varanda",
      tituloHumano: "Gatão Idoso da Caixa",
      textoFelino:
        "Bravíssimo! Toma esta Relíquia Real (uma tampinha brilhante) e vai à Taverna do Leite Morno falar com Dona Mimi para reunir teus 3 aliados!",
      textoHumano:
        "Rei Ronrom empurrou uma tampinha de refrigerante com a pata e apontou pro pires de leite na janela ao lado.",
    },
  ],
};

/**
 * Prólogo DQ3 — Taverna do Leite Morno (`npc_dona_mimi`).
 */
export const CENA_PROLOGO_TAVERNA: CenaNarrativa = {
  titulo: "Taverna do Leite Morno",
  subtitulo: "Recrutamento do Quarteto",
  falas: [
    {
      falante: "Dona Mimi",
      papel: "Anfitriã da Taverna do Leite Morno",
      npcId: "npc_dona_mimi",
      expressao: "feliz",
      tituloFelino: "Anfitriã da Taverna do Leite Morno",
      tituloHumano: "Gata Chefe da Janela",
      textoFelino:
        "Bem-vindo à Taverna do Leite Morno, {nomeLider}! O leite tá quentinho e os bravos do bairro aguardam — escolha seus 3 companheiros!",
      textoHumano:
        "Dona Mimi ronronou simpática na janela cercada de potinhos enquanto os gatinhos do bairro se juntavam em volta.",
    },
  ],
};

export const CENA_RETORNO_TAVERNA: CenaNarrativa = {
  titulo: "Taverna do Leite Morno",
  subtitulo: "Reorganizar Esquadrão",
  falas: [
    {
      falante: "Dona Mimi",
      papel: "Anfitriã da Taverna do Leite Morno",
      npcId: "npc_dona_mimi",
      expressao: "neutro",
      tituloFelino: "Anfitriã da Taverna do Leite Morno",
      tituloHumano: "Gata Chefe da Janela",
      textoFelino:
        "Precisa reorganizar o bando, {nomeLider}? Um leitinho morno e já trocamos a formação!",
      textoHumano:
        "Dona Mimi deu espaço perto dos potinhos para outros gatos do bairro entrarem no grupo.",
    },
  ],
};

/**
 * Derrota sem Game Over punitivo — "Fuga pra Varanda" (`npc_rei_ronrom`).
 */
export const CENA_FUGA_PRA_VARANDA: CenaNarrativa = {
  titulo: "Fuga pra Varanda",
  subtitulo: "Retirada Estratégica",
  falas: [
    {
      falante: "Rei Ronrom I",
      papel: "Soberano da Varanda",
      npcId: "npc_rei_ronrom",
      expressao: "dramatico",
      tituloFelino: "Soberano da Varanda",
      tituloHumano: "Gatão Idoso da Caixa",
      textoFelino:
        "Recuaram?! A profecia não prevê sonecas fora de hora! Descansem na varanda, ajustem o bando com Dona Mimi e voltem à luta!",
      textoHumano:
        "Os gatos tomaram um susto e correram pra varanda; dois minutos depois já descansaram e querem voltar pro quintal.",
    },
  ],
};

/**
 * Cenas canônicas de Abertura e Vitória dos 5 Atos da Campanha (com escolhas DQ3 e Foreshadowing 2–5/6).
 */
export const CENAS_ATOS_CAMPANHA: Readonly<
  Record<1 | 2 | 3 | 4 | 5, { readonly abertura: CenaNarrativa; readonly vitoria: CenaNarrativa }>
> = {
  1: {
    abertura: {
      titulo: "Ato I: A Calçada do Pedágio",
      subtitulo: "Rua das Casas — Tarde de Sol",
      falas: [
        {
          falante: "Dona Lurdes",
          papel: "Oráculo da Calçada",
          npcId: "npc_dona_lurdes",
          expressao: "feliz",
          tituloFelino: "Oráculo da Calçada",
          tituloHumano: "Vizinha da Casa 42",
          textoFelino:
            "Ô meus dengos! Tomem cuidado na calçada — o gatinho fofão lá do quintal anda todo exibido hoje!",
          textoHumano:
            "Dona Lurdes abriu a janela sorrindo e colocou potinhos fresquinhos no muro.",
        },
        {
          falante: "Bolinha da Esquina",
          papel: "Batedor do Império",
          npcId: "npc_bolinha",
          expressao: "dramatico",
          tituloFelino: "Batedor do Império",
          tituloHumano: "Gatinho Folgado da Rua",
          textoFelino: "Alto lá, {nomeLider}! Pedágio de petisco em nome de Don Bigode!",
          textoHumano:
            "Um vira-lata folgado com bandaninha torta encarou o grupo no meio da calçada.",
          opcoesResposta: [
            { id: "ato1_nunca", rotulo: "Nunca! Em guarda!", efeito: "avancar" },
            { id: "ato1_patada", rotulo: "Só na base da patada!", efeito: "avancar" },
          ],
        },
      ],
    },
    vitoria: {
      titulo: "Calçada Libertada!",
      subtitulo: "Foreshadowing 2/6",
      falas: [
        {
          falante: "Bolinha da Esquina",
          papel: "Batedor do Império",
          npcId: "npc_bolinha",
          expressao: "dramatico",
          tituloFelino: "Batedor do Império",
          tituloHumano: "Gatinho Folgado da Rua",
          textoFelino:
            "Gah! Vocês são duros na queda... mas o Capitão Lata-Velha espera no gramado!",
          textoHumano: "Bolinha correu pro muro fingindo que já ia embora mesmo.",
        },
        {
          falante: "Narrador",
          papel: "Crônica do Quarteirão",
          textoFelino: "Um estalo metálico ecoa pelos céus distantes!",
          textoHumano:
            "Lá da cozinha da casa do fundo veio o som inconfundível de uma lata de sardinha abrindo.",
        },
      ],
    },
  },
  2: {
    abertura: {
      titulo: "Ato II: O Colosso do Varal",
      subtitulo: "Área Gramada — Sombra da Mangueira",
      falas: [
        {
          falante: "Capitão Lata-Velha",
          papel: "Guardião do Varal",
          npcId: "npc_capitao_lata",
          expressao: "dramatico",
          tituloFelino: "Guardião do Varal",
          tituloHumano: "Gatão Entalado na Lixeira",
          textoFelino:
            "Ninguém tocará na Relíquia Pendurada nos Céus! Escotilhas seladas, vapor no máximo — pela honra do Varal, {nomeLider}, encarem meu Colosso Mecha!",
          textoHumano:
            "Um gatão cinza entalado até o pescoço numa lata de lixo bate a tampa no chão fazendo um barulhão perto do varal.",
          opcoesResposta: [
            { id: "ato2_carne", rotulo: "Viemos pela Carne!", efeito: "avancar" },
            { id: "ato2_lata", rotulo: "Vamos amassar essa lata!", efeito: "avancar" },
          ],
        },
      ],
    },
    vitoria: {
      titulo: "Varal Conquistado!",
      subtitulo: "Foreshadowing 3/6",
      falas: [
        {
          falante: "Capitão Lata-Velha",
          papel: "Guardião do Varal",
          npcId: "npc_capitao_lata",
          expressao: "neutro",
          tituloFelino: "Guardião do Varal",
          tituloHumano: "Gatão Entalado na Lixeira",
          textoFelino:
            "Meus pistões de latão... luta honrosa! Cuidado — o Rival Sombrio espera nas Ruínas do Terreno Baldio!",
          textoHumano:
            "O gatão saiu rolando entalado dentro da lata de lixo fazendo barulhão até o muro, acenando com a pata de fora.",
        },
        {
          falante: "Narrador",
          papel: "Crônica do Quarteirão",
          textoFelino: "O aroma proibido dos Sete Mares sopra pela floresta!",
          textoHumano:
            "Um cheirinho irresistível de macarrão com sardinha escapou da janela — os gatos pararam 1s farejando.",
        },
      ],
    },
  },
  3: {
    abertura: {
      titulo: "Ato III: O Rival Sombrio do Beco",
      subtitulo: "Terreno Baldio — Noite no Tijolo",
      falas: [
        {
          falante: "Sombra de Veludo",
          papel: "Rival Sombrio do Beco",
          npcId: "npc_sombra_veludo",
          expressao: "dramatico",
          tituloFelino: "Rival Sombrio do Beco",
          tituloHumano: "Gato Preto Dramático",
          textoFelino:
            "Heh... {nomeLider}, vocês jamais conheceram a dor de ver o fundo da tigela com ração só nas bordas! Acham mesmo que o poder da amizade vence a noite?",
          textoHumano:
            "Um gato preto de olhos dourados dramaticíssimo, enrolado num pano escuro em cima de um tijolo, miou alto pra lua.",
          opcoesResposta: [
            { id: "ato3_amizade", rotulo: "Com certeza!", efeito: "avancar" },
            { id: "ato3_sache", rotulo: "Só vim pelo sachê.", efeito: "avancar" },
          ],
        },
      ],
    },
    vitoria: {
      titulo: "Redenção no Terreno Baldio",
      subtitulo: "Foreshadowing 4/6",
      falas: [
        {
          falante: "Sombra de Veludo",
          papel: "Rival Sombrio do Beco",
          npcId: "npc_sombra_veludo",
          expressao: "feliz",
          tituloFelino: "Rival Sombrio do Beco",
          tituloHumano: "Gato Preto Dramático",
          textoFelino:
            "Tsc... talvez exista mesmo luz neste beco. Atravessem o Rio da Perdição... Espere — ouviram o Eco dos Passos da Pequena Entidade?",
          textoHumano:
            "O gato preto lambeu a pata fingindo não ligar, enquanto a criança passou correndo pela sala batendo a colher no pratinho.",
        },
      ],
    },
  },
  4: {
    abertura: {
      titulo: "Ato IV: A Travessia do Rio da Perdição",
      subtitulo: "Pequeno Córrego — Água Rasa",
      falas: [
        {
          falante: "General Paçoca",
          papel: "Comandante da Guarda Real",
          npcId: "npc_general_pacoca",
          expressao: "neutro",
          tituloFelino: "Comandante da Guarda Real",
          tituloHumano: "Gatão com Medo de Poça",
          textoFelino:
            "Contemplem o horror absoluto, {nomeLider}: ÁGUA CORRENTE! A Guarda Real jamais recua!",
          textoHumano:
            "Os gatos estão todos na ponta das patas tentando não molhar o pelo num riachinho de 20 cm.",
          opcoesResposta: [
            { id: "ato4_atravessar", rotulo: "Atravessaremos!", efeito: "avancar" },
            { id: "ato4_pedras", rotulo: "Vou pular pelas pedras!", efeito: "avancar" },
          ],
        },
      ],
    },
    vitoria: {
      titulo: "Guarda Real Encharcada!",
      subtitulo: "Foreshadowing 5/6",
      falas: [
        {
          falante: "General Paçoca",
          papel: "Comandante da Guarda Real",
          npcId: "npc_general_pacoca",
          expressao: "dramatico",
          tituloFelino: "Comandante da Guarda Real",
          tituloHumano: "Gatão com Medo de Poça",
          textoFelino:
            "AI, MOLHOU MINHA PATA!! RECUAR COM DIGNIDADE! Cuidado — o Cérbero Chrono já acordou na cerca!",
          textoHumano:
            "Paçoca escorregou numa poça chacoalhando a patinha com nojo; na casa do fundo, a luz da cozinha acendeu e a criança encostou o rosto na vidraça procurando o gatão.",
        },
      ],
    },
  },
  5: {
    abertura: {
      titulo: "Ato V: O Trono de Don Bigode",
      subtitulo: "Quintal da Casa com Cachorro — Confronto Final",
      falas: [
        {
          falante: "Don Bigode",
          papel: "Rei Demônio do Quarteirão",
          npcId: "npc_don_bigode",
          expressao: "majestoso",
          tituloFelino: "Rei Demônio do Quarteirão",
          tituloHumano: "Gato Fofão da Casa do Fundo",
          oncinhaRevelado: false,
          textoFelino:
            "BWAHAHAHA! Chegaram ao Trono de Chrono! {nomeLider}, jure lealdade a mim e lhe darei METADE DO QUARTEIRÃO... e dois biscoitos secos!",
          textoHumano:
            "O gatão fofão da casa do fundo está deitado todo pomposo na casinha enquanto Chrono late animado na cerca.",
          opcoesResposta: [
            {
              id: "recusar_metade",
              rotulo: "Jamais!",
              efeito: "avancar",
            },
            {
              id: "aceitar_metade",
              rotulo: "Metade do quarteirão?!",
              efeito: "avancar",
              reacaoImediata: {
                falante: "Don Bigode",
                papel: "Rei Demônio do Quarteirão",
                npcId: "npc_don_bigode",
                expressao: "furia",
                tituloFelino: "Rei Demônio do Quarteirão",
                tituloHumano: "Gato Fofão da Casa do Fundo",
                oncinhaRevelado: false,
                textoFelino:
                  "Haha, sábia escolh— ESPERA! Meu território não se divide! Em guarda!!",
                textoHumano:
                  "O gatão arregalou os olhos sem saber o que fazer e deu um miado dramático pra começar a brincadeira.",
              },
            },
          ],
        },
      ],
    },
    vitoria: {
      titulo: "A Queda do Império",
      subtitulo: "Entrada do Epílogo",
      falas: [
        {
          falante: "Don Bigode",
          papel: "Rei Demônio do Quarteirão",
          npcId: "npc_don_bigode",
          expressao: "derrotado",
          tituloFelino: "Rei Demônio do Quarteirão",
          tituloHumano: "Gato Fofão da Casa do Fundo",
          oncinhaRevelado: false,
          textoFelino: "Impossível... meu império não pode cair...",
          textoHumano: "O gatão se jogou de barriga pra cima no gramado.",
        },
      ],
    },
  },
};

/**
 * Epílogo canônico completo pós-Módulo `06` / `11` (Revelação de **Oncinha** + Macarrão com Sardinha).
 */
export const EPILOGO_ONCINHA_CAMPANHA: CenaNarrativa = {
  titulo: "Epílogo: O Chamado Supremo da Cozinha",
  subtitulo: "O fim de toda profecia... quando o macarrão com sardinha fica pronto.",
  falas: [
    {
      falante: "Don Bigode",
      papel: "Rei Demônio do Quarteirão",
      npcId: "npc_don_bigode",
      expressao: "derrotado",
      tituloFelino: "Rei Demônio do Quarteirão",
      tituloHumano: "Gato Fofão da Casa do Fundo",
      oncinhaRevelado: false,
      textoFelino:
        "Impossível...! Minha Era das Trevas... desfeita! Mas escutem, mortais: enquanto houver muros sob a lua, o meu império ressurgir—",
      textoHumano:
        "O gatão peludo se jogou de barriga pra cima no gramado fazendo o maior drama depois de perder a brincadeira.",
    },
    {
      falante: "A Criança",
      papel: "Pequena Entidade Suprema",
      npcId: "npc_dono",
      expressao: "feliz",
      tituloFelino: "Pequena Entidade Suprema",
      tituloHumano: "A Criança (Casa do Fundo)",
      sfxId: "sfx_porta_creeak",
      textoFelino:
        "*CREEEAK!* Uma luz dourada corta os céus! A Pequena Entidade Suprema avança em velocidade estelar com o Abraço Selador: 'Psiu! ONCINHA!! Vem comer, tem macarrão com sardinha!!'",
      textoHumano:
        "A porta da cozinha abriu e a criança saiu correndo pro quintal: 'Psiu! Oncinha! Vem comer, tem macarrão com sardinha!' — e pegou o gatão no colo!",
    },
    {
      falante: "Don Bigode",
      papel: "Ex-Rei Demônio",
      npcId: "npc_don_bigode",
      expressao: "sardinha",
      tituloFelino: "Rei Demônio do Quarteirão",
      tituloHumano: "Oncinha, Gato Fofão da Casa do Fundo",
      oncinhaRevelado: true,
      sfxId: "sfx_brilho_sardinha",
      textoFelino:
        "E-EU DISSE PRA NÃO ME CHAMAR DE ONCINHA NA FRENTE DOS MEUS RIVAIS!! ...Espera, macarrão com sardinha?! Guerreiros da Luz, considerem isto uma trégua milenar! Ei, solta minha barriga!!",
      textoHumano:
        "Suspenso no colo todo molenga com as patinhas balançando, 'Oncinha' arregalou os olhos pro cheiro da cozinha — enquanto o quarteto correu atrás de rabo em pé. A guerra épica inteira durou 15 minutos antes do jantar!",
    },
  ],
};

/**
 * Falas de Mapa (`exploracao_bairro`, sem ciclo Dia/Noite) cobrindo o Grupo A, os 7 Moradores Homenagem
 * (2 falas rotativas cada, zero spoiler de "Oncinha") e o Easter Egg `npc_slime_felino` (fala única clássica DQ5).
 */
export const FALAS_MAPA_NPCS: readonly FalaMapaNpc[] = [
  // Grupo A — Mapa
  {
    id: "mapa_rei_ronrom_1",
    npcId: "npc_rei_ronrom",
    terreno: "rua_das_casas",
    expressao: "neutro",
    textoFelino:
      "Avante, {nomeLider}! Cada território libertado nos aproxima do Sachê Dourado... e da minha próxima soneca.",
    textoHumano:
      "Rei Ronrom bocejou confortavelmente dentro da caixa de papelão acompanhando o movimento do quarteirão.",
  },
  {
    id: "mapa_dona_mimi_1",
    npcId: "npc_dona_mimi",
    terreno: "rua_das_casas",
    expressao: "neutro",
    textoFelino:
      "Precisa reorganizar o bando, {nomeLider}? Um leitinho morno e já trocamos a formação!",
    textoHumano:
      "Dona Mimi deu espaço perto dos potinhos para outros gatos do bairro entrarem no grupo.",
  },
  {
    id: "mapa_dona_lurdes_1",
    npcId: "npc_dona_lurdes",
    terreno: "rua_das_casas",
    expressao: "feliz",
    textoFelino:
      "Ô meu dengo, se precisarem de forças durante o Dia, lembrem da minha tigela na calçada!",
    textoHumano:
      "Dona Lurdes sorriu da janela lembrando que sempre deixa potinho fresquinho pro grupo durante a tarde.",
  },
  {
    id: "mapa_mestre_malhado_1",
    npcId: "npc_mestre_malhado",
    terreno: "rua_das_casas",
    atoMinimo: 2,
    expressao: "neutro",
    textoFelino:
      "NO PAIN, NO SACHÊ, {nomeLider}! O Templo do Ferro está sempre aberto para fortalecer o chassi!",
    textoHumano:
      "O gato rajado de faixa vermelha faz alongamento perto de duas latas de atum na calçada.",
  },
  {
    id: "mapa_capitao_lata_1",
    npcId: "npc_capitao_lata",
    terreno: "area_gramada",
    atoMinimo: 3,
    expressao: "neutro",
    textoFelino:
      "Pistões calibrados e escotilha lubrificada! Se quiserem um treino de honra sob o Varal, estou pronto!",
    textoHumano:
      "O gatão cinza está descansando ao lado da lata de lixo, de olho no varal de roupas.",
  },
  {
    id: "mapa_sombra_veludo_1",
    npcId: "npc_sombra_veludo",
    terreno: "terreno_baldio",
    atoMinimo: 4,
    expressao: "feliz",
    textoFelino:
      "Tsc... a noite no muro tem menos solidão desde que vocês passaram por aqui, {nomeLider}.",
    textoHumano:
      "O gato preto de olhos dourados está relaxado no tijolo observando o beco.",
  },
  {
    id: "mapa_general_pacoca_1",
    npcId: "npc_general_pacoca",
    terreno: "pequeno_corrego",
    atoMinimo: 5,
    expressao: "neutro",
    textoFelino:
      "Manter as patas secas é a primeira regra da arte da guerra, {nomeLider}!",
    textoHumano:
      "Paçoca se equilibra com cuidado em cima de uma pedra seca bem longe da água.",
  },
  {
    id: "mapa_chrono_1",
    npcId: "npc_chrono",
    terreno: "quintal_do_cachorro",
    atoMinimo: 5,
    expressao: "feliz",
    textoFelino:
      "AU-AU! Quem trouxer graveto digno da cerca ganha o respeito do Cérbero!",
    textoHumano:
      "Chrono abana o rabo animado atrás da grade farejando se alguém trouxe um graveto pra brincar.",
  },

  // Grupo B — 7 Moradores Homenagem (2 falas rotativas cada, ZERO spoiler de "Oncinha")
  {
    id: "mapa_homura_1",
    npcId: "npc_homura",
    terreno: "rua_das_casas",
    expressao: "neutro",
    textoFelino:
      "P-pare aí, {nomeLider}! Quem anda pela calçada sem avisar?! ...Ah, são aliados. Mesmo assim não chega tão perto!",
    textoHumano:
      "Homura espiou detrás do vaso com os olhões arregalados e deu dois passinhos pra trás desconfiada.",
  },
  {
    id: "mapa_homura_2",
    npcId: "npc_homura",
    terreno: "rua_das_casas",
    expressao: "neutro",
    textoFelino:
      "Shhh! Ouviu esse ruído sinistro?! ...Era só uma folha seca, mas eu juro que podia ser uma emboscada!",
    textoHumano:
      "Uma folha caiu no muro e Homura deu um pulinho de susto antes de fingir que não foi nada.",
  },
  {
    id: "mapa_thorfinn_1",
    npcId: "npc_thorfinn",
    terreno: "area_gramada",
    expressao: "neutro",
    textoFelino:
      "Zzz... Um verdadeiro guerreiro não tem inimigos, {nomeLider}... só tem sono. Zzz...",
    textoHumano:
      "Thorfinn está completamente esparramado no sol da grama roncando baixinho no meio da tarde.",
  },
  {
    id: "mapa_thorfinn_2",
    npcId: "npc_thorfinn",
    terreno: "area_gramada",
    expressao: "neutro",
    textoFelino:
      "Só mais cinco minutinhos, Tifa... estou meditando no plano astral da soneca...",
    textoHumano:
      "Thorfinn abriu um olho por meio segundo, bocejou e virou pro outro lado pra continuar dormindo.",
  },
  {
    id: "mapa_tifa_1",
    npcId: "npc_tifa",
    terreno: "area_gramada",
    expressao: "feliz",
    textoFelino:
      "Acorda, Thorfinn!! O sol tá perfeito pra patrulhar a floresta! Ei, {nomeLider}, me ajuda a levantar esse dorminhoco!",
    textoHumano:
      "Tifa está pulando animadíssima em volta do Thorfinn tentando convencê-lo a brincar no gramado.",
  },
  {
    id: "mapa_tifa_2",
    npcId: "npc_tifa",
    terreno: "area_gramada",
    expressao: "feliz",
    textoFelino:
      "Eu dou dez voltas nesse campo antes do meu marido sequer terminar um bocejo! Vamos com tudo, pessoal!",
    textoHumano:
      "A gatinha persa saiu dando corridinhas alegres pela grama cheia de energia.",
  },
  {
    id: "mapa_gatinho_1",
    npcId: "npc_gatinho",
    terreno: "terreno_baldio",
    expressao: "dramatico",
    textoFelino:
      "Hmph! Nem me fale do meu pai metido a 'Rei Demônio'... a gente vive brigando! Ele se acha o dono do quarteirão, mas quem manda em casa é minha mãe Querem!",
    textoHumano:
      "Gatinho bufou todo emburrado depois de mais uma discussão com o pai — mas se acalma na hora quando lembra da mãe.",
  },
  {
    id: "mapa_gatinho_2",
    npcId: "npc_gatinho",
    terreno: "terreno_baldio",
    expressao: "dramatico",
    textoFelino:
      "Todo mundo treme ouvindo 'Don Bigode'... tsc! Se o bairro soubesse o apelido fofinho que meu pai tem dentro de casa, esse império caía hoje!",
    textoHumano:
      "O filho do gatão deu uma risadinha debochada pensando no nome real do pai — mas se recusou a contar.",
  },
  {
    id: "mapa_bill_1",
    npcId: "npc_bill",
    terreno: "pequeno_corrego",
    expressao: "feliz",
    textoFelino:
      "AU-AU! Vocês felinos temem esse riacho raso?! Contemplem a glória desta poça de lama sagrada — venham rolar comigo!",
    textoHumano:
      "Bill está se esbaldando todo sujo de barro na beira do córrego, abanando o rabo na maior felicidade.",
  },
  {
    id: "mapa_bill_2",
    npcId: "npc_bill",
    terreno: "pequeno_corrego",
    expressao: "feliz",
    textoFelino:
      "Quanto mais lama na armadura, maior a honra! Só espero que a Entidade do Chuveiro não descubra hoje!",
    textoHumano:
      "Bill sacudiu as orelhas espalhando gotinhas de lama pra todo lado — os gatos recuaram três metros.",
  },
  {
    id: "mapa_bell_1",
    npcId: "npc_bell",
    terreno: "quintal_do_cachorro",
    expressao: "feliz",
    textoFelino:
      "Oi, oi, heróis!! Vieram ver meu marido Chrono?! Ele faz pose de Cérbero bravo na cerca, mas comigo é um bobão!",
    textoHumano:
      "Bell veio saltitando toda feliz e bobona pela grama, balançando o rabinho pra todo mundo.",
  },
  {
    id: "mapa_bell_2",
    npcId: "npc_bell",
    terreno: "quintal_do_cachorro",
    expressao: "feliz",
    textoFelino:
      "Aiii, visita no quintal!! Vamos correr em círculos até ficar tontinho?! Eu começo!!",
    textoHumano:
      "A poodle deu duas voltinhas girando atrás do próprio rabo e sorriu com a língua de fora.",
  },
  {
    id: "mapa_querem_1",
    npcId: "npc_querem",
    terreno: "quintal_do_cachorro",
    expressao: "dramatico",
    textoFelino:
      "Recado pro meu marido: manda ele parar com esse teatro de 'Rei Demônio' e voltar pra dentro antes de esfriar a janta!",
    textoHumano:
      "Querem olhou de braços cruzados com cara de quem manda na casa inteira — ninguém ousa discutir com ela.",
  },
  {
    id: "mapa_querem_2",
    npcId: "npc_querem",
    terreno: "quintal_do_cachorro",
    expressao: "dramatico",
    textoFelino:
      "O bairro inteiro morre de medo dele, né? Hah! Aqui em casa basta uma encarada minha que o 'soberano' abaixa as orelhas na hora!",
    textoHumano:
      "A gata persa deu uma patada firme no chão, deixando claro quem realmente comanda aquele quintal.",
  },

  // Grupo C — Easter Egg Dragon Quest V (fala clássica única)
  {
    id: "mapa_slime_felino_1",
    npcId: "npc_slime_felino",
    terreno: "terreno_baldio",
    expressao: "feliz",
    textoFelino: "Eu não sou um slime mau! *Slurp-miau!*",
    textoHumano:
      "Uma bolinha azulada peluda estranhamente redonda com orelhinhas de gato piscou inocente e soltou um miado gelatinoso.",
  },
];

/**
 * 19 *Bark Lines* oficiais de combate (1 linha, `~2,2s`, não-bloqueantes; pausa modal apenas
 * em `npc_don_bigode` + `mudanca_fase`).
 */
export const BARK_LINES_COMBATE: readonly BarkLineCombate[] = [
  {
    npcId: "npc_bolinha",
    gatilho: "entrada_campo",
    expressao: "dramatico",
    textoFelino: "Ninguém cruza esta calçada sem pagar pedágio!",
    textoHumano: "Bolinha arrepiou a cauda bloqueando o meio-fio.",
  },
  {
    npcId: "npc_bolinha",
    gatilho: "especial",
    expressao: "dramatico",
    textoFelino: "Provem o Corte da Espinha da Esquina!",
    textoHumano: "Bolinha deu um bote teatral agitando o graveto.",
  },
  {
    npcId: "npc_bolinha",
    gatilho: "derrota",
    expressao: "dramatico",
    textoFelino: "Argh! O muro me chama — retirada estratégica!",
    textoHumano: "Bolinha pulou pro muro fingindo que cansou.",
  },
  {
    npcId: "npc_capitao_lata",
    gatilho: "entrada_campo",
    expressao: "dramatico",
    textoFelino: "Motores de sucata online! Pela honra do Varal, ninguém passará!",
    textoHumano: "O gatão se enfiou numa lata de lixo fazendo um barulhão com a tampa.",
  },
  {
    npcId: "npc_capitao_lata",
    gatilho: "especial",
    expressao: "dramatico",
    textoFelino: "Formação Colosso Hidráulico — REVIRAR A LIXEIRA!",
    textoHumano: "Capitão Lata-Velha chacoalhou a lata onde está entalado fazendo barulhão!",
  },
  {
    npcId: "npc_capitao_lata",
    gatilho: "derrota",
    expressao: "neutro",
    textoFelino: "Chassi superaquecido... saúdo vossa disciplina!",
    textoHumano: "A lata tombou de lado na grama e o gatão pôs a patinha pra fora batendo continência.",
  },
  {
    npcId: "npc_sombra_veludo",
    gatilho: "entrada_campo",
    expressao: "dramatico",
    textoFelino: "Contemplem o abismo do fundo da tigela!",
    textoHumano: "O gato preto fez pose dramática no tijolo.",
  },
  {
    npcId: "npc_sombra_veludo",
    gatilho: "especial",
    expressao: "dramatico",
    textoFelino: "Mordida Carmesim das Sombras Noturnas!",
    textoHumano: "Sombra de Veludo avançou dramático sob a lua.",
  },
  {
    npcId: "npc_sombra_veludo",
    gatilho: "derrota",
    expressao: "feliz",
    textoFelino: "Tsc... talvez exista luz neste bairro.",
    textoHumano: "O gato preto lambeu a pata fingindo que não ligou.",
  },
  {
    npcId: "npc_general_pacoca",
    gatilho: "entrada_campo",
    expressao: "neutro",
    textoFelino: "Avante, Guarda Real — mas sem pisar na água!",
    textoHumano: "Paçoca andou na pontinha das patas longe da poça.",
  },
  {
    npcId: "npc_general_pacoca",
    gatilho: "especial",
    expressao: "dramatico",
    textoFelino: "Fúria Seca da Guarda Real!",
    textoHumano: "Paçoca deu um salto calculado evitando cada gota.",
  },
  {
    npcId: "npc_general_pacoca",
    gatilho: "derrota",
    expressao: "dramatico",
    textoFelino: "NÃO NA POÇA!! MINHA PATA MOLHOU!!",
    textoHumano: "Paçoca correu pro seco chacoalhando a patinha.",
  },
  {
    npcId: "npc_chrono",
    gatilho: "especial",
    expressao: "dramatico",
    textoFelino: "GRRR-AU!! O TROVÃO DO CÉRBERO ECOA!",
    textoHumano: "Chrono deu um latido animado encostado na cerca!",
  },
  {
    npcId: "npc_chrono",
    gatilho: "tregua_chrono",
    expressao: "feliz",
    textoFelino: "AU-AU! (Pacto do Cetro de Madeira!)",
    textoHumano: "Chrono deu uma piscadinha abanando o rabo só pro seu grupo!",
  },
  {
    npcId: "npc_don_bigode",
    gatilho: "entrada_campo",
    expressao: "majestoso",
    textoFelino: "Ajoelhem-se perante o Rei Demônio do Quarteirão!",
    textoHumano: "O gatão peludo olhou de cima da casinha todo pomposo.",
  },
  {
    npcId: "npc_don_bigode",
    gatilho: "especial",
    expressao: "majestoso",
    textoFelino: "Sinta o peso do Miado do Chefão!",
    textoHumano: "O gatão soltou um miadão grave fazendo pose.",
  },
  {
    npcId: "npc_don_bigode",
    gatilho: "mudanca_fase",
    expressao: "furia",
    textoFelino: "ESTA NEM É MINHA FORMA FINAL!!",
    textoHumano: "O gatão eriçou o pelo inteiro parecendo uma bola gigante!",
  },
  {
    npcId: "npc_don_bigode",
    gatilho: "tregua_chrono",
    expressao: "furia",
    textoFelino: "TRAIDOR CANINO!! VOLTE A LATIR PRA ELES!!",
    textoHumano: "O gatão arregalou os olhos vendo Chrono abanar o rabo pros rivais!",
  },
  {
    npcId: "npc_don_bigode",
    gatilho: "derrota",
    expressao: "derrotado",
    textoFelino: "Impossível... meu império não pode cair...",
    textoHumano: "O gatão se jogou de barriga pra cima no gramado.",
  },
];

export interface FiltroFalaMapa {
  readonly atoAtual?: number;
  readonly campanhaConcluida?: boolean;
}

/**
 * Repositório puro e determinístico de diálogos, cenas, falas de mapa e *bark lines*.
 */
export class BancoDialogos {
  public static criarSessao(
    cena: CenaNarrativa,
    contexto?: ContextoInterpolacaoDialogo
  ): SessaoDialogo {
    return new SessaoDialogo(cena, contexto);
  }

  public static obterCenaAto(
    numeroAto: 1 | 2 | 3 | 4 | 5
  ): { readonly abertura: CenaNarrativa; readonly vitoria: CenaNarrativa } {
    return CENAS_ATOS_CAMPANHA[numeroAto];
  }

  public static listarFalasMapaDoNpc(
    npcId: CodigoNpc,
    filtro?: FiltroFalaMapa
  ): readonly FalaMapaNpc[] {
    const atoAtual = filtro?.atoAtual ?? 5;
    const concluida = filtro?.campanhaConcluida ?? false;

    return FALAS_MAPA_NPCS.filter((fala) => {
      if (fala.npcId !== npcId) {
        return false;
      }
      if (fala.atoMinimo !== undefined && atoAtual < fala.atoMinimo) {
        return false;
      }
      if (fala.requerCampanhaConcluida && !concluida) {
        return false;
      }
      return true;
    });
  }

  public static obterFalaMapaRotativa(
    npcId: CodigoNpc,
    indiceRotacao: number,
    filtro?: FiltroFalaMapa
  ): FalaMapaNpc | null {
    const falas = BancoDialogos.listarFalasMapaDoNpc(npcId, filtro);
    if (falas.length === 0) {
      return null;
    }
    const indiceSeguro = ((Math.floor(indiceRotacao) % falas.length) + falas.length) % falas.length;
    return falas[indiceSeguro] ?? null;
  }

  public static obterBarkLine(
    npcId: CodigoNpc,
    gatilho: GatilhoBarkCombate
  ): BarkLineCombate | null {
    return (
      BARK_LINES_COMBATE.find((bark) => bark.npcId === npcId && bark.gatilho === gatilho) ?? null
    );
  }
}
