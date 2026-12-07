import type { CodigoTerreno } from "../../domain/territories/TerrenoCidade";
import type { PosicaoFormacao } from "../../domain/types/CombateTypes";
import { AssetResolver, assetResolver, type ChaveCenarioManifest } from "../AssetResolver";

export interface CoordenadaNormalizada {
  readonly x: number;
  readonly y: number;
}

export interface CoordenadaPixel {
  readonly x: number;
  readonly y: number;
}

export type LadoArena = "A" | "B";
export type AncoraMicroHud = "acima" | "abaixo";

/**
 * Interface estrutural compatível diretamente com `Gato` (zero `instanceof` na camada `src/ui/battle/`!).
 */
export interface UnidadeLayoutArena {
  readonly id: number;
  readonly posicao: PosicaoFormacao;
  readonly spriteVarianteId: string;
}

export interface SlotResolvidoArena {
  readonly gatoId: number;
  readonly lado: LadoArena;
  readonly posicao: PosicaoFormacao;
  readonly indiceNaFileira: 0 | 1;
  readonly ehSolo: boolean;
  readonly ehBossVip: boolean;
  readonly espelhado: boolean;
  readonly x: number;
  readonly y: number;
  readonly zIndex: number;
  readonly ancoraMicroHud: AncoraMicroHud;
  readonly spriteCellWidth: number;
  readonly spriteCellHeight: number;
  readonly baselineY: number;
}

export interface PinElementoArena {
  readonly elementoId: string;
  readonly x: number;
  readonly y: number;
}

interface SlotsLadoManifest {
  readonly infantaria: readonly CoordenadaNormalizada[];
  readonly infantariaSolo: CoordenadaNormalizada;
  readonly retaguarda: readonly CoordenadaNormalizada[];
  readonly retaguardaSolo: CoordenadaNormalizada;
}

interface BossVipOverrideManifest {
  readonly chefeInfantaria: CoordenadaNormalizada;
  readonly guardaInfantaria: CoordenadaNormalizada;
  readonly suporteRetaguardaSolo: CoordenadaNormalizada;
}

interface ArenaSlotsOverrideManifest {
  readonly esquadraoA?: SlotsLadoManifest;
  readonly esquadraoB?: SlotsLadoManifest;
  readonly bossVipEsquadraoB?: BossVipOverrideManifest;
}

interface CenarioArenaManifest {
  readonly arenaSlotsOverride?: ArenaSlotsOverrideManifest;
  readonly arenaElementos?: Readonly<Record<string, CoordenadaNormalizada>>;
}

/**
 * Fallback calibrado para quando o preset `corte_don_bigode` (`4v4` no Multiplayer)
 * coloca **2 suportes** na Retaguarda junto de Don Bigode VIP no `quintal-do-cachorro`,
 * preservando tanto o chefe `(0.73, 0.81)` quanto a lixeira do portão `(0.965, 0.725)`.
 */
const BOSS_VIP_RETAGUARDA_DUPLA: readonly [CoordenadaNormalizada, CoordenadaNormalizada] = [
  { x: 0.87, y: 0.78 },
  { x: 0.84, y: 0.91 },
];

/**
 * Resolvedor de coordenadas da Arena Tática 2×2 (Módulo `09` · 3.1 e 3.2).
 * Consome `arenaBaseSlots`, `arenaSlotsOverride` e `arenaElementos` de `public/assets/manifest.json`
 * com suporte polimórfico a `1v1`, `2v2`, `3v3`, `4v3`, `4v4` e Slot VIP (`sheetOverride` — zero `instanceof`!).
 */
export class ArenaLayoutConfig {
  public static readonly LARGURA_REFERENCIA = 1280;
  public static readonly ALTURA_REFERENCIA = 720;

  private readonly _resolver: AssetResolver;

  constructor(resolver: AssetResolver = assetResolver) {
    this._resolver = resolver;
  }

  public calcularEscalaPalco(larguraPalcoPx: number): number {
    if (!Number.isFinite(larguraPalcoPx) || larguraPalcoPx <= 0) {
      return 1;
    }
    return larguraPalcoPx / ArenaLayoutConfig.LARGURA_REFERENCIA;
  }

  public normalizadoParaPixels(
    coord: CoordenadaNormalizada,
    larguraPalcoPx: number,
    alturaPalcoPx: number
  ): CoordenadaPixel {
    return {
      x: coord.x * larguraPalcoPx,
      y: coord.y * alturaPalcoPx,
    };
  }

  /**
   * Retorna os pins interativos (`arenaElementos`) calibrados para o terreno informado.
   * Cada `elementoId` corresponde `1:1` a `ElementoCenario.id` no domínio.
   */
  public obterPinsElementos(
    codigoTerreno: CodigoTerreno | ChaveCenarioManifest
  ): readonly PinElementoArena[] {
    const slug = this._resolver.resolverSlugCenario(codigoTerreno);
    const cenarios = this._resolver.obterManifest().cenarios as Record<string, CenarioArenaManifest>;
    const mapaElementos = cenarios[slug]?.arenaElementos;
    if (!mapaElementos) {
      return [];
    }
    return Object.entries(mapaElementos).map(([elementoId, coord]) => ({
      elementoId,
      x: coord.x,
      y: coord.y,
    }));
  }

  public obterPinElemento(
    codigoTerreno: CodigoTerreno | ChaveCenarioManifest,
    elementoId: string
  ): PinElementoArena | null {
    return (
      this.obterPinsElementos(codigoTerreno).find((pin) => pin.elementoId === elementoId) ?? null
    );
  }

  /**
   * Resolve as coordenadas normalizadas `(x, y)` (ponto de apoio `baselineY`), Y-sorting e
   * ancoragem anti-sobreposição do Micro-HUD para todos os gatos em campo (`A` e `B`).
   *
   * Regra de Micro-HUD (Módulo `09` · 3.2):
   * - `slot 0` (fileira superior `y ≈ 0.79`) → `"acima"` da cabeça do sprite;
   * - `slot 1` / `solo` (fileira frontal `y ≈ 0.85..0.92`) → `"abaixo"` dos pés;
   * - Unidade VIP (`sheetOverride`) → `"abaixo"` (plaquinha compacta de Garra + Status,
   *   pois o HP principal fica na `.boss-vip-hp-bar` do topo).
   */
  public resolverFormacao(
    codigoTerreno: CodigoTerreno | ChaveCenarioManifest,
    esquadraoA: readonly UnidadeLayoutArena[],
    esquadraoB: readonly UnidadeLayoutArena[]
  ): readonly SlotResolvidoArena[] {
    const manifest = this._resolver.obterManifest();
    const slug = this._resolver.resolverSlugCenario(codigoTerreno);
    const cenarios = manifest.cenarios as Record<string, CenarioArenaManifest>;
    const override = cenarios[slug]?.arenaSlotsOverride;

    const baseA: SlotsLadoManifest =
      override?.esquadraoA ?? manifest.arenaBaseSlots.esquadraoA;
    const baseB: SlotsLadoManifest =
      override?.esquadraoB ?? manifest.arenaBaseSlots.esquadraoB;

    const ehDuelo1v1 = esquadraoA.length === 1 && esquadraoB.length === 1;

    const slotsA = this.resolverLado("A", esquadraoA, baseA, undefined, ehDuelo1v1);
    const slotsB = this.resolverLado(
      "B",
      esquadraoB,
      baseB,
      override?.bossVipEsquadraoB,
      ehDuelo1v1
    );

    return [...slotsA, ...slotsB];
  }

  private resolverLado(
    lado: LadoArena,
    unidades: readonly UnidadeLayoutArena[],
    slotsBase: SlotsLadoManifest,
    bossVipOverride: BossVipOverrideManifest | undefined,
    ehDuelo1v1: boolean
  ): SlotResolvidoArena[] {
    if (unidades.length === 0) {
      return [];
    }

    const espelhado = lado === "B";

    // Duelo 1v1 / pvp_solo: ambos no centro cinematográfico (infantariaSolo)
    if (ehDuelo1v1 && unidades.length === 1) {
      const unica = unidades[0]!;
      const ehBossVip = this._resolver.possuiSheetOverride(unica.spriteVarianteId);
      const coord =
        ehBossVip && bossVipOverride ? bossVipOverride.chefeInfantaria : slotsBase.infantariaSolo;
      return [
        this.montarSlot({
          unidade: unica,
          lado,
          indiceNaFileira: 0,
          ehSolo: true,
          ehBossVip,
          espelhado,
          coord,
          ancoraMicroHud: "abaixo",
        }),
      ];
    }

    const bossNoLado =
      lado === "B" && bossVipOverride
        ? unidades.find((u) => this._resolver.possuiSheetOverride(u.spriteVarianteId))
        : undefined;

    if (bossNoLado && bossVipOverride) {
      return this.resolverLadoBossVip(lado, unidades, bossNoLado, bossVipOverride, espelhado);
    }

    const infantaria = unidades.filter((u) => u.posicao === "infantaria");
    const retaguarda = unidades.filter((u) => u.posicao === "retaguarda");

    const resultado: SlotResolvidoArena[] = [];
    resultado.push(
      ...this.alocarFileira(lado, infantaria, slotsBase.infantaria, slotsBase.infantariaSolo, espelhado)
    );
    resultado.push(
      ...this.alocarFileira(lado, retaguarda, slotsBase.retaguarda, slotsBase.retaguardaSolo, espelhado)
    );
    return resultado;
  }

  private resolverLadoBossVip(
    lado: LadoArena,
    unidades: readonly UnidadeLayoutArena[],
    boss: UnidadeLayoutArena,
    bossVip: BossVipOverrideManifest,
    espelhado: boolean
  ): SlotResolvidoArena[] {
    const resultado: SlotResolvidoArena[] = [];

    resultado.push(
      this.montarSlot({
        unidade: boss,
        lado,
        indiceNaFileira: 0,
        ehSolo: false,
        ehBossVip: true,
        espelhado,
        coord: bossVip.chefeInfantaria,
        ancoraMicroHud: "abaixo",
      })
    );

    const outros = unidades.filter((u) => u.id !== boss.id);
    const guardasInfantaria = outros.filter((u) => u.posicao === "infantaria");
    const suportesRetaguarda = outros.filter((u) => u.posicao === "retaguarda");

    // Guarda(s) de Infantaria (em 4v3 ou 4v4 há no máximo 1 guarda ao lado do Chefe)
    guardasInfantaria.forEach((guarda, idx) => {
      const ehBossAux = this._resolver.possuiSheetOverride(guarda.spriteVarianteId);
      const coord =
        idx === 0
          ? bossVip.guardaInfantaria
          : { x: Math.max(0.56, bossVip.guardaInfantaria.x - 0.04), y: 0.78 };
      resultado.push(
        this.montarSlot({
          unidade: guarda,
          lado,
          indiceNaFileira: idx === 0 ? 1 : 0,
          ehSolo: false,
          ehBossVip: ehBossAux,
          espelhado,
          coord,
          ancoraMicroHud: idx === 0 ? "abaixo" : "acima",
        })
      );
    });

    // Suportes de Retaguarda: 1 suporte (4v3 Ato V / Desafio 5) ou 2 suportes (4v4 Corte de Don Bigode)
    if (suportesRetaguarda.length === 1) {
      const sup = suportesRetaguarda[0]!;
      resultado.push(
        this.montarSlot({
          unidade: sup,
          lado,
          indiceNaFileira: 0,
          ehSolo: true,
          ehBossVip: this._resolver.possuiSheetOverride(sup.spriteVarianteId),
          espelhado,
          coord: bossVip.suporteRetaguardaSolo,
          ancoraMicroHud: "abaixo",
        })
      );
    } else if (suportesRetaguarda.length >= 2) {
      suportesRetaguarda.forEach((sup, idx) => {
        const slotIdx: 0 | 1 = idx === 0 ? 0 : 1;
        const coord = BOSS_VIP_RETAGUARDA_DUPLA[slotIdx];
        const ehBossAux = this._resolver.possuiSheetOverride(sup.spriteVarianteId);
        resultado.push(
          this.montarSlot({
            unidade: sup,
            lado,
            indiceNaFileira: slotIdx,
            ehSolo: false,
            ehBossVip: ehBossAux,
            espelhado,
            coord,
            ancoraMicroHud: slotIdx === 0 && !ehBossAux ? "acima" : "abaixo",
          })
        );
      });
    }

    return resultado;
  }

  private alocarFileira(
    lado: LadoArena,
    membros: readonly UnidadeLayoutArena[],
    parSlots: readonly CoordenadaNormalizada[],
    slotSolo: CoordenadaNormalizada,
    espelhado: boolean
  ): SlotResolvidoArena[] {
    if (membros.length === 0) {
      return [];
    }
    if (membros.length === 1) {
      const unico = membros[0]!;
      return [
        this.montarSlot({
          unidade: unico,
          lado,
          indiceNaFileira: 0,
          ehSolo: true,
          ehBossVip: this._resolver.possuiSheetOverride(unico.spriteVarianteId),
          espelhado,
          coord: slotSolo,
          ancoraMicroHud: "abaixo",
        }),
      ];
    }

    return membros.map((unidade, idx) => {
      const slotIdx: 0 | 1 = idx === 0 ? 0 : 1;
      const ehBossVip = this._resolver.possuiSheetOverride(unidade.spriteVarianteId);
      const coord = parSlots[slotIdx] ?? slotSolo;
      return this.montarSlot({
        unidade,
        lado,
        indiceNaFileira: slotIdx,
        ehSolo: false,
        ehBossVip,
        espelhado,
        coord,
        // Slot 0 (fileira superior y≈0.79) ancora Micro-HUD acima da cabeça!
        ancoraMicroHud: slotIdx === 0 && !ehBossVip ? "acima" : "abaixo",
      });
    });
  }

  private montarSlot(params: {
    readonly unidade: UnidadeLayoutArena;
    readonly lado: LadoArena;
    readonly indiceNaFileira: 0 | 1;
    readonly ehSolo: boolean;
    readonly ehBossVip: boolean;
    readonly espelhado: boolean;
    readonly coord: CoordenadaNormalizada;
    readonly ancoraMicroHud: AncoraMicroHud;
  }): SlotResolvidoArena {
    const spec = this._resolver.obterSpecSprite(params.unidade.spriteVarianteId);
    const zBase = Math.round(params.coord.y * 100);
    return {
      gatoId: params.unidade.id,
      lado: params.lado,
      posicao: params.unidade.posicao,
      indiceNaFileira: params.indiceNaFileira,
      ehSolo: params.ehSolo,
      ehBossVip: params.ehBossVip,
      espelhado: params.espelhado,
      x: params.coord.x,
      y: params.coord.y,
      zIndex: params.indiceNaFileira === 1 ? zBase + 1 : zBase,
      ancoraMicroHud: params.ancoraMicroHud,
      spriteCellWidth: spec.cellWidth,
      spriteCellHeight: spec.cellHeight,
      baselineY: spec.baselineY,
    };
  }
}

export const arenaLayoutConfig = new ArenaLayoutConfig();
