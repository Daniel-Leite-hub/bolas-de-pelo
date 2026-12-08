import { describe, expect, it } from "vitest";
import { Esquadrao } from "../src/domain/battle/Esquadrao";
import { ModoMultiplayer } from "../src/domain/modes";
import { DoenteEffect, SangramentoEffect } from "../src/domain/effects";
import {
  CavaleiroSombrioDoBeco,
  FortalezaDeLata,
  GuerreiroDaLuzDePoste,
  MagoNegroDeCaldeirao,
  NinjaDoTelhado,
  RACAS_GATO,
  SacerdoteDoSache,
} from "../src/domain/entities";
import {
  AlvoInvalidoError,
  BatalhaInvalidaError,
  EnergiaInsuficienteError,
  JogadorDuplicadoError,
} from "../src/domain/exceptions";
import { CicloDiaNoite } from "../src/domain/perspective/CicloDiaNoite";
import {
  AreaGramada,
  ArvoreDaPraca,
  CarneNoVaral,
  LixeiraDoBeco,
  MulherQueAlimentaGatos,
  ORDEM_TERRENOS_CAMPANHA,
  PequenoCorrego,
  QuintalDoCachorro,
  RuaDasCasas,
  TerrenoBaldio,
  criarTerrenoPorCodigo,
} from "../src/domain/territories";

describe("Passo 3A — Formacao 2x2 (Esquadrao), Ciclo Dia/Noite, Elementos e 5 Terrenos", () => {
  it("deve validar Esquadrao 2x2: limite de 4, cobertura de Infantaria, reposicionamento rapido (1 pt) e Peso Pesado", () => {
    const frente1 = new GuerreiroDaLuzDePoste({ id: 1, nome: "Herói", raca: RACAS_GATO.vira_lata });
    const frente2 = new FortalezaDeLata({ id: 2, nome: "Lata", raca: RACAS_GATO.maine_coon });
    const fundo1 = new MagoNegroDeCaldeirao({ id: 3, nome: "Salém", raca: RACAS_GATO.sphynx });
    const fundo2 = new SacerdoteDoSache({ id: 4, nome: "Mingau", raca: RACAS_GATO.persa });
    const quinto = new NinjaDoTelhado({ id: 5, nome: "Extra", raca: RACAS_GATO.siames });

    const esquadrao = new Esquadrao("Gangue do Muro", [frente1, frente2, fundo1, fundo2]);
    expect(esquadrao.listarLinha("infantaria")).toHaveLength(2);
    expect(esquadrao.listarLinha("retaguarda")).toHaveLength(2);

    expect(() => esquadrao.adicionarGato(quinto)).toThrow(BatalhaInvalidaError);

    const esqDuplicado = new Esquadrao("Teste");
    esqDuplicado.adicionarGato(frente1);
    expect(() => esqDuplicado.adicionarGato(frente1)).toThrow(JogadorDuplicadoError);

    // Cobertura: atacante corpo a corpo NAO pode atingir Retaguarda enquanto Infantaria estiver viva
    const atacanteCorpo = new CavaleiroSombrioDoBeco({ id: 10, nome: "Rival" });
    const atacanteDistancia = new MagoNegroDeCaldeirao({ id: 11, nome: "Bruxo" });
    const atacanteFurtivo = new NinjaDoTelhado({ id: 12, nome: "Ninja" });

    expect(() => esquadrao.validarAlvoParaAtacante(atacanteCorpo, fundo1)).toThrow(AlvoInvalidoError);
    expect(esquadrao.listarAlvosValidos(atacanteCorpo).map((g) => g.id)).toEqual([1, 2]);
    expect(esquadrao.listarAlvosValidos(atacanteDistancia)).toHaveLength(4);
    expect(esquadrao.listarAlvosValidos(atacanteFurtivo)).toHaveLength(4);

    // Reposicionar custa 1 pt e troca com aliado quando linha destino cheia (sem gastar turno!)
    const ptsAntes = frente1.pontosHabilidade;
    const troca = esquadrao.reposicionarGato(frente1, fundo1);
    expect(troca.tipo).toBe("REPOSICIONAR");
    expect(frente1.pontosHabilidade).toBe(ptsAntes - 1);
    expect(frente1.posicao).toBe("retaguarda");
    expect(fundo1.posicao).toBe("infantaria");

    // Sem pontos de habilidade lanca EnergiaInsuficienteError
    frente1.perderPontosHabilidade(10);
    expect(() => esquadrao.reposicionarGato(frente1)).toThrow(EnergiaInsuficienteError);

    // Inversao 180° respeita Peso Pesado do Maine Coon (frente2 continua na infantaria!)
    const eventosInversao = esquadrao.inverterFormacao();
    expect(eventosInversao).toHaveLength(4);
    expect(frente2.posicao).toBe("infantaria"); // Maine Coon nao se mexe!
    expect(frente1.posicao).toBe("infantaria"); // estava na retaguarda, virou infantaria
  });

  it("deve alternar CicloDiaNoite a cada 2 rodadas com previsao humana precisa", () => {
    const ciclo = new CicloDiaNoite("dia", 2);
    expect(ciclo.periodoAtual).toBe("dia");
    expect(ciclo.rodadasAteProximaVirada).toBe(2);
    expect(ciclo.obterPrevisaoHumana()).toContain("2 rodadas");

    // Fim da rodada 1 -> continua Dia, falta 1 rodada para anoitecer
    expect(ciclo.avancarRodada()).toBeNull();
    expect(ciclo.periodoAtual).toBe("dia");
    expect(ciclo.rodadasAteProximaVirada).toBe(1);
    expect(ciclo.obterPrevisaoHumana()).toContain("1 rodada");

    // Fim da rodada 2 -> ANOITECE!
    const anoiteceu = ciclo.avancarRodada();
    expect(anoiteceu?.tipo).toBe("TERRITORIO");
    expect(ciclo.periodoAtual).toBe("noite");
    expect(ciclo.estadoAtual.cachorroAcordado).toBe(false);
    expect(ciclo.estadoAtual.tiaDosGatosAtiva).toBe(false);

    // Fim da rodada 3 (ainda Noite) e rodada 4 (AMANHECE!)
    expect(ciclo.avancarRodada()).toBeNull();
    const amanheceu = ciclo.avancarRodada();
    expect(amanheceu?.tipo).toBe("TERRITORIO");
    expect(ciclo.periodoAtual).toBe("dia");
  });

  it("deve validar os 4 Elementos Interativos (Carne no Varal, Lixeira, Arvore e Dona Lurdes)", () => {
    const carne = new CarneNoVaral();
    const siames = new NinjaDoTelhado({ id: 1, nome: "Veloz", raca: RACAS_GATO.siames });
    siames.receberDano(30, { ignorarDefesa: true, ignorarEscudo: true });

    const evCarne = carne.interagir(siames, "dia");
    expect(evCarne.tipo).toBe("CENARIO");
    expect(evCarne.cura).toBeGreaterThanOrEqual(18);
    expect(siames.efeitos.map((e) => e.id)).toEqual(["furia"]);
    expect(() => carne.interagir(siames, "dia")).toThrow(BatalhaInvalidaError); // 1 uso apenas!

    // Lixeira: bonus extra para FortalezaDeLata e risco/recompensa (azar aplica Adoentado + 2 pts)
    const lixeira = new LixeiraDoBeco();
    const fortaleza = new FortalezaDeLata({ id: 2, nome: "Latão", raca: RACAS_GATO.vira_lata });
    fortaleza.perderPontosHabilidade(2); // 0 pts
    const evLixeiraSorte = lixeira.interagir(fortaleza, "dia", () => 0.01);
    expect(evLixeiraSorte.pontosDelta).toBe(2); // 1 base + 1 bonus Fortaleza

    const bombaim = new GuerreiroDaLuzDePoste({ id: 3, nome: "Pantera", raca: RACAS_GATO.bombaim });
    bombaim.perderPontosHabilidade(3); // 0 pts
    const evLixeiraAzar = lixeira.interagir(bombaim, "dia", () => 0.99);
    expect(evLixeiraAzar.statusAplicado).toBe("Adoentado");
    expect(evLixeiraAzar.pontosDelta).toBe(2);

    // Arvore: reutilizavel, sobe para Retaguarda (exceto Maine Coon) e da +2 pts se Furt >= 15
    const arvore = new ArvoreDaPraca();
    const furtivo = new NinjaDoTelhado({
      id: 4,
      nome: "Ágil",
      raca: RACAS_GATO.siames,
      posicaoInicial: "infantaria",
    });
    furtivo.perderPontosHabilidade(2);
    const evArvore = arvore.interagir(furtivo, "noite");
    expect(furtivo.posicao).toBe("retaguarda");
    expect(evArvore.pontosDelta).toBe(2);
    expect(furtivo.efeitos.map((e) => e.id)).toContain("escudo_pelo");
    expect(arvore.estaDisponivel("noite")).toBe(true); // reutilizavel!

    // Dona Lurdes: somente de Dia, cura + limpa debuffs + 1 pt
    const donaLurdes = new MulherQueAlimentaGatos();
    expect(donaLurdes.estaDisponivel("noite")).toBe(false);
    expect(() => donaLurdes.interagir(bombaim, "noite")).toThrow(BatalhaInvalidaError);

    bombaim.receberDano(25, { ignorarDefesa: true, ignorarEscudo: true });
    bombaim.aplicarEfeito(new DoenteEffect(2));
    const evLurdes = donaLurdes.interagir(bombaim, "dia");
    expect(evLurdes.cura).toBeGreaterThanOrEqual(16);
    expect(bombaim.efeitos).toHaveLength(0); // debuff limpo!
  });

  it("deve validar RuaDasCasas (susto 25% ao atravessar), AreaGramada (Cochilo +10) e TerrenoBaldio (+15% furtivo)", () => {
    // 1. Rua das Casas: corpo_a_corpo atravessa e pode se assustar; distancia NAO atravessa!
    const rua = new RuaDasCasas({ geradorAleatorio: () => 0.05 }); // < 0.25 -> dispara susto
    const guerreiroBombaim = new GuerreiroDaLuzDePoste({
      id: 1,
      nome: "Pantera",
      raca: RACAS_GATO.bombaim,
    });
    const mago = new MagoNegroDeCaldeirao({ id: 2, nome: "Salém", raca: RACAS_GATO.sphynx });

    expect(rua.aoRealizarAtaque(mago, guerreiroBombaim)).toBeNull(); // distancia nao atravessa!

    const sustoRua = rua.aoRealizarAtaque(guerreiroBombaim, mago);
    expect(sustoRua?.tipo).toBe("SUSTO");
    // Bombaim transforma susto em Furia sem perder vida nem pontos!
    expect(guerreiroBombaim.vida).toBe(guerreiroBombaim.vidaMaxima);
    expect(guerreiroBombaim.efeitos.map((e) => e.id)).toEqual(["furia"]);

    // 2. Area Gramada: sombra +10 HP + Dia +8 HP + Persa +12 HP no Cochilo da Tarde!
    const grama = new AreaGramada();
    const persa = new SacerdoteDoSache({ id: 3, nome: "Duque", raca: RACAS_GATO.persa });
    persa.receberDano(40, { ignorarDefesa: true, ignorarEscudo: true });
    const cochiloGrama = persa.cochiloDaTarde(grama);
    expect(cochiloGrama.cura).toBe(30); // 12 (Persa) + 8 (Dia) + 10 (AreaGramada) = 30!
    expect(grama.modificarDanoCausado(guerreiroBombaim, 20)).toBe(22); // Infantaria +10%

    // 3. Terreno Baldio: furtivo e retaguarda ganham +15%
    const baldio = new TerrenoBaldio();
    expect(baldio.modificarDanoCausado(mago, 20)).toBe(23); // retaguarda +15%
    expect(baldio.modificarDanoCausado(guerreiroBombaim, 20)).toBe(20); // infantaria corpo_a_corpo neutro
  });

  it("deve validar PequenoCorrego (frio no Sphynx, -3 Vel Infantaria, lava Sangramento) e QuintalDoCachorro (Chrono)", () => {
    expect(ORDEM_TERRENOS_CAMPANHA).toHaveLength(5);
    expect(criarTerrenoPorCodigo("pequeno_corrego")).toBeInstanceOf(PequenoCorrego);

    // Pequeno Corrego
    const corrego = new PequenoCorrego();
    const sphynx = new MagoNegroDeCaldeirao({
      id: 1,
      nome: "Faraó",
      raca: RACAS_GATO.sphynx,
      posicaoInicial: "infantaria",
    });
    const guerreiro = new GuerreiroDaLuzDePoste({
      id: 2,
      nome: "Herói",
      raca: RACAS_GATO.vira_lata,
      posicaoInicial: "infantaria",
    });

    expect(corrego.ehTerrenoFrio).toBe(true);
    expect(corrego.modificarVelocidadeTurno(guerreiro)).toBe(guerreiro.velocidade - 3);
    expect(corrego.modificarDanoCausado(sphynx, 20)).toBe(23); // distancia +15%

    // Agua lava Sangramento na Infantaria no fim da rodada
    guerreiro.aplicarEfeito(new SangramentoEffect(2, 10));
    const eventosCorrego = corrego.processarFimDeRodada([guerreiro, sphynx], 1);
    expect(eventosCorrego.some((e) => e.mensagem.includes("lavou o Sangramento"))).toBe(true);
    expect(guerreiro.efeitos).toHaveLength(0);

    // Quintal do Cachorro: Chrono avisa na Rodada 1, late na Rodada 2 (Dia) e dorme na Rodada 3-4 (Noite!)
    const quintal = new QuintalDoCachorro();
    const frenteNormal = new GuerreiroDaLuzDePoste({
      id: 10,
      nome: "Pipoca",
      raca: RACAS_GATO.vira_lata,
      posicaoInicial: "infantaria",
      geradorAleatorio: () => 0.99,
    });
    const frenteLata = new FortalezaDeLata({
      id: 11,
      nome: "Latão",
      raca: RACAS_GATO.vira_lata,
      posicaoInicial: "infantaria",
    });

    expect(quintal.obterPrevisaoHumana(1)).toContain("Chrono");
    expect(quintal.obterPrevisaoHumana(1)).toContain("vai latir na Infantaria na próxima rodada");

    // Fim da Rodada 1 (impar, Dia): Chrono nao late ainda
    const fimR1 = quintal.processarFimDeRodada([frenteNormal, frenteLata], 1);
    expect(fimR1).toHaveLength(0);

    // Fim da Rodada 2 (par, Dia): Chrono late na Infantaria e depois ANOITECE!
    const fimR2 = quintal.processarFimDeRodada([frenteNormal, frenteLata], 2);
    expect(fimR2.filter((e) => e.tipo === "SUSTO")).toHaveLength(2);
    expect(frenteNormal.posicao).toBe("retaguarda"); // assustou e recuou!
    expect(frenteLata.posicao).toBe("infantaria"); // fechou a escotilha do Mecha de Lata!
    expect(quintal.periodoAtual).toBe("noite");

    // Rodada 4 (par, mas NOITE!): Chrono esta dormindo -> zero latidos e +10% dano sob o luar!
    expect(quintal.modificarDanoCausado(frenteLata, 20)).toBe(22);
    quintal.processarFimDeRodada([frenteNormal, frenteLata], 3);
    const fimR4 = quintal.processarFimDeRodada([frenteNormal, frenteLata], 4);
    expect(fimR4.filter((e) => e.tipo === "SUSTO")).toHaveLength(0);
    expect(quintal.periodoAtual).toBe("dia"); // amanheceu para a Rodada 5!
  });

  it("deve manter o invariante 2x2 apos Emboscada, Lata Sonica, reposicionar com CAIDO e respeitar Peso Pesado", () => {
    // 1. reposicionarGato em linha com 1 vivo + 1 CAIDO desloca o CAIDO silenciosamente para manter <= 2 por linha
    const a1 = new GuerreiroDaLuzDePoste({ id: 1, nome: "A1", raca: RACAS_GATO.vira_lata, posicaoInicial: "infantaria" });
    const a2 = new NinjaDoTelhado({ id: 2, nome: "A2", raca: RACAS_GATO.siames, posicaoInicial: "infantaria" });
    const a3 = new MagoNegroDeCaldeirao({ id: 3, nome: "A3", raca: RACAS_GATO.sphynx, posicaoInicial: "retaguarda" });
    const a4 = new SacerdoteDoSache({ id: 4, nome: "A4", raca: RACAS_GATO.persa, posicaoInicial: "retaguarda" });
    const esq = new Esquadrao("Teste CAIDO", [a1, a2, a3, a4]);

    a4.receberDano(999, { ignorarDefesa: true, ignorarEscudo: true });
    expect(a4.estaVivo()).toBe(false);

    esq.reposicionarGato(a1);
    expect(a1.posicao).toBe("retaguarda");
    expect(a3.posicao).toBe("retaguarda"); // vivo nao precisou sair!
    expect(a4.posicao).toBe("infantaria"); // CAIDO cedeu o slot visual
    expect(esq.listarLinha("infantaria", false)).toHaveLength(2);
    expect(esq.listarLinha("retaguarda", false)).toHaveLength(2);

    // 2. Batalha real 4v4: Emboscada do Telhado e Lata Sonica nunca deixam 3+ gatos na mesma fileira
    const ninja = new NinjaDoTelhado({
      id: 10,
      nome: "Kuro",
      raca: RACAS_GATO.siames,
      posicaoInicial: "retaguarda",
      geradorAleatorio: () => 0.99,
    });
    const lataAliado = new FortalezaDeLata({
      id: 11,
      nome: "Sir Latão",
      raca: RACAS_GATO.vira_lata,
      posicaoInicial: "infantaria",
      geradorAleatorio: () => 0.99,
    });
    const guerreiroAliado = new GuerreiroDaLuzDePoste({
      id: 12,
      nome: "Pantera",
      raca: RACAS_GATO.vira_lata,
      posicaoInicial: "infantaria",
      geradorAleatorio: () => 0.99,
    });
    const curaAliado = new SacerdoteDoSache({
      id: 13,
      nome: "Bolinha",
      raca: RACAS_GATO.persa,
      posicaoInicial: "retaguarda",
      geradorAleatorio: () => 0.99,
    });

    const inimigoFrente1 = new FortalezaDeLata({
      id: 20,
      nome: "Capitão Lata-Velha",
      raca: RACAS_GATO.maine_coon, // imune a empurrão
      posicaoInicial: "infantaria",
      geradorAleatorio: () => 0.99,
    });
    const inimigoFrente2 = new GuerreiroDaLuzDePoste({
      id: 21,
      nome: "Cabo Pregador",
      raca: RACAS_GATO.vira_lata,
      posicaoInicial: "infantaria",
      geradorAleatorio: () => 0.99,
    });
    const inimigoFundo1 = new SacerdoteDoSache({
      id: 22,
      nome: "Irmã Mingau",
      raca: RACAS_GATO.persa,
      posicaoInicial: "retaguarda",
      geradorAleatorio: () => 0.99,
    });
    const inimigoFundo2 = new MagoNegroDeCaldeirao({
      id: 23,
      nome: "Sussurro",
      raca: RACAS_GATO.sphynx,
      posicaoInicial: "retaguarda",
      geradorAleatorio: () => 0.99,
    });

    const batalha = new ModoMultiplayer({
      subformato: "pvp_equipe",
      esquadraoA: new Esquadrao("Heróis", [guerreiroAliado, lataAliado, ninja, curaAliado]),
      esquadraoB: new Esquadrao("Guarda", [inimigoFrente1, inimigoFrente2, inimigoFundo1, inimigoFundo2]),
      codigoTerreno: "area_gramada",
      vizinhanca: { ativa: true, rodadaInicial: 1 },
      geradorAleatorio: () => 0.99,
    });

    // Kuro (Siamês, mais rápido) age primeiro e usa Emboscada do Telhado em Irmã Mingau (retaguarda -> infantaria)
    expect(batalha.gatoDaVez?.id).toBe(ninja.id);
    const resEmboscada = batalha.executarComando({
      tipo: "ESPECIAL",
      atorId: ninja.id,
      alvoId: inimigoFundo1.id,
    });

    expect(inimigoFundo1.posicao).toBe("infantaria");
    expect(inimigoFrente1.posicao).toBe("infantaria"); // Maine Coon manteve posição!
    expect(inimigoFrente2.posicao).toBe("retaguarda"); // Cabo Pregador cedeu espaço!
    expect(batalha.esquadraoB.listarLinha("infantaria", false)).toHaveLength(2);
    expect(batalha.esquadraoB.listarLinha("retaguarda", false)).toHaveLength(2);
    expect(resEmboscada.eventos.some((e) => e.tipo === "REPOSICIONAR" && e.atorId === inimigoFrente2.id)).toBe(true);

    // Se Irmã Mingau cair na infantaria e outro inimigo for puxado, o CAÍDO cede slot silenciosamente
    inimigoFundo1.receberDano(999, { ignorarDefesa: true, ignorarEscudo: true });
    inimigoFundo2.moverPosicaoForcada("infantaria");
    const evSilencioso = batalha.esquadraoB.rebalancearFormacaoAposDeslocamento([inimigoFundo2.id]);
    expect(evSilencioso).toHaveLength(0);
    expect(inimigoFundo1.posicao).toBe("retaguarda");
    expect(batalha.esquadraoB.listarLinha("infantaria", false)).toHaveLength(2);
    expect(batalha.esquadraoB.listarLinha("retaguarda", false)).toHaveLength(2);

    // 3. Vizinhança soltar_cachorro assustando toda a Infantaria de um esquadrão 2x2 mantém 2 por fileira
    batalha.aplicarEventoVizinhanca("soltar_cachorro");
    expect(batalha.esquadraoA.listarLinha("infantaria", false)).toHaveLength(2);
    expect(batalha.esquadraoA.listarLinha("retaguarda", false)).toHaveLength(2);

    // 4. Dois Maine Coons vivos na mesma fileira preservam Peso Pesado mesmo quando um 3o gato entra
    const mc1 = new FortalezaDeLata({ id: 30, nome: "MC1", raca: RACAS_GATO.maine_coon, posicaoInicial: "infantaria" });
    const mc2 = new CavaleiroSombrioDoBeco({ id: 31, nome: "MC2", raca: RACAS_GATO.maine_coon, posicaoInicial: "infantaria" });
    const puxado = new SacerdoteDoSache({ id: 32, nome: "Puxado", raca: RACAS_GATO.persa, posicaoInicial: "retaguarda" });
    const esqColossos = new Esquadrao("Colossos", [mc1, mc2, puxado]);
    puxado.moverPosicaoForcada("infantaria");
    const evColossos = esqColossos.rebalancearFormacaoAposDeslocamento([puxado.id]);
    expect(evColossos).toHaveLength(0);
    expect(mc1.posicao).toBe("infantaria");
    expect(mc2.posicao).toBe("infantaria");
    expect(puxado.posicao).toBe("infantaria");

    // 5. Lata Sônica empurrando Infantaria -> Retaguarda em esquadrão 2x2 mantém 2 por fileira
    const bLata = new ModoMultiplayer({
      subformato: "pvp_equipe",
      esquadraoA: new Esquadrao("LataSquad", [
        new FortalezaDeLata({
          id: 40,
          nome: "Atirador",
          raca: RACAS_GATO.vira_lata,
          posicaoInicial: "infantaria",
          geradorAleatorio: () => 0.99,
        }),
        new SacerdoteDoSache({
          id: 41,
          nome: "Suporte",
          raca: RACAS_GATO.persa,
          posicaoInicial: "retaguarda",
          geradorAleatorio: () => 0.99,
        }),
      ]),
      esquadraoB: new Esquadrao("Alvos", [
        new GuerreiroDaLuzDePoste({
          id: 50,
          nome: "Frente 1",
          raca: RACAS_GATO.vira_lata,
          posicaoInicial: "infantaria",
          geradorAleatorio: () => 0.99,
        }),
        new CavaleiroSombrioDoBeco({
          id: 51,
          nome: "Frente 2",
          raca: RACAS_GATO.bombaim,
          posicaoInicial: "infantaria",
          geradorAleatorio: () => 0.99,
        }),
        new MagoNegroDeCaldeirao({
          id: 52,
          nome: "Fundo 1",
          raca: RACAS_GATO.sphynx,
          posicaoInicial: "retaguarda",
          geradorAleatorio: () => 0.99,
        }),
        new SacerdoteDoSache({
          id: 53,
          nome: "Fundo 2",
          raca: RACAS_GATO.persa,
          posicaoInicial: "retaguarda",
          geradorAleatorio: () => 0.99,
        }),
      ]),
      codigoTerreno: "area_gramada",
      geradorAleatorio: () => 0.99,
    });

    // Avança turnos até a vez da Fortaleza de Lata (#40) e dispara Lata Sônica no Frente 1 (#50)
    while (bLata.gatoDaVez && bLata.gatoDaVez.id !== 40) {
      bLata.executarComando({ tipo: "AFIAR_GARRAS", atorId: bLata.gatoDaVez.id });
    }
    const resLata = bLata.executarComando({ tipo: "ESPECIAL", atorId: 40, alvoId: 50 });
    expect(bLata.esquadraoB.listarLinha("infantaria", false)).toHaveLength(2);
    expect(bLata.esquadraoB.listarLinha("retaguarda", false)).toHaveLength(2);
    expect(resLata.eventos.some((e) => e.tipo === "REPOSICIONAR")).toBe(true);
  });
});
