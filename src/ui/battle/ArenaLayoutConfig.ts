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
  readonly indiceNaFileira: number;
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
      ...this.alocarFileira(
        lado,
        "infantaria",
        infantaria,
        slotsBase.infantaria,
        slotsBase.infantariaSolo,
        espelhado
      )
    );
    resultado.push(
      ...this.alocarFileira(
        lado,
        "retaguarda",
        retaguarda,
        slotsBase.retaguarda,
        slotsBase.retaguardaSolo,
        espelhado
      )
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

    // Guarda(s) de Infantaria (com rede de segurança anti-sobreposição para 2+ guardas)
    guardasInfantaria.forEach((guarda, idx) => {
      const ehBossAux = this._resolver.possuiSheetOverride(guarda.spriteVarianteId);
      const coord: CoordenadaNormalizada =
        idx === 0
          ? bossVip.guardaInfantaria
          : idx === 1
            ? { x: Math.max(0.56, bossVip.guardaInfantaria.x - 0.04), y: 0.78 }
            : {
                x: Number(Math.max(0.56, Math.min(0.91, 0.84 - (idx - 2) * 0.05)).toFixed(3)),
                y: idx % 2 === 0 ? 0.91 : 0.77,
              };
      const ancora: AncoraMicroHud =
        ehBossAux || idx === 0 || (idx >= 2 && idx % 2 === 0) ? "abaixo" : "acima";
      resultado.push(
        this.montarSlot({
          unidade: guarda,
          lado,
          indiceNaFileira: idx === 0 ? 1 : idx === 1 ? 0 : idx,
          ehSolo: false,
          ehBossVip: ehBossAux,
          espelhado,
          coord,
          ancoraMicroHud: ancora,
        })
      );
    });

    // Suportes de Retaguarda: 1 suporte (4v3 Ato V / Desafio 5), 2 (4v4 Corte) ou 3+ (rede de segurança)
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
        const ehBossAux = this._resolver.possuiSheetOverride(sup.spriteVarianteId);
        const coord: CoordenadaNormalizada =
          idx < 2
            ? BOSS_VIP_RETAGUARDA_DUPLA[idx as 0 | 1]
            : {
                x: Number(Math.max(0.56, Math.min(0.91, 0.91 - (idx - 2) * 0.05)).toFixed(3)),
                y: idx % 2 === 0 ? 0.85 : 0.77,
              };
        const ancora: AncoraMicroHud =
          ehBossAux ? "abaixo" : idx === 0 || (idx >= 2 && idx % 2 === 1) ? "acima" : "abaixo";
        resultado.push(
          this.montarSlot({
            unidade: sup,
            lado,
            indiceNaFileira: idx,
            ehSolo: false,
            ehBossVip: ehBossAux,
            espelhado,
            coord,
            ancoraMicroHud: ancora,
          })
        );
      });
    }

    return resultado;
  }

  private alocarFileira(
    lado: LadoArena,
    posicao: PosicaoFormacao,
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

    // Direção do corredor interno livre de cada lado (evita cruzar o meio da arena ou encostar nas props laterais)
    const direcaoGapX =
      (lado === "A" && posicao === "retaguarda") || (lado === "B" && posicao === "infantaria")
        ? 1
        : -1;

    return membros.map((unidade, idx) => {
      const slotPar: 0 | 1 = idx % 2 === 0 ? 0 : 1;
      const ehBossVip = this._resolver.possuiSheetOverride(unidade.spriteVarianteId);
      const base = parSlots[slotPar] ?? slotSolo;
      let coord: CoordenadaNormalizada = base;

      if (idx >= 2) {
        const colunaExtra = Math.floor(idx / 2);
        const xMin = lado === "A" ? 0.06 : 0.56;
        const xMax = lado === "A" ? 0.44 : 0.94;
        coord = {
          x: Number(
            Math.max(xMin, Math.min(xMax, base.x + direcaoGapX * colunaExtra * 0.08)).toFixed(3)
          ),
          y: Number(Math.max(0.76, Math.min(0.93, base.y - colunaExtra * 0.02)).toFixed(3)),
        };
      }

      return this.montarSlot({
        unidade,
        lado,
        indiceNaFileira: idx,
        ehSolo: false,
        ehBossVip,
        espelhado,
        coord,
        // Fileira superior (par=0, y≈0.77..0.79) ancora Micro-HUD acima da cabeça; frontal (par=1) abaixo!
        ancoraMicroHud: slotPar === 0 && !ehBossVip ? "acima" : "abaixo",
      });
    });
  }

  private montarSlot(params: {
    readonly unidade: UnidadeLayoutArena;
    readonly lado: LadoArena;
    readonly indiceNaFileira: number;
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
      zIndex: zBase + params.indiceNaFileira,
      ancoraMicroHud: params.ancoraMicroHud,
      spriteCellWidth: spec.cellWidth,
      spriteCellHeight: spec.cellHeight,
      baselineY: spec.baselineY,
    };
  }
}

export const arenaLayoutConfig = new ArenaLayoutConfig();
