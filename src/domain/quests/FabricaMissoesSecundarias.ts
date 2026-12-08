import { Esquadrao } from "../battle/Esquadrao";
import {
  FortalezaDeLata,
  NinjaDoTelhado,
  RACAS_GATO,
  SacerdoteDoSache,
} from "../entities";
import type { FalaDialogo } from "../narrative/DialogoTypes";
import type { GeradorAleatorio } from "../types/CombateTypes";
import { MissaoSecundaria } from "./MissaoSecundaria";
import type { CodigoMissaoSecundaria } from "./MissaoTypes";
import {
  ObjetivoCombateTatico,
  ObjetivoInteracaoNpc,
  ObjetivoMinigame,
} from "./ObjetivoMissao";

export const META_TITULO_MISSOES = "Lenda do Quarteirão";

export const CODIGOS_MISSOES_SECUNDARIAS: readonly CodigoMissaoSecundaria[] = [
  "side_rua_templo_ferro",
  "side_grama_desforra_varal",
  "side_baldio_opera_rival",
  "side_corrego_leviata_sardinha",
  "side_quintal_tregua_cerbero",
];

export const TITULOS_MISSOES_SECUNDARIAS: Readonly<Record<CodigoMissaoSecundaria, string>> = {
  side_rua_templo_ferro: "Discípulo do Sachê Maromba",
  side_grama_desforra_varal: "Cavaleiro do Varal",
  side_baldio_opera_rival: "Alma da Lua Cheia",
  side_corrego_leviata_sardinha: "Vencedor da Poça",
  side_quintal_tregua_cerbero: "Amigo do Cérbero",
};

const NOMES_ALIADOS_EPILOGO: Readonly<Record<CodigoMissaoSecundaria, string>> = {
  side_rua_templo_ferro: "Mestre Malhado",
  side_grama_desforra_varal: "Capitão Lata-Velha",
  side_baldio_opera_rival: "Sombra de Veludo",
  side_corrego_leviata_sardinha: "General Paçoca",
  side_quintal_tregua_cerbero: "Chrono",
};

function formatarListaAliadosPortugues(nomes: readonly string[]): string {
  if (nomes.length === 0) {
    return "";
  }
  if (nomes.length === 1) {
    return nomes[0]!;
  }
  const inicio = nomes.slice(0, -1).join(", ");
  const ultimo = nomes[nomes.length - 1]!;
  return `${inicio} e ${ultimo}`;
}

/**
 * Fábrica oficial das 5 Missões Secundárias (*Causos do Quarteirão* — Módulo `05`),
 * do esquadrão `9601–9603` da *Desforra Sagrada do Varal* (100% nas 13 combinações blindadas),
 * dos 6 títulos derivados (5 individuais + ***Lenda do Quarteirão***) e das falas bônus do Epílogo.
 */
export class FabricaMissoesSecundarias {
  public static readonly NOMES_CAUSOS: Readonly<Record<CodigoMissaoSecundaria, string>> = {
    side_rua_templo_ferro: "Provação do Templo do Ferro",
    side_grama_desforra_varal: "Desforra Sagrada do Varal",
    side_baldio_opera_rival: "Ópera da Tigela Vazia",
    side_corrego_leviata_sardinha: "O Retorno do General e o Leviatã",
    side_quintal_tregua_cerbero: "A Trégua do Cérbero",
  };

  public static ehCodigoValido(valor: string): valor is CodigoMissaoSecundaria {
    return (CODIGOS_MISSOES_SECUNDARIAS as readonly string[]).includes(valor);
  }

  public static criarTodas(): MissaoSecundaria[] {
    return CODIGOS_MISSOES_SECUNDARIAS.map((id) => FabricaMissoesSecundarias.criarPorId(id));
  }

  public static criarPorId(id: CodigoMissaoSecundaria): MissaoSecundaria {
    switch (id) {
      case "side_rua_templo_ferro":
        return new MissaoSecundaria({
          id: "side_rua_templo_ferro",
          tituloFelino: "Provação do Templo do Ferro",
          tituloHumano: "Academia do Gato Malhado",
          nomeAliadoEpilogo: NOMES_ALIADOS_EPILOGO.side_rua_templo_ferro,
          terreno: "rua_das_casas",
          atoMinimoDesbloqueio: 1,
          npcId: "npc_mestre_malhado",
          objetivo: new ObjetivoMinigame({
            minigameId: "mini_treino_malhado",
            rankMinimo: "A",
            descricaoFelina:
              "Conquistar Rank A ou superior no Templo do Ferro do Mestre Malhado nesta Campanha.",
            descricaoHumana:
              "Fazer Rank A+ no minigame Academia do Gato Malhado durante a Campanha.",
          }),
          recompensa: {
            titulo: TITULOS_MISSOES_SECUNDARIAS.side_rua_templo_ferro,
            curaTotalEsquadrao: true,
            bonusPreLutaId: "mini_treino_malhado",
          },
          cenas: {
            abertura: {
              titulo: "Provação do Templo do Ferro",
              subtitulo: "Rua das Casas · Mestre Malhado",
              falas: [
                {
                  falante: "Mestre Malhado",
                  papel: "Sensei do Templo do Ferro",
                  npcId: "npc_mestre_malhado",
                  expressao: "neutro",
                  tituloFelino: "Sensei do Templo do Ferro",
                  tituloHumano: "Gato Rajado Fitness",
                  textoFelino:
                    "Belo espírito de combate, {nomeLider}! Mas sem bíceps de aço não há salvação para o quarteirão! Encara o Templo do Ferro? NO PAIN, NO SACHÊ!",
                  textoHumano:
                    "Um gato tigrado musculoso se espreguiça sério na calçada encarando {nomeLider}, como se estivesse desafiando pra uma disputa de amassar pãozinho.",
                  opcoesResposta: [
                    {
                      id: "aceitar_templo_ferro",
                      rotulo: "Bora puxar ferro!",
                      efeito: "aceitar_missao",
                    },
                    {
                      id: "recusar_templo_ferro",
                      rotulo: "Agora não",
                      efeito: "recusar_missao",
                    },
                  ],
                },
              ],
            },
            retry: {
              titulo: "Mais Uma Série!",
              subtitulo: "Rank B — Quase lá!",
              falas: [
                {
                  falante: "Mestre Malhado",
                  papel: "Sensei do Templo do Ferro",
                  npcId: "npc_mestre_malhado",
                  expressao: "neutro",
                  tituloFelino: "Sensei do Templo do Ferro",
                  tituloHumano: "Gato Rajado Fitness",
                  textoFelino:
                    "Quase rompeu a fibra, guerreiro! Respira fundo e tenta mais uma série!",
                  textoHumano:
                    "O gato tigrado bocejou e deu mais uma espreguiçada esperando outra tentativa.",
                },
              ],
            },
            desfecho: {
              titulo: "Selo do Templo do Ferro",
              subtitulo: "Causo Concluído",
              falas: [
                {
                  falante: "Mestre Malhado",
                  papel: "Sensei do Templo do Ferro",
                  npcId: "npc_mestre_malhado",
                  expressao: "feliz",
                  tituloFelino: "Sensei do Templo do Ferro",
                  tituloHumano: "Gato Rajado Fitness",
                  textoFelino:
                    "AÍ SIM! Pata firme, coração de leão! Tome o selo de Discípulo do Sachê Maromba!",
                  textoHumano:
                    "Os dois gatos se espreguiçaram em sincronia perfeita e tiraram uma soneca rápida no sol.",
                },
              ],
            },
            desfechoRankS: {
              titulo: "Lágrimas de Proteína Felina",
              subtitulo: "Bônus Rank S",
              falas: [
                {
                  falante: "Mestre Malhado",
                  papel: "Sensei do Templo do Ferro",
                  npcId: "npc_mestre_malhado",
                  expressao: "dramatico",
                  tituloFelino: "Sensei do Templo do Ferro",
                  tituloHumano: "Gato Rajado Fitness",
                  textoFelino:
                    "LÁGRIMAS DE PROTEÍNA FELINA!! {nomeLider}, VOCÊ É O ESCOLHIDO DO WHEY DE SARDINHA!",
                  textoHumano:
                    "O gato tigrado olhou boquiaberto enquanto {nomeLider} fazia a pose mais dramática da calçada.",
                },
              ],
            },
          },
        });

      case "side_grama_desforra_varal":
        return new MissaoSecundaria({
          id: "side_grama_desforra_varal",
          tituloFelino: "Desforra Sagrada do Varal",
          tituloHumano: "Treino na Sombra do Quintal",
          nomeAliadoEpilogo: NOMES_ALIADOS_EPILOGO.side_grama_desforra_varal,
          terreno: "area_gramada",
          atoMinimoDesbloqueio: 2,
          npcId: "npc_capitao_lata",
          objetivo: new ObjetivoCombateTatico({
            missaoId: "side_grama_desforra_varal",
            elementoObrigatorioId: "carne_no_varal",
            descricaoFelina:
              "Vencer o duelo honroso de treino contra Capitão Lata-Velha E conquistar a Carne no Varal antes da Guarda.",
            descricaoHumana:
              "Vencer a luta de treino no gramado garantindo o item de cenário Carne no Varal.",
          }),
          recompensa: {
            titulo: TITULOS_MISSOES_SECUNDARIAS.side_grama_desforra_varal,
            curaTotalEsquadrao: true,
            bonusPreLutaId: "side_grama_desforra_varal",
          },
          cenas: {
            abertura: {
              titulo: "Desforra Sagrada do Varal",
              subtitulo: "Área Gramada · Capitão Lata-Velha",
              falas: [
                {
                  falante: "Capitão Lata-Velha",
                  papel: "Guardião do Varal",
                  npcId: "npc_capitao_lata",
                  expressao: "dramatico",
                  tituloFelino: "Guardião do Varal",
                  tituloHumano: "Gatão Entalado na Lixeira",
                  textoFelino:
                    "{nomeLider}! A Guarda do Varal perdeu o Ato II, mas nossa honra exige um duelo de estratégia! Reaqueci os pistões do meu Colosso Mecha — vença nosso treino E abocanhe a Carne no Varal antes de nós!",
                  textoHumano:
                    "O gatão cinza entalado numa lata de lixo reuniu dois amigos na sombra do varal fazendo barulhão e chamando o grupo para uma brincadeira de pega-pega valendo o petisco pendurado.",
                  opcoesResposta: [
                    {
                      id: "aceitar_desforra_varal",
                      rotulo: "Aceito o desafio tático!",
                      efeito: "aceitar_missao",
                    },
                    {
                      id: "recusar_desforra_varal",
                      rotulo: "Volto já",
                      efeito: "recusar_missao",
                    },
                  ],
                },
              ],
            },
            retry: {
              titulo: "Treino Interrompido",
              subtitulo: "Energia restaurada — sem Fuga pra Varanda!",
              falas: [
                {
                  falante: "Capitão Lata-Velha",
                  papel: "Guardião do Varal",
                  npcId: "npc_capitao_lata",
                  expressao: "neutro",
                  tituloFelino: "Guardião do Varal",
                  tituloHumano: "Gatão Entalado na Lixeira",
                  textoFelino:
                    "Boa luta, mas quem não garante o Varal não leva a medalha! Recupere o fôlego e vamos de novo!",
                  textoHumano:
                    "Os gatos deram uma pausa pra beber água; ninguém se machucou e já querem brincar outra vez.",
                },
              ],
            },
            desfecho: {
              titulo: "Manto de Cavaleiro do Varal",
              subtitulo: "Causo Concluído",
              falas: [
                {
                  falante: "Capitão Lata-Velha",
                  papel: "Guardião do Varal",
                  npcId: "npc_capitao_lata",
                  expressao: "neutro",
                  tituloFelino: "Guardião do Varal",
                  tituloHumano: "Gatão Entalado na Lixeira",
                  textoFelino:
                    "Magistral! Disciplina impecável e o Varal é seu! Aceite o manto de Cavaleiro do Varal e nossa Guarda de Lata!",
                  textoHumano:
                    "O gatão bateu continência com a pata, dividiu a sombra da grama e todo mundo cochilou recuperando as forças.",
                },
              ],
            },
          },
        });

      case "side_baldio_opera_rival":
        return new MissaoSecundaria({
          id: "side_baldio_opera_rival",
          tituloFelino: "Ópera da Tigela Vazia",
          tituloHumano: "Serenata no Muro às 2h",
          nomeAliadoEpilogo: NOMES_ALIADOS_EPILOGO.side_baldio_opera_rival,
          terreno: "terreno_baldio",
          atoMinimoDesbloqueio: 3,
          npcId: "npc_sombra_veludo",
          objetivo: new ObjetivoMinigame({
            minigameId: "mini_serenata_telhado",
            rankMinimo: "A",
            descricaoFelina:
              "Conquistar Rank A ou superior na Ópera Trágica da Lua Cheia com Sombra de Veludo nesta Campanha.",
            descricaoHumana:
              "Fazer Rank A+ no minigame Serenata no Muro às 2h durante a Campanha.",
          }),
          recompensa: {
            titulo: TITULOS_MISSOES_SECUNDARIAS.side_baldio_opera_rival,
            curaTotalEsquadrao: true,
            bonusPreLutaId: "mini_serenata_telhado",
          },
          cenas: {
            abertura: {
              titulo: "Ópera da Tigela Vazia",
              subtitulo: "Terreno Baldio · Sombra de Veludo",
              falas: [
                {
                  falante: "Sombra de Veludo",
                  papel: "Rival Sombrio do Beco",
                  npcId: "npc_sombra_veludo",
                  expressao: "dramatico",
                  tituloFelino: "Rival Sombrio do Beco",
                  tituloHumano: "Gato Preto Dramático",
                  textoFelino:
                    "Hmph... não ria, {nomeLider}. Nas noites solitárias eu só canto minha elegia para o fundo vazio da tigela... Cante um dueto comigo sob a lua cheia?",
                  textoHumano:
                    "O gato preto todo dramático em cima do tijolo limpou a garganta com vergonha e chamou {nomeLider} pra miar junto no muro de madrugada.",
                  opcoesResposta: [
                    {
                      id: "aceitar_opera_rival",
                      rotulo: "Vamos cantar sob a lua!",
                      efeito: "aceitar_missao",
                    },
                    {
                      id: "recusar_opera_rival",
                      rotulo: "Talvez depois",
                      efeito: "recusar_missao",
                    },
                  ],
                },
              ],
            },
            retry: {
              titulo: "Do Refrão!",
              subtitulo: "Rank B — Mais emoção!",
              falas: [
                {
                  falante: "Sombra de Veludo",
                  papel: "Rival Sombrio do Beco",
                  npcId: "npc_sombra_veludo",
                  expressao: "dramatico",
                  tituloFelino: "Rival Sombrio do Beco",
                  tituloHumano: "Gato Preto Dramático",
                  textoFelino:
                    "Faltou sofrimento existencial nesse miado! Vamos repetir do refrão!",
                  textoHumano:
                    "Um vizinho acendeu a luz e fechou a cortina; o gato preto já está pronto pra tentar de novo.",
                },
              ],
            },
            desfecho: {
              titulo: "Dueto Sob a Lua Cheia",
              subtitulo: "Causo Concluído",
              falas: [
                {
                  falante: "Sombra de Veludo",
                  papel: "Rival Sombrio do Beco",
                  npcId: "npc_sombra_veludo",
                  expressao: "feliz",
                  tituloFelino: "Rival Sombrio do Beco",
                  tituloHumano: "Gato Preto Dramático",
                  textoFelino:
                    "Incrível... pela primeira vez minha tigela parece meio cheia. Você merece o título Alma da Lua Cheia!",
                  textoHumano:
                    "O gato preto ronronou emocionado fingindo que era só poeira no olho.",
                },
              ],
            },
            desfechoRankS: {
              titulo: "Olimpo dos Telhados",
              subtitulo: "Bônus Rank S",
              falas: [
                {
                  falante: "Sombra de Veludo",
                  papel: "Rival Sombrio do Beco",
                  npcId: "npc_sombra_veludo",
                  expressao: "feliz",
                  tituloFelino: "Rival Sombrio do Beco",
                  tituloHumano: "Gato Preto Dramático",
                  textoFelino:
                    "ESSE DUETO ECOOU ATÉ O OLIMPO DOS TELHADOS! Nem o vizinho teve coragem de gritar 'XÔ'!",
                  textoHumano:
                    "Os dois gatos acertaram um miado tão harmonioso que até o vizinho da janela bateu palminha.",
                },
              ],
            },
          },
        });

      case "side_corrego_leviata_sardinha":
        return new MissaoSecundaria({
          id: "side_corrego_leviata_sardinha",
          tituloFelino: "O Retorno do General e o Leviatã",
          tituloHumano: "Pesca no Córrego de 20 cm",
          nomeAliadoEpilogo: NOMES_ALIADOS_EPILOGO.side_corrego_leviata_sardinha,
          terreno: "pequeno_corrego",
          atoMinimoDesbloqueio: 4,
          npcId: "npc_general_pacoca",
          objetivo: new ObjetivoMinigame({
            minigameId: "mini_pesca_corrego",
            rankMinimo: "A",
            descricaoFelina:
              "Conquistar Rank A ou superior no Duelo Contra o Leviatã Abissal nesta Campanha.",
            descricaoHumana:
              "Fazer Rank A+ no minigame Pesca no Córrego de 20 cm durante a Campanha.",
          }),
          recompensa: {
            titulo: TITULOS_MISSOES_SECUNDARIAS.side_corrego_leviata_sardinha,
            curaTotalEsquadrao: true,
            bonusPreLutaId: "mini_pesca_corrego",
          },
          cenas: {
            abertura: {
              titulo: "O Retorno do General e o Leviatã",
              subtitulo: "Pequeno Córrego · General Paçoca",
              falas: [
                {
                  falante: "General Paçoca",
                  papel: "Comandante da Guarda Real",
                  npcId: "npc_general_pacoca",
                  expressao: "neutro",
                  tituloFelino: "Comandante da Guarda Real",
                  tituloHumano: "Gatão com Medo de Poça",
                  textoFelino:
                    "Cof... esqueça o incidente da poça, {nomeLider}! Há uma Sardinha Lendária nesse abismo de 20 cm — se você pescá-la sem molhar o orgulho, juro curar meu trauma!",
                  textoHumano:
                    "General Paçoca ainda sacode a patinha molhada do Ato IV e aponta dramático para um peixinho brilhando no riacho raso do bairro.",
                  opcoesResposta: [
                    {
                      id: "aceitar_leviata_sardinha",
                      rotulo: "Vou fisgar o Leviatã!",
                      efeito: "aceitar_missao",
                    },
                    {
                      id: "recusar_leviata_sardinha",
                      rotulo: "Melhor não molhar a pata agora",
                      efeito: "recusar_missao",
                    },
                  ],
                },
              ],
            },
            retry: {
              titulo: "Água Traiçoeira!",
              subtitulo: "Rank B — Cuidado com as fintas!",
              falas: [
                {
                  falante: "General Paçoca",
                  papel: "Comandante da Guarda Real",
                  npcId: "npc_general_pacoca",
                  expressao: "dramatico",
                  tituloFelino: "Comandante da Guarda Real",
                  tituloHumano: "Gatão com Medo de Poça",
                  textoFelino:
                    "Água traiçoeira! Espere a ondulação real e dê a patada decisiva!",
                  textoHumano:
                    "A patada espirrou água na cara dos dois gatos, mas Paçoca ainda quer tentar outra vez.",
                },
              ],
            },
            desfecho: {
              titulo: "Condecoração do Córrego",
              subtitulo: "Causo Concluído",
              falas: [
                {
                  falante: "General Paçoca",
                  papel: "Comandante da Guarda Real",
                  npcId: "npc_general_pacoca",
                  expressao: "neutro",
                  tituloFelino: "Comandante da Guarda Real",
                  tituloHumano: "Gatão com Medo de Poça",
                  textoFelino:
                    "Pelas barbas do Atlântico! Você venceu o rio sem afundar! Receba a condecoração de Vencedor da Poça!",
                  textoHumano:
                    "O peixinho saltou de volta pra água depois da pose; um cheirinho de sardinha vindo da casa ao fundo deixa todo mundo curioso.",
                },
              ],
            },
            desfechoRankS: {
              titulo: "O Leviatã Dourado se Rendeu",
              subtitulo: "Bônus Rank S",
              falas: [
                {
                  falante: "General Paçoca",
                  papel: "Comandante da Guarda Real",
                  npcId: "npc_general_pacoca",
                  expressao: "dramatico",
                  tituloFelino: "Comandante da Guarda Real",
                  tituloHumano: "Gatão com Medo de Poça",
                  textoFelino:
                    "O LEVIATÃ DOURADO SE RENDEU! Meu trauma evaporou — quase posso sentir cheiro de sardinha no ar!",
                  textoHumano:
                    "Paçoca ficou tão orgulhoso que até esqueceu da pata molhada enquanto farejava o cheiro do jantar lá na frente.",
                },
              ],
            },
          },
        });

      case "side_quintal_tregua_cerbero":
        return new MissaoSecundaria({
          id: "side_quintal_tregua_cerbero",
          tituloFelino: "A Trégua do Cérbero",
          tituloHumano: "O Graveto Perdido do Chrono",
          nomeAliadoEpilogo: NOMES_ALIADOS_EPILOGO.side_quintal_tregua_cerbero,
          terreno: "quintal_do_cachorro",
          atoMinimoDesbloqueio: 4,
          npcId: "npc_chrono",
          objetivo: new ObjetivoInteracaoNpc({
            missaoId: "side_quintal_tregua_cerbero",
            descricaoFelina:
              "Selar o Pacto do Cetro de Madeira com Chrono na cerca antes do Ato V.",
            descricaoHumana:
              "Ajudar Chrono a recuperar seu graveto favorito do lado de fora do portão.",
          }),
          recompensa: {
            titulo: TITULOS_MISSOES_SECUNDARIAS.side_quintal_tregua_cerbero,
            curaTotalEsquadrao: true,
            ativaTreguaChrono: true,
          },
          cenas: {
            abertura: {
              titulo: "A Trégua do Cérbero",
              subtitulo: "Quintal do Cachorro · Chrono",
              falas: [
                {
                  falante: "Chrono",
                  papel: "O Cérbero da Cerca",
                  npcId: "npc_chrono",
                  expressao: "dramatico",
                  tituloFelino: "O Cérbero da Cerca",
                  tituloHumano: "Cachorro Animado do Portão",
                  textoFelino:
                    "GRRR-AU!! O Cérbero da Cerca encara {nomeLider} junto ao portão — mas seus olhos fuzilam um vaso caído na calçada!",
                  textoHumano:
                    "Chrono está latindo animado atrás da grade olhando desesperado pra baixo de um vaso do lado de fora.",
                  opcoesResposta: [
                    {
                      id: "aceitar_tregua_cerbero",
                      rotulo: "Aproximar-se da cerca!",
                      efeito: "aceitar_missao",
                    },
                    {
                      id: "recusar_tregua_cerbero",
                      rotulo: "Agora não",
                      efeito: "recusar_missao",
                    },
                  ],
                },
              ],
            },
            sequenciaInterativa: {
              titulo: "O Pacto do Cetro de Madeira",
              subtitulo: "Quintal do Cachorro · 3 Batidas",
              falas: [
                {
                  falante: "Chrono",
                  papel: "O Cérbero da Cerca",
                  npcId: "npc_chrono",
                  expressao: "dramatico",
                  tituloFelino: "O Cérbero da Cerca",
                  tituloHumano: "Cachorro Animado do Portão",
                  textoFelino:
                    "GRRR-AU!! O Cérbero da Cerca bloqueia a fronteira com um trovão canino!",
                  textoHumano:
                    "Chrono está latindo animado atrás do portão olhando desesperado pra baixo de um vaso.",
                  opcoesResposta: [
                    {
                      id: "chrono_batida1_anime",
                      rotulo: "Arrepiar o pelo com olhar de anime",
                      efeito: "avancar",
                      reacaoImediata: {
                        falante: "Chrono",
                        papel: "O Cérbero da Cerca",
                        npcId: "npc_chrono",
                        expressao: "neutro",
                        tituloFelino: "O Cérbero da Cerca",
                        tituloHumano: "Cachorro Animado do Portão",
                        textoFelino:
                          "A-au? A fera recua um passo e tomba a cabeça confusa diante da aura de {nomeLider}!",
                        textoHumano:
                          "Chrono tombou a cabecinha confuso achando que {nomeLider} virou uma bolinha fofa.",
                      },
                    },
                    {
                      id: "chrono_batida1_piscar",
                      rotulo: "Piscar devagar com pose digna",
                      efeito: "avancar",
                      reacaoImediata: {
                        falante: "Chrono",
                        papel: "O Cérbero da Cerca",
                        npcId: "npc_chrono",
                        expressao: "neutro",
                        tituloFelino: "O Cérbero da Cerca",
                        tituloHumano: "Cachorro Animado do Portão",
                        textoFelino:
                          "A diplomacia silenciosa acalma o trovão! O Cérbero fareja o vão da cerca curioso.",
                        textoHumano:
                          "Chrono parou de latir na hora e encostou o focinho na grade abanando o rabo.",
                      },
                    },
                    {
                      id: "chrono_batida1_tampinha",
                      rotulo: "Oferecer a tampinha brilhante do Rei Ronrom",
                      efeito: "avancar",
                      reacaoImediata: {
                        falante: "Chrono",
                        papel: "O Cérbero da Cerca",
                        npcId: "npc_chrono",
                        expressao: "feliz",
                        tituloFelino: "O Cérbero da Cerca",
                        tituloHumano: "Cachorro Animado do Portão",
                        textoFelino:
                          "ATCHIM! 'Isso não se come!!' O Cérbero cospe a Relíquia Real e aponta o focinho pro vaso!",
                        textoHumano:
                          "Chrono lambeu a tampinha, espirrou engraçado e voltou a olhar pro vaso todo risonho.",
                      },
                    },
                  ],
                },
                {
                  falante: "Narrador",
                  papel: "Crônica do Quarteirão",
                  npcId: "npc_chrono",
                  expressao: "neutro",
                  tituloFelino: "O Segredo do Cérbero",
                  tituloHumano: "Debaixo do Vaso",
                  textoFelino:
                    "Entre as sombras da cerca reluz o lendário Cetro de Madeira da Fera...",
                  textoHumano:
                    "O graveto favorito do Chrono ficou entalado do lado de fora do portão!",
                  opcoesResposta: [
                    {
                      id: "chrono_batida2_empurrar",
                      rotulo: 'Empurrar o "Cetro de Madeira" com a patinha pro lado do Chrono',
                      efeito: "avancar",
                      reacaoImediata: {
                        falante: "Chrono",
                        papel: "O Cérbero da Cerca",
                        npcId: "npc_chrono",
                        expressao: "feliz",
                        tituloFelino: "O Cérbero da Cerca",
                        tituloHumano: "Cachorro Animado do Portão",
                        textoFelino:
                          "AU-AU-AU!! A fera executa um giro sagrado de euforia quase derrubando a própria fortaleza!",
                        textoHumano:
                          "Chrono fez uma pirueta de alegria quase derrubando a casinha de tanto abanar o rabo!",
                      },
                    },
                    {
                      id: "chrono_batida2_profecia",
                      rotulo: "Miar exigindo passagem em nome da Profecia",
                      efeito: "loop_fala",
                      reacaoImediata: {
                        falante: "Chrono",
                        papel: "O Cérbero da Cerca",
                        npcId: "npc_chrono",
                        expressao: "feliz",
                        tituloFelino: "O Cérbero da Cerca",
                        tituloHumano: "Cachorro Animado do Portão",
                        textoFelino:
                          "AU-AU! BRINCA COMIGO! (O Cérbero interpretou a profecia como convite para pega-pega!)",
                        textoHumano:
                          "Chrono pulou feliz achando que era brincadeira e voltou a apontar o graveto entalado.",
                      },
                    },
                  ],
                },
                {
                  falante: "Chrono",
                  papel: "O Cérbero da Cerca",
                  npcId: "npc_chrono",
                  expressao: "feliz",
                  tituloFelino: "O Cérbero da Cerca",
                  tituloHumano: "Cachorro Animado do Portão",
                  textoFelino:
                    "O Cérbero deposita o Cetro babado diante de {nomeLider}: 'Don Bigode vigia... mas no primeiro trovão, fingirei fúria e pouparei vocês!'",
                  textoHumano:
                    "Chrono encostou o graveto todo babado na grade olhando com cara de melhor amigo.",
                  opcoesResposta: [
                    {
                      id: "chrono_batida3_pacto",
                      rotulo: "Bater a patinha no graveto (Pacto Selado)",
                      efeito: "avancar",
                    },
                    {
                      id: "chrono_batida3_ronronar",
                      rotulo: "Ronronar solenemente e acenar com o rabo",
                      efeito: "avancar",
                    },
                  ],
                },
              ],
            },
            desfecho: {
              titulo: "Pacto da Cerca Selado!",
              subtitulo: "Causo Concluído · 1º Latido Amigável Ativo no Ato V",
              falas: [
                {
                  falante: "Chrono",
                  papel: "Aliado da Cerca",
                  npcId: "npc_chrono",
                  expressao: "feliz",
                  tituloFelino: "Aliado da Cerca",
                  tituloHumano: "Melhor Amigo do Portão",
                  textoFelino:
                    "AU-AU! Pacto selado, {nomeLider}! Na Rodada 2 contra Don Bigode, a Infantaria do seu bando estará protegida do meu primeiro trovão!",
                  textoHumano:
                    "Chrono deu uma piscadinha abanando o rabo com o graveto na boca — o grupo todo descansou tranquilo antes do desafio final.",
                },
              ],
            },
          },
        });
    }
  }

  /**
   * Esquadrão oficial `9601–9603` de `side_grama_desforra_varal` (4v3 ágil,
   * 100% dentro das 13 combinações Raça × Classe blindadas).
   */
  public static criarEsquadraoDesforraVaral(rng: GeradorAleatorio = Math.random): Esquadrao {
    return new Esquadrao("Guarda do Varal (Treino)", [
      new FortalezaDeLata({
        id: 9601,
        nome: "Capitão Lata-Velha",
        raca: RACAS_GATO.maine_coon,
        posicaoInicial: "infantaria",
        npcId: "npc_capitao_lata",
        geradorAleatorio: rng,
      }),
      new NinjaDoTelhado({
        id: 9602,
        nome: "Cabo Pregador",
        raca: RACAS_GATO.vira_lata,
        posicaoInicial: "infantaria",
        geradorAleatorio: rng,
      }),
      new SacerdoteDoSache({
        id: 9603,
        nome: "Irmã Mingau",
        raca: RACAS_GATO.persa,
        posicaoInicial: "retaguarda",
        geradorAleatorio: rng,
      }),
    ]);
  }

  /**
   * Deriva os títulos permanentes das Missões Secundárias concluídas (`1:1` com `manifest.json`),
   * incluindo o meta-título supremo **"Lenda do Quarteirão"** ao completar `5/5`.
   */
  public static obterTitulosDesbloqueados(
    concluidas: readonly CodigoMissaoSecundaria[]
  ): readonly string[] {
    const conjunto = new Set(concluidas);
    const titulos: string[] = [];

    for (const codigo of CODIGOS_MISSOES_SECUNDARIAS) {
      if (conjunto.has(codigo)) {
        titulos.push(TITULOS_MISSOES_SECUNDARIAS[codigo]);
      }
    }

    if (titulos.length === CODIGOS_MISSOES_SECUNDARIAS.length) {
      titulos.push(META_TITULO_MISSOES);
    }

    return titulos;
  }

  /**
   * Gera as falas bônus progressivas do Epílogo (*Macarrão com Sardinha* — Módulo `05` §2.3/§2.4):
   * - `0/5`: `[]`
   * - `1–4/5`: `1` fala com os vizinhos ajudados espiando no portão (`{listaAliados}` já preenchida)
   * - `5/5`: `2` falas (*Festa do Portão* — Mestre Malhado + coro + Chrono)
   */
  public static obterFalasBonusEpilogo(
    concluidas: readonly CodigoMissaoSecundaria[]
  ): readonly FalaDialogo[] {
    const conjunto = new Set(concluidas);
    const codigosOrdenados = CODIGOS_MISSOES_SECUNDARIAS.filter((codigo) => conjunto.has(codigo));

    if (codigosOrdenados.length === 0) {
      return [];
    }

    if (codigosOrdenados.length < CODIGOS_MISSOES_SECUNDARIAS.length) {
      const listaAliados = formatarListaAliadosPortugues(
        codigosOrdenados.map((codigo) => NOMES_ALIADOS_EPILOGO[codigo])
      );
      return [
        {
          falante: "Vizinhança do Quarteirão",
          papel: "Aliados Conquistados",
          textoFelino: `Das sombras do portão, os aliados conquistados pelo caminho — ${listaAliados} — surgem em silêncio reverente... todos atraídos pelo Aroma Proibido!`,
          textoHumano: `No portão entreaberto, os outros bichinhos que você ajudou (${listaAliados}) botaram a cabecinha pra fora farejando o cheiro do macarrão com sardinha.`,
        },
      ];
    }

    return [
      {
        falante: "Mestre Malhado",
        papel: "Festa do Portão (5/5 Causos!)",
        npcId: "npc_mestre_malhado",
        expressao: "feliz",
        tituloFelino: "Sensei do Templo do Ferro",
        tituloHumano: "A Turma Toda do Bairro",
        textoFelino:
          "Mestre Malhado, Capitão Lata-Velha, Sombra de Veludo e General Paçoca escalam o muro em formação lendária: 'CARBOIDRATO COM SARDINHA É PÓS-TREINO!!'",
        textoHumano:
          "A turma inteira do bairro apareceu empoleirada no muro olhando a cozinha — e a criança riu gritando: 'Mãe, traz mais pratinhos que veio a vizinhança toda!'",
      },
      {
        falante: "Chrono",
        papel: "Cérbero da Paz",
        npcId: "npc_chrono",
        expressao: "feliz",
        tituloFelino: "Cérbero da Paz",
        tituloHumano: "Melhor Amigo do Portão",
        textoFelino:
          "Até o temível Cérbero Chrono ergue o focinho sobre a cerca com seu Cetro de Madeira, celebrando a Era da Paz do Quarteirão!",
        textoHumano:
          "Chrono colocou as patas na grade abanando o rabo tão forte que parecia um ventilador esperando cair um macarrãozinho.",
      },
    ];
  }
}
