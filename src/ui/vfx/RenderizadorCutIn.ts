import type { DadosCutInCombo, DadosCutInFinal } from "./VfxTypes";

/**
 * Monta e desmonta os overlays de Cut-in diagonal (6 Combos Duplos Nomeados +
 * *Pulo em Bando* padrão) e a faixa horizontal *All-Out Attack* (`1–4` sobreviventes)
 * de `combo_final_quarteirao` (Módulo `10` · 3.2).
 * Usa exclusivamente `textContent` (zero risco de XSS em nomes customizados).
 */
export class RenderizadorCutIn {
  private readonly _container: HTMLElement;
  private _bannerAtual: HTMLElement | null = null;

  constructor(container: HTMLElement) {
    this._container = container;
  }

  public mostrarComboDuplo(dados: DadosCutInCombo, onSkip?: () => void): HTMLElement {
    this.ocultar();

    const banner = document.createElement("div");
    banner.className = "cutin-banner";
    banner.style.setProperty("--cutin-c1", dados.corPrimaria);
    banner.style.setProperty("--cutin-c2", dados.corSecundaria);
    banner.setAttribute("role", "status");
    banner.setAttribute("aria-live", "polite");

    const portraits = document.createElement("div");
    portraits.className = "cutin-banner__portraits";
    for (const url of dados.retratosUrls) {
      const img = document.createElement("img");
      img.className = "cutin-banner__portrait pixel-art";
      img.src = url;
      img.alt = "";
      portraits.appendChild(img);
    }

    const titulo = document.createElement("div");
    titulo.className = "cutin-banner__titulo";
    titulo.textContent = dados.titulo;

    const sub = document.createElement("div");
    sub.className = "cutin-banner__subtitulo";
    sub.textContent = dados.subtitulo;

    banner.appendChild(portraits);
    banner.appendChild(titulo);
    banner.appendChild(sub);

    if (onSkip) {
      banner.title = "Clique ou pressione Espaço para pular";
      banner.addEventListener("click", () => onSkip(), { once: true });
    }

    this._container.appendChild(banner);
    this._bannerAtual = banner;
    return banner;
  }

  public mostrarComboFinal(dados: DadosCutInFinal, onSkip?: () => void): HTMLElement {
    this.ocultar();

    const banner = document.createElement("div");
    banner.className = "cutin-banner cutin-banner--allout";
    banner.style.setProperty("--cutin-c1", "#f5c542");
    banner.style.setProperty("--cutin-c2", "#7c3aed");
    banner.setAttribute("role", "status");
    banner.setAttribute("aria-live", "assertive");

    const portraits = document.createElement("div");
    portraits.className = "cutin-banner__portraits";
    for (const url of dados.retratosUrls.slice(0, 4)) {
      const img = document.createElement("img");
      img.className = "cutin-banner__portrait pixel-art";
      img.src = url;
      img.alt = "";
      portraits.appendChild(img);
    }

    const titulo = document.createElement("div");
    titulo.className = "cutin-banner__titulo";
    titulo.textContent = dados.titulo;

    const sub = document.createElement("div");
    sub.className = "cutin-banner__subtitulo";
    sub.textContent = dados.subtitulo;

    banner.appendChild(portraits);
    banner.appendChild(titulo);
    banner.appendChild(sub);

    if (onSkip) {
      banner.title = "Clique ou pressione Espaço para pular";
      banner.addEventListener("click", () => onSkip(), { once: true });
    }

    this._container.appendChild(banner);
    this._bannerAtual = banner;
    return banner;
  }

  public ocultar(): void {
    if (this._bannerAtual) {
      this._bannerAtual.remove();
      this._bannerAtual = null;
    }
    this._container.replaceChildren();
  }
}
