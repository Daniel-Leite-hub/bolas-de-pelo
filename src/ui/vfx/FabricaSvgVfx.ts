import type { PeriodoDia } from "../../domain/types/CombateTypes";

function escaparXml(texto: string): string {
  return texto
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

/**
 * Fábrica de símbolos SVG pixelados inline (`shape-rendering="crispEdges"`),
 * reservada exclusivamente para sinais de leitura/UI (Módulo `10` · 3.2).
 * Golpes especiais, projéteis e combos usam os `18` spritesheets RGBA de `public/assets/vfx/`.
 */
export class FabricaSvgVfx {
  public static criarSetaInversao180(tamanho: number = 36): string {
    return `<svg width="${tamanho}" height="${tamanho}" viewBox="0 0 16 16" shape-rendering="crispEdges" aria-hidden="true">
      <path d="M3 7h8v-2l3 3-3 3V9H3V7z" fill="#f5c542" stroke="#1a1226" stroke-width="0.8"/>
      <path d="M13 11H5v2l-3-3 3-3v2h8v2z" fill="#67d8ef" stroke="#1a1226" stroke-width="0.8"/>
    </svg>`;
  }

  public static criarExclamacaoSusto(tamanho: number = 32): string {
    return `<svg width="${tamanho}" height="${tamanho}" viewBox="0 0 16 16" shape-rendering="crispEdges" aria-hidden="true">
      <rect x="6" y="1" width="4" height="9" fill="#ff7b29" stroke="#1a1226" stroke-width="1"/>
      <rect x="7" y="2" width="2" height="7" fill="#fff3c4"/>
      <rect x="6" y="12" width="4" height="3" fill="#ff7b29" stroke="#1a1226" stroke-width="1"/>
      <rect x="7" y="13" width="2" height="1" fill="#fff3c4"/>
    </svg>`;
  }

  public static criarSeloQuebrado(tamanho: number = 40): string {
    return `<svg width="${tamanho}" height="${tamanho}" viewBox="0 0 16 16" shape-rendering="crispEdges" aria-hidden="true">
      <polygon points="2,2 7,3 6,8 2,13" fill="#f5c542" stroke="#3b0764" stroke-width="0.9"/>
      <polygon points="9,2 14,3 14,13 10,8" fill="#7c3aed" stroke="#fff3c4" stroke-width="0.9"/>
      <rect x="7" y="1" width="2" height="14" fill="#e04f5f"/>
    </svg>`;
  }

  public static criarAncoraPesoPesado(tamanho: number = 32): string {
    return `<svg width="${tamanho}" height="${tamanho}" viewBox="0 0 16 16" shape-rendering="crispEdges" aria-hidden="true">
      <rect x="6" y="1" width="4" height="3" fill="#94a3b8" stroke="#0f172a" stroke-width="0.8"/>
      <rect x="7" y="4" width="2" height="9" fill="#cbd5e1" stroke="#0f172a" stroke-width="0.6"/>
      <rect x="3" y="6" width="10" height="2" fill="#94a3b8" stroke="#0f172a" stroke-width="0.6"/>
      <path d="M2 10h2v2h8v-2h2v4H2v-4z" fill="#d97706" stroke="#0f172a" stroke-width="0.7"/>
    </svg>`;
  }

  /**
   * Brasão SVG do Narrador Épico para `CaixaDialogoView` quando `npcId` está ausente (Módulo `13` · 3.3).
   */
  public static criarBrasaoNarrador(periodo: PeriodoDia = "dia", tamanho: number = 96): string {
    if (periodo === "noite") {
      return `<svg width="${tamanho}" height="${tamanho}" viewBox="0 0 24 24" shape-rendering="crispEdges" aria-hidden="true">
        <rect x="2" y="2" width="20" height="20" rx="3" fill="#1e1936" stroke="#f5b942" stroke-width="1.5"/>
        <path d="M14 5a7 7 0 1 0 5 11.9A6 6 0 0 1 14 5z" fill="#f5b942"/>
        <rect x="16" y="6" width="2" height="2" fill="#67d8ef"/>
        <rect x="18" y="10" width="1.5" height="1.5" fill="#fff3c4"/>
      </svg>`;
    }
    return `<svg width="${tamanho}" height="${tamanho}" viewBox="0 0 24 24" shape-rendering="crispEdges" aria-hidden="true">
      <rect x="2" y="2" width="20" height="20" rx="3" fill="#fbf3e4" stroke="#d98a1c" stroke-width="1.5"/>
      <rect x="11" y="4" width="2" height="3" fill="#f5b942"/>
      <rect x="11" y="17" width="2" height="3" fill="#f5b942"/>
      <rect x="4" y="11" width="3" height="2" fill="#f5b942"/>
      <rect x="17" y="11" width="3" height="2" fill="#f5b942"/>
      <rect x="9" y="11" width="6" height="5" fill="#d98a1c"/>
      <rect x="7" y="8" width="2" height="2" fill="#d98a1c"/>
      <rect x="11" y="7" width="2" height="2" fill="#d98a1c"/>
      <rect x="15" y="8" width="2" height="2" fill="#d98a1c"/>
    </svg>`;
  }

  public static criarBadgeTexto(rotulo: string, corDestaque: string = "#f5c542"): string {
    const seguro = escaparXml(rotulo);
    const corSegura = escaparXml(corDestaque);
    const largura = Math.max(88, rotulo.length * 10 + 24);
    return `<svg width="${largura}" height="28" viewBox="0 0 ${largura} 28" shape-rendering="crispEdges" aria-hidden="true">
      <polygon points="4,2 ${largura - 2},2 ${largura - 6},26 2,26" fill="#181226" stroke="${corSegura}" stroke-width="2"/>
      <text x="${largura / 2}" y="18" text-anchor="middle" fill="${corSegura}" font-family="monospace" font-weight="700" font-size="12">${seguro}</text>
    </svg>`;
  }
}
