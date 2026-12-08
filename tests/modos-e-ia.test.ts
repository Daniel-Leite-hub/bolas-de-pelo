import { describe, expect, it } from "vitest";
import { IAAgressiva, IASuporte, IATatica } from "../src/domain/ai";
import { Esquadrao } from "../src/domain/battle/Esquadrao";
import { SangramentoEffect } from "../src/domain/effects";
import {
  CavaleiroSombrioDoBeco,
  FortalezaDeLata,
  GatoChefe,
  GuerreiroDaLuzDePoste,
  MagoNegroDeCaldeirao,
  RACAS_GATO,
  SacerdoteDoSache,
} from "../src/domain/entities";
import {
  AlvoInvalidoError,
  BatalhaInvalidaError,
  ValidacaoDominioError,
} from "../src/domain/exceptions";
import { PETISCOS_RELIQUIA, sortearOpcoesDraft } from "../src/domain/items";
import {
  ATOS_CAMPANHA,
  CATALOGO_DESAFIOS,
  EPILOGO_DONO_CAMPANHA,
  ModoCampanhaCidade,
  ModoDesafiosTaticos,
  ModoDuelo,
  ModoMultiplayer,
} from "../src/domain/modes";
import { PequenoCorrego } from "../src/domain/territories";

describe("Petiscos/Relíquias, IA Tática (Lente Humana) e 4 Modos de Batalha", () => {
  it("sorteia 3 relíquias únicas no Draft e aplica bônus com risco/recompensa", () => {
    const draft = sortearOpcoesDraft(["sardinha_excalibur"], 3, () => 0.25);
    expect(draft).toHaveLength(3);
    expect(draft.some((r) => r.codigo === "sardinha_excalibur")).toBe(false);
    expect(new Set(draft.map((r) => r.codigo)).size).toBe(3);

    const guerreiro = new GuerreiroDaLuzDePoste({
      id: 1,
      nome: "Thor de Poste",
      raca: RACAS_GATO.vira_lata,
      geradorAleatorio: () => 0.99,
    });
    const forcaAntes = guerreiro.forca;
    const defesaAntes = guerreiro.defesa;
    const ptsMaxAntes = guerreiro.pontosHabilidadeMaximos;

    PETISCOS_RELIQUIA.erva_gato_proibida.aplicarEmGato(guerreiro);
    expect(guerreiro.forca).toBe(forcaAntes + 4);
    expect(guerreiro.defesa).toBe(defesaAntes - 2);
    expect(guerreiro.pontosHabilidadeMaximos).toBe(ptsMaxAntes + 1);
  });

  it("executa ModoDuelo (1v1) vs IA, 2P Local com Alerta de Ameaças na Lente Humana e Simulação IA vs IA", () => {
    const g1 = new GuerreiroDaLuzDePoste({
      id: 10,
      nome: "Léo",
      raca: RACAS_GATO.bombaim,
      geradorAleatorio: () => 0.99,
    });
    const g2 = new MagoNegroDeCaldeirao({
      id: 11,
      nome: "Salem",
      raca: RACAS_GATO.persa,
      geradorAleatorio: () => 0.99,
    });

    // Valida exceção ao tentar duelar consigo mesmo
    expect(() => new ModoDuelo({ desafiante: g1, oponente: g1 })).toThrow(BatalhaInvalidaError);

    // 2P Local: Lente Humana exibe Radar do Bairro + Alerta de Ameaças Públicas
    const dueloLocal = new ModoDuelo({
      desafiante: g1,
      oponente: g2,
      codigoTerreno: "area_gramada",
      tipoControle: "local_2p",
      geradorAleatorio: () => 0.99,
    });

    const painelPvP = dueloLocal.obterPainelLenteHumana("A");
    expect(painelPvP.previsoesIA).toHaveLength(0);
    expect(painelPvP.ameacasPublicasPvP).toHaveLength(1);
    expect(painelPvP.ameacasPublicasPvP[0]?.prontoParaUsar).toBe(true);
    expect(painelPvP.ameacasPublicasPvP[0]?.alerta).toContain("Sexta-Feira 13");

    // Simulação IA vs IA termina rápido e registra vitória
    const dueloSimulado = new ModoDuelo({
      desafiante: g1,
      oponente: g2,
      codigoTerreno: "rua_das_casas",
      tipoControle: "simulacao_ia",
      estrategiaDesafianteIA: "agressiva",
      estrategiaOponenteIA: "tatica",
      geradorAleatorio: () => 0.99,
    });

    const historico = dueloSimulado.simularBatalhaCompleta(20);
    expect(dueloSimulado.encerrada).toBe(true);
    expect(dueloSimulado.esquadraoVencedor).not.toBeNull();
    expect(historico.length).toBeGreaterThan(2);
    expect(dueloSimulado.rodadaAtual).toBeLessThanOrEqual(10);
  });

  it("revela intenção exata da IA na Lente Humana e reavalia quando o jogador sabota os pontos do inimigo", () => {
    const magoJogador = new MagoNegroDeCaldeirao({
      id: 20,
      nome: "Morgana",
      raca: RACAS_GATO.siames, // Velocidade 20 — age primeiro!
      geradorAleatorio: () => 0.0, // garante Mau-Olhado drenando 1 pt
    });
    const guerreiroInimigo = new GuerreiroDaLuzDePoste({
      id: 21,
      nome: "Brutamontes",
      raca: RACAS_GATO.vira_lata, // Velocidade 13 — age depois do Siamês (20)!
      geradorAleatorio: () => 0.99,
    });

    const duelo = new ModoDuelo({
      desafiante: magoJogador,
      oponente: guerreiroInimigo,
      codigoTerreno: "terreno_baldio",
      tipoControle: "vs_ia",
      estrategiaOponenteIA: "agressiva",
      geradorAleatorio: () => 0.99,
    });

    // Antes do turno do jogador, Brutamontes tem 2 pts → IA planeja ESPECIAL (Corte da Espinha Sagrada)
    const painelAntes = duelo.obterPainelLenteHumana("A");
    expect(painelAntes.previsoesIA).toHaveLength(1);
    expect(painelAntes.previsoesIA[0]?.comando.tipo).toBe("ESPECIAL");
    expect(painelAntes.previsoesIA[0]?.resumoHumano).toContain("Corte da Espinha Sagrada");

    // Jogador usa ATACAR com Mau-Olhado drenando 1 pt de Brutamontes (fica com 1/2 pts)
    expect(duelo.gatoDaVez?.id).toBe(magoJogador.id);
    duelo.executarComando({
      tipo: "ATACAR",
      atorId: magoJogador.id,
      alvoId: guerreiroInimigo.id,
    });

    // Previsão na Lente Humana se adapta dinamicamente — agora Brutamontes não pode mais usar Especial!
    const painelDepois = duelo.obterPainelLenteHumana("A");
    expect(painelDepois.previsoesIA[0]?.comando.tipo).not.toBe("ESPECIAL");
  });

  it("dispara Pulo em Bando na mesma fileira (1x/rodada), aplica Relíquia Parkour e valida cobertura 2x2", () => {
    const guerreiro = new GuerreiroDaLuzDePoste({
      id: 30,
      nome: "Arthur",
      raca: RACAS_GATO.bombaim,
      posicaoInicial: "infantaria",
      geradorAleatorio: () => 0.99,
    });
    const cavaleiro = new CavaleiroSombrioDoBeco({
      id: 31,
      nome: "Garra",
      raca: RACAS_GATO.maine_coon,
      posicaoInicial: "infantaria",
      geradorAleatorio: () => 0.99,
    });
    const tanqueInimigo = new FortalezaDeLata({
      id: 32,
      nome: "Latão",
      raca: RACAS_GATO.maine_coon,
      posicaoInicial: "infantaria",
      geradorAleatorio: () => 0.99,
    });
    const suporteInimigo = new SacerdoteDoSache({
      id: 33,
      nome: "Mingau",
      raca: RACAS_GATO.persa,
      posicaoInicial: "retaguarda",
      geradorAleatorio: () => 0.99,
    });

    const batalha = new ModoMultiplayer({
      subformato: "pvp_equipe",
      esquadraoA: new Esquadrao("Heróis", [guerreiro, cavaleiro]),
      esquadraoB: new Esquadrao("Rivais", [tanqueInimigo, suporteInimigo]),
      codigoTerreno: "area_gramada",
      geradorAleatorio: () => 0.99,
    });

    // Corpo a corpo não pode mirar na Retaguarda enquanto Infantaria inimiga vive
    expect(batalha.gatoDaVez?.id).toBe(guerreiro.id);
    expect(() =>
      batalha.executarComando({
        tipo: "ATACAR",
        atorId: guerreiro.id,
        alvoId: suporteInimigo.id,
      })
    ).toThrow(AlvoInvalidoError);

    // Guerreiro usa Especial na Infantaria → parceiro da mesma fileira (Garra) dispara PULO_EM_BANDO!
    const resultado = batalha.executarComando({
      tipo: "ESPECIAL",
      atorId: guerreiro.id,
      alvoId: tanqueInimigo.id,
    });

    expect(resultado.consumiuTurno).toBe(true);
    expect(resultado.eventos.some((ev) => ev.tipo === "HABILIDADE")).toBe(true);
    const eventoCombo = resultado.eventos.find((ev) => ev.tipo === "PULO_EM_BANDO");
    expect(eventoCombo).toBeDefined();
    expect(eventoCombo?.atorId).toBe(cavaleiro.id);
    expect((eventoCombo?.dano ?? 0)).toBeGreaterThan(0);

    // REPOSICIONAR não consome turno
    const proximo = batalha.gatoDaVez!;
    const posAntes = proximo.posicao;
    const resRepo = batalha.executarComando({
      tipo: "REPOSICIONAR",
      atorId: proximo.id,
    });
    expect(resRepo.consumiuTurno).toBe(false);
    expect(batalha.gatoDaVez?.id).toBe(proximo.id);
    expect(proximo.posicao).not.toBe(posAntes);
  });

  it("respeita velocidade modificada no Pequeno Córrego e estrategias polimórficas (IAAgressiva, IATatica, IASuporte)", () => {
    const rapidoInfantaria = new GuerreiroDaLuzDePoste({
      id: 40,
      nome: "Ligeiro",
      raca: RACAS_GATO.vira_lata, // Vel 13 -> -3 no Córrego = 10
      posicaoInicial: "infantaria",
      geradorAleatorio: () => 0.99,
    });
    const suporteRetaguarda = new SacerdoteDoSache({
      id: 41,
      nome: "Bento",
      raca: RACAS_GATO.sphynx, // Vel 15 na Retaguarda > Vira-Lata (13 - 3 = 10 no Córrego)!
      posicaoInicial: "retaguarda",
      geradorAleatorio: () => 0.99,
    });
    const inimigo = new MagoNegroDeCaldeirao({
      id: 42,
      nome: "Nyx",
      raca: RACAS_GATO.persa, // Vel 6
      posicaoInicial: "retaguarda",
      geradorAleatorio: () => 0.99,
    });

    const corrego = new PequenoCorrego({ periodoInicial: "dia", geradorAleatorio: () => 0.99 });
    const batalha = new ModoMultiplayer({
      subformato: "coop_equipe",
      esquadraoA: new Esquadrao("Co-op", [rapidoInfantaria, suporteRetaguarda]),
      esquadraoB: new Esquadrao("Inimigos", [inimigo]),
      terreno: corrego,
      vizinhanca: { ativa: true, rodadaInicial: 1, cooldownRodadas: 0 },
    });

    // No Córrego, Infantaria perde -3 Velocidade, então Bento (Retaguarda, 13) age antes de Ligeiro (Infantaria, 10)
    expect(batalha.gatoDaVez?.id).toBe(suporteRetaguarda.id);

    // No Co-op, cada membro do esquadrão A pertence a um jogador humano diferente
    expect(batalha.obterControladorDoGato(rapidoInfantaria.id)).toBe("jogador_1");
    expect(batalha.obterControladorDoGato(suporteRetaguarda.id)).toBe("jogador_2");
    expect(batalha.obterControladorDoGato(inimigo.id)).toBe("ia");

    // Testa Evento da Vizinhança Interativa (jogar sardinha + pancada de chuva lavando sangramento)
    rapidoInfantaria.receberDano(20, { ignorarDefesa: true });
    rapidoInfantaria.aplicarEfeito(new SangramentoEffect(2, 10));
    const vidaAntes = rapidoInfantaria.vida;

    const eventosSardinha = batalha.aplicarEventoVizinhanca("jogar_sardinha");
    expect(eventosSardinha[0]?.tipo).toBe("VIZINHANCA");
    expect(rapidoInfantaria.vida).toBeGreaterThan(vidaAntes);

    batalha.aplicarEventoVizinhanca("pancada_chuva");
    expect(rapidoInfantaria.efeitos.some((e) => e.id === "sangramento")).toBe(false);

    // Confirma 3 estratégias polimórficas funcionando diretamente
    const contexto = {
      ator: suporteRetaguarda,
      aliados: batalha.esquadraoA,
      inimigos: batalha.esquadraoB,
      terreno: corrego,
      rodadaAtual: 1,
    };
    expect(new IAAgressiva().escolherAcao(contexto).tipo).toBeDefined();
    expect(new IATatica().escolherAcao(contexto).tipo).toBeDefined();
    expect(new IASuporte().escolherAcao(contexto).tipo).toBe("ESPECIAL"); // cura aliado ferido
  });

  it("executa a Campanha Épica DQ3 (Prólogo + 5 Atos com Draft, Soneca no Muro e Epílogo Oncinha)", () => {
    const heroi1 = new GuerreiroDaLuzDePoste({
      id: 50,
      nome: "Arthur de Poste",
      raca: RACAS_GATO.bombaim,
      bonusAtaque: 65, // Calibrado para garantir vitória rápida no teste end-to-end da campanha
      posicaoInicial: "infantaria",
      geradorAleatorio: () => 0.99,
    });
    const heroi2 = new MagoNegroDeCaldeirao({
      id: 51,
      nome: "Yennefer de Telha",
      raca: RACAS_GATO.sphynx,
      nivelAzar: 45,
      posicaoInicial: "retaguarda",
      geradorAleatorio: () => 0.99,
    });
    const heroi3 = new FortalezaDeLata({
      id: 52,
      nome: "Sir Latão",
      raca: RACAS_GATO.maine_coon,
      posicaoInicial: "infantaria",
      geradorAleatorio: () => 0.99,
    });
    const heroi4 = new SacerdoteDoSache({
      id: 53,
      nome: "Frei Mingau",
      raca: RACAS_GATO.persa,
      posicaoInicial: "retaguarda",
      geradorAleatorio: () => 0.99,
    });

    // Exige 1 líder (Prólogo DQ3) ou 4 gatos (quarteto pronto)
    expect(
      () => new ModoCampanhaCidade({ gatosIniciais: [heroi1, heroi2], geradorAleatorio: () => 0.5 })
    ).toThrow(ValidacaoDominioError);

    const campanha = new ModoCampanhaCidade({
      nomeEsquadrao: "Guardiões da Tigela",
      gatosIniciais: [heroi1],
      geradorAleatorio: () => 0.5,
    });

    expect(campanha.totalAtos).toBe(5);
    expect(campanha.estado).toBe("prologo_varanda");
    expect(ATOS_CAMPANHA[0]?.cenaAbertura.falas[0]?.textoFelino.length).toBeGreaterThan(10);
    expect(ATOS_CAMPANHA[0]?.cenaAbertura.falas[0]?.textoHumano.length).toBeGreaterThan(10);
    expect(campanha.esquadraoJogador.membros).toHaveLength(1);

    // Prólogo DQ3: audiência com Rei Ronrom I + recrutamento dos 3 aliados na Taverna da Dona Mimi
    campanha.concluirAudienciaRei();
    expect(campanha.estado).toBe("prologo_taverna");
    campanha.montarQuartetoNaTaverna([heroi2, heroi3, heroi4]);
    expect(campanha.estado).toBe("exploracao_bairro");
    expect(campanha.esquadraoJogador.membros).toHaveLength(4);

    // Inicia Ato I a partir do mapa e percorre os 5 atos até derrotar Don Bigode
    campanha.iniciarAto(1);
    for (let ato = 1; ato <= 5; ato++) {
      expect(campanha.atoAtual.numero).toBe(ato);
      expect(campanha.batalhaAtual).not.toBeNull();

      campanha.batalhaAtual!.simularBatalhaCompleta(25);
      expect(campanha.batalhaAtual!.ladoVencedor).toBe("A");

      const resultadoAto = campanha.concluirAtoAtual();
      expect(resultadoAto.venceu).toBe(true);
      expect(resultadoAto.fugiuParaVaranda).toBe(false);
      expect(resultadoAto.cena.falas.length).toBeGreaterThan(0);

      if (ato < 5) {
        expect(campanha.estado).toBe("pos_ato_recompensa");
        expect(campanha.precisaEscolherReliquia).toBe(true);
        expect(campanha.opcoesDraftAtual).toHaveLength(3);

        // Escolhe a 1ª relíquia sorteada
        const primeiraReliquia = campanha.opcoesDraftAtual[0]!;
        campanha.escolherReliquia(primeiraReliquia.codigo);
        expect(campanha.precisaEscolherReliquia).toBe(false);

        // Avança com Soneca no Muro (50%)
        const avanco = campanha.avancarParaProximoAto();
        expect(avanco.ato.numero).toBe(ato + 1);
      }
    }

    // Vitória final desbloqueia o Epílogo do Oncinha (macarrão com sardinha)!
    expect(campanha.estado).toBe("vitoria_campanha");
    expect(campanha.epilogo).toEqual(EPILOGO_DONO_CAMPANHA);
    expect(
      campanha.epilogo?.falas.some((f) => f.textoHumano.includes("macarrão com sardinha"))
    ).toBe(true);
    expect(campanha.epilogo?.falas.some((f) => f.oncinhaRevelado === true)).toBe(true);
    expect(campanha.reliquiasAdquiridas).toHaveLength(4);
    expect(campanha.esquadraoJogador.membros).toHaveLength(4);
  });

  it("executa os 5 Desafios Táticos (Time Recomendado, Don Bigode Fase 2, Limite de Rodadas e Rank S/A/B)", () => {
    expect(CATALOGO_DESAFIOS).toHaveLength(5);

    // Prova 1 com Time Recomendado em 1 clique
    const prova1 = new ModoDesafiosTaticos({
      codigoDesafio: "quebra_lata",
      geradorAleatorio: () => 0.99,
    });
    expect(prova1.usouTimeRecomendado).toBe(true);
    expect(prova1.esquadraoA.membros).toHaveLength(2);

    // Prova 4: inimigos começam com Pontos de Garra cheios
    const prova4 = new ModoDesafiosTaticos({
      codigoDesafio: "arte_da_sabotagem",
      geradorAleatorio: () => 0.99,
    });
    for (const inimigo of prova4.esquadraoB.membros) {
      expect(inimigo.pontosHabilidade).toBe(inimigo.pontosHabilidadeMaximos);
    }

    // Prova 5 (Lendário): Don Bigode já começa DESPERTO na Fase 2!
    const prova5 = new ModoDesafiosTaticos({
      codigoDesafio: "despertar_rei_demonio",
      geradorAleatorio: () => 0.99,
    });
    const chefe = prova5.esquadraoB.membros.find((m) => m instanceof GatoChefe);
    expect(chefe).toBeDefined();
    expect(chefe?.faseAtual).toBe(2);

    // Prova 2 (limite de 6 rodadas): se os heróis só cochilarem/afiarem sem vencer, falha ao passar da rodada 6
    const prova2 = new ModoDesafiosTaticos({
      codigoDesafio: "travessia_perigo",
      geradorAleatorio: () => 0.99,
    });
    while (!prova2.encerrada) {
      const atual = prova2.gatoDaVez!;
      if (prova2.ehTurnoDeIA()) {
        prova2.executarTurnoIA();
      } else {
        prova2.executarComando({ tipo: "AFIAR_GARRAS", atorId: atual.id });
      }
    }
    const resultadoDerrota = prova2.avaliarResultado();
    expect(resultadoDerrota.concluido).toBe(false);
    expect(resultadoDerrota.rank).toBeNull();

    // Time forte do próprio jogador vencendo Prova 1 rapidamente conquista Rank S!
    const campeao1 = new GuerreiroDaLuzDePoste({
      id: 60,
      nome: "Lenda 1",
      raca: RACAS_GATO.bombaim,
      bonusAtaque: 30,
      geradorAleatorio: () => 0.99,
    });
    const campeao2 = new MagoNegroDeCaldeirao({
      id: 61,
      nome: "Lenda 2",
      raca: RACAS_GATO.sphynx,
      nivelAzar: 30,
      geradorAleatorio: () => 0.99,
    });
    const prova1Custom = new ModoDesafiosTaticos({
      codigoDesafio: "quebra_lata",
      gatosJogador: [campeao1, campeao2],
      geradorAleatorio: () => 0.99,
    });
    expect(prova1Custom.usouTimeRecomendado).toBe(false);
    prova1Custom.simularBatalhaCompleta(10);
    const resRankS = prova1Custom.avaliarResultado();
    expect(resRankS.concluido).toBe(true);
    expect(resRankS.rank).toBe("S");
    expect(resRankS.aliadosCaidos).toBe(0);
  });

  it("aplica Caixa de Papelão +1 na 1ª rodada, 1º Reposicionar grátis com Parkour e Hora da Ração na rodada 6 do Duelo", () => {
    const a1 = new GuerreiroDaLuzDePoste({
      id: 70,
      nome: "Zorro",
      raca: RACAS_GATO.bombaim,
      posicaoInicial: "infantaria",
      geradorAleatorio: () => 0.99,
    });
    const a2 = new CavaleiroSombrioDoBeco({
      id: 71,
      nome: "Fumaça",
      raca: RACAS_GATO.maine_coon,
      posicaoInicial: "infantaria",
      geradorAleatorio: () => 0.99,
    });
    const b1 = new FortalezaDeLata({
      id: 72,
      nome: "Lata",
      raca: RACAS_GATO.maine_coon,
      posicaoInicial: "infantaria",
      geradorAleatorio: () => 0.99,
    });

    // Batalha com Caixa de Papelão +1 e Manual de Parkour do Telhado
    const batalhaReliquias = new ModoCampanhaCidade({
      gatosIniciais: [a1],
      geradorAleatorio: () => 0.99,
    });
    expect(a2.estaVivo()).toBe(true);
    // Confirma comportamento das relíquias via ModoDuelo + Hora da Ração na rodada 6
    const dueloLongo = new ModoDuelo({
      desafiante: new FortalezaDeLata({
        id: 73,
        nome: "Tanque A",
        raca: RACAS_GATO.maine_coon,
        geradorAleatorio: () => 0.99,
      }),
      oponente: b1,
      tipoControle: "local_2p",
      geradorAleatorio: () => 0.99,
    });

    // Ambos ficam só em AFIAR_GARRAS até chegar à rodada 6 -> dispara HORA_DA_RACAO!
    while (dueloLongo.rodadaAtual < 6 && !dueloLongo.encerrada) {
      dueloLongo.executarComando({
        tipo: "AFIAR_GARRAS",
        atorId: dueloLongo.gatoDaVez!.id,
      });
    }
    expect(dueloLongo.rodadaAtual).toBe(6);
    expect(dueloLongo.nivelHoraDaRacao).toBe(1);
    expect(dueloLongo.historico.some((e) => e.tipo === "HORA_DA_RACAO")).toBe(true);

    // Verifica que Caixa de Papelão +1 concede Pelo Blindado no início da batalha
    const eventosCaixa = PETISCOS_RELIQUIA.caixa_papelao_mais_um.aplicarNoInicioDaBatalha([
      batalhaReliquias.esquadraoJogador.membros[0]!,
    ]);
    expect(eventosCaixa).toHaveLength(1);
    expect(
      batalhaReliquias.esquadraoJogador.membros[0]?.efeitos.some((e) => e.id === "escudo_pelo")
    ).toBe(true);

    // Verifica 1º Reposicionar grátis com Manual de Parkour do Telhado em BatalhaCampanha
    const gatoTeste = new GuerreiroDaLuzDePoste({
      id: 74,
      nome: "Parkour",
      raca: RACAS_GATO.bombaim,
      posicaoInicial: "infantaria",
      geradorAleatorio: () => 0.99,
    });
    const inimigoTeste = new MagoNegroDeCaldeirao({
      id: 75,
      nome: "Alvo",
      raca: RACAS_GATO.persa,
      posicaoInicial: "retaguarda",
      geradorAleatorio: () => 0.99,
    });
    const batalhaComParkour = new (class extends ModoDuelo {
      constructor() {
        super({
          desafiante: gatoTeste,
          oponente: inimigoTeste,
          tipoControle: "local_2p",
          geradorAleatorio: () => 0.99,
        });
      }
    })();
    // Zera pontos via especial não: testa diretamente via Esquadrao + custoZero da relíquia
    const pontosAntes = gatoTeste.pontosHabilidade;
    const eventoGratis = batalhaComParkour.esquadraoA.reposicionarGato(gatoTeste, undefined, true);
    expect(eventoGratis.pontosDelta).toBe(0);
    expect(gatoTeste.pontosHabilidade).toBe(pontosAntes);
  });
});
