import type { ControladorGato, LentePercepcao, PeriodoDia } from "../../domain/types/CombateTypes";
import type { CodigoTerreno } from "../../domain/territories/TerrenoCidade";
import { PLANTA_BAIRRO_PADRAO } from "../../domain/map/PlantaBairro";
import { assetResolver, type CategoriaIcone, type ChavesIconePorCategoria } from "../AssetResolver";
import type { CodigoBgm, CodigoSfx } from "../audio/AudioTypes";
import { CATALOGO_BGM, CATALOGO_SFX } from "../audio/CatalogoAudio";

export type RotaApp =
  | "titulo"
  | "campanha"
  | "meus-gatos"
  | "duelo"
  | "desafios"
  | "minigames"
  | "multiplayer"
  | "ranking";

/**
 * Helper seguro para criar elementos HTML usando apenas `textContent` / propriedades tipadas
 * (zero interpolação bruta via `innerHTML`, eliminando XSS com nomes digitados pelo usuário).
 */
export function criarEl<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  opcoes?: {
    readonly classe?: string;
    readonly texto?: string;
    readonly titulo?: string;
    readonly attrs?: Readonly<Record<string, string>>;
    readonly filhos?: readonly (Node | string | null | undefined)[];
  }
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (opcoes?.classe) {
    node.className = opcoes.classe;
  }
  if (opcoes?.texto !== undefined) {
    node.textContent = opcoes.texto;
  }
  if (opcoes?.titulo !== undefined) {
    node.title = opcoes.titulo;
  }
  if (opcoes?.attrs) {
    for (const [k, v] of Object.entries(opcoes.attrs)) {
      node.setAttribute(k, v);
    }
  }
  if (opcoes?.filhos) {
    for (const filho of opcoes.filhos) {
      if (filho === null || filho === undefined) {
        continue;
      }
      if (typeof filho === "string") {
        node.appendChild(document.createTextNode(filho));
      } else {
        node.appendChild(filho);
      }
    }
  }
  return node;
}

export function criarBotao(
  texto: string,
  classe: string,
  onClick?: (ev: MouseEvent) => void,
  opcoes?: {
    readonly tipo?: "button" | "submit" | "reset";
    readonly disabled?: boolean;
    readonly ariaLabel?: string;
    readonly titulo?: string;
    readonly attrs?: Readonly<Record<string, string>>;
  }
): HTMLButtonElement {
  const btn = document.createElement("button");
  btn.type = opcoes?.tipo ?? "button";
  btn.className = classe;
  btn.textContent = texto;
  if (opcoes?.disabled) {
    btn.disabled = true;
  }
  if (opcoes?.ariaLabel) {
    btn.setAttribute("aria-label", opcoes.ariaLabel);
  }
  if (opcoes?.titulo) {
    btn.title = opcoes.titulo;
  }
  if (opcoes?.attrs) {
    for (const [k, v] of Object.entries(opcoes.attrs)) {
      btn.setAttribute(k, v);
    }
  }
  if (onClick) {
    btn.addEventListener("click", onClick);
  }
  return btn;
}

export function criarIconePixel<C extends CategoriaIcone>(
  categoria: C,
  chave: ChavesIconePorCategoria[C] | string,
  tamanhoPx: number,
  alt: string = ""
): HTMLImageElement {
  const img = document.createElement("img");
  img.src = assetResolver.obterUrlIcone(categoria, chave);
  img.width = tamanhoPx;
  img.height = tamanhoPx;
  img.alt = alt;
  img.className = "pixel-art";
  img.style.width = `${tamanhoPx}px`;
  img.style.height = `${tamanhoPx}px`;
  img.style.objectFit = "contain";
  img.draggable = false;
  return img;
}

/**
 * Insere um SVG estático confiável gerado por `FabricaSvgVfx` usando `DOMParser`
 * (`image/svg+xml`) sem recorrer a `innerHTML`.
 */
export function parsearSvgConfiavel(svgString: string): SVGElement | null {
  if (typeof DOMParser === "undefined") {
    return null;
  }
  try {
    const doc = new DOMParser().parseFromString(svgString, "image/svg+xml");
    const root = doc.documentElement;
    if (root && root.tagName.toLowerCase() === "svg") {
      return document.importNode(root, true) as unknown as SVGElement;
    }
  } catch {
    return null;
  }
  return null;
}

export function prefersReducedMotion(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return false;
  }
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function ehFocoEmCampoEditavel(alvo: EventTarget | null): boolean {
  if (!alvo || typeof HTMLElement === "undefined") {
    return false;
  }
  const el = alvo as HTMLElement;
  const tag = el.tagName?.toUpperCase();
  return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || Boolean(el.isContentEditable);
}

export function rotuloCurtoControlador(ctrl: ControladorGato): string {
  switch (ctrl) {
    case "jogador_1":
      return "J1";
    case "jogador_2":
      return "J2";
    case "jogador_3":
      return "J3";
    case "jogador_4":
      return "J4";
    case "ia":
      return "IA";
  }
}

export function rotuloLongoControlador(ctrl: ControladorGato): string {
  switch (ctrl) {
    case "jogador_1":
      return "Jogador 1";
    case "jogador_2":
      return "Jogador 2";
    case "jogador_3":
      return "Jogador 3";
    case "jogador_4":
      return "Jogador 4";
    case "ia":
      return "IA";
  }
}

export function obterNomeTerreno(codigo: CodigoTerreno, lente: LentePercepcao): string {
  return PLANTA_BAIRRO_PADRAO.obterNomeSetor(codigo, lente);
}

export function rotuloPeriodo(periodo: PeriodoDia): string {
  return periodo === "noite" ? "🌙 Noite" : "☀️ Dia";
}

export function ehCodigoSfxValido(id?: string): id is CodigoSfx {
  return typeof id === "string" && id in CATALOGO_SFX;
}

export function ehCodigoBgmValido(id?: string): id is CodigoBgm {
  return typeof id === "string" && id in CATALOGO_BGM;
}

export function aplicarAtributosDocumento(lente: LentePercepcao, periodo: PeriodoDia): void {
  if (typeof document === "undefined") {
    return;
  }
  document.documentElement.dataset["lente"] = lente;
  document.documentElement.dataset["periodo"] = periodo;
}
