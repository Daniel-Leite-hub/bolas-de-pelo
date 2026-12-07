import { describe, expect, it } from "vitest";
import {
  ArmazenamentoMemoria,
  CanalLocal,
  ContadorVotosVizinhanca,
  criarGato,
  GerenciadorJogo,
  LISTA_JOBS_GATO,
  listarCombinacoesRacaClasseValidas,
  listarJobsPermitidosParaRaca,
  PersistenciaService,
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
} from "../src/domain/exceptions";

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
    ).toThrow(BatalhaInvalidaError);
    expect(() =>
      criarGato({ id: 99, nome: "   ", codigoRaca: "vira_lata", codigoJob: "ninja_telhado" })
    ).toThrow(BatalhaInvalidaError);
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

    // Duelo via GerenciadorJogo registra vitória e ordena o Ranking
    const duelo = gerenciador.iniciarDuelo(g1.id, g2.id, {
      tipoControle: "simulacao_ia",
      codigoTerreno: "terreno_baldio",
    });
    duelo.simularBatalhaCompleta(20);
    gerenciador.salvarEstado();

    const ranking = gerenciador.obterRanking();
    expect(ranking[0]?.vitorias).toBe(1);
    expect(ranking[1]?.vitorias).toBe(0);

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

    // 1) Campanha (2 iniciais)
    const campanha = gerenciador.iniciarCampanha([101, 102], "Heróis da Esquina");
    expect(campanha.atoAtual.numero).toBe(1);
    expect(campanha.esquadraoJogador.membros).toHaveLength(2);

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
});
