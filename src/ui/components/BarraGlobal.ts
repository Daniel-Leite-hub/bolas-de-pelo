import type { LentePercepcao } from "../../domain/types/CombateTypes";
import type { EstadoAudioSnapshot } from "../audio/AudioTypes";
import { criarBotao, criarEl, type RotaApp } from "./DomUtils";

export interface OpcoesBarraGlobal {
  readonly onNavegar: (rota: RotaApp) => void;
  readonly onAlternarLente: () => void;
  readonly onAlternarMudo: () => void;
  readonly onAlterarVolumeMusica: (vol: number) => void;
  readonly onAlterarVolumeSfx: (vol: number) => void;
}

export interface EstadoBarraGlobal {
  readonly rotaAtual: RotaApp;
  readonly lente: LentePercepcao;
  readonly campanhaAtiva: boolean;
  readonly campanhaPausada: boolean;
  readonly recolhida: boolean;
  readonly audio: EstadoAudioSnapshot;
}

const ITENS_NAV: readonly { readonly rota: RotaApp; readonly rotulo: string; readonly icone: string }[] = [
  { rota: "campanha", rotulo: "Campanha", icone: "🗺️" },
  { rota: "meus-gatos", rotulo: "Meus Gatos", icone: "🐱" },
  { rota: "duelo", rotulo: "Duelo 1v1", icone: "⚔️" },
  { rota: "desafios", rotulo: "Desafios", icone: "🏰" },
  { rota: "minigames", rotulo: "Minigames", icone: "🎮" },
  { rota: "multiplayer", rotulo: "Multiplayer", icone: "👥" },
  { rota: "ranking", rotulo: "Ranking", icone: "🏆" },
];

/**
 * Barra Superior Global Persistente (`height: 56px` desktop — Módulo `13` · 3.1).
 * Exibe logo, 7 rotas principais, badge `Campanha pausada`, toggle de Lente (`L`)
 * e controle de Áudio (`M`) com mini-popover de volume (`Música` / `Efeitos`).
 */
export class BarraGlobal {
  private readonly _opcoes: OpcoesBarraGlobal;
  private readonly _root: HTMLElement;
  private readonly _navEl: HTMLElement;
  private readonly _links: Map<RotaApp, HTMLButtonElement> = new Map();
  private readonly _badgePausa: HTMLElement;
  private readonly _btnLente: HTMLButtonElement;
  private readonly _btnMudo: HTMLButtonElement;
  private readonly _btnCaret: HTMLButtonElement;
  private readonly _popover: HTMLElement;
  private readonly _rangeMusica: HTMLInputElement;
  private readonly _rangeSfx: HTMLInputElement;
  private readonly _lblMusica: HTMLElement;
  private readonly _lblSfx: HTMLElement;
  private readonly _handleOutsideClick: (ev: MouseEvent) => void;

  constructor(opcoes: OpcoesBarraGlobal) {
    this._opcoes = opcoes;

    const btnBrand = criarEl("button", {
      classe: "barra-global__brand",
      attrs: { type: "button", "aria-label": "Ir para a Tela Inicial" },
      filhos: [
        criarEl("span", { texto: "🐾", attrs: { "aria-hidden": "true" } }),
        criarEl("span", { texto: "Bolas de Pelo" }),
      ],
    });
    btnBrand.addEventListener("click", () => this._opcoes.onNavegar("titulo"));

    this._navEl = criarEl("nav", {
      classe: "barra-global__nav",
      attrs: { "aria-label": "Navegação principal" },
    });

    for (const item of ITENS_NAV) {
      const btn = criarEl("button", {
        classe: "barra-global__link",
        attrs: { type: "button", "data-rota": item.rota },
        filhos: [
          criarEl("span", { texto: item.icone, attrs: { "aria-hidden": "true" } }),
          criarEl("span", { texto: item.rotulo }),
        ],
      });
      btn.addEventListener("click", () => this._opcoes.onNavegar(item.rota));
      this._links.set(item.rota, btn);
      this._navEl.appendChild(btn);
    }

    this._badgePausa = criarBotao(
      "● Campanha pausada",
      "badge-pill badge-pill--pausa",
      () => this._opcoes.onNavegar("campanha"),
      { titulo: "Clique para retomar sua Campanha do ponto exato em que parou" }
    );
    this._badgePausa.hidden = true;

    this._btnLente = criarBotao(
      "✨ Felina",
      "btn btn-secondary btn-sm",
      () => this._opcoes.onAlternarLente(),
      { titulo: "Alternar Lente Felina ↔ Humana (atalho: L)" }
    );
    this._btnLente.style.backgroundColor = "rgba(255,255,255,0.09)";
    this._btnLente.style.color = "var(--surface-hud-text)";
    this._btnLente.style.borderColor = "rgba(245, 185, 66, 0.55)";

    this._btnMudo = criarEl("button", {
      classe: "audio-control__btn",
      texto: "🔊 Som",
      attrs: { type: "button", title: "Alternar mudo (atalho: M)", "aria-label": "Alternar mudo" },
    });
    this._btnMudo.addEventListener("click", () => this._opcoes.onAlternarMudo());

    this._btnCaret = criarEl("button", {
      classe: "audio-control__caret",
      texto: "▾",
      attrs: {
        type: "button",
        title: "Ajustar volumes de Música e Efeitos",
        "aria-label": "Abrir controles de volume",
        "aria-expanded": "false",
      },
    });
    this._btnCaret.addEventListener("click", (ev) => {
      ev.stopPropagation();
      this.alternarPopover();
    });

    this._lblMusica = criarEl("span", { classe: "tabular-nums", texto: "65%" });
    this._rangeMusica = criarEl("input", {
      attrs: {
        type: "range",
        min: "0",
        max: "100",
        step: "1",
        value: "65",
        "aria-label": "Volume da Música",
      },
    });
    this._rangeMusica.addEventListener("input", () => {
      const v = Number(this._rangeMusica.value) / 100;
      this._lblMusica.textContent = `${Math.round(v * 100)}%`;
      this._opcoes.onAlterarVolumeMusica(v);
    });

    this._lblSfx = criarEl("span", { classe: "tabular-nums", texto: "85%" });
    this._rangeSfx = criarEl("input", {
      attrs: {
        type: "range",
        min: "0",
        max: "100",
        step: "1",
        value: "85",
        "aria-label": "Volume dos Efeitos Sonoros",
      },
    });
    this._rangeSfx.addEventListener("input", () => {
      const v = Number(this._rangeSfx.value) / 100;
      this._lblSfx.textContent = `${Math.round(v * 100)}%`;
      this._opcoes.onAlterarVolumeSfx(v);
    });

    this._popover = criarEl("div", {
      classe: "audio-popover",
      attrs: { role: "dialog", "aria-label": "Volumes de áudio" },
      filhos: [
        criarEl("div", {
          classe: "audio-popover__row",
          filhos: [
            criarEl("div", {
              classe: "audio-popover__label",
              filhos: [criarEl("span", { texto: "🎵 Música" }), this._lblMusica],
            }),
            this._rangeMusica,
          ],
        }),
        criarEl("div", {
          classe: "audio-popover__row",
          filhos: [
            criarEl("div", {
              classe: "audio-popover__label",
              filhos: [criarEl("span", { texto: "⚡ Efeitos" }), this._lblSfx],
            }),
            this._rangeSfx,
          ],
        }),
        criarEl("div", {
          texto: "Atalhos: M (mudo) · L (lente)",
          attrs: { style: "font-size:0.7rem;color:var(--surface-hud-muted);" },
        }),
      ],
    });
    this._popover.hidden = true;

    const audioWrap = criarEl("div", {
      classe: "audio-control",
      filhos: [this._btnMudo, this._btnCaret, this._popover],
    });

    const actions = criarEl("div", {
      classe: "barra-global__actions",
      filhos: [this._badgePausa, this._btnLente, audioWrap],
    });

    this._root = criarEl("header", {
      classe: "barra-global",
      filhos: [btnBrand, this._navEl, actions],
    });

    this._handleOutsideClick = (ev: MouseEvent) => {
      if (!this._popover.hidden && !audioWrap.contains(ev.target as Node)) {
        this.fecharPopover();
      }
    };
    document.addEventListener("click", this._handleOutsideClick);
  }

  public get elemento(): HTMLElement {
    return this._root;
  }

  public get popoverAberto(): boolean {
    return !this._popover.hidden;
  }

  public alternarPopover(): void {
    const abrir = this._popover.hidden;
    this._popover.hidden = !abrir;
    this._btnCaret.setAttribute("aria-expanded", String(abrir));
  }

  public fecharPopover(): void {
    this._popover.hidden = true;
    this._btnCaret.setAttribute("aria-expanded", "false");
  }

  public atualizar(estado: EstadoBarraGlobal): void {
    this._root.classList.toggle("barra-global--recolhida", estado.recolhida);
    this._navEl.hidden = estado.recolhida;

    for (const [rota, btn] of this._links.entries()) {
      const ativo = rota === estado.rotaAtual;
      btn.classList.toggle("ativo", ativo);
      btn.setAttribute("aria-current", ativo ? "page" : "false");
    }

    this._badgePausa.hidden = !(estado.campanhaAtiva && estado.campanhaPausada);

    this._btnLente.textContent = estado.lente === "felina" ? "✨ Lente Felina" : "🏠 Lente Humana";
    this._btnLente.setAttribute("aria-pressed", String(estado.lente === "humana"));

    this._btnMudo.textContent = estado.audio.mudo ? "🔇 Mudo" : "🔊 Som";
    this._btnMudo.setAttribute("aria-pressed", String(estado.audio.mudo));

    const pctMus = Math.round(estado.audio.volumeMusica * 100);
    const pctSfx = Math.round(estado.audio.volumeSfx * 100);
    this._rangeMusica.value = String(pctMus);
    this._lblMusica.textContent = `${pctMus}%`;
    this._rangeSfx.value = String(pctSfx);
    this._lblSfx.textContent = `${pctSfx}%`;
  }

  public definirVisivel(visivel: boolean): void {
    this._root.hidden = !visivel;
    if (!visivel) {
      this.fecharPopover();
    }
  }

  public destruir(): void {
    document.removeEventListener("click", this._handleOutsideClick);
    this._root.remove();
  }
}
