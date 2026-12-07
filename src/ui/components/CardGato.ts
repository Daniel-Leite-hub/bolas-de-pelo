import type { Gato } from "../../domain/entities/Gato";
import type { ControladorGato } from "../../domain/types/CombateTypes";
import { assetResolver } from "../AssetResolver";
import { ControladorSpritesheet } from "../vfx/ControladorSpritesheet";
import {
  criarEl,
  criarIconePixel,
  prefersReducedMotion,
  rotuloCurtoControlador,
} from "./DomUtils";

export const TETOS_ATRIBUTOS_CARD = {
  VID: 95,
  FOR: 23,
  DEF: 16,
  VEL: 20,
  FUR: 19,
  INT: 23,
  GAR: 6,
} as const;

export interface OpcoesCardGato {
  readonly variante?: "compacto" | "expandido";
  readonly selecionado?: boolean;
  readonly emUso?: boolean;
  readonly mostrarBarraHp?: boolean;
  readonly controladorPill?: ControladorGato;
  readonly onClicarControlador?: () => void;
  readonly onClick?: () => void;
  readonly acoes?: readonly HTMLElement[];
  readonly animarIdleExpandido?: boolean;
  readonly badgeExtra?: string;
}

export interface ResultadoCardGato {
  readonly elemento: HTMLElement;
  readonly destruir: () => void;
}

function criarBarraAtributo(rotulo: string, valor: number, teto: number, textoValor?: string): HTMLElement {
  const pct = Math.max(4, Math.min(100, Math.round((valor / teto) * 100)));
  const fill = criarEl("div", { classe: "stat-bar-fill" });
  fill.style.width = `${pct}%`;

  return criarEl("div", {
    classe: "stat-bar-row",
    filhos: [
      criarEl("span", { classe: "font-mono", texto: rotulo }),
      criarEl("div", { classe: "stat-bar-track", filhos: [fill] }),
      criarEl("span", {
        classe: "font-mono tabular-nums",
        texto: textoValor ?? String(valor),
        attrs: { style: "text-align:right;font-weight:700;" },
      }),
    ],
  });
}

/**
 * Componente padronizado `CardGato` (variantes `compacto` e `expandido` — Módulo `13` · 3.2).
 * Exibe faixa de cor do Job, retrato `160×160` crisp, prévia `idle` animada opcional no expandido,
 * barras dos 7 atributos normalizadas (`VID 95 · FOR 23 · DEF 16 · VEL 20 · FUR 19 · INT 23 · GAR 6`),
 * peculiaridade racial estilo Sakurai e pips de custo do Especial.
 */
export function criarCardGato(gato: Gato, opcoes: OpcoesCardGato = {}): ResultadoCardGato {
  const variante = opcoes.variante ?? "compacto";
  const expandido = variante === "expandido";
  const classes = [
    "card-gato",
    expandido ? "card-gato--expandido" : "card-gato--compacto",
    opcoes.onClick ? "card-gato--clicavel" : "",
    opcoes.selecionado ? "card-gato--selecionado" : "",
  ]
    .filter(Boolean)
    .join(" ");

  const root = criarEl("article", {
    classe: classes,
    attrs: gato.codigoJob ? { "data-job": gato.codigoJob } : {},
  });

  if (opcoes.onClick) {
    root.tabIndex = 0;
    root.setAttribute("role", "button");
    root.addEventListener("click", (ev) => {
      const target = ev.target as HTMLElement;
      if (target.closest("button, input, select")) {
        return;
      }
      opcoes.onClick?.();
    });
    root.addEventListener("keydown", (ev) => {
      if (ev.key === "Enter" || ev.key === " ") {
        const target = ev.target as HTMLElement;
        if (target !== root) {
          return;
        }
        ev.preventDefault();
        opcoes.onClick?.();
      }
    });
  }

  const retrato = document.createElement("img");
  retrato.src = assetResolver.obterUrlRetratoHeroi(gato.spriteVarianteId);
  retrato.alt = `${gato.nome} — ${gato.raca.nome}`;
  retrato.className = "card-gato__retrato pixel-art";
  retrato.draggable = false;

  const badgesLinha = criarEl("div", {
    attrs: { style: "display:flex;flex-wrap:wrap;gap:0.25rem;margin-top:0.2rem;align-items:center;" },
    filhos: [
      criarEl("span", {
        classe: "badge-pill",
        texto: `#${gato.id}`,
      }),
      criarEl("span", {
        classe: "badge-pill",
        texto: gato.posicao === "infantaria" ? "🛡️ Infantaria" : "🏹 Retaguarda",
      }),
      gato.vitorias > 0
        ? criarEl("span", {
            classe: "badge-pill badge-pill--gold",
            texto: `🏆 ${gato.vitorias}`,
          })
        : null,
      opcoes.emUso
        ? criarEl("span", {
            classe: "badge-pill badge-pill--heal",
            texto: "Em uso",
          })
        : null,
      opcoes.badgeExtra
        ? criarEl("span", {
            classe: "badge-pill badge-pill--shield",
            texto: opcoes.badgeExtra,
          })
        : null,
    ],
  });

  if (opcoes.controladorPill) {
    const pill = criarEl("button", {
      classe: "player-pill",
      texto: rotuloCurtoControlador(opcoes.controladorPill),
      attrs: {
        type: "button",
        "data-ctrl": opcoes.controladorPill,
        title: opcoes.onClicarControlador
          ? "Clique para alternar quem controla este gato"
          : `Controlado por ${rotuloCurtoControlador(opcoes.controladorPill)}`,
      },
    });
    if (opcoes.onClicarControlador) {
      pill.addEventListener("click", (ev) => {
        ev.stopPropagation();
        opcoes.onClicarControlador?.();
      });
    } else {
      pill.disabled = true;
    }
    badgesLinha.appendChild(pill);
  }

  const meta = criarEl("div", {
    classe: "card-gato__meta",
    filhos: [
      criarEl("div", { classe: "card-gato__nome", texto: gato.nome, titulo: gato.nome }),
      criarEl("div", {
        texto: `${gato.raca.nome} · ${gato.classeNome}`,
        attrs: {
          style:
            "font-size:0.76rem;color:var(--text-secondary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;",
        },
        titulo: `${gato.raca.nome} · ${gato.classeNome}`,
      }),
      expandido
        ? criarEl("div", {
            texto: `Gangue: ${gato.apelidoGangue}`,
            attrs: { style: "font-size:0.72rem;color:var(--text-muted);" },
          })
        : null,
      badgesLinha,
    ],
  });

  const header = criarEl("div", {
    classe: "card-gato__header",
    filhos: [retrato, meta],
  });

  let timerIdle: ReturnType<typeof setInterval> | null = null;
  if (expandido && opcoes.animarIdleExpandido !== false) {
    const spritePreview = criarEl("div", {
      classe: "pixel-art",
      attrs: {
        title: "Prévia animada (idle)",
        style:
          "flex-shrink:0;border:1px solid var(--border-subtle);border-radius:4px;background:var(--surface-muted);overflow:hidden;",
      },
    });
    const ctrl = new ControladorSpritesheet(gato.spriteVarianteId, { animacaoInicial: "idle" });
    const escala = ctrl.ehSheetOverride ? 0.375 : 0.6; // ~96px
    ctrl.aplicarEmElementoCss(spritePreview, escala);
    header.appendChild(spritePreview);

    if (!prefersReducedMotion()) {
      timerIdle = setInterval(() => {
        if (!spritePreview.isConnected) {
          if (timerIdle !== null) {
            clearInterval(timerIdle);
            timerIdle = null;
          }
          return;
        }
        ctrl.avancar(167, "1x");
        ctrl.aplicarEmElementoCss(spritePreview, escala);
      }, 167);
    }
  }

  root.appendChild(header);

  if (opcoes.mostrarBarraHp) {
    const pctHp = Math.max(0, Math.min(100, Math.round((gato.vida / gato.vidaMaxima) * 100)));
    const hpFill = criarEl("div", {
      classe: `micro-hud__hp-fill${pctHp <= 25 ? " micro-hud__hp-fill--baixo" : pctHp <= 55 ? " micro-hud__hp-fill--medio" : ""}`,
    });
    hpFill.style.width = `${pctHp}%`;
    root.appendChild(
      criarEl("div", {
        filhos: [
          criarEl("div", {
            classe: "font-mono tabular-nums",
            texto: `HP ${gato.vida}/${gato.vidaMaxima} · 🐾 ${gato.pontosHabilidade}/${gato.pontosHabilidadeMaximos}`,
            attrs: { style: "font-size:0.72rem;color:var(--text-secondary);margin-bottom:2px;" },
          }),
          criarEl("div", { classe: "micro-hud__hp-track", filhos: [hpFill] }),
        ],
      })
    );
  }

  if (!expandido) {
    root.appendChild(
      criarEl("div", {
        classe: "card-gato__stats-mini",
        filhos: [
          criarEl("span", { texto: `VID ${gato.vidaMaxima}` }),
          criarEl("span", { texto: `FOR ${gato.forca}` }),
          criarEl("span", { texto: `VEL ${gato.velocidade}` }),
          criarEl("span", { texto: `INT ${gato.inteligencia}` }),
        ],
      })
    );
  } else {
    root.appendChild(
      criarEl("div", {
        classe: "card-gato__stats-grade",
        filhos: [
          criarBarraAtributo("VID", gato.vidaMaxima, TETOS_ATRIBUTOS_CARD.VID),
          criarBarraAtributo("FOR", gato.forca, TETOS_ATRIBUTOS_CARD.FOR),
          criarBarraAtributo("DEF", gato.defesa, TETOS_ATRIBUTOS_CARD.DEF),
          criarBarraAtributo("VEL", gato.velocidade, TETOS_ATRIBUTOS_CARD.VEL),
          criarBarraAtributo("FUR", gato.furtividade, TETOS_ATRIBUTOS_CARD.FUR),
          criarBarraAtributo("INT", gato.inteligencia, TETOS_ATRIBUTOS_CARD.INT),
          criarBarraAtributo(
            "GAR",
            gato.pontosHabilidadeMaximos,
            TETOS_ATRIBUTOS_CARD.GAR,
            `${gato.raca.pontosIniciais}/${gato.pontosHabilidadeMaximos}`
          ),
        ],
      })
    );

    const pipsWrap = criarEl("span", {
      attrs: { style: "display:inline-flex;align-items:center;gap:2px;vertical-align:middle;" },
    });
    for (let i = 0; i < gato.custoPontosEspecial; i++) {
      pipsWrap.appendChild(criarIconePixel("recursos", "ponto_garra", 14, "Garra"));
    }

    root.appendChild(
      criarEl("div", {
        classe: "card-gato__peculiaridade",
        filhos: [
          criarEl("div", {
            attrs: { style: "display:flex;align-items:center;justify-content:space-between;gap:0.4rem;" },
            filhos: [
              criarEl("strong", { texto: `⭐ ${gato.nomeHabilidadeEspecial}` }),
              criarEl("span", {
                classe: "badge-pill badge-pill--gold",
                filhos: [pipsWrap, `${gato.custoPontosEspecial} pts`],
              }),
            ],
          }),
          criarEl("div", {
            texto: gato.descricaoHabilidadeEspecial,
            attrs: { style: "font-size:0.76rem;color:var(--text-secondary);" },
          }),
        ],
      })
    );

    const pec = gato.raca.peculiaridade;
    root.appendChild(
      criarEl("div", {
        classe: "card-gato__peculiaridade",
        filhos: [
          criarEl("strong", { texto: `🎭 ${pec.titulo}` }),
          criarEl("div", { classe: "card-gato__bonus", texto: `+ ${pec.descricaoBonus}` }),
          criarEl("div", { classe: "card-gato__fraqueza", texto: `− ${pec.descricaoFraqueza}` }),
        ],
      })
    );
  }

  if (opcoes.acoes && opcoes.acoes.length > 0) {
    root.appendChild(
      criarEl("div", {
        attrs: {
          style: "display:flex;flex-wrap:wrap;gap:0.35rem;margin-top:0.2rem;justify-content:flex-end;",
        },
        filhos: opcoes.acoes,
      })
    );
  }

  return {
    elemento: root,
    destruir: () => {
      if (timerIdle !== null) {
        clearInterval(timerIdle);
        timerIdle = null;
      }
    },
  };
}
