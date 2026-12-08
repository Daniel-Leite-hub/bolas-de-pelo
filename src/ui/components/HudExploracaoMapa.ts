import type { ModoCampanhaCidade } from "../../domain/modes/ModoCampanhaCidade";
import { PlantaBairro } from "../../domain/map/PlantaBairro";
import type { CodigoTerreno } from "../../domain/territories/TerrenoCidade";
import type { LentePercepcao } from "../../domain/types/CombateTypes";
import { assetResolver } from "../AssetResolver";
import { criarBotao, criarEl } from "./DomUtils";
import type { AbaFormacaoArtefatos } from "./ModalFormacaoArtefatos";

export interface OpcoesHudExploracaoMapa {
  readonly onAbrirMapaExpandido: () => void;
  readonly onAbrirTavernaRapida: () => void;
  readonly onAbrirFormacao: (aba?: AbaFormacaoArtefatos) => void;
  readonly onInteragirProximo: () => void;
}

/**
 * HUD compacto de exploração do Mapa-Múndi (`exploracao_bairro` — Módulos `08` & `13`):
 * - Banner não-bloqueante de entrada de setor (~2s);
 * - Canto inferior esquerdo: strip do quarteto (4 retratos + HP), `bonusPreLutaAtivo`,
 *   contador `Causos X/5` e dica do próximo objetivo;
 * - Canto superior direito: minimapa clicável (`Tab`) com pin do líder.
 */
export class HudExploracaoMapa {
  private readonly _bannerSetor: HTMLElement;
  private readonly _bannerTitulo: HTMLElement;
  private readonly _bannerSub: HTMLElement;
  private readonly _rodape: HTMLElement;
  private readonly _quartetoEl: HTMLElement;
  private readonly _badgesEl: HTMLElement;
  private readonly _objetivoEl: HTMLElement;
  private readonly _promptInteracao: HTMLButtonElement;
  private readonly _minimapBtn: HTMLButtonElement;
  private readonly _minimapCanvas: HTMLCanvasElement;
  private readonly _minimapCtx: CanvasRenderingContext2D | null;
  private readonly _minimapImg: HTMLImageElement;

  private readonly _onAbrirFormacao: (aba?: AbaFormacaoArtefatos) => void;

  private _ultimoSetor: CodigoTerreno | null = null;
  private _timerBanner: ReturnType<typeof setTimeout> | null = null;

  constructor(opcoes: OpcoesHudExploracaoMapa) {
    this._onAbrirFormacao = opcoes.onAbrirFormacao;
    this._bannerTitulo = criarEl("div", {
      classe: "font-display",
      attrs: { style: "font-size:0.9rem;color:var(--gold-jrpg-dark-bg);" },
    });
    this._bannerSub = criarEl("div", {
      attrs: { style: "font-size:0.75rem;color:var(--surface-hud-muted);" },
    });
    this._bannerSetor = criarEl("div", {
      classe: "jrpg-panel--hud mapa-hud-setor",
      attrs: { role: "status", "aria-live": "polite" },
      filhos: [this._bannerTitulo, this._bannerSub],
    });

    this._quartetoEl = criarEl("div", {
      classe: "jrpg-panel--hud mapa-hud-quarteto mapa-hud-quarteto--interativo",
      titulo: "Clique para ajustar a Formação 2×2 e equipar Artefatos (atalho: F)",
      attrs: { role: "button", tabindex: "0", "aria-label": "Abrir Formação e Artefatos" },
    });
    this._quartetoEl.addEventListener("click", () => this._onAbrirFormacao("formacao"));
    this._quartetoEl.addEventListener("keydown", (ev) => {
      if (ev.key === "Enter" || ev.key === " ") {
        ev.preventDefault();
        this._onAbrirFormacao("formacao");
      }
    });

    this._badgesEl = criarEl("div", {
      attrs: { style: "display:flex;flex-wrap:wrap;gap:0.35rem;align-items:center;" },
    });

    this._objetivoEl = criarEl("div", {
      classe: "jrpg-panel--hud",
      attrs: { style: "padding:0.35rem 0.6rem;font-size:0.76rem;line-height:1.35;" },
    });

    this._promptInteracao = criarBotao(
      "💬 Interagir (E / Enter)",
      "btn btn-primary btn-sm",
      () => opcoes.onInteragirProximo()
    );
    this._promptInteracao.hidden = true;
    this._promptInteracao.style.position = "absolute";
    this._promptInteracao.style.right = "14px";
    this._promptInteracao.style.bottom = "14px";
    this._promptInteracao.style.zIndex = "var(--z-arena-hud)";

    const btnMapa = criarBotao("🗺️ Mapa (Tab)", "btn btn-secondary btn-sm", () =>
      opcoes.onAbrirMapaExpandido()
    );
    const btnEquipe = criarBotao(
      "🛡️ Equipe (F)",
      "btn btn-secondary btn-sm",
      () => opcoes.onAbrirFormacao("formacao"),
      { titulo: "Configurar Formação 2×2, Líder e Artefatos (atalho: F)" }
    );
    const btnTaverna = criarBotao(
      "🥛 Taverna",
      "btn btn-secondary btn-sm",
      () => opcoes.onAbrirTavernaRapida(),
      { titulo: "Abrir a Taverna da Dona Mimi (R2) para trocar gatos" }
    );
    btnMapa.style.fontSize = "0.74rem";
    btnEquipe.style.fontSize = "0.74rem";
    btnTaverna.style.fontSize = "0.74rem";

    this._rodape = criarEl("div", {
      classe: "mapa-hud-rodape",
      filhos: [
        this._badgesEl,
        this._quartetoEl,
        this._objetivoEl,
        criarEl("div", {
          attrs: { style: "display:flex;gap:0.35rem;flex-wrap:wrap;" },
          filhos: [btnMapa, btnEquipe, btnTaverna],
        }),
      ],
    });

    this._minimapCanvas = document.createElement("canvas");
    this._minimapCanvas.width = 210;
    this._minimapCanvas.height = 118;
    this._minimapCanvas.style.width = "100%";
    this._minimapCanvas.style.height = "100%";
    this._minimapCanvas.style.display = "block";
    this._minimapCtx = this._minimapCanvas.getContext("2d");

    this._minimapImg = new Image();
    this._minimapImg.src = assetResolver.obterUrlCenario("mapa-bairro-topdown");

    this._minimapBtn = criarEl("button", {
      classe: "mapa-minimap-btn",
      attrs: {
        type: "button",
        title: "Abrir Mapa Expandido e Viagem Rápida (Tab)",
        "aria-label": "Abrir Mapa Expandido e Viagem Rápida",
      },
      filhos: [
        this._minimapCanvas,
        criarEl("span", {
          texto: "TAB · Mapa",
          attrs: {
            style:
              "position:absolute;bottom:3px;right:5px;font-size:0.62rem;font-weight:800;padding:1px 4px;border-radius:3px;background:rgba(16,12,24,0.85);color:#fde68a;",
          },
        }),
      ],
    });
    this._minimapBtn.addEventListener("click", () => opcoes.onAbrirMapaExpandido());
  }

  public montar(container: HTMLElement): void {
    container.appendChild(this._bannerSetor);
    container.appendChild(this._minimapBtn);
    container.appendChild(this._rodape);
    container.appendChild(this._promptInteracao);
  }

  public mostrarBannerSetor(setor: CodigoTerreno, lente: LentePercepcao, forcar: boolean = false): void {
    if (!forcar && this._ultimoSetor === setor) {
      return;
    }
    this._ultimoSetor = setor;
    const planta = new PlantaBairro();
    const meta = planta.obterSetor(setor);
    this._bannerTitulo.textContent = lente === "felina" ? meta.nomeFelino : meta.nomeHumano;
    this._bannerSub.textContent = lente === "felina" ? meta.nomeHumano : meta.nomeFelino;
    this._bannerSetor.classList.add("visivel");

    if (this._timerBanner !== null) {
      clearTimeout(this._timerBanner);
    }
    this._timerBanner = setTimeout(() => {
      this._bannerSetor.classList.remove("visivel");
    }, 2200);
  }

  public atualizar(campanha: ModoCampanhaCidade, lente: LentePercepcao): void {
    const progresso = campanha.obterProgressoMapa();
    const snap = campanha.exploracao.obterSnapshot(progresso, lente);

    // Quarteto
    this._quartetoEl.replaceChildren();
    for (const gato of campanha.esquadraoJogador.membros) {
      const pct = Math.max(0, Math.min(100, Math.round((gato.vida / gato.vidaMaxima) * 100)));
      const img = document.createElement("img");
      img.src = assetResolver.obterUrlRetratoHeroi(gato.spriteVarianteId);
      img.alt = gato.nome;
      img.className = "pixel-art";
      img.style.width = "38px";
      img.style.height = "38px";
      img.style.borderRadius = "4px";
      img.style.border = "1px solid var(--gold-jrpg-dark-bg)";
      img.style.objectFit = "contain";
      img.style.background = "#1c1626";

      const fill = criarEl("div", {
        classe: `micro-hud__hp-fill${pct <= 25 ? " micro-hud__hp-fill--baixo" : pct <= 55 ? " micro-hud__hp-fill--medio" : ""}`,
      });
      fill.style.width = `${pct}%`;

      const iconeLinha = gato.posicao === "infantaria" ? "🛡️" : "🏹";
      this._quartetoEl.appendChild(
        criarEl("div", {
          titulo: `${gato.nome} — ${gato.vida}/${gato.vidaMaxima} HP · ${gato.posicao === "infantaria" ? "Infantaria" : "Retaguarda"} (${gato.classeNome})`,
          attrs: { style: "width:46px;display:flex;flex-direction:column;align-items:center;gap:2px;" },
          filhos: [
            img,
            criarEl("div", {
              classe: "micro-hud__hp-track",
              attrs: { style: "width:100%;" },
              filhos: [fill],
            }),
            criarEl("span", {
              classe: "font-mono tabular-nums",
              texto: `${iconeLinha}${gato.vida}`,
              attrs: { style: "font-size:0.6rem;color:#f8f3e8;" },
            }),
          ],
        })
      );
    }

    // Badges (Atos, Causos, Bônus Pré-Luta, Relíquias, Trégua Chrono)
    this._badgesEl.replaceChildren();
    const causos = campanha.missoes.contarConcluidas();
    this._badgesEl.appendChild(
      criarEl("span", {
        classe: "badge-pill badge-pill--gold",
        texto: `Ato ${Math.min(campanha.atosConcluidos + 1, 5)}/5`,
      })
    );
    this._badgesEl.appendChild(
      criarEl("span", {
        classe: "badge-pill badge-pill--shield",
        texto: `📜 Causos ${causos}/5`,
      })
    );
    const btnArtefatos = criarBotao(
      `🍖 Artefatos ${campanha.reliquiasEquipadas.length}/${campanha.reliquiasAdquiridas.length}`,
      `badge-pill ${campanha.reliquiasEquipadas.length > 0 ? "badge-pill--debuff" : ""}`,
      () => this._onAbrirFormacao("artefatos"),
      { titulo: "Clique para equipar ou desequipar artefatos do esquadrão" }
    );
    btnArtefatos.style.cursor = "pointer";
    this._badgesEl.appendChild(btnArtefatos);
    if (campanha.missoes.treguaChronoAtiva) {
      this._badgesEl.appendChild(
        criarEl("span", {
          classe: "badge-pill badge-pill--heal",
          texto: "🦴 Trégua de Chrono",
        })
      );
    }
    const bonus = campanha.bonusPreLutaAtivo;
    if (bonus) {
      this._badgesEl.appendChild(
        criarEl("span", {
          classe: "badge-pill badge-pill--fury",
          texto: `⚡ ${bonus.nome}`,
          titulo: lente === "felina" ? bonus.descricaoFelina : bonus.descricaoHumana,
        })
      );
    }

    // Dica de objetivo
    if (campanha.estado === "prologo_varanda") {
      this._objetivoEl.textContent = "👑 Fale com Rei Ronrom I na Varanda (R1).";
    } else if (!campanha.quartetoMontado) {
      this._objetivoEl.textContent =
        "🥛 Vá à Taverna do Leite Morno (Dona Mimi · R2) e complete 4 gatos no grupo!";
    } else if (campanha.estado === "vitoria_campanha") {
      this._objetivoEl.textContent =
        "🎉 Paz restaurada no quarteirão! Explore livremente minigames e causos.";
    } else {
      const prox = campanha.atosConcluidos + 1;
      const dicas: Readonly<Record<number, string>> = {
        1: "⚔️ Próximo: Ato I no Cruzamento do Poste (Bolinha · R5).",
        2: "🌳 Próximo: Ato II na Pracinha / Varal (Capitão Lata-Velha · G3).",
        3: "🌙 Próximo: Ato III no Terreno Baldio (Sombra de Veludo · B1).",
        4: "💧 Próximo: Ato IV no Pequeno Córrego (General Paçoca · C1).",
        5: "👑 Próximo: Ato V no Portão do Quintal (Q4). Dica: fale com Chrono em Q1!",
      };
      this._objetivoEl.textContent = `${dicas[prox] ?? "Explore o bairro!"}  (WASD/Setas ou clique · Shift corre)`;
    }

    // Prompt de interação próxima
    if (snap.interacaoProxima) {
      this._promptInteracao.hidden = false;
      this._promptInteracao.textContent = `💬 [E] ${snap.interacaoProxima.rotuloAtual}`;
    } else {
      this._promptInteracao.hidden = true;
    }

    // Minimapa
    this.desenharMinimapa(campanha);
  }

  private desenharMinimapa(campanha: ModoCampanhaCidade): void {
    const ctx = this._minimapCtx;
    if (!ctx) {
      return;
    }
    const w = this._minimapCanvas.width;
    const h = this._minimapCanvas.height;
    const sx = w / PlantaBairro.LARGURA_MUNDO;
    const sy = h / PlantaBairro.ALTURA_MUNDO;

    ctx.clearRect(0, 0, w, h);
    if (this._minimapImg.complete && this._minimapImg.naturalWidth > 0) {
      ctx.drawImage(this._minimapImg, 0, 0, w, h);
      ctx.fillStyle = "rgba(12, 10, 20, 0.25)";
      ctx.fillRect(0, 0, w, h);
    } else {
      ctx.fillStyle = "#203025";
      ctx.fillRect(0, 0, w, h);
    }

    const progresso = campanha.obterProgressoMapa();
    const proxAto = campanha.atosConcluidos + 1;
    for (const poi of campanha.exploracao.planta.listarPontosAtivos(progresso)) {
      const px = poi.posicao.x * sx;
      const py = poi.posicao.y * sy;
      if (poi.atoNumero === proxAto && campanha.estado !== "vitoria_campanha") {
        ctx.fillStyle = "#e04f5f";
        ctx.beginPath();
        ctx.arc(px, py, 4.5, 0, Math.PI * 2);
        ctx.fill();
      } else if (poi.missaoSecundariaId) {
        const missao = campanha.missoes.obterMissao(poi.missaoSecundariaId);
        if (missao.estado === "disponivel" || missao.estado === "pronta_para_entrega") {
          ctx.fillStyle = "#f5c542";
          ctx.fillRect(px - 2.5, py - 2.5, 5, 5);
        }
      } else if (poi.minigameId) {
        ctx.fillStyle = "#38bdf8";
        ctx.fillRect(px - 2, py - 2, 4, 4);
      }
    }

    // Líder
    const pos = campanha.exploracao.posicaoLider;
    ctx.fillStyle = "#ffffff";
    ctx.strokeStyle = "#f5b942";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(pos.x * sx, pos.y * sy, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  public destruir(): void {
    if (this._timerBanner !== null) {
      clearTimeout(this._timerBanner);
      this._timerBanner = null;
    }
    this._bannerSetor.remove();
    this._minimapBtn.remove();
    this._rodape.remove();
    this._promptInteracao.remove();
  }
}
