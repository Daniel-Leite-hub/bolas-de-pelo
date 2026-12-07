import manifestJson from "../../public/assets/manifest.json";
import type { CodigoMinigame } from "../domain/minigames/MinigameTypes";
import type { CodigoNpc, ExpressaoRetrato } from "../domain/narrative/DialogoTypes";
import type { CodigoTerreno } from "../domain/territories/TerrenoCidade";

export type CategoriaIcone =
  | "reliquias"
  | "status"
  | "recursos"
  | "cenario"
  | "ranks"
  | "medalhas";

export type ChaveCenarioManifest = keyof typeof manifestJson.cenarios;
export type ChaveVinhetaManifest = keyof typeof manifestJson.vinhetas;
export type ChaveSpriteManifest = keyof typeof manifestJson.sprites;
export type ChaveVfxManifest = keyof typeof manifestJson.vfx.effects;
export type ChaveOverworldHeroi = keyof typeof manifestJson.overworld.heroes;
export type ChaveOverworldNpc = keyof typeof manifestJson.overworld.npcs;
export type ChaveOverworldProp = keyof typeof manifestJson.overworld.props;
export type ChaveMinigameBackground = keyof typeof manifestJson.minigames.backgrounds;
export type ChaveMinigameProp = keyof typeof manifestJson.minigames.props;

export type ChavesIconePorCategoria = {
  readonly reliquias: keyof typeof manifestJson.icones.reliquias;
  readonly status: keyof typeof manifestJson.icones.status;
  readonly recursos: keyof typeof manifestJson.icones.recursos;
  readonly cenario: keyof typeof manifestJson.icones.cenario;
  readonly ranks: keyof typeof manifestJson.icones.ranks;
  readonly medalhas: keyof typeof manifestJson.icones.medalhas;
};

export interface AnimacaoSheetSpec {
  readonly row: number;
  readonly frames?: number;
  readonly frameIndices?: readonly number[];
  readonly fps: number;
  readonly loop: boolean;
}

export interface SpriteSheetSpec {
  readonly width: number;
  readonly height: number;
  readonly cellWidth: number;
  readonly cellHeight: number;
  readonly columns: number;
  readonly rows: number;
  readonly baselineY: number;
  readonly facing?: string;
  readonly animations: Readonly<Record<string, AnimacaoSheetSpec>>;
}

export type AncoraVfx = "center" | "bottom_center" | "projetil";

export interface VfxEffectSpec {
  readonly id: ChaveVfxManifest;
  readonly file: string;
  readonly categoria: string;
  readonly width: number;
  readonly height: number;
  readonly cellWidth: number;
  readonly cellHeight: number;
  readonly frames: number;
  readonly fps: number;
  readonly impactFrame?: number;
  readonly boilLoopFrames?: readonly number[];
  readonly travelMs?: number;
  readonly loop: boolean;
  readonly anchor: AncoraVfx;
  readonly blendMode: "normal";
  readonly mirrorOnSquadB: boolean;
  readonly sfxSync: string;
  readonly status: string;
}

export interface EntradaOverworldNpcSpec {
  readonly id: ChaveOverworldNpc;
  readonly file: string;
  readonly poi: string;
  readonly setor: string;
  readonly anchor: { readonly x: number; readonly y: number };
  readonly shadow: boolean;
  readonly width: number;
  readonly height: number;
  readonly sheetSpec: SpriteSheetSpec;
  readonly triggerZone?: {
    readonly x0: number;
    readonly y0: number;
    readonly x1: number;
    readonly y1: number;
  };
}

export interface EntradaOverworldPropSpec {
  readonly id: ChaveOverworldProp;
  readonly file: string;
  readonly barreiraId: string;
  readonly visivelQuando: "bloqueada" | "desbloqueada";
  readonly camada: "entity" | "ground";
  readonly rect: {
    readonly x0: number;
    readonly y0: number;
    readonly x1: number;
    readonly y1: number;
  };
  readonly anchor: { readonly x: number; readonly y: number };
  readonly sortY?: number;
  readonly width: number;
  readonly height: number;
  readonly cellWidth: number;
  readonly cellHeight: number;
  readonly frames: number;
  readonly fps?: number;
  readonly loop?: boolean;
}

export interface EntradaAssetAudit {
  readonly secao: string;
  readonly chave: string;
  readonly file: string;
  readonly url: string;
  readonly status: string;
}

export interface DefinicaoFonteLocal {
  readonly family: string;
  readonly arquivo: string;
  readonly weight: 400 | 700;
  readonly style: "normal";
}

export const FONTES_LOCAIS_DISPLAY: readonly DefinicaoFonteLocal[] = [
  {
    family: "Silkscreen",
    arquivo: "silkscreen-regular.woff2",
    weight: 400,
    style: "normal",
  },
  {
    family: "Silkscreen",
    arquivo: "silkscreen-bold.woff2",
    weight: 700,
    style: "normal",
  },
] as const;

const MAPA_TERRENO_PARA_SLUG: Readonly<Record<CodigoTerreno, ChaveCenarioManifest>> = {
  rua_das_casas: "rua-das-casas",
  area_gramada: "area-gramada",
  terreno_baldio: "terreno-baldio",
  pequeno_corrego: "pequeno-corrego",
  quintal_do_cachorro: "quintal-do-cachorro",
};

const SPRITE_FALLBACK: ChaveSpriteManifest = "vira-lata-guerreiro-poste";
const RETRATO_HEROI_FALLBACK = "heroi-vira-lata-guerreiro-poste";
const CENARIO_FALLBACK: ChaveCenarioManifest = "rua-das-casas";
const ID_STYLE_FONTES = "bp-fontes-locais";

export function normalizarBaseUrl(baseUrl?: string): string {
  const bruto = (baseUrl ?? "/").trim();
  if (bruto.length === 0 || bruto === "/") {
    return "/";
  }
  if (bruto.startsWith("./")) {
    return bruto.endsWith("/") ? bruto : `${bruto}/`;
  }
  const comBarraInicio = bruto.startsWith("/") ? bruto : `/${bruto}`;
  return comBarraInicio.endsWith("/") ? comBarraInicio : `${comBarraInicio}/`;
}

function obterBaseUrlAmbiente(): string {
  const env = (import.meta as { readonly env?: { readonly BASE_URL?: string } }).env;
  return normalizarBaseUrl(env?.BASE_URL ?? "/");
}

function ehRegistro(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === "object" && valor !== null && !Array.isArray(valor);
}

/**
 * Ponto único de resolução de URLs dos **180/180 assets `"final"`** de `public/assets/manifest.json`
 * e das fontes locais em `public/fonts/`, sempre prefixados por `import.meta.env.BASE_URL`
 * (compatível com GitHub Pages `/bolas-de-pelo/`, Vite dev `/` e build Desktop Tauri `/`).
 */
export class AssetResolver {
  private readonly _baseUrl: string;

  constructor(baseUrl?: string) {
    this._baseUrl = baseUrl !== undefined ? normalizarBaseUrl(baseUrl) : obterBaseUrlAmbiente();
  }

  public get baseUrl(): string {
    return this._baseUrl;
  }

  public resolverCaminho(caminhoRelativoOuRaiz: string): string {
    const limpo = caminhoRelativoOuRaiz.replace(/^\/+/, "");
    return `${this._baseUrl}${limpo}`;
  }

  // === Fontes Locais Offline-First (`public/fonts/`) ===

  public obterUrlFonte(arquivo: string): string {
    const limpo = arquivo.replace(/^\/+/, "");
    return this.resolverCaminho(limpo.startsWith("fonts/") ? limpo : `fonts/${limpo}`);
  }

  /**
   * Injeta os `@font-face` locais de `public/fonts/` no `document.head` usando `BASE_URL`.
   * Seguro (no-op) em Node/Vitest sem DOM e idempotente em múltiplas chamadas.
   */
  public registrarFontesLocais(): void {
    if (typeof document === "undefined" || !document.head) {
      return;
    }
    if (document.getElementById(ID_STYLE_FONTES)) {
      return;
    }
    const regras = FONTES_LOCAIS_DISPLAY.map(
      (fonte) => `@font-face {
  font-family: "${fonte.family}";
  font-style: ${fonte.style};
  font-weight: ${fonte.weight};
  font-display: swap;
  src: url("${this.obterUrlFonte(fonte.arquivo)}") format("woff2");
}`
    ).join("\n");

    const styleEl = document.createElement("style");
    styleEl.id = ID_STYLE_FONTES;
    styleEl.textContent = regras;
    document.head.appendChild(styleEl);
  }

  // === Sprites de Batalha (`15`: 13 heróis + Don Bigode F1/F2) ===

  public possuiSheetOverride(spriteVarianteId: string): boolean {
    const sprites = manifestJson.sprites as Record<string, { readonly sheetOverride?: unknown }>;
    const entrada = sprites[spriteVarianteId];
    return Boolean(entrada?.sheetOverride);
  }

  public obterSpecSprite(spriteVarianteId: string): SpriteSheetSpec {
    const sprites = manifestJson.sprites as Record<
      string,
      { readonly sheetOverride?: SpriteSheetSpec }
    >;
    const entrada = sprites[spriteVarianteId];
    if (entrada?.sheetOverride) {
      return entrada.sheetOverride;
    }
    return manifestJson.spriteSheetSpec as SpriteSheetSpec;
  }

  public obterUrlSprite(spriteVarianteId: string): string {
    const sprites = manifestJson.sprites as Record<string, { readonly file: string }>;
    const entrada = sprites[spriteVarianteId] ?? sprites[SPRITE_FALLBACK];
    return this.resolverCaminho(entrada!.file);
  }

  // === Retratos 160×160 (`42`: 13 heróis + 29 NPCs) ===

  public obterUrlRetratoHeroi(spriteVarianteId: string): string {
    const retratos = manifestJson.retratos as Record<string, { readonly file: string }>;
    if (spriteVarianteId === "don-bigode") {
      return this.resolverCaminho(retratos["don-bigode-majestoso"]!.file);
    }
    if (spriteVarianteId === "don-bigode-fase2") {
      return this.resolverCaminho(retratos["don-bigode-furia"]!.file);
    }
    const chaveDireta = spriteVarianteId.startsWith("heroi-")
      ? spriteVarianteId
      : `heroi-${spriteVarianteId}`;
    const entrada = retratos[chaveDireta] ?? retratos[RETRATO_HEROI_FALLBACK];
    return this.resolverCaminho(entrada!.file);
  }

  public obterUrlRetratoNpc(
    npcIdOuChave: CodigoNpc | string,
    expressao?: ExpressaoRetrato
  ): string {
    const retratos = manifestJson.retratos as Record<
      string,
      {
        readonly file: string;
        readonly npcId?: string;
        readonly expressao?: string;
        readonly fallbackSpriteVarianteId?: string;
      }
    >;

    const direta = retratos[npcIdOuChave];
    if (direta) {
      return this.resolverCaminho(direta.file);
    }

    const entradas = Object.values(retratos);
    if (expressao) {
      const exata = entradas.find(
        (item) => item.npcId === npcIdOuChave && item.expressao === expressao
      );
      if (exata) {
        return this.resolverCaminho(exata.file);
      }
    }

    const primeiroDoNpc = entradas.find((item) => item.npcId === npcIdOuChave);
    if (primeiroDoNpc) {
      return this.resolverCaminho(primeiroDoNpc.file);
    }

    return this.resolverCaminho(retratos[RETRATO_HEROI_FALLBACK]!.file);
  }

  // === Cenários (`7`: 5 batalha + mapa-bairro-topdown + foreground) ===

  public resolverSlugCenario(codigoOuSlug: CodigoTerreno | ChaveCenarioManifest | string): ChaveCenarioManifest {
    if (codigoOuSlug in MAPA_TERRENO_PARA_SLUG) {
      return MAPA_TERRENO_PARA_SLUG[codigoOuSlug as CodigoTerreno];
    }
    if (codigoOuSlug in manifestJson.cenarios) {
      return codigoOuSlug as ChaveCenarioManifest;
    }
    const normalizado = codigoOuSlug.replace(/_/g, "-");
    if (normalizado in manifestJson.cenarios) {
      return normalizado as ChaveCenarioManifest;
    }
    return CENARIO_FALLBACK;
  }

  public obterUrlCenario(codigoOuSlug: CodigoTerreno | ChaveCenarioManifest | string): string {
    const slug = this.resolverSlugCenario(codigoOuSlug);
    const entrada = manifestJson.cenarios[slug];
    return this.resolverCaminho(entrada.file);
  }

  // === Vinhetas (`2`: tela-inicial + epilogo-oncinha-sardinha) ===

  public obterUrlVinheta(chave: ChaveVinhetaManifest): string {
    const vinhetas = manifestJson.vinhetas as Record<string, { readonly file: string }>;
    const entrada = vinhetas[chave] ?? vinhetas["tela-inicial"];
    return this.resolverCaminho(entrada!.file);
  }

  // === Overworld Top-Down (`34`: 13 heróis + 18 NPCs + 3 props) ===

  public obterSpecOverworldHeroi(): SpriteSheetSpec {
    return manifestJson.overworld.heroSheetSpec as SpriteSheetSpec;
  }

  public obterUrlOverworldHeroi(spriteVarianteId: string): string {
    const heroes = manifestJson.overworld.heroes as Record<string, { readonly file: string }>;
    const entrada = heroes[spriteVarianteId] ?? heroes[SPRITE_FALLBACK];
    return this.resolverCaminho(entrada!.file);
  }

  public obterUrlOverworldNpc(npcId: ChaveOverworldNpc | string): string | null {
    const npcs = manifestJson.overworld.npcs as Record<string, { readonly file: string }>;
    const entrada = npcs[npcId];
    return entrada ? this.resolverCaminho(entrada.file) : null;
  }

  public obterSpecOverworldNpc(npcId: ChaveOverworldNpc | string): EntradaOverworldNpcSpec | null {
    const npcs = manifestJson.overworld.npcs as Record<
      string,
      {
        readonly file: string;
        readonly poi: string;
        readonly setor: string;
        readonly anchor: { readonly x: number; readonly y: number };
        readonly shadow: boolean;
        readonly width: number;
        readonly height: number;
        readonly sheetOverride?: SpriteSheetSpec;
        readonly triggerZone?: {
          readonly x0: number;
          readonly y0: number;
          readonly x1: number;
          readonly y1: number;
        };
      }
    >;
    const entrada = npcs[npcId];
    if (!entrada) {
      return null;
    }
    return {
      id: npcId as ChaveOverworldNpc,
      file: entrada.file,
      poi: entrada.poi,
      setor: entrada.setor,
      anchor: entrada.anchor,
      shadow: entrada.shadow,
      width: entrada.width,
      height: entrada.height,
      sheetSpec: entrada.sheetOverride ?? (manifestJson.overworld.npcSheetSpec as SpriteSheetSpec),
      ...(entrada.triggerZone ? { triggerZone: entrada.triggerZone } : {}),
    };
  }

  public obterUrlOverworldProp(propId: ChaveOverworldProp | string): string | null {
    const props = manifestJson.overworld.props as Record<string, { readonly file: string }>;
    const entrada = props[propId];
    return entrada ? this.resolverCaminho(entrada.file) : null;
  }

  public obterSpecOverworldProp(
    propId: ChaveOverworldProp | string
  ): EntradaOverworldPropSpec | null {
    const props = manifestJson.overworld.props as Record<
      string,
      Omit<EntradaOverworldPropSpec, "id">
    >;
    const entrada = props[propId];
    if (!entrada) {
      return null;
    }
    return { id: propId as ChaveOverworldProp, ...entrada };
  }

  // === Minigames (`34`: 7 backgrounds + 27 props + 6 stageLayouts) ===

  public obterUrlMinigameBackground(
    chaveOuMinigameId: ChaveMinigameBackground | CodigoMinigame | string
  ): string {
    const bgs = manifestJson.minigames.backgrounds as Record<string, { readonly file: string }>;
    const direto = bgs[chaveOuMinigameId];
    if (direto) {
      return this.resolverCaminho(direto.file);
    }
    const layouts = manifestJson.minigames.stageLayouts as Record<
      string,
      { readonly background: string }
    >;
    const layout = layouts[chaveOuMinigameId];
    if (layout && bgs[layout.background]) {
      return this.resolverCaminho(bgs[layout.background]!.file);
    }
    return this.resolverCaminho(bgs["bg-corrida-latas"]!.file);
  }

  public obterUrlMinigameProp(propId: ChaveMinigameProp | string): string | null {
    const props = manifestJson.minigames.props as Record<string, { readonly file: string }>;
    const entrada = props[propId];
    return entrada ? this.resolverCaminho(entrada.file) : null;
  }

  public obterSpecMinigameProp<K extends ChaveMinigameProp>(
    propId: K
  ): (typeof manifestJson.minigames.props)[K] {
    return manifestJson.minigames.props[propId];
  }

  public obterStageLayoutMinigame<K extends CodigoMinigame>(
    minigameId: K
  ): (typeof manifestJson.minigames.stageLayouts)[K] {
    return manifestJson.minigames.stageLayouts[minigameId];
  }

  // === VFX Pixel Art 32-bit (`18` tiras RGBA · Frente L4) ===

  public obterSpecVfx(vfxId: ChaveVfxManifest | string): VfxEffectSpec | null {
    const effects = manifestJson.vfx.effects as Record<string, Omit<VfxEffectSpec, "id">>;
    const entrada = effects[vfxId];
    if (!entrada) {
      return null;
    }
    return { id: vfxId as ChaveVfxManifest, ...entrada };
  }

  public obterUrlVfx(vfxId: ChaveVfxManifest | string): string | null {
    const spec = this.obterSpecVfx(vfxId);
    return spec ? this.resolverCaminho(spec.file) : null;
  }

  public listarSpecsVfx(): readonly VfxEffectSpec[] {
    return (Object.keys(manifestJson.vfx.effects) as ChaveVfxManifest[]).map(
      (id) => this.obterSpecVfx(id)!
    );
  }

  // === Atlas de Ícones Pixel Art 32-bit (`28` · Frente L5 + 16 títulos) ===

  public obterUrlIcone<C extends CategoriaIcone>(
    categoria: C,
    chave: ChavesIconePorCategoria[C] | string
  ): string {
    const grupo = manifestJson.icones[categoria] as Record<string, { readonly file: string }>;
    const entrada = grupo[chave as string];
    if (entrada) {
      return this.resolverCaminho(entrada.file);
    }
    return this.resolverCaminho(manifestJson.icones.medalhas.bloqueada.file);
  }

  public obterChaveMedalhaTitulo(
    nomeTitulo: string
  ): ChavesIconePorCategoria["medalhas"] {
    const mapa = manifestJson.icones.titulosMapa as Record<
      string,
      ChavesIconePorCategoria["medalhas"]
    >;
    return mapa[nomeTitulo] ?? "bloqueada";
  }

  public obterUrlMedalhaTitulo(nomeTitulo: string, desbloqueado: boolean = true): string {
    if (!desbloqueado) {
      return this.obterUrlIcone("medalhas", "bloqueada");
    }
    return this.obterUrlIcone("medalhas", this.obterChaveMedalhaTitulo(nomeTitulo));
  }

  // === Acesso bruto somente-leitura & Auditoria de 180/180 Assets ===

  public obterManifest(): typeof manifestJson {
    return manifestJson;
  }

  /**
   * Lista todas as entradas de arquivo `"file"` registradas no `manifest.json`
   * (usado na suíte Vitest para garantir 180/180 assets `"final"` e prefixo `BASE_URL`).
   */
  public listarTodosAssetsManifest(): readonly EntradaAssetAudit[] {
    const resultado: EntradaAssetAudit[] = [];

    const coletar = (secao: string, mapa: unknown): void => {
      if (!ehRegistro(mapa)) {
        return;
      }
      for (const [chave, valor] of Object.entries(mapa)) {
        if (ehRegistro(valor) && typeof valor["file"] === "string") {
          const file = valor["file"];
          const status = typeof valor["status"] === "string" ? valor["status"] : "desconhecido";
          resultado.push({
            secao,
            chave,
            file,
            url: this.resolverCaminho(file),
            status,
          });
        }
      }
    };

    coletar("sprites", manifestJson.sprites);
    coletar("cenarios", manifestJson.cenarios);
    coletar("retratos", manifestJson.retratos);
    coletar("vinhetas", manifestJson.vinhetas);
    coletar("overworld.heroes", manifestJson.overworld.heroes);
    coletar("overworld.npcs", manifestJson.overworld.npcs);
    coletar("overworld.props", manifestJson.overworld.props);
    coletar("minigames.backgrounds", manifestJson.minigames.backgrounds);
    coletar("minigames.props", manifestJson.minigames.props);
    coletar("vfx.effects", manifestJson.vfx.effects);
    coletar("icones.reliquias", manifestJson.icones.reliquias);
    coletar("icones.status", manifestJson.icones.status);
    coletar("icones.recursos", manifestJson.icones.recursos);
    coletar("icones.cenario", manifestJson.icones.cenario);
    coletar("icones.ranks", manifestJson.icones.ranks);
    coletar("icones.medalhas", manifestJson.icones.medalhas);

    return resultado;
  }

  // === Atalhos Estáticos (delegam ao singleton padrão configurado com BASE_URL) ===

  public static registrarFontesLocais(): void {
    assetResolver.registrarFontesLocais();
  }

  public static obterUrlFonte(arquivo: string): string {
    return assetResolver.obterUrlFonte(arquivo);
  }

  public static obterUrlSprite(spriteVarianteId: string): string {
    return assetResolver.obterUrlSprite(spriteVarianteId);
  }

  public static obterUrlRetratoHeroi(spriteVarianteId: string): string {
    return assetResolver.obterUrlRetratoHeroi(spriteVarianteId);
  }

  public static obterUrlRetratoNpc(
    npcIdOuChave: CodigoNpc | string,
    expressao?: ExpressaoRetrato
  ): string {
    return assetResolver.obterUrlRetratoNpc(npcIdOuChave, expressao);
  }

  public static obterUrlCenario(
    codigoOuSlug: CodigoTerreno | ChaveCenarioManifest | string
  ): string {
    return assetResolver.obterUrlCenario(codigoOuSlug);
  }

  public static obterUrlVinheta(chave: ChaveVinhetaManifest): string {
    return assetResolver.obterUrlVinheta(chave);
  }

  public static obterUrlOverworldHeroi(spriteVarianteId: string): string {
    return assetResolver.obterUrlOverworldHeroi(spriteVarianteId);
  }

  public static obterUrlOverworldNpc(npcId: ChaveOverworldNpc | string): string | null {
    return assetResolver.obterUrlOverworldNpc(npcId);
  }

  public static obterUrlOverworldProp(propId: ChaveOverworldProp | string): string | null {
    return assetResolver.obterUrlOverworldProp(propId);
  }

  public static obterUrlMinigameBackground(
    chaveOuMinigameId: ChaveMinigameBackground | CodigoMinigame | string
  ): string {
    return assetResolver.obterUrlMinigameBackground(chaveOuMinigameId);
  }

  public static obterUrlMinigameProp(propId: ChaveMinigameProp | string): string | null {
    return assetResolver.obterUrlMinigameProp(propId);
  }

  public static obterUrlVfx(vfxId: ChaveVfxManifest | string): string | null {
    return assetResolver.obterUrlVfx(vfxId);
  }

  public static obterUrlIcone<C extends CategoriaIcone>(
    categoria: C,
    chave: ChavesIconePorCategoria[C] | string
  ): string {
    return assetResolver.obterUrlIcone(categoria, chave);
  }

  public static obterUrlMedalhaTitulo(
    nomeTitulo: string,
    desbloqueado: boolean = true
  ): string {
    return assetResolver.obterUrlMedalhaTitulo(nomeTitulo, desbloqueado);
  }
}

export const assetResolver = new AssetResolver();
