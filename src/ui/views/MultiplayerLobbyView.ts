import type {
  GerenciadorJogo,
  PresetTimeBMultiplayer,
} from "../../application/GerenciadorJogo";
import type { CodigoPetiscoReliquia } from "../../domain/items/PetiscoReliquia";
import type {
  ModoMultiplayer,
  SubformatoMultiplayer,
} from "../../domain/modes/ModoMultiplayer";
import { ORDEM_TERRENOS_CAMPANHA, type CodigoTerreno } from "../../domain/territories";
import type {
  CodigoEstrategiaIA,
  ControladorGato,
  LentePercepcao,
  PeriodoDia,
  PosicaoFormacao,
} from "../../domain/types/CombateTypes";
import type { IControladorAudio } from "../audio/AudioTypes";
import { criarCardGato } from "../components/CardGato";
import { criarBotao, criarEl, obterNomeTerreno } from "../components/DomUtils";
import { abrirModalFormacaoLivre } from "../components/ModalFormacaoArtefatos";
import type { ToastService } from "../components/ToastService";

export interface OpcoesMultiplayerLobbyView {
  readonly jogo: GerenciadorJogo;
  readonly audio: IControladorAudio;
  readonly toast: ToastService;
  readonly obterLente: () => LentePercepcao;
  readonly onIniciarMultiplayer: (partida: ModoMultiplayer) => void;
}

const ABAS: readonly { readonly id: SubformatoMultiplayer; readonly rotulo: string; readonly desc: string }[] = [
  { id: "pvp_solo", rotulo: "⚔️ Solo 1v1 (PvP)", desc: "Jogador 1 vs Jogador 2 no mesmo teclado/mouse." },
  { id: "pvp_equipe", rotulo: "🐾 Gangues 2×2 (PvP)", desc: "Briga de Gangues até 4v4 dividindo gatos entre J1–J4." },
  { id: "coop_equipe", rotulo: "🤝 Co-op 2–4P vs IA", desc: "Esquadrão unido contra a Gangue do Beco ou Corte de Don Bigode!" },
  { id: "simulacao_equipe", rotulo: "🤖 IA vs IA (Táticas)", desc: "Assista gangues lutando automaticamente (não infla vitórias)." },
];

const CICLO_CTRL: readonly ControladorGato[] = [
  "jogador_1",
  "jogador_2",
  "jogador_3",
  "jogador_4",
  "ia",
];

/**
 * Lobby **Arena Multiplayer** (4 abas, formação `2×2`, pills clicáveis `J1–J4 / IA`,
 * presets `gangue_beco` & `corte_don_bigode` e toggle *Vizinhança Interativa · ADR-017*).
 */
export function criarMultiplayerLobbyView(opcoes: OpcoesMultiplayerLobbyView): {
  readonly elemento: HTMLElement;
  readonly destruir: () => void;
} {
  const { jogo, audio, toast, obterLente } = opcoes;
  if (jogo.listarGatos().length < 4) {
    jogo.carregarElencoDemo();
  }

  let subformato: SubformatoMultiplayer = "coop_equipe";
  let terreno: CodigoTerreno = "area_gramada";
  let periodo: PeriodoDia = "dia";
  let presetB: PresetTimeBMultiplayer | "custom" = "gangue_beco";
  let vizinhancaAtiva = false;
  let iaA: CodigoEstrategiaIA = "tatica";
  let iaB: CodigoEstrategiaIA = "agressiva";
  let posicoesA = new Map<number, PosicaoFormacao>();
  let posicoesB = new Map<number, PosicaoFormacao>();
  let reliquiasA: CodigoPetiscoReliquia[] = [];
  let reliquiasB: CodigoPetiscoReliquia[] = [];

  const elencoInicial = jogo.listarGatos();
  let idsA: number[] = elencoInicial.slice(0, 4).map((g) => g.id);
  let idsB: number[] = elencoInicial.slice(4, 6).map((g) => g.id);
  const controladores = new Map<number, ControladorGato>();

  const aplicarControladoresPadrao = (): void => {
    controladores.clear();
    if (subformato === "pvp_solo") {
      idsA = idsA.slice(0, 1);
      if (idsA.length === 0 && elencoInicial[0]) idsA = [elencoInicial[0].id];
      const outro = jogo.listarGatos().find((g) => g.id !== idsA[0]);
      idsB = outro ? [outro.id] : [];
      presetB = "custom";
      if (idsA[0] !== undefined) controladores.set(idsA[0], "jogador_1");
      if (idsB[0] !== undefined) controladores.set(idsB[0], "jogador_2");
      return;
    }

    const todos = jogo.listarGatos();
    if (idsA.length < 2) {
      idsA = todos.slice(0, Math.min(4, todos.length)).map((g) => g.id);
    }

    if (subformato === "coop_equipe") {
      if (presetB === "custom") presetB = "gangue_beco";
      const jogadores: readonly ControladorGato[] = [
        "jogador_1",
        "jogador_2",
        "jogador_3",
        "jogador_4",
      ];
      idsA.forEach((id, i) => controladores.set(id, jogadores[i % 4]!));
    } else if (subformato === "pvp_equipe") {
      if (presetB === "custom" && idsB.length === 0) {
        idsB = todos.filter((g) => !idsA.includes(g.id)).slice(0, 2).map((g) => g.id);
        if (idsB.length === 0) presetB = "gangue_beco";
      }
      idsA.forEach((id) => controladores.set(id, "jogador_1"));
      idsB.forEach((id) => controladores.set(id, "jogador_2"));
    } else {
      if (presetB === "custom" && idsB.length === 0) presetB = "gangue_beco";
      idsA.forEach((id) => controladores.set(id, "ia"));
      idsB.forEach((id) => controladores.set(id, "ia"));
    }
  };

  aplicarControladoresPadrao();

  const cleanups: (() => void)[] = [];
  const root = criarEl("section", { classe: "view-container" });

  const render = (): void => {
    while (cleanups.length > 0) cleanups.pop()?.();
    root.replaceChildren();
    const lente = obterLente();
    const todos = jogo.listarGatos();
    const limite = subformato === "pvp_solo" ? 1 : 4;
    const abaInfo = ABAS.find((a) => a.id === subformato)!;

    const tabs = criarEl("div", {
      classe: "tabs-bar",
      filhos: ABAS.map((a) =>
        criarBotao(a.rotulo, `tab-btn${a.id === subformato ? " ativa" : ""}`, () => {
          subformato = a.id;
          aplicarControladoresPadrao();
          audio.tocarSfx("sfx_ui_clique");
          render();
        })
      ),
    });

    const montarPainelTime = (
      titulo: string,
      lado: "A" | "B",
      ids: number[],
      setIds: (novos: number[]) => void
    ): HTMLElement => {
      const box = criarEl("div", {
        classe: "jrpg-panel",
        attrs: { style: "padding:0.85rem;display:flex;flex-direction:column;gap:0.65rem;" },
      });

      const ehPresetB = lado === "B" && presetB !== "custom";
      const posMap = lado === "A" ? posicoesA : posicoesB;
      const relList = lado === "A" ? reliquiasA : reliquiasB;
      const podeFormacao = !ehPresetB && subformato !== "pvp_solo" && ids.length > 0;
      const btnConfigEquipe = criarBotao(
        podeFormacao
          ? `🛡️ Formação · 🍖 ${relList.length}`
          : `🍖 Artefatos (${relList.length}/6)`,
        "btn btn-secondary btn-sm",
        async () => {
          const clones = podeFormacao
            ? ids.map((id) => {
                const c = jogo.clonarGatoDoElenco(id);
                const p = posMap.get(id);
                if (p) c.posicao = p;
                return c;
              })
            : [];
          const res = await abrirModalFormacaoLivre({
            titulo: podeFormacao
              ? `🛡️ Formação & Artefatos — ${titulo}`
              : `🍖 Artefatos — ${titulo}`,
            subtitulo: podeFormacao
              ? "Reorganize Infantaria/Retaguarda e equipe artefatos para esta equipe."
              : "Escolha os artefatos ativos para esta equipe na partida.",
            clonesPreview: clones,
            reliquiasIniciais: relList,
            lente,
            audio,
            toast,
            abaInicial: podeFormacao ? "formacao" : "artefatos",
            permitirEditarFormacao: podeFormacao,
          });
          if (!res.confirmado) return;
          if (lado === "A") {
            if (podeFormacao) {
              setIds([...res.ordemIds]);
              posicoesA = new Map(res.posicoes);
            }
            reliquiasA = [...res.reliquiasCodigos];
          } else {
            if (podeFormacao) {
              setIds([...res.ordemIds]);
              posicoesB = new Map(res.posicoes);
            }
            reliquiasB = [...res.reliquiasCodigos];
          }
          render();
        },
        { titulo: "Abrir menu de Formação 2×2 e Artefatos desta equipe" }
      );

      box.appendChild(
        criarEl("div", {
          attrs: { style: "display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:0.4rem;" },
          filhos: [
            criarEl("h2", {
              classe: "font-display",
              texto: `${titulo} (${ehPresetB ? "4 · Preset" : `${ids.length}/${limite}`})`,
              attrs: { style: "font-size:0.9rem;color:var(--gold-jrpg);" },
            }),
            criarEl("div", {
              attrs: { style: "display:flex;gap:0.3rem;flex-wrap:wrap;align-items:center;" },
              filhos: [
                btnConfigEquipe,
                ...(lado === "B" && subformato !== "pvp_solo"
                  ? [
                      criarBotao(
                        "Gangue do Beco",
                        `btn btn-sm ${presetB === "gangue_beco" ? "btn-primary" : "btn-secondary"}`,
                        () => {
                          presetB = "gangue_beco";
                          audio.tocarSfx("sfx_ui_clique");
                          render();
                        }
                      ),
                      criarBotao(
                        "👑 Corte Don Bigode",
                        `btn btn-sm ${presetB === "corte_don_bigode" ? "btn-primary" : "btn-secondary"}`,
                        () => {
                          presetB = "corte_don_bigode";
                          terreno = "quintal_do_cachorro";
                          audio.tocarSfx("sfx_ui_clique");
                          render();
                        }
                      ),
                      criarBotao(
                        "Manual",
                        `btn btn-sm ${presetB === "custom" ? "btn-primary" : "btn-secondary"}`,
                        () => {
                          presetB = "custom";
                          audio.tocarSfx("sfx_ui_clique");
                          render();
                        }
                      ),
                    ]
                  : []),
              ],
            }),
          ],
        })
      );

      if (lado === "B" && presetB !== "custom") {
        box.appendChild(
          criarEl("p", {
            texto:
              presetB === "corte_don_bigode"
                ? "👑 Preset 4v4: Don Bigode (Fase 1 → Fase 2 VIP!) + Guarda Real Latão + 2 suportes na Retaguarda!"
                : "🐾 Preset 4v4: Gangue do Beco balanceada (2 Infantaria + 2 Retaguarda) pronta para enfrentar seu esquadrão!",
            attrs: { style: "font-size:0.84rem;color:var(--text-secondary);line-height:1.45;" },
          })
        );
        return box;
      }

      const grade = criarEl("div", { classe: "formacao-2x2" });
      for (const id of ids) {
        const g = todos.find((x) => x.id === id);
        if (!g) continue;
        const ctrl =
          controladores.get(id) ?? (lado === "A" ? "jogador_1" : "jogador_2");
        const posOverride = posMap.get(id);
        const card = criarCardGato(g, {
          variante: "compacto",
          controladorPill: ctrl,
          ...(posOverride && subformato !== "pvp_solo"
            ? { badgeExtra: posOverride === "infantaria" ? "🛡️ Frente" : "🏹 Fundo" }
            : {}),
          onClicarControlador: () => {
            const prox = CICLO_CTRL[(CICLO_CTRL.indexOf(ctrl) + 1) % CICLO_CTRL.length]!;
            controladores.set(id, prox);
            audio.tocarSfx("sfx_ui_clique");
            render();
          },
          acoes: [
            criarBotao("Remover", "btn btn-ghost btn-sm", () => {
              posMap.delete(id);
              setIds(ids.filter((x) => x !== id));
              render();
            }),
          ],
        });
        cleanups.push(card.destruir);
        grade.appendChild(card.elemento);
      }

      const outrosIds = new Set(lado === "A" ? (presetB === "custom" ? idsB : []) : idsA);
      const disponiveis = todos.filter((g) => !ids.includes(g.id) && !outrosIds.has(g.id));
      const addSel = criarEl("select", {
        classe: "select-field",
        filhos: [
          criarEl("option", { texto: "+ Adicionar gato ao time...", attrs: { value: "" } }),
          ...disponiveis.map((g) =>
            criarEl("option", {
              texto: `#${g.id} ${g.nome} (${g.classeNome})`,
              attrs: { value: String(g.id) },
            })
          ),
        ],
      });
      addSel.disabled = ids.length >= limite || disponiveis.length === 0;
      addSel.addEventListener("change", () => {
        const novoId = Number(addSel.value);
        if (!novoId) return;
        setIds([...ids, novoId]);
        if (!controladores.has(novoId)) {
          controladores.set(
            novoId,
            subformato === "simulacao_equipe"
              ? "ia"
              : lado === "A"
                ? "jogador_1"
                : "jogador_2"
          );
        }
        audio.tocarSfx("sfx_ui_clique");
        render();
      });

      box.append(grade, addSel);
      return box;
    };

    const selTerreno = criarEl("select", {
      classe: "select-field",
      filhos: ORDEM_TERRENOS_CAMPANHA.map((c) =>
        criarEl("option", { texto: obterNomeTerreno(c, lente), attrs: { value: c } })
      ),
    });
    selTerreno.value = terreno;
    selTerreno.addEventListener("change", () => {
      terreno = selTerreno.value as CodigoTerreno;
    });

    const selPeriodo = criarEl("select", {
      classe: "select-field",
      filhos: [
        criarEl("option", { texto: "☀️ Dia", attrs: { value: "dia" } }),
        criarEl("option", { texto: "🌙 Noite", attrs: { value: "noite" } }),
      ],
    });
    selPeriodo.value = periodo;
    selPeriodo.addEventListener("change", () => {
      periodo = selPeriodo.value as PeriodoDia;
    });

    const chkViz = criarEl("input", { attrs: { type: "checkbox" } });
    chkViz.checked = vizinhancaAtiva;
    chkViz.addEventListener("change", () => {
      vizinhancaAtiva = chkViz.checked;
    });

    const criarSelIa = (v: CodigoEstrategiaIA, cb: (x: CodigoEstrategiaIA) => void) => {
      const s = criarEl("select", {
        classe: "select-field",
        filhos: [
          criarEl("option", { texto: "Tática", attrs: { value: "tatica" } }),
          criarEl("option", { texto: "Agressiva", attrs: { value: "agressiva" } }),
          criarEl("option", { texto: "Suporte", attrs: { value: "suporte" } }),
        ],
      });
      s.value = v;
      s.addEventListener("change", () => cb(s.value as CodigoEstrategiaIA));
      return s;
    };

    const barraConfig = criarEl("div", {
      classe: "jrpg-panel",
      attrs: {
        style:
          "padding:0.85rem;display:flex;flex-wrap:wrap;gap:0.75rem;align-items:flex-end;justify-content:space-between;",
      },
      filhos: [
        criarEl("div", {
          attrs: { style: "display:flex;flex-wrap:wrap;gap:0.65rem;align-items:flex-end;" },
          filhos: [
            criarEl("label", { texto: "Terreno", attrs: { style: "font-size:0.76rem;font-weight:700;min-width:190px;" }, filhos: [selTerreno] }),
            criarEl("label", { texto: "Período", attrs: { style: "font-size:0.76rem;font-weight:700;min-width:120px;" }, filhos: [selPeriodo] }),
            subformato === "simulacao_equipe"
              ? criarEl("label", { texto: "IA Time A", attrs: { style: "font-size:0.76rem;font-weight:700;" }, filhos: [criarSelIa(iaA, (v) => (iaA = v))] })
              : null,
            subformato === "coop_equipe" || subformato === "simulacao_equipe"
              ? criarEl("label", { texto: "IA Time B", attrs: { style: "font-size:0.76rem;font-weight:700;" }, filhos: [criarSelIa(iaB, (v) => (iaB = v))] })
              : null,
            criarEl("label", {
              attrs: {
                style:
                  "display:inline-flex;align-items:center;gap:0.4rem;font-size:0.8rem;font-weight:700;padding:0.4rem 0.6rem;border:1px solid var(--border-subtle);border-radius:6px;cursor:pointer;",
              },
              filhos: [chkViz, "🎉 Vizinhança Interativa (Modo Festa · R2+, 2r cooldown, 3/3)"],
            }),
          ],
        }),
        criarBotao("⚔️ INICIAR PARTIDA!", "btn btn-primary btn-lg", () => {
          try {
            const mapaCtrl = new Map<number, ControladorGato>();
            for (const id of idsA) {
              mapaCtrl.set(
                id,
                controladores.get(id) ?? (subformato === "simulacao_equipe" ? "ia" : "jogador_1")
              );
            }
            if (presetB === "custom") {
              for (const id of idsB) {
                mapaCtrl.set(
                  id,
                  controladores.get(id) ??
                    (subformato === "simulacao_equipe" ? "ia" : "jogador_2")
                );
              }
            }
            const partida = jogo.iniciarMultiplayer(
              subformato,
              idsA,
              presetB === "custom" ? idsB : [],
              {
                ...(presetB !== "custom" ? { presetTimeB: presetB } : {}),
                codigoTerreno: terreno,
                periodoInicial: periodo,
                controladoresCustomizados: mapaCtrl,
                estrategiaTimeA: iaA,
                estrategiaTimeB: iaB,
                ...(posicoesA.size > 0 ? { posicoesTimeA: posicoesA } : {}),
                ...(presetB === "custom" && posicoesB.size > 0
                  ? { posicoesTimeB: posicoesB }
                  : {}),
                ...(reliquiasA.length > 0 ? { reliquiasTimeA: reliquiasA } : {}),
                ...(reliquiasB.length > 0 ? { reliquiasTimeB: reliquiasB } : {}),
                vizinhanca: { ativa: vizinhancaAtiva },
              }
            );
            audio.tocarSfx("sfx_ui_confirmar");
            opcoes.onIniciarMultiplayer(partida);
          } catch (err) {
            toast.exibirErro(err);
          }
        }),
      ],
    });

    root.append(
      criarEl("div", {
        classe: "view-header",
        filhos: [
          criarEl("div", {
            filhos: [
              criarEl("h1", { classe: "view-header__title", texto: "👥 Arena Multiplayer Local" }),
              criarEl("p", {
                classe: "view-header__subtitle",
                texto: `${abaInfo.desc} Clique nas pílulas J1–J4/IA em cada card para customizar quem joga!`,
              }),
            ],
          }),
        ],
      }),
      tabs,
      criarEl("div", {
        classe: "multiplayer-teams-grid",
        filhos: [
          montarPainelTime("Time A", "A", idsA, (n) => (idsA = n)),
          montarPainelTime("Time B", "B", idsB, (n) => (idsB = n)),
        ],
      }),
      barraConfig
    );
  };

  render();

  return {
    elemento: root,
    destruir: () => {
      while (cleanups.length > 0) cleanups.pop()?.();
      root.remove();
    },
  };
}
