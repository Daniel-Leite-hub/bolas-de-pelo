import { CatalogoCombos } from "../../domain/battle/CatalogoCombos";
import { Esquadrao } from "../../domain/battle/Esquadrao";
import type { Gato } from "../../domain/entities/Gato";
import {
  LISTA_PETISCOS_RELIQUIA,
  obterPetiscoReliquiaPorCodigo,
  type CodigoPetiscoReliquia,
  type PetiscoReliquia,
} from "../../domain/items/PetiscoReliquia";
import type { BonusPreLuta } from "../../domain/minigames/MinigameTypes";
import type { ModoCampanhaCidade } from "../../domain/modes/ModoCampanhaCidade";
import type { LentePercepcao, PosicaoFormacao } from "../../domain/types/CombateTypes";
import { assetResolver } from "../AssetResolver";
import type { IControladorAudio } from "../audio/AudioTypes";
import { criarBotao, criarEl, criarIconePixel } from "./DomUtils";
import { abrirModalBase } from "./ModalBase";
import type { ToastService } from "./ToastService";

export type AbaFormacaoArtefatos = "formacao" | "artefatos";

export interface ResultadoFormacaoLivre {
  readonly confirmado: boolean;
  readonly ordemIds: readonly number[];
  readonly posicoes: ReadonlyMap<number, PosicaoFormacao>;
  readonly reliquiasCodigos: readonly CodigoPetiscoReliquia[];
}

interface AdaptadorFormacaoArtefatos {
  readonly titulo: string;
  readonly subtitulo: string;
  readonly modoLivre: boolean;
  readonly permitirTrocarLider: boolean;
  readonly permitirEditarFormacao: boolean;
  readonly textoConfirmar: string;
  readonly textoCancelar?: string;
  readonly mostrarBotaoFechar: boolean;
  readonly abaInicial: AbaFormacaoArtefatos;
  readonly lente: LentePercepcao;
  readonly audio: IControladorAudio;
  readonly toast: ToastService;
  readonly bonusPreLuta?: BonusPreLuta | null;
  readonly treguaChronoAtiva?: boolean;
  readonly textoAcaoExtra?: string;
  readonly onAcaoExtra?: () => void;
  readonly obterMembros: () => readonly Gato[];
  readonly obterCodigosDesbloqueados: () => ReadonlySet<CodigoPetiscoReliquia>;
  readonly obterCodigosEquipados: () => ReadonlySet<CodigoPetiscoReliquia>;
  readonly moverParaLinha: (gatoId: number, destino: PosicaoFormacao) => void;
  readonly trocarSlots: (idA: number, idB: number) => void;
  readonly promoverLider: (gatoId: number) => void;
  readonly inverterLinhas: () => void;
  readonly aplicarAutoIdeal: () => void;
  readonly alternarReliquia: (codigo: CodigoPetiscoReliquia) => boolean;
  readonly equiparTodasDisponiveis: () => void;
  readonly desequiparTodas: () => void;
}

function listarPillsBonusReliquia(rel: PetiscoReliquia): readonly { readonly texto: string; readonly negativo?: boolean }[] {
  const b = rel.bonusAtributos;
  const pills: { readonly texto: string; readonly negativo?: boolean }[] = [];
  if (b.vidaMaxima) pills.push({ texto: `${b.vidaMaxima > 0 ? "+" : ""}${b.vidaMaxima} VID`, negativo: b.vidaMaxima < 0 });
  if (b.forca) pills.push({ texto: `${b.forca > 0 ? "+" : ""}${b.forca} FOR`, negativo: b.forca < 0 });
  if (b.defesa) pills.push({ texto: `${b.defesa > 0 ? "+" : ""}${b.defesa} DEF`, negativo: b.defesa < 0 });
  if (b.velocidade) pills.push({ texto: `${b.velocidade > 0 ? "+" : ""}${b.velocidade} VEL`, negativo: b.velocidade < 0 });
  if (b.furtividade) pills.push({ texto: `${b.furtividade > 0 ? "+" : ""}${b.furtividade} FUR`, negativo: b.furtividade < 0 });
  if (b.inteligencia) pills.push({ texto: `${b.inteligencia > 0 ? "+" : ""}${b.inteligencia} INT`, negativo: b.inteligencia < 0 });
  if (b.pontosHabilidadeIniciais || b.pontosHabilidadeMaximos) {
    const ini = b.pontosHabilidadeIniciais ?? 0;
    const max = b.pontosHabilidadeMaximos ?? 0;
    if (ini === max && ini !== 0) {
      pills.push({ texto: `${ini > 0 ? "+" : ""}${ini} 🐾 ini/máx`, negativo: ini < 0 });
    } else {
      if (ini) pills.push({ texto: `${ini > 0 ? "+" : ""}${ini} 🐾 ini`, negativo: ini < 0 });
      if (max) pills.push({ texto: `${max > 0 ? "+" : ""}${max} 🐾 máx`, negativo: max < 0 });
    }
  }
  if (rel.escudoInicialTurnos > 0) {
    pills.push({ texto: "🛡️ Pelo Blindado T1" });
  }
  if (rel.curaExtraCochilo > 0) {
    pills.push({ texto: `💤 Cochilo +${rel.curaExtraCochilo} HP` });
  }
  if (rel.primeiroReposicionarGratis) {
    pills.push({ texto: "⇄ 1º Mover 0 🐾" });
  }
  if (rel.bonusFatorApoioEmBando > 0) {
    pills.push({ texto: `🐾 Bando +${Math.round(rel.bonusFatorApoioEmBando * 100)}%` });
  }
  return pills;
}

function resumirTotaisEquipados(codigos: ReadonlySet<CodigoPetiscoReliquia>): readonly {
  readonly texto: string;
  readonly negativo?: boolean;
}[] {
  if (codigos.size === 0) {
    return [];
  }
  let vida = 0;
  let forca = 0;
  let defesa = 0;
  let vel = 0;
  let fur = 0;
  let int = 0;
  let ptsMax = 0;
  let escudo = false;
  let cochilo = 0;
  let repoGratis = false;
  let bandoPct = 0;

  for (const cod of codigos) {
    const rel = obterPetiscoReliquiaPorCodigo(cod);
    const b = rel.bonusAtributos;
    vida += b.vidaMaxima ?? 0;
    forca += b.forca ?? 0;
    defesa += b.defesa ?? 0;
    vel += b.velocidade ?? 0;
    fur += b.furtividade ?? 0;
    int += b.inteligencia ?? 0;
    ptsMax += b.pontosHabilidadeMaximos ?? 0;
    if (rel.escudoInicialTurnos > 0) escudo = true;
    cochilo += rel.curaExtraCochilo;
    if (rel.primeiroReposicionarGratis) repoGratis = true;
    bandoPct += Math.round(rel.bonusFatorApoioEmBando * 100);
  }

  const out: { readonly texto: string; readonly negativo?: boolean }[] = [];
  if (vida !== 0) out.push({ texto: `${vida > 0 ? "+" : ""}${vida} VID`, negativo: vida < 0 });
  if (forca !== 0) out.push({ texto: `${forca > 0 ? "+" : ""}${forca} FOR`, negativo: forca < 0 });
  if (defesa !== 0) out.push({ texto: `${defesa > 0 ? "+" : ""}${defesa} DEF`, negativo: defesa < 0 });
  if (vel !== 0) out.push({ texto: `${vel > 0 ? "+" : ""}${vel} VEL`, negativo: vel < 0 });
  if (fur !== 0) out.push({ texto: `${fur > 0 ? "+" : ""}${fur} FUR`, negativo: fur < 0 });
  if (int !== 0) out.push({ texto: `${int > 0 ? "+" : ""}${int} INT`, negativo: int < 0 });
  if (ptsMax !== 0) out.push({ texto: `${ptsMax > 0 ? "+" : ""}${ptsMax} 🐾`, negativo: ptsMax < 0 });
  if (escudo) out.push({ texto: "🛡️ Escudo T1" });
  if (cochilo > 0) out.push({ texto: `💤 Cochilo +${cochilo}` });
  if (repoGratis) out.push({ texto: "⇄ 1º Mover grátis" });
  if (bandoPct > 0) out.push({ texto: `🐾 Bando ${35 + bandoPct}%` });
  return out;
}

function criarChipAtributo(rotulo: string, atual: number, base: number): HTMLElement {
  const delta = atual - base;
  const deltaEl =
    delta !== 0
      ? criarEl("span", {
          classe: delta > 0 ? "stat-delta stat-delta--pos" : "stat-delta stat-delta--neg",
          texto: `(${delta > 0 ? "+" : ""}${delta})`,
        })
      : null;

  return criarEl("span", {
    classe: "formacao-stat-chip font-mono tabular-nums",
    filhos: [`${rotulo} ${atual}`, deltaEl ? " " : null, deltaEl],
  });
}

function abrirModalInterno(cfg: AdaptadorFormacaoArtefatos): Promise<boolean> {
  return new Promise((resolve) => {
    let aba: AbaFormacaoArtefatos = cfg.permitirEditarFormacao ? cfg.abaInicial : "artefatos";
    let idSelecionado: number | null = null;
    let resolvido = false;

    const wrap = criarEl("div", {
      attrs: { style: "display:flex;flex-direction:column;gap:0.8rem;" },
    });

    const finalizar = (confirmado: boolean): void => {
      if (resolvido) return;
      resolvido = true;
      modal.fechar();
      resolve(confirmado);
    };

    const renderAbaFormacao = (
      membros: readonly Gato[],
      equipados: ReadonlySet<CodigoPetiscoReliquia>
    ): HTMLElement => {
      const container = criarEl("div", {
        attrs: { style: "display:flex;flex-direction:column;gap:0.75rem;" },
      });

      const pctBando =
        35 +
        Array.from(equipados).reduce(
          (acc, cod) => acc + Math.round(obterPetiscoReliquiaPorCodigo(cod).bonusFatorApoioEmBando * 100),
          0
        );

      const instrucao =
        idSelecionado !== null
          ? `⇄ ${membros.find((m) => m.id === idSelecionado)?.nome ?? "Gato"} selecionado — clique em outro gato ou em um slot vazio para trocar!`
          : "Clique em dois gatos para trocar de lugar, use os botões de fileira ou defina quem lidera a filinha.";

      const toolbar = criarEl("div", {
        classe: "formacao-toolbar",
        filhos: [
          criarEl("p", {
            texto: instrucao,
            attrs: {
              style: `font-size:0.79rem;margin:0;color:${idSelecionado !== null ? "var(--gold-jrpg)" : "var(--text-secondary)"};font-weight:${idSelecionado !== null ? "700" : "500"};`,
            },
          }),
          criarEl("div", {
            attrs: { style: "display:flex;gap:0.35rem;flex-wrap:wrap;" },
            filhos: [
              idSelecionado !== null
                ? criarBotao("Cancelar seleção", "btn btn-ghost btn-sm", () => {
                    idSelecionado = null;
                    render();
                  })
                : null,
              criarBotao("⇅ Inverter Linhas", "btn btn-secondary btn-sm", () => {
                try {
                  cfg.inverterLinhas();
                  idSelecionado = null;
                  cfg.audio.tocarSfx("sfx_ui_clique");
                  render();
                } catch (err) {
                  cfg.toast.exibirErro(err);
                }
              }),
              criarBotao("✨ Auto-Ideal", "btn btn-secondary btn-sm", () => {
                try {
                  cfg.aplicarAutoIdeal();
                  idSelecionado = null;
                  cfg.audio.tocarSfx("sfx_ui_confirmar");
                  render();
                } catch (err) {
                  cfg.toast.exibirErro(err);
                }
              }),
            ],
          }),
        ],
      });

      const construirColuna = (
        linha: PosicaoFormacao,
        tituloCol: string,
        subCol: string
      ): HTMLElement => {
        const naLinha = membros.filter((m) => m.posicao === linha);
        const outraLinha: PosicaoFormacao = linha === "infantaria" ? "retaguarda" : "infantaria";
        const rotuloMover = linha === "infantaria" ? "← Fundo" : "Frente →";

        const slotsEl: HTMLElement[] = [];
        for (let s = 0; s < Esquadrao.LIMITE_POR_LINHA; s++) {
          const gato = naLinha[s];
          if (!gato) {
            const slotVazio = criarEl("button", {
              classe: `formacao-slot formacao-slot--vazio${idSelecionado !== null ? " formacao-slot--destino" : ""}`,
              attrs: { type: "button" },
              filhos: [
                criarEl("span", {
                  texto:
                    idSelecionado !== null
                      ? `↳ Mover para ${linha === "infantaria" ? "Infantaria" : "Retaguarda"}`
                      : "Slot livre (máx. 2 por linha)",
                  attrs: { style: "font-size:0.78rem;font-weight:700;" },
                }),
              ],
            });
            slotVazio.addEventListener("click", () => {
              if (idSelecionado === null) return;
              try {
                cfg.moverParaLinha(idSelecionado, linha);
                idSelecionado = null;
                cfg.audio.tocarSfx("sfx_ui_confirmar");
                render();
              } catch (err) {
                cfg.toast.exibirErro(err);
              }
            });
            slotsEl.push(slotVazio);
            continue;
          }

          const ehLider = membros[0]?.id === gato.id;
          const selecionado = idSelecionado === gato.id;
          const ideal = gato.posicao === gato.posicaoPreferida;
          const base = gato.atributosBase;
          const hpPct = Math.max(0, Math.min(100, Math.round((gato.vida / gato.vidaMaxima) * 100)));

          const retrato = document.createElement("img");
          retrato.src = assetResolver.obterUrlRetratoHeroi(gato.spriteVarianteId);
          retrato.alt = gato.nome;
          retrato.className = "pixel-art formacao-slot__retrato";

          const fill = criarEl("div", {
            classe: `micro-hud__hp-fill${hpPct <= 25 ? " micro-hud__hp-fill--baixo" : hpPct <= 55 ? " micro-hud__hp-fill--medio" : ""}`,
          });
          fill.style.width = `${hpPct}%`;

          const btnMover = criarBotao(rotuloMover, "btn btn-secondary btn-sm", (ev) => {
            ev.stopPropagation();
            try {
              cfg.moverParaLinha(gato.id, outraLinha);
              idSelecionado = null;
              cfg.audio.tocarSfx("sfx_ui_clique");
              render();
            } catch (err) {
              cfg.toast.exibirErro(err);
            }
          });
          btnMover.style.fontSize = "0.7rem";
          btnMover.style.padding = "0.2rem 0.45rem";

          const btnLider =
            cfg.permitirTrocarLider && !ehLider
              ? criarBotao("👑 Líder", "btn btn-ghost btn-sm", (ev) => {
                  ev.stopPropagation();
                  try {
                    cfg.promoverLider(gato.id);
                    idSelecionado = null;
                    cfg.audio.tocarSfx("sfx_ui_confirmar");
                    render();
                  } catch (err) {
                    cfg.toast.exibirErro(err);
                  }
                })
              : null;
          if (btnLider) {
            btnLider.style.fontSize = "0.7rem";
            btnLider.style.padding = "0.2rem 0.45rem";
          }

          const card = criarEl("div", {
            classe: `jrpg-panel formacao-slot${selecionado ? " formacao-slot--selecionado" : ""}${idSelecionado !== null && !selecionado ? " formacao-slot--destino" : ""}`,
            attrs: {
              role: "button",
              tabindex: "0",
              "aria-pressed": String(selecionado),
            },
            filhos: [
              criarEl("div", {
                attrs: { style: "display:flex;align-items:center;gap:0.6rem;" },
                filhos: [
                  retrato,
                  criarEl("div", {
                    attrs: { style: "flex:1;min-width:0;display:flex;flex-direction:column;gap:0.15rem;" },
                    filhos: [
                      criarEl("div", {
                        attrs: { style: "display:flex;align-items:center;gap:0.35rem;flex-wrap:wrap;" },
                        filhos: [
                          ehLider && cfg.permitirTrocarLider
                            ? criarEl("span", {
                                classe: "badge-pill badge-pill--gold",
                                texto: "👑 LÍDER",
                                attrs: { style: "font-size:0.62rem;padding:0.08rem 0.35rem;" },
                              })
                            : null,
                          criarEl("strong", {
                            texto: gato.nome,
                            attrs: {
                              style:
                                "font-size:0.86rem;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;",
                            },
                          }),
                        ],
                      }),
                      criarEl("div", {
                        texto: `${gato.raca.nome} · ${gato.classeNome}`,
                        attrs: { style: "font-size:0.7rem;color:var(--text-secondary);" },
                      }),
                      criarEl("div", {
                        attrs: { style: "display:flex;align-items:center;gap:0.4rem;margin-top:2px;" },
                        filhos: [
                          criarEl("div", {
                            classe: "micro-hud__hp-track",
                            attrs: { style: "flex:1;height:6px;" },
                            filhos: [fill],
                          }),
                          criarEl("span", {
                            classe: "font-mono tabular-nums",
                            texto: `${gato.vida}/${gato.vidaMaxima}`,
                            attrs: { style: "font-size:0.66rem;font-weight:700;" },
                          }),
                        ],
                      }),
                    ],
                  }),
                ],
              }),
              criarEl("div", {
                classe: "formacao-stats-row",
                filhos: [
                  criarChipAtributo("FOR", gato.forca, base.forca),
                  criarChipAtributo("DEF", gato.defesa, base.defesa),
                  criarChipAtributo("VEL", gato.velocidade, base.velocidade),
                  criarChipAtributo("FUR", gato.furtividade, base.furtividade),
                  criarChipAtributo("INT", gato.inteligencia, base.inteligencia),
                  criarChipAtributo("🐾", gato.pontosHabilidadeMaximos, base.pontosHabilidadeMaximos),
                ],
              }),
              criarEl("div", {
                attrs: {
                  style:
                    "display:flex;align-items:center;justify-content:space-between;gap:0.35rem;flex-wrap:wrap;margin-top:0.15rem;",
                },
                filhos: [
                  criarEl("span", {
                    texto: ideal
                      ? "✓ Linha ideal"
                      : gato.alcance === "distancia"
                        ? "💡 Prefere Retaguarda"
                        : "💡 Prefere Infantaria",
                    attrs: {
                      style: `font-size:0.68rem;font-weight:700;color:${ideal ? "var(--heal)" : "var(--fury)"};`,
                    },
                  }),
                  criarEl("div", {
                    attrs: { style: "display:flex;gap:0.25rem;" },
                    filhos: [btnLider, btnMover],
                  }),
                ],
              }),
            ],
          });

          const aoAtivar = (): void => {
            if (idSelecionado === null) {
              idSelecionado = gato.id;
              cfg.audio.tocarSfx("sfx_ui_clique");
              render();
              return;
            }
            if (idSelecionado === gato.id) {
              idSelecionado = null;
              render();
              return;
            }
            try {
              cfg.trocarSlots(idSelecionado, gato.id);
              idSelecionado = null;
              cfg.audio.tocarSfx("sfx_ui_confirmar");
              render();
            } catch (err) {
              cfg.toast.exibirErro(err);
            }
          };

          card.addEventListener("click", aoAtivar);
          card.addEventListener("keydown", (ev) => {
            if (ev.key === "Enter" || ev.key === " ") {
              ev.preventDefault();
              aoAtivar();
            }
          });

          slotsEl.push(card);
        }

        // Sinergia da fileira (Combo Duplo / Pulo em Bando)
        let sinergiaEl: HTMLElement;
        if (naLinha.length === 2) {
          const combo = CatalogoCombos.resolverCombo(naLinha[0]!.codigoJob, naLinha[1]!.codigoJob);
          sinergiaEl = criarEl("div", {
            classe: `formacao-sinergia${combo ? " formacao-sinergia--combo" : ""}`,
            texto: combo
              ? `✨ Combo Duplo: ${combo.nomeFelino} (+${pctBando}% atk)`
              : `🐾 Pulo em Bando ativo (+${pctBando}% atk na mesma linha)`,
          });
        } else {
          sinergiaEl = criarEl("div", {
            classe: "formacao-sinergia",
            texto: "Coloque 2 gatos nesta linha para ativar Pulo em Bando!",
          });
        }

        return criarEl("div", {
          classe: `formacao-coluna formacao-coluna--${linha}`,
          filhos: [
            criarEl("div", {
              attrs: {
                style: "display:flex;justify-content:space-between;align-items:baseline;gap:0.4rem;",
              },
              filhos: [
                criarEl("strong", {
                  classe: "font-display",
                  texto: tituloCol,
                  attrs: { style: "font-size:0.8rem;color:var(--gold-jrpg);" },
                }),
                criarEl("span", {
                  classe: "font-mono tabular-nums",
                  texto: `${naLinha.length}/2`,
                  attrs: { style: "font-size:0.72rem;font-weight:700;color:var(--text-secondary);" },
                }),
              ],
            }),
            criarEl("span", {
              texto: subCol,
              attrs: { style: "font-size:0.7rem;color:var(--text-secondary);margin-top:-0.25rem;" },
            }),
            ...slotsEl,
            sinergiaEl,
          ],
        });
      };

      // Retaguarda à esquerda, Infantaria à direita (espelhando a arena de combate!)
      const gridArena = criarEl("div", {
        classe: "formacao-arena-grid",
        filhos: [
          construirColuna(
            "retaguarda",
            "🏹 Retaguarda (Fundo)",
            "Protegida de golpes corpo a corpo enquanto houver Infantaria viva."
          ),
          construirColuna(
            "infantaria",
            "🛡️ Infantaria (Frente →)",
            "Absorve a linha de frente e protege quem ataca à distância."
          ),
        ],
      });

      container.append(toolbar, gridArena);

      // Resumo discreto dos artefatos equipados também na aba Formação
      const totais = resumirTotaisEquipados(equipados);
      if (totais.length > 0) {
        container.appendChild(
          criarEl("div", {
            classe: "jrpg-panel",
            attrs: {
              style:
                "padding:0.48rem 0.7rem;display:flex;align-items:center;gap:0.4rem;flex-wrap:wrap;font-size:0.74rem;",
            },
            filhos: [
              criarEl("strong", { texto: `🍖 ${equipados.size} Artefato(s) ativo(s):` }),
              ...totais.map((p) =>
                criarEl("span", {
                  classe: `badge-pill ${p.negativo ? "badge-pill--danger" : "badge-pill--heal"}`,
                  texto: p.texto,
                })
              ),
            ],
          })
        );
      }

      return container;
    };

    const renderAbaArtefatos = (
      desbloqueados: ReadonlySet<CodigoPetiscoReliquia>,
      equipados: ReadonlySet<CodigoPetiscoReliquia>
    ): HTMLElement => {
      const container = criarEl("div", {
        attrs: { style: "display:flex;flex-direction:column;gap:0.75rem;" },
      });

      const totais = resumirTotaisEquipados(equipados);
      const barraResumo = criarEl("div", {
        classe: "jrpg-panel",
        attrs: {
          style:
            "padding:0.6rem 0.8rem;display:flex;justify-content:space-between;align-items:center;gap:0.6rem;flex-wrap:wrap;",
        },
        filhos: [
          criarEl("div", {
            attrs: { style: "display:flex;align-items:center;gap:0.35rem;flex-wrap:wrap;flex:1;min-width:200px;" },
            filhos:
              totais.length > 0
                ? [
                    criarEl("strong", {
                      texto: "Bônus no esquadrão:",
                      attrs: { style: "font-size:0.78rem;" },
                    }),
                    ...totais.map((p) =>
                      criarEl("span", {
                        classe: `badge-pill ${p.negativo ? "badge-pill--danger" : "badge-pill--gold"}`,
                        texto: p.texto,
                      })
                    ),
                  ]
                : [
                    criarEl("span", {
                      texto:
                        desbloqueados.size === 0
                          ? "Nenhum artefato conquistado ainda — vença o Ato I para abrir seu primeiro Draft!"
                          : "Nenhum artefato equipado no momento. Clique em qualquer artefato abaixo para ativar no esquadrão!",
                      attrs: { style: "font-size:0.8rem;color:var(--text-secondary);" },
                    }),
                  ],
          }),
          desbloqueados.size > 0
            ? criarEl("div", {
                attrs: { style: "display:flex;gap:0.35rem;flex-wrap:wrap;" },
                filhos: [
                  criarBotao(
                    "Equipar todos",
                    "btn btn-secondary btn-sm",
                    () => {
                      cfg.equiparTodasDisponiveis();
                      cfg.audio.tocarSfx("sfx_ui_confirmar");
                      render();
                    },
                    { disabled: equipados.size >= desbloqueados.size }
                  ),
                  criarBotao(
                    "Desequipar todos",
                    "btn btn-ghost btn-sm",
                    () => {
                      cfg.desequiparTodas();
                      cfg.audio.tocarSfx("sfx_ui_clique");
                      render();
                    },
                    { disabled: equipados.size === 0 }
                  ),
                ],
              })
            : null,
        ],
      });

      const grid = criarEl("div", {
        classe: "artefatos-grid",
        filhos: LISTA_PETISCOS_RELIQUIA.map((rel) => {
          const disp = desbloqueados.has(rel.codigo);
          const ativo = disp && equipados.has(rel.codigo);
          const pills = listarPillsBonusReliquia(rel);

          const btnToggle = disp
            ? criarBotao(
                ativo ? "✓ Equipado (Remover)" : "+ Equipar no Esquadrão",
                ativo ? "btn btn-primary btn-sm" : "btn btn-secondary btn-sm",
                (ev) => {
                  ev.stopPropagation();
                  try {
                    const novoEstado = cfg.alternarReliquia(rel.codigo);
                    cfg.audio.tocarSfx(novoEstado ? "sfx_ui_confirmar" : "sfx_ui_clique");
                    render();
                  } catch (err) {
                    cfg.toast.exibirErro(err);
                  }
                }
              )
            : criarEl("span", {
                classe: "badge-pill",
                texto: "🔒 Draft dos Atos I–IV",
                attrs: { style: "align-self:center;" },
              });

          const card = criarEl("article", {
            classe: `jrpg-panel artefato-card${ativo ? " artefato-card--equipado" : ""}${!disp ? " artefato-card--bloqueado" : ""}`,
            filhos: [
              criarEl("div", {
                attrs: {
                  style: "width:100%;display:flex;justify-content:space-between;align-items:center;gap:0.3rem;",
                },
                filhos: [
                  criarEl("span", {
                    classe: `badge-pill ${ativo ? "badge-pill--gold" : disp ? "badge-pill--heal" : ""}`,
                    texto: ativo ? "✓ EQUIPADO" : disp ? (cfg.modoLivre ? "LIVRE" : "NA MOCHILA") : "🔒 BLOQUEADO",
                    attrs: { style: "font-size:0.64rem;" },
                  }),
                ],
              }),
              criarIconePixel("reliquias", rel.codigo, 56, rel.nome),
              criarEl("strong", {
                classe: "font-display",
                texto: rel.nome,
                attrs: { style: "font-size:0.8rem;color:var(--gold-jrpg);text-align:center;" },
              }),
              criarEl("div", {
                attrs: { style: "display:flex;flex-wrap:wrap;justify-content:center;gap:0.25rem;" },
                filhos: pills.map((p) =>
                  criarEl("span", {
                    classe: `badge-pill ${p.negativo ? "badge-pill--danger" : "badge-pill--shield"}`,
                    texto: p.texto,
                    attrs: { style: "font-size:0.64rem;" },
                  })
                ),
              }),
              criarEl("p", {
                texto: rel.descricao,
                attrs: {
                  style:
                    "font-size:0.74rem;line-height:1.38;color:var(--text-secondary);text-align:center;margin:0;flex:1;",
                },
              }),
              btnToggle,
            ],
          });

          if (disp) {
            card.style.cursor = "pointer";
            card.addEventListener("click", () => {
              try {
                const novoEstado = cfg.alternarReliquia(rel.codigo);
                cfg.audio.tocarSfx(novoEstado ? "sfx_ui_confirmar" : "sfx_ui_clique");
                render();
              } catch (err) {
                cfg.toast.exibirErro(err);
              }
            });
          }

          return card;
        }),
      });

      container.append(barraResumo, grid);

      // Na Campanha, exibe também Bônus Pré-Luta (minigames/causos) e Trégua de Chrono
      if (!cfg.modoLivre) {
        const bonus = cfg.bonusPreLuta;
        container.appendChild(
          criarEl("div", {
            classe: "jrpg-panel",
            attrs: {
              style:
                "padding:0.55rem 0.75rem;display:flex;flex-wrap:wrap;gap:0.5rem;align-items:center;justify-content:space-between;font-size:0.76rem;",
            },
            filhos: [
              criarEl("div", {
                attrs: { style: "display:flex;align-items:center;gap:0.4rem;flex-wrap:wrap;" },
                filhos: [
                  criarEl("span", {
                    classe: `badge-pill ${bonus ? "badge-pill--fury" : ""}`,
                    texto: bonus ? `⚡ Pré-Luta: ${bonus.nome}` : "⚡ Pré-Luta: vazio",
                  }),
                  bonus
                    ? criarEl("span", {
                        texto: cfg.lente === "felina" ? bonus.descricaoFelina : bonus.descricaoHumana,
                        attrs: { style: "color:var(--text-secondary);" },
                      })
                    : criarEl("span", {
                        texto: "Jogue um minigame ou conclua um causo no bairro para ativar!",
                        attrs: { style: "color:var(--text-secondary);" },
                      }),
                ],
              }),
              cfg.treguaChronoAtiva
                ? criarEl("span", {
                    classe: "badge-pill badge-pill--heal",
                    texto: "🦴 Trégua de Chrono selada",
                  })
                : null,
            ],
          })
        );
      }

      return container;
    };

    const render = (): void => {
      wrap.replaceChildren();
      const membros = cfg.obterMembros();
      const desbloqueados = cfg.obterCodigosDesbloqueados();
      const equipados = cfg.obterCodigosEquipados();

      if (cfg.permitirEditarFormacao) {
        const tabs = criarEl("div", {
          classe: "tabs-bar",
          filhos: [
            criarBotao(
              `🛡️ Formação 2×2 (${membros.length})`,
              `tab-btn${aba === "formacao" ? " ativa" : ""}`,
              () => {
                aba = "formacao";
                cfg.audio.tocarSfx("sfx_ui_clique");
                render();
              }
            ),
            criarBotao(
              `🍖 Artefatos (${equipados.size}/${desbloqueados.size})`,
              `tab-btn${aba === "artefatos" ? " ativa" : ""}`,
              () => {
                aba = "artefatos";
                idSelecionado = null;
                cfg.audio.tocarSfx("sfx_ui_clique");
                render();
              }
            ),
          ],
        });
        wrap.appendChild(tabs);
      }

      wrap.appendChild(
        aba === "formacao"
          ? renderAbaFormacao(membros, equipados)
          : renderAbaArtefatos(desbloqueados, equipados)
      );
    };

    const rodape: HTMLElement[] = [];
    if (cfg.textoAcaoExtra && cfg.onAcaoExtra) {
      const acao = cfg.onAcaoExtra;
      rodape.push(
        criarBotao(cfg.textoAcaoExtra, "btn btn-secondary", () => {
          finalizar(true);
          acao();
        })
      );
    }
    if (cfg.textoCancelar) {
      rodape.push(criarBotao(cfg.textoCancelar, "btn btn-ghost", () => finalizar(false)));
    }
    rodape.push(
      criarBotao(cfg.textoConfirmar, "btn btn-primary", () => {
        cfg.audio.tocarSfx("sfx_ui_confirmar");
        finalizar(true);
      })
    );

    const modal = abrirModalBase({
      titulo: cfg.titulo,
      subtitulo: cfg.subtitulo,
      tamanho: "lg",
      mostrarBotaoFechar: cfg.mostrarBotaoFechar,
      conteudo: wrap,
      rodape,
      onFechar: () => {
        if (!resolvido) {
          resolvido = true;
          resolve(false);
        }
      },
    });

    render();
  });
}

/**
 * Menu de **Formação & Artefatos da Campanha**:
 * reorganiza a formação `2×2`, define o líder da filinha e liga/desliga as relíquias conquistadas no Draft.
 */
export function abrirModalFormacaoCampanha(opcoes: {
  readonly campanha: ModoCampanhaCidade;
  readonly lente: LentePercepcao;
  readonly audio: IControladorAudio;
  readonly toast: ToastService;
  readonly abaInicial?: AbaFormacaoArtefatos;
  readonly onAbrirTaverna?: () => void;
  readonly onAlterado?: () => void;
}): Promise<boolean> {
  const { campanha } = opcoes;
  const notificar = (): void => opcoes.onAlterado?.();

  return abrirModalInterno({
    titulo: "🛡️ Formação & Artefatos",
    subtitulo: `${campanha.esquadraoJogador.nome} · Ajuste posições e equipe as relíquias conquistadas no Draft.`,
    modoLivre: false,
    permitirTrocarLider: true,
    permitirEditarFormacao: true,
    textoConfirmar: "Concluir",
    mostrarBotaoFechar: true,
    abaInicial: opcoes.abaInicial ?? "formacao",
    lente: opcoes.lente,
    audio: opcoes.audio,
    toast: opcoes.toast,
    bonusPreLuta: campanha.bonusPreLutaAtivo,
    treguaChronoAtiva: campanha.missoes.treguaChronoAtiva,
    ...(opcoes.onAbrirTaverna &&
    (campanha.estado === "exploracao_bairro" || campanha.estado === "prologo_taverna")
      ? {
          textoAcaoExtra: "🥛 Trocar Gatos (Taverna)",
          onAcaoExtra: opcoes.onAbrirTaverna,
        }
      : {}),
    obterMembros: () => campanha.esquadraoJogador.membros,
    obterCodigosDesbloqueados: () =>
      new Set(campanha.reliquiasAdquiridas.map((r) => r.codigo)),
    obterCodigosEquipados: () =>
      new Set(campanha.reliquiasEquipadas.map((r) => r.codigo)),
    moverParaLinha: (gatoId, destino) => {
      campanha.definirPosicaoMembro(gatoId, destino);
      notificar();
    },
    trocarSlots: (idA, idB) => {
      campanha.trocarMembrosFormacao(idA, idB, true);
      notificar();
    },
    promoverLider: (gatoId) => {
      campanha.definirLiderEsquadrao(gatoId);
      notificar();
    },
    inverterLinhas: () => {
      campanha.inverterFormacaoEsquadrao();
      notificar();
    },
    aplicarAutoIdeal: () => {
      campanha.aplicarAutoFormacaoIdeal();
      notificar();
    },
    alternarReliquia: (codigo) => {
      const ativo = campanha.alternarReliquiaEquipada(codigo);
      notificar();
      return ativo;
    },
    equiparTodasDisponiveis: () => {
      for (const rel of campanha.reliquiasAdquiridas) {
        if (!campanha.estaReliquiaEquipada(rel.codigo)) {
          campanha.equiparReliquia(rel.codigo);
        }
      }
      notificar();
    },
    desequiparTodas: () => {
      for (const rel of campanha.reliquiasEquipadas) {
        campanha.desequiparReliquia(rel.codigo);
      }
      notificar();
    },
  });
}

/**
 * Menu de **Formação & Artefatos para Modos Livres** (*Desafios Táticos* e *Multiplayer*):
 * libera todos os 6 artefatos para testar combinações no esquadrão sem alterar o elenco base.
 */
export async function abrirModalFormacaoLivre(opcoes: {
  readonly titulo: string;
  readonly subtitulo: string;
  readonly clonesPreview: readonly Gato[];
  readonly reliquiasIniciais: readonly CodigoPetiscoReliquia[];
  readonly lente: LentePercepcao;
  readonly audio: IControladorAudio;
  readonly toast: ToastService;
  readonly abaInicial?: AbaFormacaoArtefatos;
  readonly permitirEditarFormacao?: boolean;
  readonly permitirTrocarLider?: boolean;
  readonly textoConfirmar?: string;
}): Promise<ResultadoFormacaoLivre> {
  const esquadraoTemp = new Esquadrao("Prévia", opcoes.clonesPreview);
  const todosCodigos = new Set<CodigoPetiscoReliquia>(
    LISTA_PETISCOS_RELIQUIA.map((r) => r.codigo)
  );
  const equipados = new Set<CodigoPetiscoReliquia>(opcoes.reliquiasIniciais);

  const sincronizarPreview = (): void => {
    const bonus = LISTA_PETISCOS_RELIQUIA.filter((r) => equipados.has(r.codigo)).map(
      (r) => r.bonusAtributos
    );
    for (const gato of esquadraoTemp.membros) {
      gato.definirBonusReliquias(bonus);
    }
  };
  sincronizarPreview();

  const confirmado = await abrirModalInterno({
    titulo: opcoes.titulo,
    subtitulo: opcoes.subtitulo,
    modoLivre: true,
    permitirTrocarLider: opcoes.permitirTrocarLider ?? false,
    permitirEditarFormacao: opcoes.permitirEditarFormacao ?? opcoes.clonesPreview.length > 0,
    textoConfirmar: opcoes.textoConfirmar ?? "Aplicar Configuração",
    textoCancelar: "Cancelar",
    mostrarBotaoFechar: true,
    abaInicial: opcoes.abaInicial ?? "formacao",
    lente: opcoes.lente,
    audio: opcoes.audio,
    toast: opcoes.toast,
    obterMembros: () => esquadraoTemp.membros,
    obterCodigosDesbloqueados: () => todosCodigos,
    obterCodigosEquipados: () => equipados,
    moverParaLinha: (gatoId, destino) => {
      esquadraoTemp.definirPosicaoMembro(gatoId, destino);
    },
    trocarSlots: (idA, idB) => {
      esquadraoTemp.trocarOrdemMembros(idA, idB, true);
    },
    promoverLider: (gatoId) => {
      esquadraoTemp.definirLider(gatoId);
    },
    inverterLinhas: () => {
      esquadraoTemp.inverterFormacaoLivre();
    },
    aplicarAutoIdeal: () => {
      esquadraoTemp.aplicarAutoFormacaoIdeal();
    },
    alternarReliquia: (codigo) => {
      if (equipados.has(codigo)) {
        equipados.delete(codigo);
        sincronizarPreview();
        return false;
      }
      equipados.add(codigo);
      sincronizarPreview();
      return true;
    },
    equiparTodasDisponiveis: () => {
      for (const cod of todosCodigos) {
        equipados.add(cod);
      }
      sincronizarPreview();
    },
    desequiparTodas: () => {
      equipados.clear();
      sincronizarPreview();
    },
  });

  const posicoes = new Map<number, PosicaoFormacao>();
  for (const m of esquadraoTemp.membros) {
    posicoes.set(m.id, m.posicao);
  }
  const reliquiasOrdenadas = LISTA_PETISCOS_RELIQUIA.filter((r) => equipados.has(r.codigo)).map(
    (r) => r.codigo
  );

  return {
    confirmado,
    ordemIds: esquadraoTemp.membros.map((m) => m.id),
    posicoes,
    reliquiasCodigos: reliquiasOrdenadas,
  };
}
