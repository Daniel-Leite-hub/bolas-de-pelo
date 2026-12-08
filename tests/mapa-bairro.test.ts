import { describe, expect, it } from "vitest";
import manifestJson from "../public/assets/manifest.json";
import { ValidacaoDominioError } from "../src/domain/exceptions";
import {
  ExploracaoBairro,
  PLANTA_BAIRRO_PADRAO,
  PlantaBairro,
  type CodigoBarreiraMapa,
  type ProgressoMapaBairro,
} from "../src/domain/map";
import { LISTA_NPCS, type CodigoNpc } from "../src/domain/narrative";
import type { CodigoTerreno } from "../src/domain/territories";

describe("Domínio do Mapa-Múndi — PlantaBairro & ExploracaoBairro (Passo 4.2)", () => {
  it("mantém dimensões 2560×1440, 23 POIs (R1–Q5), 19/19 NPCs, 5 Atos, 5 Side Quests e 6 Minigames", () => {
    const planta = new PlantaBairro();

    expect(PlantaBairro.LARGURA_MUNDO).toBe(2560);
    expect(PlantaBairro.ALTURA_MUNDO).toBe(1440);
    expect(PlantaBairro.COLUNAS).toBe(80);
    expect(PlantaBairro.LINHAS).toBe(45);
    expect(planta.pontos).toHaveLength(23);
    expect(planta.barreiras).toHaveLength(8);

    const gruposBarreiras = new Set(planta.barreiras.map((b) => b.grupoLogico));
    expect(gruposBarreiras.size).toBe(7);

    // Todos os 19 NPCs canônicos presentes nos 23 POIs
    const npcsNoMapa = new Set(planta.pontos.flatMap((p) => p.npcIds));
    expect(npcsNoMapa.size).toBe(19);
    for (const npc of LISTA_NPCS) {
      expect(npcsNoMapa.has(npc.id)).toBe(true);
    }

    // 5 Atos, 5 Side Quests e 6 Minigames
    const atos = planta.pontos.map((p) => p.atoNumero).filter((n) => n !== undefined);
    const sides = planta.pontos.map((p) => p.missaoSecundariaId).filter((s) => s !== undefined);
    const minis = planta.pontos.map((p) => p.minigameId).filter((m) => m !== undefined);

    expect(atos.sort()).toEqual([1, 2, 3, 4, 5]);
    expect(sides).toHaveLength(5);
    expect(minis).toHaveLength(6);
  });

  it("sincroniza 1:1 âncoras de NPCs, zona de gatilho Q4, props de barreiras e Viagem Rápida com manifest.json", () => {
    const planta = PLANTA_BAIRRO_PADRAO;

    // 1) 18 NPCs com sprites ambientais em manifest.json["overworld"]["npcs"]
    const overworldNpcs = manifestJson.overworld.npcs;
    const npcKeys = Object.keys(overworldNpcs) as CodigoNpc[];
    expect(npcKeys).toHaveLength(18);

    for (const npcId of npcKeys) {
      const entry = overworldNpcs[npcId as keyof typeof overworldNpcs];
      const ponto = planta.obterPontoPorNpc(npcId);
      expect(ponto).toBeDefined();
      expect(ponto!.id).toBe(entry.poi);
      expect(ponto!.setor).toBe(entry.setor);
      expect(ponto!.obterAncoraNpc(npcId)).toEqual(entry.anchor);
    }

    // Zona de gatilho estendida de Q4 (Don Bigode)
    const pontoQ4 = planta.obterPonto("Q4");
    expect(pontoQ4.zonaGatilho).toEqual(manifestJson.overworld.npcs.npc_don_bigode.triggerZone);

    // 2) 3 Props de barreiras dinâmicas (BAR_03, BAR_04, BAR_06)
    const propsManifest = manifestJson.overworld.props;
    for (const [assetKey, propSpec] of Object.entries(propsManifest)) {
      const barreira = planta.obterBarreira(propSpec.barreiraId as CodigoBarreiraMapa);
      expect(barreira.propAssetKey).toBe(assetKey);
      expect(barreira.propVisivelQuando).toBe(propSpec.visivelQuando);
      expect({
        x0: barreira.retangulo.x0,
        y0: barreira.retangulo.y0,
        x1: barreira.retangulo.x1,
        y1: barreira.retangulo.y1,
      }).toEqual(propSpec.rect);
    }

    // 3) 5 Pontos de chegada de Viagem Rápida
    const fastTravelManifest = manifestJson.cenarios["mapa-bairro-topdown"].fastTravelPoints;
    for (const [terreno, coords] of Object.entries(fastTravelManifest)) {
      expect(planta.obterPontoViagemRapida(terreno as CodigoTerreno)).toEqual(coords);
    }
  });

  it("identifica os 5 setores sem sobreposição e alterna nomes na Lente Felina × Humana", () => {
    const planta = PLANTA_BAIRRO_PADRAO;

    expect(planta.identificarSetor({ x: 304, y: 1126 })).toBe("rua_das_casas");
    expect(planta.identificarSetor({ x: 1440, y: 1288 })).toBe("rua_das_casas");
    expect(planta.identificarSetor({ x: 656, y: 656 })).toBe("area_gramada");
    expect(planta.identificarSetor({ x: 1440, y: 880 })).toBe("terreno_baldio");
    expect(planta.identificarSetor({ x: 2032, y: 960 })).toBe("pequeno_corrego");
    expect(planta.identificarSetor({ x: 2208, y: 496 })).toBe("quintal_do_cachorro");
    expect(planta.identificarSetor({ x: 2208, y: 620 })).toBe("quintal_do_cachorro");

    expect(planta.obterNomeSetor("pequeno_corrego", "felina")).toBe("Abismo do Rio da Perdição");
    expect(planta.obterNomeSetor("pequeno_corrego", "humana")).toBe("Córrego Raso de 20 cm");
  });

  it("impede quebra de sequência no Prólogo e desbloqueia progressivamente os 2 loops de atalho", () => {
    const progressoPrologo: ProgressoMapaBairro = { quartetoMontado: false, atosConcluidos: 0 };
    const exploracao = new ExploracaoBairro({ posicaoInicial: { x: 656, y: 1080 } });

    // 1) Prólogo: BAR_01A bloqueia subida do Poste antes de montar quarteto na Taverna
    const resSubidaPrologo = exploracao.moverPorVetor(0, -1, 0.5, progressoPrologo);
    expect(resSubidaPrologo.barreiraBloqueadora?.id).toBe("BAR_01A");
    expect(exploracao.posicaoLider.y).toBeGreaterThanOrEqual(1044);

    // Prólogo: BAR_01B bloqueia entrada na Avenida das Latas
    const expAvenida = new ExploracaoBairro({ posicaoInicial: { x: 1030, y: 1260 } });
    const resAvenidaPrologo = expAvenida.moverPorVetor(1, 0, 0.5, progressoPrologo);
    expect(resAvenidaPrologo.barreiraBloqueadora?.id).toBe("BAR_01B");

    // 2) Ato I: quarteto montado libera R5 (Bolinha), mas BAR_02 ainda bloqueia a Praça
    const progressoAto1: ProgressoMapaBairro = { quartetoMontado: true, atosConcluidos: 0 };
    exploracao.moverPorVetor(0, -1, 0.8, progressoAto1);
    expect(exploracao.obterInteracaoProxima(progressoAto1, "felina")?.pontoId).toBe("R5");
    const resBar02 = exploracao.moverPorVetor(0, -1, 1.0, progressoAto1);
    expect(resBar02.barreiraBloqueadora?.id).toBe("BAR_02");
    expect(exploracao.obterSetorAtual()).toBe("rua_das_casas");

    // 3) Pós-Ato I: entra na Praça, mas BAR_04 e BAR_03 seguem bloqueando Terreno Baldio
    const progressoPosAto1: ProgressoMapaBairro = { quartetoMontado: true, atosConcluidos: 1 };
    const resEntraPraca = exploracao.moverPorVetor(0, -1, 1.2, progressoPosAto1);
    expect(resEntraPraca.setorAtual).toBe("area_gramada");
    expect(PLANTA_BAIRRO_PADRAO.obterBarreira("BAR_03").propEstaVisivel(progressoPosAto1)).toBe(true);
    expect(PLANTA_BAIRRO_PADRAO.obterBarreira("BAR_04").propEstaVisivel(progressoPosAto1)).toBe(false);

    // 4) Pós-Ato II: libera BAR_04 (rampa visível) e Loop 1 BAR_03 (cadeado some!)
    const progressoPosAto2: ProgressoMapaBairro = { quartetoMontado: true, atosConcluidos: 2 };
    expect(PLANTA_BAIRRO_PADRAO.obterBarreira("BAR_03").estaBloqueada(progressoPosAto2)).toBe(false);
    expect(PLANTA_BAIRRO_PADRAO.obterBarreira("BAR_03").propEstaVisivel(progressoPosAto2)).toBe(false);
    expect(PLANTA_BAIRRO_PADRAO.obterBarreira("BAR_04").propEstaVisivel(progressoPosAto2)).toBe(true);

    // Travessia física pelo Loop 1 (Avenida -> Portão Sul BAR_03 -> Terreno Baldio)
    const expLoop1 = new ExploracaoBairro({ posicaoInicial: { x: 1552, y: 1240 } });
    const resLoop1 = expLoop1.moverPorVetor(0, -1, 1.2, progressoPosAto2);
    expect(resLoop1.setorAtual).toBe("terreno_baldio");
    expect(resLoop1.mudouSetor).toBe(true);

    // Mas Loop 2 (BAR_06 Poça da Avenida) ainda bloqueia o Córrego!
    const expLoop2 = new ExploracaoBairro({ posicaoInicial: { x: 1700, y: 1292 } });
    const resPoca = expLoop2.moverPorVetor(1, 0, 0.8, progressoPosAto2);
    expect(resPoca.barreiraBloqueadora?.id).toBe("BAR_06");
    expect(PLANTA_BAIRRO_PADRAO.obterBarreira("BAR_06").propEstaVisivel(progressoPosAto2)).toBe(true);

    // 5) Pós-Ato III: poça seca (Loop 2 aberto!) e Trilha de Terra (BAR_05) abre
    const progressoPosAto3: ProgressoMapaBairro = { quartetoMontado: true, atosConcluidos: 3 };
    expect(PLANTA_BAIRRO_PADRAO.obterBarreira("BAR_06").propEstaVisivel(progressoPosAto3)).toBe(false);
    const resSeca = expLoop2.moverPorVetor(1, 0, 1.2, progressoPosAto3);
    expect(resSeca.setorAtual).toBe("pequeno_corrego");

    // Ponte BAR_07 ainda impede acesso ao Quintal antes do Ato IV
    const expPonte = new ExploracaoBairro({ posicaoInicial: { x: 2208, y: 840 } });
    const resPonteBloq = expPonte.moverPorVetor(0, -1, 0.6, progressoPosAto3);
    expect(resPonteBloq.barreiraBloqueadora?.id).toBe("BAR_07");

    // 6) Pós-Ato IV: Ponte abre, acessa Calçada da Cerca (Q1 Chrono) e gatilho Q4 (Don Bigode) sem cruzar a grade!
    const progressoPosAto4: ProgressoMapaBairro = { quartetoMontado: true, atosConcluidos: 4 };
    const resQuintal = expPonte.moverPorVetor(0, -1, 1.6, progressoPosAto4);
    expect(resQuintal.setorAtual).toBe("quintal_do_cachorro");

    // Posiciona na Calçada da Cerca em frente ao Portão Q4 (fora da grade y >= 424)
    const expPortao = new ExploracaoBairro({ posicaoInicial: { x: 1600, y: 492 } });
    const interacaoQ4 = expPortao.obterInteracaoProxima(progressoPosAto4, "felina");
    expect(interacaoQ4?.pontoId).toBe("Q4");
    expect(interacaoQ4?.tipo).toBe("chefe_final");
    expect(interacaoQ4?.atoNumero).toBe(5);

    // Tentar atravessar a grade para o interior do quintal é bloqueado pela colisão estática
    expPortao.moverPorVetor(0, -1, 1.0, progressoPosAto4);
    expect(expPortao.posicaoLider.y).toBeGreaterThanOrEqual(424);
  });

  it("guia a filinha (1→4 gatos) com direção 4-vias nas esquinas, clique-para-andar, Viagem Rápida e Fuga pra Varanda", () => {
    const progresso: ProgressoMapaBairro = { quartetoMontado: true, atosConcluidos: 2 };
    const exploracao = new ExploracaoBairro({
      posicaoInicial: { x: 200, y: 1120 },
      tamanhoEsquadrao: 1,
    });

    // No prólogo: 1 gato na filinha
    expect(exploracao.obterPosicoesFilinha()).toHaveLength(1);

    // Após recrutar na Taverna: 4 gatos na filinha
    exploracao.definirTamanhoEsquadrao(4);

    // Caminha para a direita por 1s (~220px) e depois vira para baixo por 0.35s (~77px)
    for (let i = 0; i < 20; i++) {
      exploracao.moverPorVetor(1, 0, 0.05, progresso, false);
    }
    for (let i = 0; i < 7; i++) {
      exploracao.moverPorVetor(0, 1, 0.05, progresso, false);
    }

    const filinha = exploracao.obterPosicoesFilinha();
    expect(filinha).toHaveLength(4);
    // Líder já virou para baixo, enquanto seguidores mais atrás ainda estão completando a curva vindos da direita!
    expect(filinha[0]!.direcao).toBe("down");
    expect(filinha[3]!.direcao).toBe("right");
    expect(Math.hypot(filinha[0]!.x - filinha[1]!.x, filinha[0]!.y - filinha[1]!.y)).toBeGreaterThan(30);

    // Clique-para-andar + Corridinha Felina (1.45x)
    exploracao.definirDestinoClique({ x: 520, y: 1200 });
    for (let i = 0; i < 15; i++) {
      exploracao.avancarCliqueParaAndar(0.05, progresso, true);
    }
    expect(exploracao.destinoClique).toBeNull();

    // Viagem Rápida bloqueada para setor ainda trancado (pequeno_corrego exige Ato III)
    expect(() => exploracao.teletransportarViagemRapida("pequeno_corrego", progresso)).toThrow(
      ValidacaoDominioError
    );

    // Viagem Rápida permitida para setor liberado (terreno_baldio)
    const destino = exploracao.teletransportarViagemRapida("terreno_baldio", progresso);
    expect(destino).toEqual({ x: 1440, y: 880 });
    expect(exploracao.obterSetorAtual()).toBe("terreno_baldio");

    // Fuga pra Varanda retorna instantaneamente para R1 ao alcance do Rei Ronrom I
    const posFuga = exploracao.executarFugaParaVaranda();
    expect(posFuga).toEqual(PlantaBairro.PONTO_SPAWN_VARANDA);
    expect(exploracao.obterInteracaoProxima(progresso, "felina")?.pontoId).toBe("R1");
  });
});
