import type { ModoBatalha } from "../../domain/modes/ModoBatalha";
import type { StatusVizinhanca } from "../../domain/modes/ModoMultiplayer";
import type { EventoVizinhanca, LentePercepcao } from "../../domain/types/CombateTypes";
import { assetResolver } from "../AssetResolver";
import { criarBotao, criarEl, rotuloLongoControlador, rotuloPeriodo } from "../components/DomUtils";
import type { VelocidadeAnimacao } from "../vfx/VfxTypes";

export interface AdaptadorVizinhancaHud {
  readonly obterStatus: () => StatusVizinhanca;
  readonly dispararEvento: (evento: EventoVizinhanca) => void;
}

export interface OpcoesHudTopoBatalha {
  readonly onAlternarLente: () => void;
  readonly onAlternarVelocidade: () => void;
  readonly onAlternarMudo: () => void;
  readonly onSair: () => void;
  readonly vizinhanca?: AdaptadorVizinhancaHud;
}

const OPCOES_VIZINHANCA: readonly { readonly id: EventoVizinhanca; readonly rotulo: string }[] = [
  { id: "soltar_cachorro", rotulo: "🐶 Soltar Cachorro (susto na frente)" },
  { id: "jogar_sardinha", rotulo: "🐟 Jogar Sardinha (+10 HP / +1 pt)" },
  { id: "pancada_chuva", rotulo: "🌧️ Pancada de Chuva (lava sangramento)" },
  { id: "virar_horario", rotulo: "🌗 Virar Dia ↔ Noite" },
];

/**
 * Faixa 1 da Arena (`height: 68px` — Módulo `09` · 3.1):
 * - Timeline *Sora no Kiseki* (ativo + 5 próximos via `obterPrevisaoTimeline(6)`);
 * - Rodada / Dia-Noite / Hora da Ração + faixa Hotseat não-bloqueante (`J1–J4`);
 * - Botões Lente (`L`), Velocidade (`V`), Mudo (`M`) e Sair;
 * - Botão/popover opcional `🎉 Vizinhança` injetado via callback (zero checagem de subclasse).
 */
export class HudTopoBatalha {
  private readonly _root: HTMLElement;
  private readonly _timeline: HTMLElement;
  private readonly _rodadaPill: HTMLElement;
  private readonly _periodoPill: HTMLElement;
  private readonly _racaoPill: HTMLElement;
  private readonly _treguaPill: HTMLElement;
  private readonly _hotseatStrip: HTMLElement;
  private readonly _btnLente: HTMLButtonElement;
  private readonly _btnVel: HTMLButtonElement;
  private readonly _btnMudo: HTMLButtonElement;

  private readonly _vizCorner: HTMLElement | null = null;
  private readonly _vizBtn: HTMLButtonElement | null = null;
  private readonly _vizPopover: HTMLElement | null = null;
  private readonly _vizStatusEl: HTMLElement | null = null;
  private readonly _vizAdapter: AdaptadorVizinhancaHud | null;

  constructor(opcoes: OpcoesHudTopoBatalha) {
    this._vizAdapter = opcoes.vizinhanca ?? null;

    this._timeline = criarEl("div", {
      classe: "timeline-strip",
      attrs: { "aria-label": "Linha do tempo dos próximos turnos" },
    });

    this._rodadaPill = criarEl("span", { classe: "badge-pill badge-pill--gold font-mono tabular-nums" });
    this._periodoPill = criarEl("span", { classe: "badge-pill" });
    this._racaoPill = criarEl("span", { classe: "badge-pill hora-racao-badge" });
    this._racaoPill.hidden = true;
    this._treguaPill = criarEl("span", {
      classe: "badge-pill badge-pill--heal",
      texto: "🦴 Trégua",
      titulo: "Chrono poupa seu esquadrão na Rodada 2!",
    });
    this._treguaPill.hidden = true;

    this._hotseatStrip = criarEl("div", { classe: "hotseat-strip" });
    this._hotseatStrip.hidden = true;

    const centro = criarEl("div", {
      classe: "batalha-centro-status",
      filhos: [
        criarEl("div", {
          classe: "batalha-status-pills",
          filhos: [this._rodadaPill, this._periodoPill, this._racaoPill, this._treguaPill],
        }),
        this._hotseatStrip,
      ],
    });

    this._btnLente = criarBotao("✨ Felina", "btn btn-secondary btn-sm", opcoes.onAlternarLente, {
      titulo: "Alternar Lente Felina ↔ Humana (L)",
    });
    this._btnVel = criarBotao("⚡ 1x", "btn btn-secondary btn-sm", opcoes.onAlternarVelocidade, {
      titulo: "Velocidade de animação: 1x → 2x → Instantâneo (V)",
    });
    this._btnMudo = criarBotao("🔊", "btn btn-secondary btn-sm", opcoes.onAlternarMudo, {
      titulo: "Alternar mudo (M)",
      ariaLabel: "Alternar mudo",
    });
    const btnSair = criarBotao("Sair", "btn btn-ghost btn-sm", opcoes.onSair);

    for (const b of [this._btnLente, this._btnVel, this._btnMudo]) {
      b.style.backgroundColor = "rgba(255,255,255,0.09)";
      b.style.color = "var(--surface-hud-text)";
      b.style.borderColor = "rgba(245, 185, 66, 0.5)";
    }

    const controles = criarEl("div", {
      classe: "batalha-topo-controles",
      filhos: [this._btnLente, this._btnVel, this._btnMudo, btnSair],
    });

    this._root = criarEl("header", {
      classe: "batalha-topo",
      filhos: [this._timeline, centro, controles],
    });

    // Canto opcional de Vizinhança Interativa (Modo Festa · ADR-017)
    if (this._vizAdapter) {
      this._vizStatusEl = criarEl("div", {
        attrs: { style: "font-size:0.7rem;color:#cbd5e1;margin-bottom:0.25rem;" },
      });
      this._vizPopover = criarEl("div", {
        classe: "jrpg-panel--hud",
        attrs: {
          style:
            "margin-top:6px;padding:0.55rem;width:240px;display:flex;flex-direction:column;gap:0.35rem;",
        },
        filhos: [
          this._vizStatusEl,
          ...OPCOES_VIZINHANCA.map((ev) =>
            criarBotao(ev.rotulo, "btn btn-secondary btn-sm", () => {
              this._vizAdapter?.dispararEvento(ev.id);
              if (this._vizPopover) this._vizPopover.hidden = true;
            })
          ),
        ],
      });
      this._vizPopover.hidden = true;

      this._vizBtn = criarBotao("🎉 Vizinhança", "btn btn-primary btn-sm", () => {
        if (this._vizPopover) {
          this._vizPopover.hidden = !this._vizPopover.hidden;
        }
      });

      this._vizCorner = criarEl("div", {
        classe: "vizinhanca-corner",
        filhos: [this._vizBtn, this._vizPopover],
      });
    }
  }

  public get elemento(): HTMLElement {
    return this._root;
  }

  public get slotVizinhanca(): HTMLElement | null {
    return this._vizCorner;
  }

  public atualizar(
    batalha: ModoBatalha,
    lente: LentePercepcao,
    velocidade: VelocidadeAnimacao,
    mudo: boolean
  ): void {
    // Timeline (ativo + 5 próximos)
    this._timeline.replaceChildren();
    const fila = batalha.obterPrevisaoTimeline(6);
    fila.forEach((gato, idx) => {
      const lado = batalha.obterLadoDoGato(gato.id);
      const slot = criarEl("div", {
        classe: `timeline-slot${idx === 0 ? " timeline-slot--ativo" : ""}${lado === "B" ? " timeline-slot--inimigo" : ""}`,
        titulo: `${idx === 0 ? "AGORA: " : `#${idx + 1}: `}${gato.nome} (VEL ${gato.velocidade})`,
      });
      const img = document.createElement("img");
      img.src = assetResolver.obterUrlRetratoHeroi(gato.spriteVarianteId);
      img.alt = gato.nome;
      img.className = "pixel-art";
      img.style.width = "100%";
      img.style.height = "100%";
      img.style.objectFit = "contain";
      slot.appendChild(img);
      this._timeline.appendChild(slot);
    });

    this._rodadaPill.textContent = `R${batalha.rodadaAtual}`;
    this._periodoPill.textContent = rotuloPeriodo(batalha.terreno.periodoAtual);
    this._periodoPill.style.backgroundColor = "rgba(255,255,255,0.1)";
    this._periodoPill.style.color = "#f9f3e8";

    if (batalha.nivelHoraDaRacao > 0) {
      this._racaoPill.hidden = false;
      this._racaoPill.textContent = `🍖 +${batalha.nivelHoraDaRacao * 25}%`;
      this._racaoPill.title = `Hora da Ração Nível ${batalha.nivelHoraDaRacao}!`;
    } else {
      this._racaoPill.hidden = true;
    }

    this._treguaPill.hidden = !(batalha.treguaChronoAtiva && batalha.rodadaAtual <= 2);

    // Faixa Hotseat não-bloqueante quando houver 2+ humanos distintos
    const humanos = new Set(
      batalha
        .listarTodosOsGatos()
        .map((g) => batalha.obterControladorDoGato(g.id))
        .filter((c) => c !== "ia")
    );
    const ator = batalha.gatoDaVez;
    if (humanos.size >= 2 && ator && !batalha.encerrada) {
      const ctrl = batalha.obterControladorDoGato(ator.id);
      if (ctrl !== "ia") {
        this._hotseatStrip.hidden = false;
        this._hotseatStrip.setAttribute("data-ctrl", ctrl);
        this._hotseatStrip.textContent = `▶ Vez do ${rotuloLongoControlador(ctrl)} — ${ator.nome}`;
      } else {
        this._hotseatStrip.hidden = true;
      }
    } else {
      this._hotseatStrip.hidden = true;
    }

    this._btnLente.textContent = lente === "felina" ? "✨ Felina" : "🏠 Humana";
    this._btnVel.textContent =
      velocidade === "instantaneo" ? "⏭ Instant." : `⚡ ${velocidade}`;
    this._btnMudo.textContent = mudo ? "🔇" : "🔊";

    // Vizinhança Interativa
    if (this._vizAdapter && this._vizCorner && this._vizBtn && this._vizStatusEl) {
      const st = this._vizAdapter.obterStatus();
      this._vizCorner.hidden = !st.ativa;
      if (st.ativa) {
        this._vizBtn.textContent = `🎉 Vizinhança (${st.eventosUsados}/${st.limiteEventos})`;
        this._vizBtn.classList.toggle("btn-esmaecido", !st.disponivelAgora);
        this._vizStatusEl.textContent = st.disponivelAgora
          ? "Evento liberado! (não repete consecutivo)"
          : st.motivoIndisponivel === "rodada_inicial"
            ? `Libera em ${st.rodadasRestantes} rodada(s) (Rodada 2+)`
            : st.motivoIndisponivel === "cooldown"
              ? `Recarga: aguarde ${st.rodadasRestantes} rodada(s)`
              : st.motivoIndisponivel === "limite_atingido"
                ? "Limite 3/3 atingido nesta partida"
                : "Indisponível agora";
      }
    }
  }

  public destruir(): void {
    this._root.remove();
    this._vizCorner?.remove();
  }
}
