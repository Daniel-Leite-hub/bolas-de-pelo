import { describe, expect, it } from "vitest";
import manifestJson from "../public/assets/manifest.json";
import { CATALOGO_TITULOS_OFICIAIS } from "../src/application/GerenciadorJogo";
import {
  AreaGramada,
  PequenoCorrego,
  QuintalDoCachorro,
  RuaDasCasas,
  TerrenoBaldio,
  type TerrenoCidade,
} from "../src/domain/territories";
import {
  AssetResolver,
  FONTES_LOCAIS_DISPLAY,
  normalizarBaseUrl,
  type ChaveVfxManifest,
} from "../src/ui/AssetResolver";
import {
  ArenaLayoutConfig,
  type UnidadeLayoutArena,
} from "../src/ui/battle/ArenaLayoutConfig";

describe("AssetResolver — 180/180 assets e BASE_URL (Web + Desktop)", () => {
  it("normaliza BASE_URL corretamente para GitHub Pages (/bolas-de-pelo/) e Desktop (/)", () => {
    expect(normalizarBaseUrl("/bolas-de-pelo/")).toBe("/bolas-de-pelo/");
    expect(normalizarBaseUrl("/bolas-de-pelo")).toBe("/bolas-de-pelo/");
    expect(normalizarBaseUrl("bolas-de-pelo")).toBe("/bolas-de-pelo/");
    expect(normalizarBaseUrl("/")).toBe("/");
    expect(normalizarBaseUrl("")).toBe("/");
    expect(normalizarBaseUrl("./")).toBe("./");
  });

  it("resolve todos os 180/180 assets 'final' do manifest.json sem duplicatas ou barras duplas", () => {
    const resolverPages = new AssetResolver("/bolas-de-pelo/");
    const resolverDesktop = new AssetResolver("/");

    const todosPages = resolverPages.listarTodosAssetsManifest();
    const todosDesktop = resolverDesktop.listarTodosAssetsManifest();

    expect(todosPages).toHaveLength(180);
    expect(todosDesktop).toHaveLength(180);

    const caminhosUnicos = new Set(todosPages.map((a) => a.file));
    expect(caminhosUnicos.size).toBe(180);

    for (const item of todosPages) {
      expect(item.status).toBe("final");
      expect(item.url.startsWith("/bolas-de-pelo/assets/")).toBe(true);
      expect(item.url.includes("//")).toBe(false);
    }

    for (const item of todosDesktop) {
      expect(item.url.startsWith("/assets/")).toBe(true);
      expect(item.url.includes("//")).toBe(false);
    }
  });

  it("resolve helpers tipados de sprites, retratos, cenários, vinhetas, overworld, minigames, VFX, ícones e fontes", () => {
    const r = new AssetResolver("/bolas-de-pelo/");

    // Sprites + sheetOverride polimórfico (zero instanceof)
    expect(r.possuiSheetOverride("vira-lata-guerreiro-poste")).toBe(false);
    expect(r.possuiSheetOverride("don-bigode")).toBe(true);
    expect(r.possuiSheetOverride("don-bigode-fase2")).toBe(true);
    expect(r.obterSpecSprite("don-bigode").cellWidth).toBe(256);
    expect(r.obterSpecSprite("vira-lata-guerreiro-poste").cellWidth).toBe(160);
    expect(r.obterUrlSprite("bombaim-cavaleiro-sombrio")).toBe(
      "/bolas-de-pelo/assets/sprites/bombaim-cavaleiro-sombrio.png"
    );

    // Retratos heróis + boss + NPCs por chave ou (npcId, expressao)
    expect(r.obterUrlRetratoHeroi("vira-lata-guerreiro-poste")).toBe(
      "/bolas-de-pelo/assets/retratos/heroi-vira-lata-guerreiro-poste.png"
    );
    expect(r.obterUrlRetratoHeroi("don-bigode")).toBe(
      "/bolas-de-pelo/assets/retratos/don-bigode-majestoso.png"
    );
    expect(r.obterUrlRetratoHeroi("don-bigode-fase2")).toBe(
      "/bolas-de-pelo/assets/retratos/don-bigode-furia.png"
    );
    expect(r.obterUrlRetratoNpc("npc_chrono", "feliz")).toBe(
      "/bolas-de-pelo/assets/retratos/chrono-feliz.png"
    );
    expect(r.obterUrlRetratoNpc("rei-ronrom-dramatico")).toBe(
      "/bolas-de-pelo/assets/retratos/rei-ronrom-dramatico.png"
    );

    // Cenários (aceita CodigoTerreno com underscore e slug kebab) + vinhetas
    expect(r.obterUrlCenario("rua_das_casas")).toBe(
      "/bolas-de-pelo/assets/cenarios/rua-das-casas.png"
    );
    expect(r.obterUrlCenario("mapa-bairro-topdown")).toBe(
      "/bolas-de-pelo/assets/cenarios/mapa-bairro-topdown.png"
    );
    expect(r.obterUrlVinheta("tela-inicial")).toBe(
      "/bolas-de-pelo/assets/vinhetas/tela-inicial.png"
    );

    // Overworld & Minigames
    expect(r.obterUrlOverworldHeroi("siames-ninja-telhado")).toBe(
      "/bolas-de-pelo/assets/overworld/heroi-siames-ninja-telhado.png"
    );
    expect(r.obterUrlOverworldNpc("npc_don_bigode")).toBe(
      "/bolas-de-pelo/assets/overworld/npc-don-bigode.png"
    );
    expect(r.obterSpecOverworldNpc("npc_don_bigode")?.sheetSpec.cellWidth).toBe(96);
    expect(r.obterUrlOverworldProp("bar-03-cadeado")).toBe(
      "/bolas-de-pelo/assets/overworld/prop-bar-03-cadeado.png"
    );
    expect(r.obterUrlMinigameBackground("mini_serenata_telhado")).toBe(
      "/bolas-de-pelo/assets/minigames/bg-serenata-telhado.png"
    );
    expect(r.obterUrlMinigameProp("corrida-moto-passagem")).toBe(
      "/bolas-de-pelo/assets/minigames/corrida-moto-passagem.png"
    );

    // 18/18 VFX RGBA
    const vfxIds = Object.keys(manifestJson.vfx.effects) as ChaveVfxManifest[];
    expect(vfxIds).toHaveLength(18);
    for (const vfxId of vfxIds) {
      expect(r.obterUrlVfx(vfxId)).toBe(`/bolas-de-pelo/assets/vfx/${vfxId}.png`);
    }

    // 28/28 Ícones + 16/16 Títulos Oficiais
    expect(r.obterUrlIcone("reliquias", "sardinha_excalibur")).toBe(
      "/bolas-de-pelo/assets/icones/reliquia-sardinha-excalibur.png"
    );
    expect(r.obterUrlIcone("status", "sangramento")).toBe(
      "/bolas-de-pelo/assets/icones/status-arranhado.png"
    );
    expect(r.obterUrlIcone("recursos", "tampa_lata")).toBe(
      "/bolas-de-pelo/assets/icones/recurso-tampa-lata.png"
    );
    expect(r.obterUrlIcone("cenario", "carne_no_varal")).toBe(
      "/bolas-de-pelo/assets/icones/cenario-carne-varal.png"
    );
    expect(r.obterUrlIcone("ranks", "S")).toBe("/bolas-de-pelo/assets/icones/rank-s.png");

    expect(CATALOGO_TITULOS_OFICIAIS).toHaveLength(16);
    for (const item of CATALOGO_TITULOS_OFICIAIS) {
      const urlDesbloqueado = r.obterUrlMedalhaTitulo(item.titulo, true);
      const urlBloqueado = r.obterUrlMedalhaTitulo(item.titulo, false);
      expect(urlDesbloqueado).not.toContain("medalha-bloqueada.png");
      expect(urlBloqueado).toBe("/bolas-de-pelo/assets/icones/medalha-bloqueada.png");
    }

    // Fontes locais (.woff2)
    expect(FONTES_LOCAIS_DISPLAY.length).toBeGreaterThanOrEqual(2);
    expect(r.obterUrlFonte("silkscreen-regular.woff2")).toBe(
      "/bolas-de-pelo/fonts/silkscreen-regular.woff2"
    );
    expect(() => r.registrarFontesLocais()).not.toThrow();
  });
});

describe("ArenaLayoutConfig — 5 cenários, 1v1..4v4, Slot VIP e ElementoCenario.id", () => {
  const layout = new ArenaLayoutConfig(new AssetResolver("/"));

  const heroi = (
    id: number,
    posicao: "infantaria" | "retaguarda",
    sprite: string = "vira-lata-guerreiro-poste"
  ): UnidadeLayoutArena => ({ id, posicao, spriteVarianteId: sprite });

  it("casa 1:1 todos os arenaElementos dos 5 cenários com ElementoCenario.id do domínio", () => {
    const terrenos: readonly TerrenoCidade[] = [
      new RuaDasCasas(),
      new AreaGramada(),
      new TerrenoBaldio(),
      new PequenoCorrego(),
      new QuintalDoCachorro(),
    ];

    for (const terreno of terrenos) {
      const idsDominio = terreno.elementos.map((e) => e.id).sort();
      const pins = layout.obterPinsElementos(terreno.codigo);
      const idsManifest = pins.map((p) => p.elementoId).sort();
      expect(idsManifest).toEqual(idsDominio);
      for (const pin of pins) {
        expect(pin.x).toBeGreaterThan(0);
        expect(pin.x).toBeLessThan(1);
        expect(pin.y).toBeGreaterThan(0);
        expect(pin.y).toBeLessThan(1);
      }
    }
  });

  it("enquadra Duelo 1v1 em infantariaSolo (inclusive override da rua-das-casas)", () => {
    const slotsGrama = layout.resolverFormacao(
      "area_gramada",
      [heroi(1, "retaguarda")],
      [heroi(2, "retaguarda")]
    );
    expect(slotsGrama[0]).toMatchObject({ x: 0.34, y: 0.85, ehSolo: true, espelhado: false, ancoraMicroHud: "abaixo" });
    expect(slotsGrama[1]).toMatchObject({ x: 0.66, y: 0.85, ehSolo: true, espelhado: true, ancoraMicroHud: "abaixo" });

    const slotsRua = layout.resolverFormacao(
      "rua_das_casas",
      [heroi(1, "infantaria")],
      [heroi(2, "infantaria")]
    );
    expect(slotsRua[1]?.x).toBe(0.63); // preserva lixeira da calçada em x=0.86
  });

  it("posiciona Micro-HUD de slot 0 (y=0.79) ACIMA da cabeça e slot 1 (y=0.91) ABAIXO dos pés com Y-sorting", () => {
    const esqA = [
      heroi(1, "infantaria"),
      heroi(2, "infantaria"),
      heroi(3, "retaguarda"),
      heroi(4, "retaguarda"),
    ];
    const esqB = [
      heroi(5, "infantaria"),
      heroi(6, "infantaria"),
      heroi(7, "retaguarda"),
      heroi(8, "retaguarda"),
    ];

    const slots = layout.resolverFormacao("pequeno_corrego", esqA, esqB);
    expect(slots).toHaveLength(8);

    const s1 = slots.find((s) => s.gatoId === 1)!;
    const s2 = slots.find((s) => s.gatoId === 2)!;
    const s5 = slots.find((s) => s.gatoId === 5)!;
    const s6 = slots.find((s) => s.gatoId === 6)!;

    expect(s1.ancoraMicroHud).toBe("acima");
    expect(s2.ancoraMicroHud).toBe("abaixo");
    expect(s2.zIndex).toBeGreaterThan(s1.zIndex);
    expect(s1.espelhado).toBe(false);
    expect(s5.espelhado).toBe(true);
    expect(s5.ancoraMicroHud).toBe("acima");
    expect(s6.ancoraMicroHud).toBe("abaixo");
    // Margem seca garantida em pequeno-corrego (y >= 0.76)
    for (const s of slots) {
      expect(s.y).toBeGreaterThanOrEqual(0.76);
    }
  });

  it("ativa Slot VIP de Don Bigode (1.6x, 256×256) tanto em 4v3 (Ato V) quanto em 4v4 (Corte de Don Bigode)", () => {
    const aliados = [
      heroi(1, "infantaria"),
      heroi(2, "infantaria"),
      heroi(3, "retaguarda"),
      heroi(4, "retaguarda"),
    ];

    // 4v3 (Ato V / Desafio 5)
    const corte4v3 = [
      heroi(9800, "infantaria", "don-bigode"),
      heroi(9801, "infantaria", "maine-coon-fortaleza-lata"),
      heroi(9802, "retaguarda", "persa-sacerdote-sache"),
    ];
    const res4v3 = layout.resolverFormacao("quintal_do_cachorro", aliados, corte4v3);
    const boss = res4v3.find((s) => s.gatoId === 9800)!;
    const guarda = res4v3.find((s) => s.gatoId === 9801)!;
    const supSolo = res4v3.find((s) => s.gatoId === 9802)!;

    expect(boss).toMatchObject({
      ehBossVip: true,
      x: 0.73,
      y: 0.81,
      spriteCellWidth: 256,
      spriteCellHeight: 256,
      baselineY: 232,
      ancoraMicroHud: "abaixo",
    });
    expect(guarda).toMatchObject({ x: 0.61, y: 0.92, ancoraMicroHud: "abaixo" });
    expect(supSolo).toMatchObject({ x: 0.87, y: 0.86, ehSolo: true, ancoraMicroHud: "abaixo" });

    // 4v4 (Multiplayer preset corte_don_bigode com 2 suportes na Retaguarda)
    const corte4v4 = [
      ...corte4v3,
      heroi(9803, "retaguarda", "sphynx-mago-caldeirao"),
    ];
    const res4v4 = layout.resolverFormacao("quintal_do_cachorro", aliados, corte4v4);
    const sup0 = res4v4.find((s) => s.gatoId === 9802)!;
    const sup1 = res4v4.find((s) => s.gatoId === 9803)!;
    expect(sup0.y).not.toBe(sup1.y);
    expect(sup0.ancoraMicroHud).toBe("acima");
    expect(sup1.ancoraMicroHud).toBe("abaixo");
    expect(sup1.zIndex).toBeGreaterThan(sup0.zIndex);
    // Livre da lixeira do portão (x=0.965)
    expect(sup0.x).toBeLessThan(0.92);
    expect(sup1.x).toBeLessThan(0.92);
  });

  it("calcula escala proporcional e conversão normalizado -> pixel", () => {
    expect(layout.calcularEscalaPalco(1280)).toBe(1);
    expect(layout.calcularEscalaPalco(640)).toBe(0.5);
    expect(layout.calcularEscalaPalco(0)).toBe(1);
    expect(layout.normalizadoParaPixels({ x: 0.5, y: 0.25 }, 1280, 720)).toEqual({
      x: 640,
      y: 180,
    });
  });

  it("garante coordenadas (x, y) únicas sem sobreposição quando 3 ou 4 unidades caem na mesma fileira (padrão e Boss VIP)", () => {
    const quatroRetA = [
      heroi(1, "retaguarda"),
      heroi(2, "retaguarda"),
      heroi(3, "retaguarda"),
      heroi(4, "retaguarda"),
    ];
    const quatroInfB = [
      heroi(5, "infantaria"),
      heroi(6, "infantaria"),
      heroi(7, "infantaria"),
      heroi(8, "infantaria"),
    ];

    for (const terreno of ["area_gramada", "rua_das_casas", "pequeno_corrego"] as const) {
      const slots = layout.resolverFormacao(terreno, quatroRetA, quatroInfB);
      expect(slots).toHaveLength(8);

      const chavesCoord = new Set(slots.map((s) => `${s.x.toFixed(3)},${s.y.toFixed(3)}`));
      expect(chavesCoord.size).toBe(8);

      for (const s of slots) {
        expect(s.y).toBeGreaterThanOrEqual(0.76);
        if (s.lado === "A") {
          expect(s.x).toBeLessThanOrEqual(0.44);
        } else {
          expect(s.x).toBeGreaterThanOrEqual(0.56);
        }
      }
    }

    // 3 na mesma fileira + 1 solo na outra fileira (ex.: 2 Maine Coons + 1 puxado)
    const tresMaisUmA = [
      heroi(11, "infantaria"),
      heroi(12, "infantaria"),
      heroi(13, "infantaria"),
      heroi(14, "retaguarda"),
    ];
    const tresMaisUmB = [
      heroi(15, "retaguarda"),
      heroi(16, "retaguarda"),
      heroi(17, "retaguarda"),
      heroi(18, "infantaria"),
    ];
    const slots31 = layout.resolverFormacao("area_gramada", tresMaisUmA, tresMaisUmB);
    const coords31 = new Set(slots31.map((s) => `${s.x.toFixed(3)},${s.y.toFixed(3)}`));
    expect(coords31.size).toBe(8);

    // Boss VIP com 3 suportes na Retaguarda ou 3 guardas na Infantaria também sem colisão
    const boss3Suportes = [
      heroi(9800, "infantaria", "don-bigode"),
      heroi(9801, "retaguarda", "persa-sacerdote-sache"),
      heroi(9802, "retaguarda", "sphynx-mago-caldeirao"),
      heroi(9803, "retaguarda", "siames-ninja-telhado"),
    ];
    const resBossSup = layout.resolverFormacao("quintal_do_cachorro", tresMaisUmA, boss3Suportes);
    const coordsBossSup = new Set(resBossSup.map((s) => `${s.x.toFixed(3)},${s.y.toFixed(3)}`));
    expect(coordsBossSup.size).toBe(8);
    for (const s of resBossSup.filter((u) => u.lado === "B")) {
      expect(s.x).toBeLessThan(0.92);
    }

    const boss3Guardas = [
      heroi(9800, "infantaria", "don-bigode"),
      heroi(9801, "infantaria", "maine-coon-fortaleza-lata"),
      heroi(9802, "infantaria", "vira-lata-guerreiro-poste"),
      heroi(9803, "infantaria", "bombaim-cavaleiro-sombrio"),
    ];
    const resBossGuardas = layout.resolverFormacao("quintal_do_cachorro", tresMaisUmA, boss3Guardas);
    const coordsBossGuardas = new Set(
      resBossGuardas.map((s) => `${s.x.toFixed(3)},${s.y.toFixed(3)}`)
    );
    expect(coordsBossGuardas.size).toBe(8);
  });
});
