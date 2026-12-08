import { describe, expect, it, vi } from "vitest";
import manifestJson from "../public/assets/manifest.json";
import {
  CATALOGO_MINIGAMES,
  SerenataTelhadoMinigame,
  type CodigoMinigame,
} from "../src/domain/minigames";
import { CATALOGO_NPCS, type CodigoNpc } from "../src/domain/narrative";
import type { EventoCombate } from "../src/domain/types/CombateTypes";
import { AssetResolver } from "../src/ui/AssetResolver";
import {
  AudioService,
  AudioServiceNulo,
  calcularDuracaoLoopSegundos,
  CATALOGO_BGM,
  CATALOGO_SFX,
  CODIGOS_BGM,
  CODIGOS_SFX,
  DEBOUNCE_BLIP_MS,
  DEBOUNCE_SFX_MS,
  MAPA_VOZES_NPC,
  obterNotaMiadoSerenata,
  PASSOS_POR_COMPASSO,
  PERFIS_VOZ_RECEITA,
  resolverBgmPorClimaMinigame,
  type ClimaMusicalMinigame,
  type CodigoSfx,
} from "../src/ui/audio";
import {
  calcularPosicaoAncoraVfx,
  ControladorSpritesheet,
  ControladorVfx,
  escalarDuracaoMs,
  FabricaSvgVfx,
  mapearSfxEvento,
  MAX_PARTICULAS_CANVAS,
  MotorParticulasCanvas,
  SequenciadorCombate,
  type ContextoPalco,
  type InfoUnidadePalco,
} from "../src/ui/vfx";

interface MockParam {
  value: number;
  setValueAtTime: ReturnType<typeof vi.fn>;
  linearRampToValueAtTime: ReturnType<typeof vi.fn>;
  exponentialRampToValueAtTime: ReturnType<typeof vi.fn>;
  cancelScheduledValues: ReturnType<typeof vi.fn>;
}

function criarMockParam(inicial: number = 1): MockParam {
  const param: MockParam = {
    value: inicial,
    setValueAtTime: vi.fn((v: number) => {
      param.value = v;
    }),
    linearRampToValueAtTime: vi.fn((v: number) => {
      param.value = v;
    }),
    exponentialRampToValueAtTime: vi.fn((v: number) => {
      param.value = v;
    }),
    cancelScheduledValues: vi.fn(),
  };
  return param;
}

function criarMockAudioContext() {
  const filtros: Array<{ type: string; frequency: MockParam }> = [];
  let compressores = 0;
  let osciladores = 0;

  const ctx = {
    state: "suspended" as AudioContextState,
    currentTime: 0,
    sampleRate: 44100,
    destination: { connect: vi.fn() },
    resume: vi.fn(() => {
      ctx.state = "running";
      return Promise.resolve();
    }),
    suspend: vi.fn(() => {
      ctx.state = "suspended";
      return Promise.resolve();
    }),
    close: vi.fn(() => {
      ctx.state = "closed";
      return Promise.resolve();
    }),
    createGain: vi.fn(() => ({
      gain: criarMockParam(1),
      connect: vi.fn(),
    })),
    createBiquadFilter: vi.fn(() => {
      const f = {
        type: "lowpass",
        frequency: criarMockParam(6400),
        connect: vi.fn(),
      };
      filtros.push(f);
      return f;
    }),
    createDynamicsCompressor: vi.fn(() => {
      compressores += 1;
      return {
        threshold: criarMockParam(-14),
        knee: criarMockParam(18),
        ratio: criarMockParam(6),
        attack: criarMockParam(0.004),
        release: criarMockParam(0.18),
        connect: vi.fn(),
      };
    }),
    createOscillator: vi.fn(() => {
      osciladores += 1;
      return {
        type: "sine",
        frequency: criarMockParam(440),
        setPeriodicWave: vi.fn(),
        connect: vi.fn(),
        start: vi.fn(),
        stop: vi.fn(),
      };
    }),
    createPeriodicWave: vi.fn(() => ({})),
    createBuffer: vi.fn((_c: number, len: number) => ({
      getChannelData: () => new Float32Array(len),
    })),
    createBufferSource: vi.fn(() => ({
      buffer: null,
      loop: false,
      playbackRate: criarMockParam(1),
      connect: vi.fn(),
      start: vi.fn(),
      stop: vi.fn(),
    })),
  };

  return {
    ctx: ctx as unknown as AudioContext,
    raw: ctx,
    filtros,
    getCompressores: () => compressores,
    getOsciladores: () => osciladores,
  };
}

describe("CatalogoAudio — 11 BGMs, 58 SFX e 19 perfis vocais", () => {
  it("valida 11/11 partituras 4/4 (16 passos/compasso) em 4 canais e durações exatas", () => {
    expect(CODIGOS_BGM).toHaveLength(11);

    for (const id of CODIGOS_BGM) {
      const p = CATALOGO_BGM[id];
      expect([8, 12, 16]).toContain(p.compassos);
      expect(p.passosPorCompasso).toBe(PASSOS_POR_COMPASSO);
      const esperado = p.compassos * PASSOS_POR_COMPASSO;
      expect(p.canais.melodia.passos).toHaveLength(esperado);
      expect(p.canais.harmonia.passos).toHaveLength(esperado);
      expect(p.canais.baixo.passos).toHaveLength(esperado);
      expect(p.canais.percussao.passos).toHaveLength(esperado);
      if (p.canais.melodia.duracoesPassos) {
        expect(p.canais.melodia.duracoesPassos).toHaveLength(esperado);
      }
      if (p.canais.harmonia.duracoesPassos) {
        expect(p.canais.harmonia.duracoesPassos).toHaveLength(esperado);
      }
      if (p.canais.baixo.duracoesPassos) {
        expect(p.canais.baixo.duracoesPassos).toHaveLength(esperado);
      }
      if (p.modulacaoPeriodo) {
        expect(p.modulacaoPeriodo.harmoniaNoitePassos).toHaveLength(esperado);
      }
      if (p.camadaEspecial?.padraoExtra) {
        expect(p.camadaEspecial.padraoExtra).toHaveLength(esperado);
      }
      if (p.camadaEspecial?.duracoesExtra) {
        expect(p.camadaEspecial.duracoesExtra).toHaveLength(esperado);
      }
      if (p.camadaEspecial?.percussaoExtra) {
        expect(p.camadaEspecial.percussaoExtra).toHaveLength(esperado);
      }
    }

    // Sincronizações matemáticas exatas (Módulo 12 · 2.1)
    expect(calcularDuracaoLoopSegundos(CATALOGO_BGM.bgm_serenata_telhado)).toBeCloseTo(32.0, 6);
    expect(CATALOGO_BGM.bgm_serenata_telhado.bpmBase).toBe(90);
    expect(CATALOGO_BGM.bgm_serenata_telhado.compassos).toBe(12);
    expect(calcularDuracaoLoopSegundos(CATALOGO_BGM.bgm_mini_academia)).toBeCloseTo(15.0, 6);
    expect(calcularDuracaoLoopSegundos(CATALOGO_BGM.bgm_mini_soneca)).toBeCloseTo(20.0, 6);
    expect(calcularDuracaoLoopSegundos(CATALOGO_BGM.bgm_chefe_fase2)).toBeCloseTo(24.0, 6);
    expect(CATALOGO_BGM.bgm_chefe_fase2.acordeSuspensoMidi?.length).toBeGreaterThanOrEqual(3);

    // Apenas bgm_batalha_comum modula Dia/Noite; bgm_mapa_bairro NÃO modula
    expect(CATALOGO_BGM.bgm_batalha_comum.modulacaoPeriodo).toBeDefined();
    expect(CATALOGO_BGM.bgm_mapa_bairro.modulacaoPeriodo).toBeUndefined();

    // Serenata do Telhado: balada inspirada em Baka Mitai em voz de gatos cravada nas 26 notas
    const serenata = CATALOGO_BGM.bgm_serenata_telhado;
    expect(serenata.canais.melodia.timbre).toBe("miado_gato");
    expect(serenata.canais.harmonia.timbre).toBe("piano_eletrico");
    expect(serenata.canais.baixo.timbre).toBe("baixo_quente");
    expect(serenata.camadaEspecial?.timbreExtra).toBe("coro_gatos");
    const msPorPasso = (60 / serenata.bpmBase / 4) * 1000;
    for (const nota of SerenataTelhadoMinigame.obterPartitura()) {
      const passo = Math.round(nota.tempoAlvoMs / msPorPasso);
      expect(serenata.canais.melodia.passos[passo]).not.toBeNull();
      expect(serenata.canais.melodia.duracoesPassos?.[passo]).toBeGreaterThanOrEqual(2);
    }
    expect(obterNotaMiadoSerenata(0, 0)).toBeGreaterThan(obterNotaMiadoSerenata(0, 1));
    expect(obterNotaMiadoSerenata(17_000, 2)).toBeGreaterThanOrEqual(71);
  });

  it("mapeia 1:1 os 6 climas de manifest.json['minigames']['stageLayouts'] e exige camadaEspecial em todos", () => {
    const layouts = manifestJson.minigames.stageLayouts as Record<
      CodigoMinigame,
      { readonly climaMusicalL3: ClimaMusicalMinigame }
    >;
    const minigameIds = Object.keys(layouts) as CodigoMinigame[];
    expect(minigameIds).toHaveLength(6);

    const bgmsUsadas = new Set<string>();
    for (const mid of minigameIds) {
      const clima = layouts[mid].climaMusicalL3;
      const bgmId = resolverBgmPorClimaMinigame(clima);
      bgmsUsadas.add(bgmId);
      expect(CATALOGO_MINIGAMES[mid].bgmId).toBe(bgmId);
      expect(CATALOGO_BGM[bgmId].camadaEspecial).toBeDefined();
    }
    expect(bgmsUsadas.size).toBe(6);
  });

  it("registra 58/58 SFX e mapeia 19/19 NPCs oficiais para perfis vocais válidos", () => {
    expect(CODIGOS_SFX).toHaveLength(58);
    for (const id of CODIGOS_SFX) {
      const receita = CATALOGO_SFX[id];
      expect(receita.id).toBe(id);
      expect(receita.segmentos.length).toBeGreaterThan(0);
    }

    const npcsOficiais = Object.keys(CATALOGO_NPCS) as CodigoNpc[];
    expect(npcsOficiais).toHaveLength(19);
    for (const npcId of npcsOficiais) {
      const perfil = MAPA_VOZES_NPC[npcId];
      expect(PERFIS_VOZ_RECEITA[perfil]).toBeDefined();
    }
    expect(Object.keys(PERFIS_VOZ_RECEITA)).toHaveLength(8);
  });
});

describe("AudioService & AudioServiceNulo — execução em Node/mock", () => {
  it("degrada silenciosamente sem AudioContext em ambiente Node", () => {
    const audio = new AudioService({
      criarContexto: () => null,
      registrarListenersNavegador: false,
    });
    expect(() => audio.tocarBgm("bgm_mapa_bairro")).not.toThrow();
    expect(audio.obterEstado().bgmPendente).toBe("bgm_mapa_bairro");
    expect(audio.desbloquearComGesto()).toBe(false);
    expect(audio.tocarSfx("sfx_ui_clique")).toBe(false);
    expect(() => audio.destruir()).not.toThrow();
  });

  it("promove _bgmPendente no 1º gesto, ignora Dia/Noite em bgm_mapa_bairro e colapsa lote instantâneo", () => {
    let relogioMs = 1000;
    const mock = criarMockAudioContext();
    const prefsCalls: Array<{ mudo: boolean; volumeMusica: number; volumeSfx: number }> = [];

    const audio = new AudioService({
      criarContexto: () => mock.ctx,
      registrarListenersNavegador: false,
      agoraMs: () => relogioMs,
      gerarAleatorio: () => 0.5,
      onPreferenciasAlteradas: (p) => prefsCalls.push(p),
    });

    // Antes do gesto: memoriza _bgmPendente
    audio.tocarBgm("bgm_mapa_bairro");
    expect(audio.obterEstado().bgmPendente).toBe("bgm_mapa_bairro");
    expect(audio.obterEstado().bgmAtual).toBeNull();

    // Desbloqueio lazy monta DynamicsCompressorNode e inicia bgm_mapa_bairro
    expect(audio.desbloquearComGesto()).toBe(true);
    expect(mock.getCompressores()).toBe(1);
    expect(audio.obterEstado().bgmAtual).toBe("bgm_mapa_bairro");
    expect(audio.obterEstado().bgmPendente).toBeNull();

    // bgm_mapa_bairro NÃO modula Dia/Noite
    audio.definirPeriodo("noite");
    expect(audio.obterEstado().periodoModuladoAtivo).toBe(false);

    // bgm_batalha_comum modula Dia/Noite (filtro 2200 Hz na noite)
    audio.tocarBgm("bgm_batalha_comum", { imediato: true });
    expect(audio.obterEstado().periodoModuladoAtivo).toBe(true);
    expect(mock.filtros[0]?.frequency.value).toBe(2200);

    // Camada especial em bgm_mini_soneca abaixa filtro para 1400 Hz
    audio.tocarBgm("bgm_mini_soneca", { imediato: true });
    audio.definirCamadaEspecial(true);
    expect(audio.obterEstado().camadaEspecialAtiva).toBe(true);
    expect(mock.filtros[0]?.frequency.value).toBe(1400);

    // Serenata em voz de gatos (com reiniciar + camada especial coro_gatos + miado interativo)
    expect(() => {
      audio.tocarBgm("bgm_serenata_telhado", { imediato: true, reiniciar: true });
      audio.definirCamadaEspecial(true);
      audio.tocarBgm("bgm_serenata_telhado", { imediato: true, reiniciar: true });
    }).not.toThrow();
    expect(audio.tocarMiadoSerenata(76, "uivo", true)).toBe(true);
    expect(audio.tocarMiadoSerenata(60, "desafinado", false)).toBe(true);
    audio.definirCamadaEspecial(false);

    // Acorde suspenso -> corte seco
    audio.tocarBgm("bgm_chefe_fase2", { imediato: true });
    audio.pararBgm("acorde_suspenso");
    expect(audio.obterEstado().acordeSuspensoAtivo).toBe(true);
    audio.pararBgm("corte_seco");
    expect(audio.obterEstado().acordeSuspensoAtivo).toBe(false);

    // Debounce SFX (45ms) e Blip NPC (65ms)
    expect(audio.tocarSfx("sfx_ui_clique")).toBe(true);
    relogioMs += DEBOUNCE_SFX_MS - 10;
    expect(audio.tocarSfx("sfx_ui_clique")).toBe(false);
    relogioMs += 15;
    expect(audio.tocarSfx("sfx_ui_clique")).toBe(true);

    expect(audio.tocarBlipNpc("npc_don_bigode", "furia")).toBe(true);
    relogioMs += DEBOUNCE_BLIP_MS - 20;
    expect(audio.tocarBlipNpc("npc_don_bigode", "furia")).toBe(false);
    relogioMs += 25;
    expect(audio.tocarBlipNpc("npc_slime_felino", "feliz")).toBe(true);

    // tocarLoteInstantaneo colapsa para o SFX de maior prioridade (boss_vip > combo > combate > ui)
    relogioMs += 500;
    const escolhido = audio.tocarLoteInstantaneo([
      "sfx_ui_clique",
      "sfx_ataque_arranhao",
      "sfx_combo_impacto",
      "sfx_selo_quebrado",
    ]);
    expect(escolhido).toBe("sfx_selo_quebrado");

    // Clamping [0, 1] e mudo
    audio.definirVolumeMusica(2.5);
    audio.definirVolumeSfx(-0.4);
    expect(audio.obterEstado().volumeMusica).toBe(1);
    expect(audio.obterEstado().volumeSfx).toBe(0);
    expect(audio.alternarMudo()).toBe(true);
    relogioMs += 500;
    expect(audio.tocarSfx("sfx_critico_impacto")).toBe(false);
    expect(prefsCalls.length).toBeGreaterThanOrEqual(3);

    // Visibilidade da aba
    audio.definirMudo(false);
    audio.tratarVisibilidadeAba(true);
    expect(mock.raw.suspend).toHaveBeenCalled();
    audio.tratarVisibilidadeAba(false);
    expect(mock.raw.resume).toHaveBeenCalled();

    audio.destruir();
  });

  it("AudioServiceNulo registra SFX e blips respeitando mudo", () => {
    const nulo = new AudioServiceNulo();
    nulo.tocarBgm("bgm_batalha_comum");
    expect(nulo.obterEstado().periodoModuladoAtivo).toBe(true);
    expect(nulo.tocarLoteInstantaneo(["sfx_ui_clique", "sfx_combo_cutin"])).toBe("sfx_combo_cutin");
    expect(nulo.sfxRegistrados).toEqual(["sfx_combo_cutin"]);
    nulo.tocarBlipNpc("npc_chrono", "feliz");
    expect(nulo.blipsRegistrados).toHaveLength(1);
    expect(nulo.tocarMiadoSerenata(79, "agudo", true)).toBe(true);
    expect(nulo.miadosRegistrados).toEqual([{ notaMidi: 79, estilo: "agudo", perfeito: true }]);
    nulo.alternarMudo();
    expect(nulo.tocarSfx("sfx_ui_confirmar")).toBe(false);
    expect(nulo.tocarMiadoSerenata(71, "uivo", false)).toBe(false);
  });
});

describe("Subsistema VFX — Spritesheet, Tiras RGBA, Partículas <= 80 e SequenciadorCombate", () => {
  const resolver = new AssetResolver("/bolas-de-pelo/");

  it("ControladorSpritesheet alterna polimorficamente 4×4 (herói) e 6×6 (Don Bigode F1 → F2)", () => {
    const heroi = new ControladorSpritesheet("vira-lata-guerreiro-poste", { resolver });
    expect(heroi.ehSheetOverride).toBe(false);
    expect(heroi.obterQuadroAtual()).toMatchObject({ cellWidth: 160, baselineY: 146, row: 0, col: 0 });
    heroi.definirAnimacao("hurt");
    heroi.travarUltimoFrame();
    expect(heroi.obterQuadroAtual()).toMatchObject({ row: 3, col: 3, concluida: true });

    const boss = new ControladorSpritesheet("don-bigode", { resolver });
    expect(boss.ehSheetOverride).toBe(true);
    expect(boss.possuiAnimacao("charge")).toBe(true);
    expect(boss.possuiAnimacao("transform")).toBe(true);
    boss.trocarVariante("don-bigode-fase2", "defeat");
    expect(boss.obterQuadroAtual()).toMatchObject({
      cellWidth: 256,
      baselineY: 232,
      row: 5,
      url: "/bolas-de-pelo/assets/sprites/don-bigode-fase2.png",
    });
  });

  it("ControladorVfx respeita âncoras, mirrorOnSquadB, hitstop em impactFrame, reduced-motion e boilLoopFrames", () => {
    const vfx = new ControladorVfx(resolver);

    // Modo instantâneo não agenda tira
    expect(
      vfx.disparar(
        { vfxId: "vfx-impacto-garra", alvoX: 500, alvoY: 600, alvoCellHeight: 160, atacanteLado: "A" },
        { velocidade: "instantaneo" }
      )
    ).toBeNull();

    // Espelhamento condicional
    const corteB = vfx.disparar({
      vfxId: "vfx-esp-guerreiro",
      alvoX: 400,
      alvoY: 600,
      alvoCellHeight: 160,
      atacanteLado: "B",
    })!;
    expect(corteB.espelhar).toBe(true);

    const magoB = vfx.disparar({
      vfxId: "vfx-esp-mago",
      alvoX: 400,
      alvoY: 600,
      alvoCellHeight: 160,
      atacanteLado: "B",
    })!;
    expect(magoB.espelhar).toBe(false);
    const posMago = calcularPosicaoAncoraVfx(magoB, 1);
    expect(posMago.topoY + posMago.dh).toBe(600); // bottom_center alinhado ao baselineY

    // Hitstop congela no impactFrame
    vfx.pausarHitstop(100);
    vfx.atualizar(50, "1x");
    expect(corteB.frameAtual).toBe(corteB.spec.impactFrame);
    expect(corteB.emHitstop).toBe(true);
    vfx.limpar();

    // Reduced motion começa em impactFrame e some após 180ms
    const red = vfx.disparar(
      { vfxId: "vfx-impacto-critico", alvoX: 500, alvoY: 600, alvoCellHeight: 160, atacanteLado: "A" },
      { reducedMotion: true }
    )!;
    expect(red.frameAtual).toBe(2);
    vfx.atualizar(185, "1x");
    expect(vfx.quantidadeAtivas).toBe(0);

    // Finisher vfx-combo-final-quarteirao usa boilLoopFrames [1,2,3,4] antes de impactFrame: 5
    const fin = vfx.disparar({
      vfxId: "vfx-combo-final-quarteirao",
      alvoX: 900,
      alvoY: 580,
      alvoCellHeight: 256,
      atacanteLado: "A",
      duracaoBoilMs: 400,
    })!;
    vfx.atualizar(150, "1x");
    expect([1, 2, 3, 4]).toContain(fin.frameAtual);
    vfx.atualizar(360, "1x"); // passou 90.9ms + 400ms
    expect(fin.frameAtual).toBe(5);
  });

  it("MotorParticulasCanvas respeita teto rígido <= 80 partículas sem contar tiras do ControladorVfx", () => {
    const vfx = new ControladorVfx(resolver);
    const motor = new MotorParticulasCanvas({ controladorVfx: vfx, gerarAleatorio: () => 0.4 });

    vfx.disparar({
      vfxId: "vfx-boss-miado-f2",
      alvoX: 300,
      alvoY: 500,
      alvoCellHeight: 160,
      atacanteLado: "B",
    });

    const emitidas = motor.emitir("critico", 400, 400, { quantidade: 200 });
    expect(emitidas).toBe(MAX_PARTICULAS_CANVAS);
    expect(motor.quantidadeAtivas).toBeLessThanOrEqual(80);
    expect(vfx.quantidadeAtivas).toBe(1);

    // SVGs pixelados têm shape-rendering crispEdges e escapam XML
    expect(FabricaSvgVfx.criarSetaInversao180()).toContain('shape-rendering="crispEdges"');
    expect(FabricaSvgVfx.criarBrasaoNarrador("noite")).toContain("<svg");
    expect(FabricaSvgVfx.criarBadgeTexto("A<B>")).toContain("A&lt;B&gt;");
  });

  it("SequenciadorCombate em 'instantaneo' preserva pausa modal Fase 2, detecta combo final e colapsa SFX", async () => {
    const lotesInstantaneos: Array<readonly CodigoSfx[]> = [];
    const sfxAvulsos: CodigoSfx[] = [];
    let modalFase2Aberto = 0;
    let hudAtualizado = 0;

    const seq = new SequenciadorCombate(
      {
        velocidadeInicial: "1x",
        onSfx: (id) => sfxAvulsos.push(id),
        onLoteSfxInstantaneo: (ids) => lotesInstantaneos.push(ids),
        agendarEspera: () => Promise.resolve(),
      },
      resolver
    );

    expect(seq.alternarVelocidade()).toBe("2x");
    expect(escalarDuracaoMs(50, "2x", true)).toBe(40); // piso mínimo legível >= 40ms
    expect(seq.alternarVelocidade()).toBe("instantaneo");

    const unidades = new Map<number, InfoUnidadePalco>([
      [
        1,
        {
          id: 1,
          nome: "Arthur",
          lado: "A",
          spriteVarianteId: "vira-lata-guerreiro-poste",
          codigoJob: "guerreiro_luz_poste",
          ehBossVip: false,
          vivo: true,
          vidaAtual: 80,
          cellHeight: 160,
          baselineY: 146,
        },
      ],
      [
        9800,
        {
          id: 9800,
          nome: "Don Bigode",
          lado: "B",
          spriteVarianteId: "don-bigode-fase2",
          codigoJob: null,
          ehBossVip: true,
          faseChefe: 2,
          vivo: false,
          vidaAtual: 0,
          cellHeight: 256,
          baselineY: 232,
        },
      ],
    ]);

    const contexto: ContextoPalco = {
      obterCoordenadaSlot: () => ({ x: 500, y: 580 }),
      obterElementoSprite: () => null,
      obterInfoUnidade: (id) => unidades.get(id) ?? null,
      listarAliadosVivos: () => [unidades.get(1)!],
      aplicarShake: vi.fn(),
      abrirModalFase2: async () => {
        modalFase2Aberto += 1;
      },
      atualizarHudEstadoFinal: () => {
        hudAtualizado += 1;
      },
    };

    const eventos: EventoCombate[] = [
      {
        tipo: "MUDANCA_FASE",
        atorId: 9800,
        atorNome: "Don Bigode",
        faseDespertada: 2,
        mensagem: "Don Bigode despertou a Fase 2!",
      },
      {
        tipo: "CRITICO",
        atorId: 1,
        atorNome: "Arthur",
        alvoId: 9800,
        alvoNome: "Don Bigode",
        dano: 48,
        critico: true,
        quebrouEscudo: true,
        mensagem: "Golpe crítico derradeiro!",
      },
    ];

    const resumo = await seq.reproduzirLote(eventos, contexto);
    expect(resumo.velocidade).toBe("instantaneo");
    expect(resumo.acionouFase2).toBe(true);
    expect(resumo.acionouComboFinal).toBe(true);
    expect(modalFase2Aberto).toBe(1);
    expect(hudAtualizado).toBe(1);
    expect(lotesInstantaneos).toHaveLength(1);
    expect(lotesInstantaneos[0]).toContain("sfx_selo_quebrado");
    expect(lotesInstantaneos[0]).toContain("sfx_combo_final_fanfarra");

    // Supressão da fanfarra de vitória no Ato V vs disparo normal nos demais modos
    expect(seq.dispararVitoria(true)).toBe(false);
    expect(sfxAvulsos).toHaveLength(0);
    expect(seq.dispararVitoria(false)).toBe(true);
    expect(sfxAvulsos).toEqual(["sfx_vitoria_fanfarra"]);

    // Mapeamento de tampa / escudo / peso pesado
    expect(
      mapearSfxEvento({
        tipo: "ATAQUE",
        atorId: 1,
        atorNome: "A",
        absorvidoPorTampa: true,
        mensagem: "Bloqueado!",
      })
    ).toEqual(["sfx_tampa_clang"]);

    expect(
      mapearSfxEvento({
        tipo: "HABILIDADE",
        atorId: 1,
        atorNome: "A",
        inverterFlancoAlvo: false,
        mensagem: "Resistiu!",
      })
    ).toEqual(["sfx_especial_corte", "sfx_peso_pesado"]);
  });

  it("SequenciadorCombate em '1x' dispara projétil da Fortaleza e cut-in de Combo Nomeado", async () => {
    const vfxDisparados: string[] = [];
    const cutIns: string[] = [];

    const seq = new SequenciadorCombate(
      {
        velocidadeInicial: "1x",
        agendarEspera: () => Promise.resolve(),
      },
      resolver
    );

    const unidades = new Map<number, InfoUnidadePalco>([
      [
        1,
        {
          id: 1,
          nome: "Milo",
          lado: "A",
          spriteVarianteId: "maine-coon-fortaleza-lata",
          codigoJob: "fortaleza_lata",
          ehBossVip: false,
          vivo: true,
          vidaAtual: 95,
          cellHeight: 160,
          baselineY: 146,
        },
      ],
      [
        2,
        {
          id: 2,
          nome: "Arthur",
          lado: "A",
          spriteVarianteId: "vira-lata-guerreiro-poste",
          codigoJob: "guerreiro_luz_poste",
          ehBossVip: false,
          vivo: true,
          vidaAtual: 80,
          cellHeight: 160,
          baselineY: 146,
        },
      ],
      [
        9,
        {
          id: 9,
          nome: "Inimigo",
          lado: "B",
          spriteVarianteId: "siames-ninja-telhado",
          codigoJob: "ninja_telhado",
          ehBossVip: false,
          vivo: true,
          vidaAtual: 40,
          cellHeight: 160,
          baselineY: 146,
        },
      ],
    ]);

    const contexto: ContextoPalco = {
      obterCoordenadaSlot: (id) => (id === 9 ? { x: 840, y: 580 } : { x: 420, y: 580 }),
      obterElementoSprite: () => null,
      obterInfoUnidade: (id) => unidades.get(id) ?? null,
      aplicarShake: vi.fn(),
      abrirModalFase2: async () => undefined,
      dispararVfxStrip: (op) => vfxDisparados.push(op.vfxId),
      mostrarCutIn: (d) => cutIns.push(d.titulo),
      ocultarCutIn: vi.fn(),
    };

    await seq.reproduzirLote(
      [
        {
          tipo: "HABILIDADE",
          atorId: 1,
          atorNome: "Milo",
          alvoId: 9,
          alvoNome: "Inimigo",
          dano: 24,
          mensagem: "Revirar a Lixeira!",
        },
        {
          tipo: "PULO_EM_BANDO",
          atorId: 2,
          atorNome: "Arthur",
          iniciadorComboId: 1,
          alvoId: 9,
          alvoNome: "Inimigo",
          comboId: "combo_guerreiro_fortaleza",
          comboNome: "Bari-Lata Heroica",
          dano: 14,
          mensagem: "Milo e Arthur detonaram a Bari-Lata Heroica!",
        },
      ],
      contexto
    );

    expect(vfxDisparados).toEqual([
      "vfx-proj-lata-sonica",
      "vfx-esp-fortaleza",
      "vfx-combo-guerreiro-fortaleza",
    ]);
    expect(cutIns).toEqual(["BARI-LATA HEROICA"]);
  });
});
