import { describe, expect, it } from "vitest";
import manifestJson from "../public/assets/manifest.json";
import {
  ArmazenamentoMemoria,
  GerenciadorJogo,
  PersistenciaService,
} from "../src/application";
import {
  CavaleiroSombrioDoBeco,
  Gato,
  GatoChefe,
  GuerreiroDaLuzDePoste,
  MagoNegroDeCaldeirao,
  NinjaDoTelhado,
  RACAS_GATO,
  SacerdoteDoSache,
  ehCombinacaoRacaClasseValida,
} from "../src/domain/entities";
import { BatalhaInvalidaError, ValidacaoDominioError } from "../src/domain/exceptions";
import { PETISCOS_RELIQUIA } from "../src/domain/items";
import { PLANTA_BAIRRO_PADRAO, PlantaBairro } from "../src/domain/map";
import {
  FabricaMinigames,
  type CodigoMinigame,
  type RankMinigame,
  type ResultadoMinigame,
} from "../src/domain/minigames";
import {
  ATOS_CAMPANHA,
  CENA_AVISO_PRE_CHEFE,
  EPILOGO_DONO_CAMPANHA,
  ModoCampanhaCidade,
} from "../src/domain/modes";
import { BancoDialogos, CENA_FUGA_PRA_VARANDA } from "../src/domain/narrative";
import {
  BONUS_PRE_LUTA_GUARDA_DE_LATA,
  CODIGOS_MISSOES_SECUNDARIAS,
  FabricaMissoesSecundarias,
  GerenciadorMissoes,
  META_TITULO_MISSOES,
  ObjetivoCombateTatico,
  ObjetivoInteracaoNpc,
  ObjetivoMinigame,
  TITULOS_MISSOES_SECUNDARIAS,
} from "../src/domain/quests";

function criarQuartetoForte(rng = () => 0.99): Gato[] {
  return [
    new GuerreiroDaLuzDePoste({
      id: 201,
      nome: "Arthur de Poste",
      raca: RACAS_GATO.vira_lata,
      bonusAtaque: 85,
      posicaoInicial: "infantaria",
      geradorAleatorio: rng,
    }),
    new NinjaDoTelhado({
      id: 202,
      nome: "Kuro da Telha",
      raca: RACAS_GATO.siames,
      posicaoInicial: "infantaria",
      geradorAleatorio: rng,
    }),
    new MagoNegroDeCaldeirao({
      id: 203,
      nome: "Morgana Caldeirão",
      raca: RACAS_GATO.sphynx,
      nivelAzar: 35,
      posicaoInicial: "retaguarda",
      geradorAleatorio: rng,
    }),
    new SacerdoteDoSache({
      id: 204,
      nome: "Frei Mingau",
      raca: RACAS_GATO.persa,
      posicaoInicial: "retaguarda",
      geradorAleatorio: rng,
    }),
  ];
}

function criarResultadoMinigameFake(
  minigameId: CodigoMinigame,
  rank: RankMinigame
): ResultadoMinigame {
  const def = FabricaMinigames.obterDefinicao(minigameId);
  const pontuacao =
    rank === "S" ? def.limiarRankS + 10 : rank === "A" ? def.limiarRankA + 10 : 100;
  return {
    minigameId,
    pontuacao,
    rank,
    maiorCombo: 6,
    novoRecorde: true,
    tituloDesbloqueado: rank === "S" ? def.tituloRankS : null,
    bonusPreLuta: FabricaMinigames.obterBonusPreLuta(minigameId, rank),
    acertosPerfeitos: 5,
    acertosBons: 2,
    erros: 0,
    mensagemFinalFelina: "Miau!",
    mensagemFinalHumana: "Fim!",
  };
}

function vencerAtosAte(campanha: ModoCampanhaCidade, alvoAtos: number): void {
  while (campanha.atosConcluidos < alvoAtos) {
    const batalha = campanha.iniciarProximoAto();
    batalha.simularBatalhaCompleta(25);
    expect(batalha.ladoVencedor).toBe("A");
    const res = campanha.concluirAtoAtual();
    expect(res.venceu).toBe(true);
    if (!res.campanhaConcluida) {
      campanha.escolherReliquia(campanha.opcoesDraftAtual[0]!.codigo);
      campanha.retornarAoMapaAposAto();
    }
  }
}

describe("Missões Secundárias (src/domain/quests/*) & Campanha DQ3 (Passo 4.3)", () => {
  it("valida as 3 subclasses polimórficas de ObjetivoMissao e sincroniza 5 side_* + 6 títulos com manifest.json e PlantaBairro", () => {
    const objMini = new ObjetivoMinigame({
      minigameId: "mini_treino_malhado",
      descricaoFelina: "Treinar",
      descricaoHumana: "Treinar",
    });
    // Recorde do Menu Principal (naCampanhaAtual: false) é IGNORADO!
    expect(
      objMini.avaliarEvento({
        tipo: "minigame_concluido",
        minigameId: "mini_treino_malhado",
        rank: "S",
        naCampanhaAtual: false,
      })
    ).toBe(false);
    expect(objMini.concluido).toBe(false);
    // Rank B na campanha não fecha objetivo Rank A+
    expect(
      objMini.avaliarEvento({
        tipo: "minigame_concluido",
        minigameId: "mini_treino_malhado",
        rank: "B",
        naCampanhaAtual: true,
      })
    ).toBe(false);
    // Rank A fecha sem destaqueExtra; Rank S promove destaqueExtra = true
    expect(
      objMini.avaliarEvento({
        tipo: "minigame_concluido",
        minigameId: "mini_treino_malhado",
        rank: "A",
        naCampanhaAtual: true,
      })
    ).toBe(true);
    expect(objMini.destaqueExtra).toBe(false);
    expect(
      objMini.avaliarEvento({
        tipo: "minigame_concluido",
        minigameId: "mini_treino_malhado",
        rank: "S",
        naCampanhaAtual: true,
      })
    ).toBe(true);
    expect(objMini.destaqueExtra).toBe(true);
    objMini.reiniciar();
    expect(objMini.concluido).toBe(false);
    expect(objMini.rankAlcancado).toBeNull();

    const objCombate = new ObjetivoCombateTatico({
      missaoId: "side_grama_desforra_varal",
      elementoObrigatorioId: "carne_no_varal",
      descricaoFelina: "Varal",
      descricaoHumana: "Varal",
    });
    expect(
      objCombate.avaliarEvento({
        tipo: "combate_opcional_concluido",
        missaoId: "side_grama_desforra_varal",
        venceu: true,
        elementosUsadosPeloJogador: ["arvore_da_praca"],
        aliadosCaidos: 0,
      })
    ).toBe(false);
    expect(
      objCombate.avaliarEvento({
        tipo: "combate_opcional_concluido",
        missaoId: "side_grama_desforra_varal",
        venceu: false,
        elementosUsadosPeloJogador: ["carne_no_varal"],
        aliadosCaidos: 4,
      })
    ).toBe(false);
    expect(
      objCombate.avaliarEvento({
        tipo: "combate_opcional_concluido",
        missaoId: "side_grama_desforra_varal",
        venceu: true,
        elementosUsadosPeloJogador: ["carne_no_varal"],
        aliadosCaidos: 0,
      })
    ).toBe(true);
    expect(objCombate.destaqueExtra).toBe(true);

    const objNpc = new ObjetivoInteracaoNpc({
      missaoId: "side_quintal_tregua_cerbero",
      descricaoFelina: "Chrono",
      descricaoHumana: "Chrono",
    });
    expect(
      objNpc.avaliarEvento({
        tipo: "interacao_narrativa_concluida",
        missaoId: "side_quintal_tregua_cerbero",
        etapaFinalAlcancada: false,
      })
    ).toBe(false);
    expect(
      objNpc.avaliarEvento({
        tipo: "interacao_narrativa_concluida",
        missaoId: "side_quintal_tregua_cerbero",
        etapaFinalAlcancada: true,
      })
    ).toBe(true);

    // Sincronização 1:1 com PlantaBairro e manifest.json["icones"]["titulosMapa"]
    const missoesNoMapa = new Set(
      PLANTA_BAIRRO_PADRAO.pontos
        .map((p) => p.missaoSecundariaId)
        .filter((id): id is NonNullable<typeof id> => id !== undefined)
    );
    expect(missoesNoMapa.size).toBe(5);
    for (const id of CODIGOS_MISSOES_SECUNDARIAS) {
      expect(missoesNoMapa.has(id)).toBe(true);
      expect(manifestJson.icones.titulosMapa).toHaveProperty(TITULOS_MISSOES_SECUNDARIAS[id]);
    }
    expect(manifestJson.icones.titulosMapa).toHaveProperty(META_TITULO_MISSOES);

    // Esquadrão 9601–9603 da Desforra do Varal 100% nas 13 combinações blindadas
    const esqVaral = FabricaMissoesSecundarias.criarEsquadraoDesforraVaral(() => 0.5);
    expect(esqVaral.membros.map((g) => g.id)).toEqual([9601, 9602, 9603]);
    for (const gato of esqVaral.membros) {
      expect(gato.codigoJob).not.toBeNull();
      expect(ehCombinacaoRacaClasseValida(gato.raca.codigo, gato.codigoJob!)).toBe(true);
    }
  });

  it("valida máquina de estados, pins de mapa e reconhecimento retroativo restrito à mesma Campanha", () => {
    const gm = new GerenciadorMissoes();
    const m1 = gm.obterMissao("side_rua_templo_ferro");
    expect(m1.estado).toBe("bloqueada");
    expect(m1.obterPinMapa()).toBe("oculto");
    expect(() => gm.aceitarMissao("side_rua_templo_ferro")).toThrow(ValidacaoDominioError);

    // Recorde do Menu Principal (naCampanhaAtual: false) NÃO conta para reconhecimento retroativo!
    gm.registrarEvento({
      tipo: "minigame_concluido",
      minigameId: "mini_treino_malhado",
      rank: "S",
      naCampanhaAtual: false,
    });
    expect(gm.jaCumpreRetroativamente("side_rua_templo_ferro")).toBe(false);

    // Desbloqueia pós-Ato I
    const novas = gm.atualizarDesbloqueios(1);
    expect(novas.map((m) => m.id)).toEqual(["side_rua_templo_ferro"]);
    expect(m1.obterPinMapa()).toBe("exclamacao_dourada");

    // Jogar Rank S dentro da mesma Campanha ANTES de falar com Mestre Malhado → retroativo!
    gm.registrarEvento({
      tipo: "minigame_concluido",
      minigameId: "mini_treino_malhado",
      rank: "S",
      naCampanhaAtual: true,
    });
    expect(gm.jaCumpreRetroativamente("side_rua_templo_ferro")).toBe(true);

    const aceite = gm.aceitarMissao("side_rua_templo_ferro");
    expect(aceite.reconhecidaRetroativamente).toBe(true);
    expect(aceite.rankRetroativo).toBe("S");
    expect(aceite.estado).toBe("pronta_para_entrega");
    expect(m1.obterPinMapa()).toBe("interrogacao_dourada");

    const entrega = gm.entregarMissao("side_rua_templo_ferro");
    expect(m1.estado).toBe("concluida");
    expect(m1.obterPinMapa()).toBe("concluida");
    expect(entrega.destaqueExtra).toBe(true);
    expect(entrega.rankConquistado).toBe("S");
    expect(entrega.cenaDesfecho.falas).toHaveLength(2); // desfecho base + bônus Rank S!
    expect(entrega.cenaDesfecho.falas[1]?.textoFelino).toContain("WHEY DE SARDINHA");
    expect(() => gm.entregarMissao("side_rua_templo_ferro")).toThrow(ValidacaoDominioError);

    // Missão sem retroatividade entra em "ativa" (pin azul)
    gm.atualizarDesbloqueios(3);
    const aceiteOpera = gm.aceitarMissao("side_baldio_opera_rival");
    expect(aceiteOpera.estado).toBe("ativa");
    expect(gm.obterMissao("side_baldio_opera_rival").obterPinMapa()).toBe("exclamacao_azul");
    expect(() => gm.entregarMissao("side_baldio_opera_rival")).toThrow(ValidacaoDominioError);
  });

  it("valida Prólogo DQ3, formações escaladas dos 5 Atos (sem Kuro do Muro e sem spoiler de Oncinha) e troca na Taverna sem duplicar Relíquias", () => {
    const [lider, c2, c3, c4] = criarQuartetoForte();
    const extra = new CavaleiroSombrioDoBeco({
      id: 205,
      nome: "Pantera Carmesim",
      raca: RACAS_GATO.bombaim,
      posicaoInicial: "infantaria",
      geradorAleatorio: () => 0.99,
    });

    // Tamanhos inválidos rejeitados
    expect(() => new ModoCampanhaCidade({ gatosIniciais: [] })).toThrow(ValidacaoDominioError);
    expect(() => new ModoCampanhaCidade({ gatosIniciais: [lider!, c2!] })).toThrow(
      ValidacaoDominioError
    );
    expect(() => new ModoCampanhaCidade({ gatosIniciais: [lider!, c2!, c3!] })).toThrow(
      ValidacaoDominioError
    );

    const campanha = new ModoCampanhaCidade({
      gatosIniciais: [lider!],
      geradorAleatorio: () => 0.1,
    });
    expect(campanha.estado).toBe("prologo_varanda");
    expect(campanha.quartetoMontado).toBe(false);
    expect(campanha.exploracao.tamanhoEsquadrao).toBe(1);
    expect(() => campanha.recrutarNaTaverna(c2!)).toThrow(ValidacaoDominioError);

    // Audiência com Rei Ronrom I (tampinha simbólica, zero nova PetiscoReliquia)
    campanha.concluirAudienciaRei();
    expect(campanha.estado).toBe("prologo_taverna");
    expect(campanha.temTampinhaBrilhante).toBe(true);
    expect(campanha.reliquiasAdquiridas).toHaveLength(0);

    // Recruta 3 aliados um a um → ao 4º abre exploracao_bairro e filinha=4
    expect(campanha.recrutarNaTaverna(c2!)).toBe("prologo_taverna");
    expect(campanha.recrutarNaTaverna(c3!)).toBe("prologo_taverna");
    expect(campanha.recrutarNaTaverna(c4!)).toBe("exploracao_bairro");
    expect(campanha.quartetoMontado).toBe(true);
    expect(campanha.exploracao.tamanhoEsquadrao).toBe(4);
    expect(
      campanha.exploracao
        .obterEstadoBarreiras(campanha.obterProgressoMapa())
        .filter((b) => b.grupoLogico === "BAR_01")
        .every((b) => !b.bloqueada)
    ).toBe(true);

    // Confirma formações escaladas & nomes canônicos dos 5 Atos
    const ato1Inimigos = ATOS_CAMPANHA[0]!.criarInimigos(() => 0.5).membros;
    expect(ato1Inimigos).toHaveLength(3);
    expect(ato1Inimigos.map((g) => g.nome)).toContain("Faísca do Muro");

    const ato2Inimigos = ATOS_CAMPANHA[1]!.criarInimigos(() => 0.5).membros;
    expect(ato2Inimigos).toHaveLength(4);
    expect(ato2Inimigos.map((g) => g.nome)).toContain("Cabo Pregador");

    const ato3Inimigos = ATOS_CAMPANHA[2]!.criarInimigos(() => 0.5).membros;
    expect(ato3Inimigos.map((g) => g.nome)).toContain("Garras da Meia-Noite");
    expect(ato3Inimigos.map((g) => g.nome)).not.toContain("Kuro do Muro");

    const ato4Inimigos = ATOS_CAMPANHA[3]!.criarInimigos(() => 0.5).membros;
    expect(ato4Inimigos).toHaveLength(4);

    const ato5Inimigos = ATOS_CAMPANHA[4]!.criarInimigos(() => 0.5).membros;
    expect(ato5Inimigos).toHaveLength(3);
    expect(ato5Inimigos[0]).toBeInstanceOf(GatoChefe);
    expect(
      ATOS_CAMPANHA[4]!.cenaAbertura.falas.every(
        (f) =>
          !f.textoHumano.includes("Maine Coon bem peludo") &&
          !f.textoHumano.toLowerCase().includes("oncinha")
      )
    ).toBe(true);

    // Todas as unidades jogáveis inimigas nas 13 combinações blindadas
    for (const ato of ATOS_CAMPANHA) {
      for (const inimigo of ato.criarInimigos(() => 0.5).membros) {
        if (inimigo.codigoJob !== null) {
          expect(ehCombinacaoRacaClasseValida(inimigo.raca.codigo, inimigo.codigoJob)).toBe(true);
        }
      }
    }

    // Não permite pular para Ato II antes do Ato I
    expect(() => campanha.iniciarAto(2)).toThrow(BatalhaInvalidaError);

    // Vence Ato I, escolhe uma relíquia conhecida (ou primeira do draft) e troca na Taverna 2×
    const b1 = campanha.iniciarAto(1);
    b1.simularBatalhaCompleta(25);
    campanha.concluirAtoAtual();
    const reliquia = campanha.opcoesDraftAtual[0]!;
    campanha.escolherReliquia(reliquia.codigo);
    campanha.retornarAoMapaAposAto();

    const forcaBaseExtra = extra.forca;
    const bonusForcaReliquia = PETISCOS_RELIQUIA[reliquia.codigo].bonusAtributos.forca ?? 0;
    const vidaMaxBaseExtra = extra.vidaMaxima;
    const bonusVidaReliquia = PETISCOS_RELIQUIA[reliquia.codigo].bonusAtributos.vidaMaxima ?? 0;

    // Entra na Taverna -> recebe relíquia 1×
    const saiu = campanha.trocarMembroNaTaverna(c2!.id, extra);
    expect(saiu.id).toBe(c2!.id);
    expect(extra.forca).toBe(forcaBaseExtra + bonusForcaReliquia);
    expect(extra.vidaMaxima).toBe(vidaMaxBaseExtra + bonusVidaReliquia);

    // Sai e entra novamente com a MESMA instância -> NÃO duplica bônus!
    campanha.trocarMembroNaTaverna(extra.id, saiu);
    campanha.trocarMembroNaTaverna(saiu.id, extra);
    expect(extra.forca).toBe(forcaBaseExtra + bonusForcaReliquia);
    expect(extra.vidaMaxima).toBe(vidaMaxBaseExtra + bonusVidaReliquia);
  });

  it("executa Fuga pra Varanda sem Game Over punitivo (retorna a R1 com 100% HP e mantém relíquias)", () => {
    const fracos = [
      new SacerdoteDoSache({ id: 301, nome: "A", raca: RACAS_GATO.persa, geradorAleatorio: () => 0.99 }),
      new MagoNegroDeCaldeirao({ id: 302, nome: "B", raca: RACAS_GATO.persa, geradorAleatorio: () => 0.99 }),
      new SacerdoteDoSache({ id: 303, nome: "C", raca: RACAS_GATO.sphynx, geradorAleatorio: () => 0.99 }),
      new MagoNegroDeCaldeirao({ id: 304, nome: "D", raca: RACAS_GATO.siames, geradorAleatorio: () => 0.99 }),
    ];
    const campanha = new ModoCampanhaCidade({
      gatosIniciais: fracos,
      geradorAleatorio: () => 0.99,
    });
    // Move líder para longe da varanda
    campanha.exploracao.moverPorVetor(1, 0, 1.0, campanha.obterProgressoMapa());
    expect(campanha.exploracao.posicaoLider.x).toBeGreaterThan(PlantaBairro.PONTO_SPAWN_VARANDA.x);

    const b1 = campanha.iniciarAto(1);
    // Jogador só fica em AFIAR_GARRAS até cair no Ato I
    while (!b1.encerrada) {
      if (b1.ehTurnoDeIA()) {
        b1.executarTurnoIA();
      } else {
        b1.executarComando({ tipo: "AFIAR_GARRAS", atorId: b1.gatoDaVez!.id });
      }
    }
    expect(b1.ladoVencedor).toBe("B");

    const res = campanha.concluirAtoAtual();
    expect(res.venceu).toBe(false);
    expect(res.fugiuParaVaranda).toBe(true);
    expect(res.cena).toBe(CENA_FUGA_PRA_VARANDA);
    expect(campanha.estado).toBe("exploracao_bairro");
    expect(campanha.fugasParaVaranda).toBe(1);
    expect(campanha.exploracao.posicaoLider).toEqual(PlantaBairro.PONTO_SPAWN_VARANDA);
    expect(
      campanha.exploracao.obterInteracaoProxima(campanha.obterProgressoMapa(), "felina")?.pontoId
    ).toBe("R1");
    expect(campanha.esquadraoJogador.membros.every((g) => g.vida === g.vidaMaxima)).toBe(true);
  });

  it("gerencia slot único bonusPreLutaAtivo (substituir/manter) e aplica turnosEfetivos + 1 pré-Rodada 1", () => {
    const campanha = new ModoCampanhaCidade({
      gatosIniciais: criarQuartetoForte(),
      geradorAleatorio: () => 0.5,
    });
    vencerAtosAte(campanha, 1);

    // Minigame de território bloqueado (Ato II+) lança erro na Campanha
    expect(() =>
      campanha.registrarResultadoMinigameNaCampanha(
        criarResultadoMinigameFake("mini_vigilia_soneca", "A")
      )
    ).toThrow(ValidacaoDominioError);

    // 1º bônus ocupa o slot livre: Shape em Dia Rank S (Fúria 2 turnos efetivos em todo o esquadrão)
    const rTreino = campanha.registrarResultadoMinigameNaCampanha(
      criarResultadoMinigameFake("mini_treino_malhado", "A")
    );
    expect(rTreino.bonusStatus.aplicado).toBe(true);
    expect(rTreino.bonusStatus.precisaDecisao).toBe(false);
    expect(campanha.bonusPreLutaAtivo?.origemId).toBe("mini_treino_malhado");

    // 2º bônus com slot ocupado pede decisão (nunca empilha!)
    const rCorrida = campanha.registrarResultadoMinigameNaCampanha(
      criarResultadoMinigameFake("mini_corrida_latas", "S")
    );
    expect(rCorrida.bonusStatus.aplicado).toBe(false);
    expect(rCorrida.bonusStatus.precisaDecisao).toBe(true);
    expect(campanha.bonusPreLutaPendente?.origemId).toBe("mini_corrida_latas");

    // Decidir "manter" preserva Shape em Dia (Rank A = Fúria 1 turno efetivo na Infantaria)
    campanha.resolverBonusPreLutaPendente("manter");
    expect(campanha.bonusPreLutaAtivo?.origemId).toBe("mini_treino_malhado");
    expect(campanha.bonusPreLutaPendente).toBeNull();

    // Inicia Ato II → bônus é consumido e aplicado com duracao = turnosEfetivos + 1 = 2!
    const b2 = campanha.iniciarAto(2);
    expect(campanha.bonusPreLutaAtivo).toBeNull();

    // Mesmo o gato mais rápido (Kuro Siamês, Infantaria, já passou por processarInicioTurno da Rodada 1!)
    // DEVE manter `furia` ativa durante seu turno da Rodada 1 (2 -> 1)!
    const kuro = b2.esquadraoA.membros.find((g) => g.id === 202)!;
    const furiaKuro = kuro.efeitos.find((e) => e.id === "furia");
    expect(furiaKuro).toBeDefined();
    expect(furiaKuro!.turnosRestantes).toBeGreaterThanOrEqual(1);

    // Arthur (Infantaria, ainda não agiu na Rodada 1) está com 2 turnos antes do seu tick (ou 1 se já agiu)
    const arthur = b2.esquadraoA.membros.find((g) => g.id === 201)!;
    expect(arthur.efeitos.some((e) => e.id === "furia")).toBe(true);

    // E depois de todos agirem na Rodada 1 e Kuro abrir a Rodada 2, o buff de 1 turno efetivo expira!
    while (b2.rodadaAtual === 1 && !b2.encerrada) {
      b2.executarComando({ tipo: "AFIAR_GARRAS", atorId: b2.gatoDaVez!.id });
    }
    if (!b2.encerrada && b2.gatoDaVez?.id === kuro.id) {
      expect(kuro.efeitos.some((e) => e.id === "furia")).toBe(false);
    }
  });

  it("aplica regra especial de side_grama_desforra_varal (zero Fuga pra Varanda + restaura HP pré-treino + Guarda de Lata)", () => {
    const campanha = new ModoCampanhaCidade({
      gatosIniciais: criarQuartetoForte(),
      geradorAleatorio: () => 0.99,
    });
    vencerAtosAte(campanha, 2);

    // Garante um bônus pré-luta no slot para provar que o treino NÃO o consome
    campanha.oferecerBonusPreLuta(FabricaMinigames.obterBonusPreLuta("mini_corrida_latas", "B"));

    // Restaura esquadrão e aplica dano controlado pré-treino em Arthur para verificar restauração exata (Memento sem set vida)
    for (const g of campanha.esquadraoJogador.membros) {
      g.restaurarParaNovaBatalha();
    }
    const arthur = campanha.esquadraoJogador.membros[0]!;
    arthur.receberDano(15, { ignorarDefesa: true });
    const hpPreTreino = arthur.vida;

    campanha.aceitarMissaoSecundaria("side_grama_desforra_varal");

    // Tentativa 1: DERROTA no treino → zero Fuga pra Varanda e restaura HP pré-treino exato!
    const treinoDerrota = campanha.iniciarCombateMissaoDesforraVaral();
    expect(campanha.estado).toBe("em_batalha_missao");
    expect(treinoDerrota.esquadraoB.membros.map((g) => g.id)).toEqual([9601, 9602, 9603]);
    while (!treinoDerrota.encerrada) {
      const atual = treinoDerrota.gatoDaVez!;
      if (treinoDerrota.obterControladorDoGato(atual.id) === "ia") {
        treinoDerrota.executarTurnoIA();
      } else {
        treinoDerrota.executarComando({ tipo: "AFIAR_GARRAS", atorId: atual.id });
      }
    }
    expect(treinoDerrota.ladoVencedor).toBe("B");
    const resDerrota = campanha.concluirCombateMissaoDesforraVaral();
    expect(resDerrota.venceuCombate).toBe(false);
    expect(resDerrota.objetivoCumprido).toBe(false);
    expect(resDerrota.hpPreTreinoRestaurado).toBe(true);
    expect(campanha.fugasParaVaranda).toBe(0);
    expect(arthur.vida).toBe(hpPreTreino);
    expect(campanha.missoes.obterMissao("side_grama_desforra_varal").estado).toBe("ativa");
    expect(campanha.bonusPreLutaAtivo?.origemId).toBe("mini_corrida_latas"); // preservado!

    // Tentativa 2: vence SEM pegar carne_no_varal → restaura HP pré-treino, missão segue ativa, zero Fuga!
    const treino1 = campanha.iniciarCombateMissaoDesforraVaral();
    expect(campanha.estado).toBe("em_batalha_missao");
    while (!treino1.encerrada) {
      const atual = treino1.gatoDaVez!;
      if (treino1.obterControladorDoGato(atual.id) === "ia") {
        treino1.executarTurnoIA();
      } else {
        const alvo = treino1.esquadraoB.listarAlvosValidos(atual)[0]!;
        if (atual.id === arthur.id && atual.especialPronto) {
          treino1.executarComando({ tipo: "ESPECIAL", atorId: atual.id, alvoId: alvo.id });
        } else {
          treino1.executarComando({ tipo: "ATACAR", atorId: atual.id, alvoId: alvo.id });
        }
      }
    }
    expect(treino1.ladoVencedor).toBe("A");

    const resFalha = campanha.concluirCombateMissaoDesforraVaral();
    expect(resFalha.venceuCombate).toBe(true);
    expect(resFalha.conquistouVaral).toBe(false);
    expect(resFalha.objetivoCumprido).toBe(false);
    expect(resFalha.hpPreTreinoRestaurado).toBe(true);
    expect(campanha.fugasParaVaranda).toBe(0);
    expect(arthur.vida).toBe(hpPreTreino);
    expect(campanha.missoes.obterMissao("side_grama_desforra_varal").estado).toBe("ativa");
    expect(campanha.bonusPreLutaAtivo?.origemId).toBe("mini_corrida_latas"); // preservado!

    // Tentativa 3: conquista carne_no_varal E vence → entrega imediata + Cura Total + Guarda de Lata!
    const treino2 = campanha.iniciarCombateMissaoDesforraVaral();
    let pegouVaral = false;
    while (!treino2.encerrada) {
      const atual = treino2.gatoDaVez!;
      if (treino2.obterControladorDoGato(atual.id) === "ia") {
        treino2.executarTurnoIA();
      } else if (!pegouVaral) {
        treino2.executarComando({
          tipo: "EXPLORAR_CENARIO",
          atorId: atual.id,
          elementoId: "carne_no_varal",
        });
        pegouVaral = true;
      } else {
        const alvo = treino2.esquadraoB.listarAlvosValidos(atual)[0]!;
        if (atual.id === arthur.id && atual.especialPronto) {
          treino2.executarComando({ tipo: "ESPECIAL", atorId: atual.id, alvoId: alvo.id });
        } else {
          treino2.executarComando({ tipo: "ATACAR", atorId: atual.id, alvoId: alvo.id });
        }
      }
    }

    const resSucesso = campanha.concluirCombateMissaoDesforraVaral({
      substituirBonusSeOcupado: true,
    });
    expect(resSucesso.objetivoCumprido).toBe(true);
    expect(resSucesso.conquistouVaral).toBe(true);
    expect(campanha.missoes.obterMissao("side_grama_desforra_varal").concluida).toBe(true);
    expect(arthur.vida).toBe(arthur.vidaMaxima); // Cura Total Cortesia!
    expect(campanha.bonusPreLutaAtivo).toEqual(BONUS_PRE_LUTA_GUARDA_DE_LATA);
  });

  it("valida Trégua do Cérbero (3 batidas + Rodada 2 protegida no Ato V) e Epílogo progressivo 0 / 1–4 / 5/5 (Festa do Portão)", () => {
    // 0/5 falas bônus
    expect(FabricaMissoesSecundarias.obterFalasBonusEpilogo([])).toHaveLength(0);
    // 1–4/5 falas bônus (1 fala listando aliados)
    const parcial = FabricaMissoesSecundarias.obterFalasBonusEpilogo([
      "side_rua_templo_ferro",
      "side_quintal_tregua_cerbero",
    ]);
    expect(parcial).toHaveLength(1);
    expect(parcial[0]?.textoFelino).toContain("Mestre Malhado e Chrono");
    // 5/5 falas bônus (2 falas — Festa do Portão)
    const festa = FabricaMissoesSecundarias.obterFalasBonusEpilogo(CODIGOS_MISSOES_SECUNDARIAS);
    expect(festa).toHaveLength(2);
    expect(festa[0]?.textoFelino).toContain("CARBOIDRATO COM SARDINHA É PÓS-TREINO!!");
    expect(festa[1]?.npcId).toBe("npc_chrono");

    // Testa sequência de 3 batidas Like a Dragon com loop na Batida 2 via SessaoDialogo
    const missaoChrono = FabricaMissoesSecundarias.criarPorId("side_quintal_tregua_cerbero");
    const sessao = BancoDialogos.criarSessao(missaoChrono.cenas.sequenciaInterativa!, {
      nomeLider: "Arthur de Poste",
    });
    expect(sessao.indiceAtual).toBe(0);
    sessao.escolherOpcao("chrono_batida1_tampinha");
    sessao.avancar(); // fecha reação imediata -> Batida 2
    expect(sessao.indiceAtual).toBe(1);
    // Opção cômica faz loop na Batida 2!
    sessao.escolherOpcao("chrono_batida2_profecia");
    sessao.avancar();
    expect(sessao.indiceAtual).toBe(1);
    // Empurrar graveto avança à Batida 3!
    sessao.escolherOpcao("chrono_batida2_empurrar");
    sessao.avancar();
    expect(sessao.indiceAtual).toBe(2);
    sessao.escolherOpcao("chrono_batida3_pacto");
    expect(sessao.estaConcluida).toBe(true);

    // Fluxo completo via GerenciadorJogo: minigame standalone NÃO conclui side quest da Campanha!
    const persistencia = new PersistenciaService(new ArmazenamentoMemoria());
    const gerenciador = new GerenciadorJogo({ persistencia, geradorAleatorio: () => 0.99 });
    gerenciador.carregarElencoDemo();
    gerenciador.registrarResultadoMinigame(criarResultadoMinigameFake("mini_serenata_telhado", "S"));

    const campanha = new ModoCampanhaCidade({
      gatosIniciais: criarQuartetoForte(),
      geradorAleatorio: () => 0.99,
    });
    vencerAtosAte(campanha, 4);
    expect(campanha.obterAvisoPreChefe()).toBe(CENA_AVISO_PRE_CHEFE);

    // Recorde standalone de mini_serenata_telhado NÃO fechou side_baldio_opera_rival!
    expect(campanha.missoes.jaCumpreRetroativamente("side_baldio_opera_rival")).toBe(false);

    // Conclui todas as 5 side quests DENTRO da Campanha
    campanha.aceitarMissaoSecundaria("side_rua_templo_ferro");
    gerenciador.registrarResultadoMinigame(
      criarResultadoMinigameFake("mini_treino_malhado", "S"),
      campanha,
      { substituirBonusSeOcupado: true }
    );

    campanha.aceitarMissaoSecundaria("side_baldio_opera_rival");
    gerenciador.registrarResultadoMinigame(
      criarResultadoMinigameFake("mini_serenata_telhado", "A"),
      campanha,
      { substituirBonusSeOcupado: false }
    );

    campanha.aceitarMissaoSecundaria("side_corrego_leviata_sardinha");
    gerenciador.registrarResultadoMinigame(
      criarResultadoMinigameFake("mini_pesca_corrego", "S"),
      campanha,
      { substituirBonusSeOcupado: true }
    );

    campanha.aceitarMissaoSecundaria("side_grama_desforra_varal");
    const treino = campanha.iniciarCombateMissaoDesforraVaral();
    let usouVaral = false;
    while (!treino.encerrada) {
      const atual = treino.gatoDaVez!;
      if (treino.obterControladorDoGato(atual.id) === "ia") {
        treino.executarTurnoIA();
      } else if (!usouVaral) {
        treino.executarComando({
          tipo: "EXPLORAR_CENARIO",
          atorId: atual.id,
          elementoId: "carne_no_varal",
        });
        usouVaral = true;
      } else {
        const alvo = treino.esquadraoB.listarAlvosValidos(atual)[0]!;
        treino.executarComando({ tipo: "ATACAR", atorId: atual.id, alvoId: alvo.id });
      }
    }
    campanha.concluirCombateMissaoDesforraVaral({ substituirBonusSeOcupado: true });

    campanha.aceitarMissaoSecundaria("side_quintal_tregua_cerbero");
    campanha.concluirInteracaoTreguaChrono();
    expect(campanha.missoes.treguaChronoAtiva).toBe(true);
    expect(campanha.missoes.contarConcluidas()).toBe(5);

    // Ato V recebe treguaChronoAtiva = true → na Rodada 2, Infantaria aliada é poupada!
    const ato5 = campanha.iniciarAto(5);
    expect(ato5.treguaChronoAtiva).toBe(true);
    while (ato5.rodadaAtual <= 2 && !ato5.encerrada) {
      ato5.executarComando({ tipo: "AFIAR_GARRAS", atorId: ato5.gatoDaVez!.id });
    }
    expect(
      ato5.historico.some(
        (ev) => ev.tipo === "TERRITORIO" && ev.mensagem.includes("PACTO DO CETRO DE MADEIRA")
      )
    ).toBe(true);
    // Nenhum aliado da Infantaria (201, 202) sofreu SUSTO no latido da Rodada 2!
    const idsAliados = new Set(ato5.esquadraoA.membros.map((g) => g.id));
    expect(
      ato5.historico.some((ev) => ev.tipo === "SUSTO" && idsAliados.has(ev.atorId))
    ).toBe(false);
    expect(
      BancoDialogos.obterBarkLine("npc_don_bigode", "tregua_chrono")?.textoFelino
    ).toContain("TRAIDOR CANINO");

    // Finaliza Ato V -> Epílogo Oncinha + 2 falas da Festa do Portão (5 falas totais!)
    ato5.simularBatalhaCompleta(25);
    expect(ato5.ladoVencedor).toBe("A");
    const fim = campanha.concluirAtoAtual();
    expect(fim.campanhaConcluida).toBe(true);
    expect(fim.cena.falas).toHaveLength(EPILOGO_DONO_CAMPANHA.falas.length + 2);
    expect(campanha.epilogo?.falas[3]?.textoFelino).toContain(
      "CARBOIDRATO COM SARDINHA É PÓS-TREINO!!"
    );

    // Registra conclusão no GerenciadorJogo (idempotente + persiste 5/5 missões e Lenda do Quarteirão!)
    expect(gerenciador.registrarConclusaoCampanha(campanha)).toBe(true);
    expect(gerenciador.registrarConclusaoCampanha(campanha)).toBe(false);
    expect(gerenciador.campanhasConcluidas).toBe(1);
    expect(gerenciador.listarMissoesSecundariasConcluidas()).toHaveLength(5);
    expect(gerenciador.obterTitulosDesbloqueados()).toContain("Salvador do Quarteirão");
    expect(gerenciador.obterTitulosDesbloqueados()).toContain(META_TITULO_MISSOES);
  });
});
