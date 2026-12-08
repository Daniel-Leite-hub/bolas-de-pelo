import { describe, expect, it } from "vitest";
import manifestJson from "../public/assets/manifest.json";
import {
  ArmazenamentoMemoria,
  CATALOGO_TITULOS_OFICIAIS,
  CanalLocal,
  ContadorVotosVizinhanca,
  criarGato,
  GerenciadorJogo,
  LISTA_JOBS_GATO,
  listarCombinacoesRacaClasseValidas,
  listarJobsPermitidosParaRaca,
  PersistenciaService,
  VOLUME_MUSICA_PADRAO,
  VOLUME_SFX_PADRAO,
  type MensagemCanalPartida,
} from "../src/application";
import {
  FortalezaDeLata,
  GatoChefe,
  LISTA_RACAS_GATO,
  MagoNegroDeCaldeirao,
  NinjaDoTelhado,
  RACAS_GATO,
  TODOS_CODIGOS_JOB_GATO,
} from "../src/domain/entities";
import {
  BatalhaInvalidaError,
  CombinacaoRacaClasseError,
  JogadorDuplicadoError,
  JogadorNaoEncontradoError,
  ValidacaoDominioError,
} from "../src/domain/exceptions";
import { CODIGOS_MINIGAMES, FabricaMinigames } from "../src/domain/minigames";
import { CATALOGO_DESAFIOS } from "../src/domain/modes";
import { CODIGOS_MISSOES_SECUNDARIAS } from "../src/domain/quests";

describe("Camada de Aplicação — GerenciadorJogo, FabricaGatos, PersistenciaService e CanalPartida", () => {
  it("fabrica os 6 Jobs JRPG e carrega o Elenco Demo (6 Raças × 6 Jobs) sem duplicar IDs", () => {
    expect(LISTA_JOBS_GATO).toHaveLength(6);

    const memoria = new ArmazenamentoMemoria();
    const gerenciador = new GerenciadorJogo({
      persistencia: new PersistenciaService(memoria),
      geradorAleatorio: () => 0.99,
    });

    const carregados = gerenciador.carregarElencoDemo();
    expect(carregados).toHaveLength(6);
    expect(new Set(carregados.map((g) => g.raca.codigo)).size).toBe(6);
    expect(new Set(carregados.map((g) => g.classeNome)).size).toBe(6);

    // Chamar novamente é idempotente e não lança duplicidade
    expect(gerenciador.carregarElencoDemo()).toHaveLength(0);
    expect(gerenciador.listarGatos()).toHaveLength(6);

    // Valida dados inválidos na fábrica
    expect(() =>
      criarGato({ id: 0, nome: "Inválido", codigoRaca: "vira_lata", codigoJob: "ninja_telhado" })
    ).toThrow(ValidacaoDominioError);
    expect(() =>
      criarGato({ id: 99, nome: "   ", codigoRaca: "vira_lata", codigoJob: "ninja_telhado" })
    ).toThrow(ValidacaoDominioError);
  });

  it("valida cadastro/consulta/exclusão com JogadorDuplicadoError e JogadorNaoEncontradoError e gera Ranking", () => {
    const memoria = new ArmazenamentoMemoria();
    const gerenciador = new GerenciadorJogo({
      persistencia: new PersistenciaService(memoria),
      geradorAleatorio: () => 0.99,
    });

    const g1 = gerenciador.cadastrarGato({
      id: 1,
      nome: "Zorro",
      codigoRaca: "siames",
      codigoJob: "ninja_telhado",
    });
    const g2 = gerenciador.cadastrarGato({
      id: 2,
      nome: "Pudim",
      codigoRaca: "maine_coon",
      codigoJob: "fortaleza_lata",
    });

    // ID duplicado dispara JogadorDuplicadoError
    expect(() =>
      gerenciador.cadastrarGato({
        id: 1,
        nome: "Clone",
        codigoRaca: "bombaim",
        codigoJob: "guerreiro_luz_poste",
      })
    ).toThrow(JogadorDuplicadoError);

    // ID ausente dispara JogadorNaoEncontradoError
    expect(() => gerenciador.consultarGato(999)).toThrow(JogadorNaoEncontradoError);
    expect(() => gerenciador.excluirGato(999)).toThrow(JogadorNaoEncontradoError);

    // Simulação IA vs IA NUNCA infla vitórias no Ranking oficial (clonagem + regra Módulo 02)
    const dueloSimulado = gerenciador.iniciarDuelo(g1.id, g2.id, {
      tipoControle: "simulacao_ia",
      codigoTerreno: "terreno_baldio",
    });
    dueloSimulado.simularBatalhaCompleta(20);
    expect(gerenciador.registrarResultadoDuelo(dueloSimulado)).toBe(false);
    expect(gerenciador.consultarGato(g1.id).vitorias).toBe(0);
    expect(gerenciador.consultarGato(g2.id).vitorias).toBe(0);
    expect(gerenciador.estatisticas.duelosVencidos).toBe(0);

    // Duelo local_2p credita +1 vitória no vencedor via registrarResultadoDuelo (sem duplicar!)
    const dueloLocal = gerenciador.iniciarDuelo(g1.id, g2.id, {
      tipoControle: "local_2p",
      codigoTerreno: "terreno_baldio",
    });
    dueloLocal.simularBatalhaCompleta(20);
    expect(gerenciador.registrarResultadoDuelo(dueloLocal)).toBe(true);
    expect(gerenciador.registrarResultadoDuelo(dueloLocal)).toBe(false); // idempotente!

    const ranking = gerenciador.obterRanking();
    expect(ranking[0]?.vitorias).toBe(1);
    expect(ranking[1]?.vitorias).toBe(0);
    expect(gerenciador.estatisticas.duelosVencidos).toBe(1);

    gerenciador.excluirGato(g2.id);
    expect(gerenciador.listarGatos()).toHaveLength(1);
  });

  it("persiste e restaura elenco, vitórias, ranks dos Desafios (S > A > B) e preferências sem perder dados", () => {
    const memoria = new ArmazenamentoMemoria();
    const persistencia = new PersistenciaService(memoria);

    const g1 = new GerenciadorJogo({
      persistencia,
      geradorAleatorio: () => 0.99,
    });
    g1.carregarElencoDemo();
    g1.consultarGato(101).registrarVitoria();
    g1.consultarGato(101).registrarVitoria();
    g1.lentePreferida = "humana";
    g1.audioMudo = true;

    // Registra B -> sobe para S -> tentativa de registrar A não rebaixa S!
    g1.registrarResultadoDesafio({
      codigoDesafio: "quebra_lata",
      nivel: 1,
      concluido: true,
      rank: "B",
      rodadasUsadas: 6,
      aliadosCaidos: 1,
      motivoRank: "Rank B",
    });
    g1.registrarResultadoDesafio({
      codigoDesafio: "quebra_lata",
      nivel: 1,
      concluido: true,
      rank: "S",
      rodadasUsadas: 3,
      aliadosCaidos: 0,
      motivoRank: "Rank S",
    });
    g1.registrarResultadoDesafio({
      codigoDesafio: "quebra_lata",
      nivel: 1,
      concluido: true,
      rank: "A",
      rodadasUsadas: 4,
      aliadosCaidos: 1,
      motivoRank: "Rank A",
    });
    g1.salvarEstado();

    // Nova instância restaura 100% do estado salvo
    const g2 = new GerenciadorJogo({
      persistencia,
      geradorAleatorio: () => 0.99,
    });
    expect(g2.listarGatos()).toHaveLength(6);
    expect(g2.consultarGato(101).vitorias).toBe(2);
    expect(g2.obterMelhorRankDesafio("quebra_lata")).toBe("S");
    expect(g2.lentePreferida).toBe("humana");
    expect(g2.audioMudo).toBe(true);

    // JSON corrompido é tratado graciosamente sem lançar exceção
    memoria.setItem(PersistenciaService.CHAVE_PADRAO, "{json_quebrado");
    expect(persistencia.carregar()).toBeNull();
  });

  it("inicia todos os 4 Modos de Jogo pelo GerenciadorJogo e conecta CanalLocal com votação da Vizinhança", async () => {
    const memoria = new ArmazenamentoMemoria();
    const gerenciador = new GerenciadorJogo({
      persistencia: new PersistenciaService(memoria),
      geradorAleatorio: () => 0.99,
    });
    gerenciador.carregarElencoDemo();

    // 1) Campanha DQ3 (1 líder inicia no Prólogo na Varanda)
    const campanha = gerenciador.iniciarCampanha([101], "Heróis da Esquina");
    expect(campanha.estado).toBe("prologo_varanda");
    expect(campanha.atoAtual.numero).toBe(1);
    expect(campanha.esquadraoJogador.membros).toHaveLength(1);

    // 2) Desafios Táticos (Time Recomendado 1-clique e Time Próprio)
    const desafioRecomendado = gerenciador.iniciarDesafioTatico("despertar_rei_demonio");
    expect(desafioRecomendado.usouTimeRecomendado).toBe(true);
    const desafioCustom = gerenciador.iniciarDesafioTatico("quebra_lata", [101, 102]);
    expect(desafioCustom.usouTimeRecomendado).toBe(false);

    // 3) Multiplayer Co-op + CanalLocal + Votação da Vizinhança (até 40 espectadores)
    const coop = gerenciador.iniciarMultiplayer("coop_equipe", [101, 102, 105], [103, 104], {
      codigoTerreno: "area_gramada",
      vizinhanca: { ativa: true, rodadaInicial: 1, cooldownRodadas: 0 },
    });
    expect(coop.subformato).toBe("coop_equipe");

    const canal = new CanalLocal();
    const recebidas: MensagemCanalPartida[] = [];
    const cancelar = canal.assinar((msg) => recebidas.push(msg));

    await canal.conectar("beco-42", {
      id: "p1",
      nome: "Daniel",
      papel: "jogador",
      controlador: "jogador_1",
    });
    expect(canal.conectado).toBe(true);
    expect(canal.codigoSala).toBe("BECO-42");

    // 3 espectadores votam em "jogar_sardinha" e 1 em "soltar_cachorro"
    await canal.enviar({ tipo: "VOTO_PLATEIA", espectadorId: "v1", evento: "jogar_sardinha" });
    await canal.enviar({ tipo: "VOTO_PLATEIA", espectadorId: "v2", evento: "jogar_sardinha" });
    await canal.enviar({ tipo: "VOTO_PLATEIA", espectadorId: "v3", evento: "soltar_cachorro" });
    await canal.enviar({ tipo: "VOTO_PLATEIA", espectadorId: "v4", evento: "jogar_sardinha" });

    const eventoVencedor = await canal.encerrarVotacaoVizinhanca();
    expect(eventoVencedor).toBe("jogar_sardinha");

    const eventosAplicados = coop.aplicarEventoVizinhanca(eventoVencedor!);
    expect(eventosAplicados[0]?.tipo).toBe("VIZINHANCA");
    expect(recebidas.some((m) => m.tipo === "EVENTO_VIZINHANCA")).toBe(true);

    // Verifica que trocar o voto do mesmo espectador não duplica contagem
    const contador = new ContadorVotosVizinhanca();
    contador.registrarVoto("esp1", "soltar_cachorro");
    contador.registrarVoto("esp1", "virar_horario");
    expect(contador.totalVotos).toBe(1);
    expect(contador.apurarVencedor()?.evento).toBe("virar_horario");

    cancelar();
    await canal.desconectar();
    expect(canal.conectado).toBe(false);
  });

  it("blinda a matriz de exatamente 13 combinações Raça×Classe (bloqueando as 23 inválidas no domínio e na fábrica)", () => {
    const validas = listarCombinacoesRacaClasseValidas();
    expect(validas).toHaveLength(13);

    // Cada uma das 6 classes deve ser acessível por pelo menos 2 raças
    for (const codigoJob of TODOS_CODIGOS_JOB_GATO) {
      const qtdRacas = validas.filter((c) => c.codigoJob === codigoJob).length;
      expect(qtdRacas).toBeGreaterThanOrEqual(2);
    }

    // Vira-Lata tem 3 classes (versátil da rua); demais 5 raças têm exatamente 2
    expect(listarJobsPermitidosParaRaca("vira_lata")).toHaveLength(3);
    expect(listarJobsPermitidosParaRaca("bombaim")).toHaveLength(2);
    expect(listarJobsPermitidosParaRaca("maine_coon")).toHaveLength(2);
    expect(listarJobsPermitidosParaRaca("persa")).toHaveLength(2);
    expect(listarJobsPermitidosParaRaca("siames")).toHaveLength(2);
    expect(listarJobsPermitidosParaRaca("sphynx")).toHaveLength(2);

    // Testa exaustivamente todos os 36 pares (6 raças × 6 classes) via fábrica
    let criadas = 0;
    let bloqueadas = 0;
    let proximoId = 500;
    const spritesVariantes = new Set<string>();

    for (const raca of LISTA_RACAS_GATO) {
      for (const codigoJob of TODOS_CODIGOS_JOB_GATO) {
        proximoId += 1;
        if (raca.permiteClasse(codigoJob)) {
          const gato = criarGato({
            id: proximoId,
            nome: `Teste ${raca.codigo} ${codigoJob}`,
            codigoRaca: raca.codigo,
            codigoJob,
          });
          expect(gato.codigoJob).toBe(codigoJob);
          spritesVariantes.add(gato.spriteVarianteId);
          criadas += 1;
        } else {
          expect(() =>
            criarGato({
              id: proximoId,
              nome: `Proibido ${raca.codigo} ${codigoJob}`,
              codigoRaca: raca.codigo,
              codigoJob,
            })
          ).toThrow(CombinacaoRacaClasseError);
          bloqueadas += 1;
        }
      }
    }

    expect(criadas).toBe(13);
    expect(bloqueadas).toBe(23);
    expect(spritesVariantes.size).toBe(13);

    // Blindagem direta nos construtores de domínio (impossível burlar mesmo fora da fábrica!)
    expect(
      () => new MagoNegroDeCaldeirao({ id: 801, nome: "Bombaim Mago", raca: RACAS_GATO.bombaim })
    ).toThrow(CombinacaoRacaClasseError);
    expect(
      () => new FortalezaDeLata({ id: 802, nome: "Persa Lixeira", raca: RACAS_GATO.persa })
    ).toThrow(CombinacaoRacaClasseError);
    expect(
      () => new NinjaDoTelhado({ id: 803, nome: "Maine Coon Ninja", raca: RACAS_GATO.maine_coon })
    ).toThrow(CombinacaoRacaClasseError);

    // Chefão preserva sprite próprio
    const chefe = new GatoChefe({ id: 900 });
    expect(chefe.spriteVarianteId).toBe("don-bigode");

    // Retrocompatibilidade: saves legados com codigoRaca "laranja" migram silenciosamente para "bombaim"
    const memoriaLegada = new ArmazenamentoMemoria();
    memoriaLegada.setItem(
      PersistenciaService.CHAVE_PADRAO,
      JSON.stringify({
        versao: 1,
        gatos: [
          {
            id: 77,
            nome: "Legado",
            codigoRaca: "laranja",
            codigoJob: "cavaleiro_sombrio_beco",
            vitorias: 2,
          },
        ],
        melhoresRanksDesafios: {},
        campanhasConcluidas: 0,
        lentePreferida: "felina",
        audioMudo: false,
      })
    );
    const migrado = new PersistenciaService(memoriaLegada).carregar();
    expect(migrado?.gatos[0]?.codigoRaca).toBe("bombaim");

    // GerenciadorJogo também propaga CombinacaoRacaClasseError sem cadastrar o gato
    const gerenciador = new GerenciadorJogo({
      persistencia: new PersistenciaService(new ArmazenamentoMemoria()),
    });
    expect(() =>
      gerenciador.cadastrarGato({
        id: 77,
        nome: "Sphynx Tanque",
        codigoRaca: "sphynx",
        codigoJob: "fortaleza_lata",
      })
    ).toThrow(CombinacaoRacaClasseError);
    expect(gerenciador.listarGatos()).toHaveLength(0);
  });

  it("isola Campanha pausada via clonagem, suporta presets 4v4 no Multiplayer e exclui simulações das estatísticas", () => {
    const memoria = new ArmazenamentoMemoria();
    const gerenciador = new GerenciadorJogo({
      persistencia: new PersistenciaService(memoria),
      geradorAleatorio: () => 0.99,
    });
    gerenciador.carregarElencoDemo();

    // Inicia Campanha com quarteto pronto (101–104) e causa dano proposital no Arthur da Campanha
    const campanha = gerenciador.iniciarCampanha([101, 102, 103, 104], "Bando Isolado");
    const arthurCampanha = campanha.esquadraoJogador.membros[0]!;
    arthurCampanha.receberDano(25, { ignorarDefesa: true });
    const hpCampanhaAntes = arthurCampanha.vida;
    expect(gerenciador.consultarGato(101).vida).toBe(gerenciador.consultarGato(101).vidaMaxima);

    // Duelo e Revanche com o mesmo ID 101 não tocam no Arthur da Campanha nem no elenco canônico!
    const duelo1 = gerenciador.iniciarDuelo(101, 106, { tipoControle: "vs_ia" });
    expect(duelo1.esquadraoA.membros[0]?.vida).toBe(gerenciador.consultarGato(101).vidaMaxima);
    duelo1.simularBatalhaCompleta(20);
    expect(arthurCampanha.vida).toBe(hpCampanhaAntes);
    expect(gerenciador.consultarGato(101).vida).toBe(gerenciador.consultarGato(101).vidaMaxima);

    // Revanche começa com 100% HP
    const revanche = gerenciador.iniciarDuelo(101, 106, { tipoControle: "vs_ia" });
    expect(revanche.esquadraoA.membros[0]?.vida).toBe(revanche.esquadraoA.membros[0]?.vidaMaxima);

    // Presets 4v4 no Multiplayer mesmo tendo apenas os 6 gatos do Elenco Demo
    const coopGangue = gerenciador.iniciarMultiplayer("coop_equipe", [101, 102, 103, 105], [], {
      presetTimeB: "gangue_beco",
      codigoTerreno: "area_gramada",
    });
    expect(coopGangue.esquadraoB.nome).toBe("Gangue do Beco");
    expect(coopGangue.esquadraoB.membros).toHaveLength(4);

    const simCorte = gerenciador.iniciarMultiplayer(
      "simulacao_equipe",
      [101, 102, 104, 106],
      [],
      {
        presetTimeB: "corte_don_bigode",
        codigoTerreno: "quintal_do_cachorro",
      }
    );
    expect(simCorte.esquadraoB.nome).toBe("Corte de Don Bigode");
    expect(simCorte.esquadraoB.membros).toHaveLength(4);
    expect(simCorte.esquadraoB.membros.some((g) => g instanceof GatoChefe)).toBe(true);

    // simulacao_equipe nunca altera vitórias ou estatísticas
    simCorte.simularBatalhaCompleta(25);
    expect(gerenciador.registrarResultadoMultiplayer(simCorte)).toBe(false);
    expect(gerenciador.estatisticas.partidasMultiplayerJogadas).toBe(0);
    expect(gerenciador.estatisticas.vitoriasCoop).toBe(0);
    expect(gerenciador.listarGatos().every((g) => g.vitorias === 0)).toBe(true);

    // Sem preset e com Time B vazio continua lançando BatalhaInvalidaError
    expect(() =>
      gerenciador.iniciarMultiplayer("coop_equipe", [101, 102], [])
    ).toThrow(BatalhaInvalidaError);

    // coop_equipe conta partidasMultiplayerJogadas e vitoriasCoop se Time A vencer
    coopGangue.simularBatalhaCompleta(25);
    expect(gerenciador.registrarResultadoMultiplayer(coopGangue)).toBe(true);
    expect(gerenciador.registrarResultadoMultiplayer(coopGangue)).toBe(false);
    expect(gerenciador.estatisticas.partidasMultiplayerJogadas).toBe(1);
    if (coopGangue.ladoVencedor === "A") {
      expect(gerenciador.estatisticas.vitoriasCoop).toBe(1);
      expect(gerenciador.consultarGato(101).vitorias).toBe(1);
    } else {
      expect(gerenciador.estatisticas.vitoriasCoop).toBe(0);
    }

    // Luta Rápida Aleatória auto-carrega elenco demo se vazio e sorteia 2 gatos distintos
    const gVazio = new GerenciadorJogo({
      persistencia: new PersistenciaService(new ArmazenamentoMemoria()),
      geradorAleatorio: () => 0.25,
    });
    const rapida = gVazio.sortearLutaRapidaDuelo();
    expect(rapida.idDesafiante).not.toBe(rapida.idOponente);
    expect(gVazio.listarGatos()).toHaveLength(6);
  });

  it("atualiza gato via atualizarGato preservando vitórias e valida retrocompatibilidade versao: 1 + clamping de volumes", () => {
    const memoria = new ArmazenamentoMemoria();
    // Save legado v1 sem os 5 campos novos
    memoria.setItem(
      PersistenciaService.CHAVE_PADRAO,
      JSON.stringify({
        versao: 1,
        gatos: [
          {
            id: 101,
            nome: "Arthur de Poste",
            codigoRaca: "vira_lata",
            codigoJob: "guerreiro_luz_poste",
            apelidoGangue: "Ordem",
            posicaoInicial: "infantaria",
            vitorias: 5,
          },
        ],
        melhoresRanksDesafios: { quebra_lata: "A" },
        campanhasConcluidas: 1,
        lentePreferida: "felina",
        audioMudo: false,
      })
    );

    const persistencia = new PersistenciaService(memoria);
    const carregado = persistencia.carregar();
    expect(carregado).not.toBeNull();
    expect(carregado?.recordesMinigames).toEqual({});
    expect(carregado?.missoesSecundariasConcluidas).toEqual([]);
    expect(carregado?.volumeMusica).toBe(VOLUME_MUSICA_PADRAO);
    expect(carregado?.volumeSfx).toBe(VOLUME_SFX_PADRAO);
    expect(carregado?.estatisticas).toEqual({
      duelosVencidos: 0,
      partidasMultiplayerJogadas: 0,
      vitoriasCoop: 0,
    });

    const g1 = new GerenciadorJogo({ persistencia, geradorAleatorio: () => 0.5 });
    const editado = g1.atualizarGato(101, {
      nome: "  Sir Arthur do Poste  ",
      apelidoGangue: "Guardiões do Muro",
      posicaoInicial: "retaguarda",
    });
    expect(editado.nome).toBe("Sir Arthur do Poste");
    expect(editado.apelidoGangue).toBe("Guardiões do Muro");
    expect(editado.posicao).toBe("retaguarda");
    expect(editado.vitorias).toBe(5);

    expect(() => g1.atualizarGato(999, { nome: "Fantasma" })).toThrow(JogadorNaoEncontradoError);
    expect(() => g1.atualizarGato(101, { nome: "   " })).toThrow(ValidacaoDominioError);
    expect(() => g1.atualizarGato(101, { apelidoGangue: "" })).toThrow(ValidacaoDominioError);

    // Clamping [0, 1] em volumeMusica e volumeSfx
    g1.volumeMusica = 2.5;
    g1.volumeSfx = -0.7;
    expect(g1.volumeMusica).toBe(1);
    expect(g1.volumeSfx).toBe(0);

    const g2 = new GerenciadorJogo({ persistencia, geradorAleatorio: () => 0.5 });
    expect(g2.consultarGato(101).nome).toBe("Sir Arthur do Poste");
    expect(g2.consultarGato(101).vitorias).toBe(5);
    expect(g2.volumeMusica).toBe(1);
    expect(g2.volumeSfx).toBe(0);
  });

  it("deriva deterministicamente todos os 16/16 Títulos oficiais sincronizados 1:1 com manifest.json", () => {
    const chavesManifest = Object.keys(manifestJson.icones.titulosMapa);
    expect(chavesManifest).toHaveLength(16);
    expect(CATALOGO_TITULOS_OFICIAIS).toHaveLength(16);
    expect(CATALOGO_TITULOS_OFICIAIS.map((t) => t.titulo)).toEqual(chavesManifest);

    const persistencia = new PersistenciaService(new ArmazenamentoMemoria());
    const g = new GerenciadorJogo({ persistencia, geradorAleatorio: () => 0.99 });
    expect(g.obterTitulosDesbloqueados()).toHaveLength(0);

    // 1) Campanha concluída (+1 = 1)
    const memCamp = new ArmazenamentoMemoria();
    memCamp.setItem(
      PersistenciaService.CHAVE_PADRAO,
      JSON.stringify({
        versao: 1,
        gatos: [],
        melhoresRanksDesafios: {},
        campanhasConcluidas: 1,
        lentePreferida: "felina",
        audioMudo: false,
      })
    );
    const full = new GerenciadorJogo({
      persistencia: new PersistenciaService(memCamp),
      geradorAleatorio: () => 0.99,
    });
    expect(full.obterTitulosDesbloqueados()).toEqual(["Salvador do Quarteirão"]);

    // 2) 5 Desafios em Rank B -> Estrategista do Beco (sem Grão-Mestre ainda!)
    for (const def of CATALOGO_DESAFIOS) {
      full.registrarResultadoDesafio({
        codigoDesafio: def.codigo,
        nivel: def.nivel,
        concluido: true,
        rank: "B",
        rodadasUsadas: 5,
        aliadosCaidos: 0,
        motivoRank: "B",
      });
    }
    expect(full.obterTitulosDesbloqueados()).toContain("Estrategista do Beco");
    expect(full.obterTitulosDesbloqueados()).not.toContain("Grão-Mestre dos Telhados");

    // 5 Desafios em Rank S -> Grão-Mestre dos Telhados (+2 = 3)
    for (const def of CATALOGO_DESAFIOS) {
      full.registrarResultadoDesafio({
        codigoDesafio: def.codigo,
        nivel: def.nivel,
        concluido: true,
        rank: "S",
        rodadasUsadas: 2,
        aliadosCaidos: 0,
        motivoRank: "S",
      });
    }
    expect(full.obterTitulosDesbloqueados()).toContain("Grão-Mestre dos Telhados");

    // 3) 6 Minigames em Rank S (+7 = 10)
    for (const id of CODIGOS_MINIGAMES) {
      const def = FabricaMinigames.obterDefinicao(id);
      full.registrarResultadoMinigame({
        minigameId: id,
        pontuacao: def.limiarRankS + 50,
        rank: "S",
        maiorCombo: 10,
        novoRecorde: true,
        tituloDesbloqueado: def.tituloRankS,
        bonusPreLuta: FabricaMinigames.obterBonusPreLuta(id, "S"),
        acertosPerfeitos: 10,
        acertosBons: 0,
        erros: 0,
        mensagemFinalFelina: "S!",
        mensagemFinalHumana: "S!",
      });
    }
    expect(full.obterTitulosDesbloqueados()).toContain("Lenda de Kamurobeco");

    // 4) 5 Missões Secundárias concluídas (+6 = 16)
    for (const sideId of CODIGOS_MISSOES_SECUNDARIAS) {
      full.registrarMissaoSecundariaConcluida(sideId);
    }

    const todosDesbloqueados = full.obterTitulosDesbloqueados();
    expect(todosDesbloqueados).toHaveLength(16);
    expect(todosDesbloqueados).toEqual(chavesManifest);
    expect(full.obterCatalogoTitulos().every((t) => t.desbloqueado)).toBe(true);

    // Recarrega do save e mantém exatamente os 16/16 derivados!
    const recarregado = new GerenciadorJogo({
      persistencia: new PersistenciaService(memCamp),
      geradorAleatorio: () => 0.99,
    });
    expect(recarregado.obterTitulosDesbloqueados()).toEqual(chavesManifest);
  });
});
