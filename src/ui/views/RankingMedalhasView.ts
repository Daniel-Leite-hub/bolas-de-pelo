import type { GerenciadorJogo } from "../../application/GerenciadorJogo";
import { LISTA_PETISCOS_RELIQUIA } from "../../domain/items/PetiscoReliquia";
import { LISTA_MINIGAMES } from "../../domain/minigames";
import { CATALOGO_DESAFIOS } from "../../domain/modes/ModoDesafiosTaticos";
import {
  CODIGOS_MISSOES_SECUNDARIAS,
  FabricaMissoesSecundarias,
  TITULOS_MISSOES_SECUNDARIAS,
} from "../../domain/quests";
import type { LentePercepcao } from "../../domain/types/CombateTypes";
import { assetResolver } from "../AssetResolver";
import type { IControladorAudio } from "../audio/AudioTypes";
import { criarBotao, criarEl, criarIconePixel } from "../components/DomUtils";

export interface OpcoesRankingMedalhasView {
  readonly jogo: GerenciadorJogo;
  readonly audio: IControladorAudio;
  readonly obterLente: () => LentePercepcao;
}

type AbaRanking = "ranking" | "recordes" | "titulos";

/**
 * Tela **Ranking & Medalhas** (3 abas — Módulo `13`):
 * 1. Ranking do elenco + estatísticas (`duelosVencidos`, `partidasMultiplayerJogadas`, `vitoriasCoop`, `campanhasConcluidas`);
 * 2. Recordes dos 6 Minigames, 5 Desafios, 6 Relíquias (`64×64`) e 5 Causos do Quarteirão;
 * 3. Galeria oficial dos **16/16 Títulos & Medalhas** (incl. 3 brasões supremos `64×64`).
 */
export function criarRankingMedalhasView(opcoes: OpcoesRankingMedalhasView): {
  readonly elemento: HTMLElement;
  readonly destruir: () => void;
} {
  const { jogo, audio, obterLente } = opcoes;
  let aba: AbaRanking = "ranking";
  const root = criarEl("section", { classe: "view-container" });

  const render = (): void => {
    root.replaceChildren();
    const lente = obterLente();
    const titulos = jogo.obterCatalogoTitulos();
    const totalDesbl = titulos.filter((t) => t.desbloqueado).length;

    const tabs = criarEl("div", {
      classe: "tabs-bar",
      filhos: [
        criarBotao("🏆 Ranking & Estatísticas", `tab-btn${aba === "ranking" ? " ativa" : ""}`, () => {
          aba = "ranking";
          audio.tocarSfx("sfx_ui_clique");
          render();
        }),
        criarBotao("📊 Recordes, Relíquias & Causos", `tab-btn${aba === "recordes" ? " ativa" : ""}`, () => {
          aba = "recordes";
          audio.tocarSfx("sfx_ui_clique");
          render();
        }),
        criarBotao(`🏅 Títulos & Medalhas (${totalDesbl}/16)`, `tab-btn${aba === "titulos" ? " ativa" : ""}`, () => {
          aba = "titulos";
          audio.tocarSfx("sfx_ui_clique");
          render();
        }),
      ],
    });

    const conteudo = criarEl("div", {
      attrs: { style: "display:flex;flex-direction:column;gap:0.9rem;" },
    });

    if (aba === "ranking") {
      const stats = jogo.estatisticas;
      const statCard = (rotulo: string, valor: number, icone: string) =>
        criarEl("div", {
          classe: "jrpg-panel",
          attrs: { style: "padding:0.75rem 1rem;text-align:center;" },
          filhos: [
            criarEl("div", { texto: icone, attrs: { style: "font-size:1.3rem;" } }),
            criarEl("div", {
              classe: "font-display tabular-nums",
              texto: String(valor),
              attrs: { style: "font-size:1.45rem;color:var(--gold-jrpg);" },
            }),
            criarEl("div", {
              texto: rotulo,
              attrs: { style: "font-size:0.76rem;color:var(--text-secondary);" },
            }),
          ],
        });

      conteudo.appendChild(
        criarEl("div", {
          attrs: { style: "display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:0.65rem;" },
          filhos: [
            statCard("Campanhas concluídas", jogo.campanhasConcluidas, "👑"),
            statCard("Duelos vencidos", stats.duelosVencidos, "⚔️"),
            statCard("Partidas Multiplayer", stats.partidasMultiplayerJogadas, "👥"),
            statCard("Vitórias Co-op", stats.vitoriasCoop, "🤝"),
          ],
        })
      );

      const ranking = jogo.obterRanking();
      const lista = criarEl("div", {
        classe: "jrpg-panel",
        attrs: { style: "padding:0.85rem;display:flex;flex-direction:column;gap:0.45rem;" },
      });
      if (ranking.length === 0) {
        lista.appendChild(
          criarEl("p", { texto: "Nenhum gato cadastrado ainda. Vá em Meus Gatos!" })
        );
      } else {
        ranking.forEach((g, idx) => {
          const img = document.createElement("img");
          img.src = assetResolver.obterUrlRetratoHeroi(g.spriteVarianteId);
          img.alt = g.nome;
          img.className = "pixel-art";
          img.style.width = "40px";
          img.style.height = "40px";
          img.style.borderRadius = "4px";
          img.style.objectFit = "contain";

          const pos = idx === 0 ? "🥇" : idx === 1 ? "🥈" : idx === 2 ? "🥉" : `#${idx + 1}`;
          lista.appendChild(
            criarEl("div", {
              attrs: {
                style:
                  "display:flex;align-items:center;gap:0.65rem;padding:0.45rem 0.6rem;border-radius:6px;background:var(--surface-muted);",
              },
              filhos: [
                criarEl("strong", {
                  classe: "font-mono tabular-nums",
                  texto: pos,
                  attrs: { style: "width:34px;text-align:center;" },
                }),
                img,
                criarEl("div", {
                  attrs: { style: "flex:1;min-width:0;" },
                  filhos: [
                    criarEl("strong", { texto: `${g.nome} (#${g.id})` }),
                    criarEl("div", {
                      texto: `${g.raca.nome} · ${g.classeNome} · ${g.apelidoGangue}`,
                      attrs: { style: "font-size:0.74rem;color:var(--text-secondary);" },
                    }),
                  ],
                }),
                criarEl("span", {
                  classe: "badge-pill font-mono tabular-nums",
                  texto: `FOR ${g.forca} · INT ${g.inteligencia}`,
                }),
                criarEl("span", {
                  classe: "badge-pill badge-pill--gold font-mono tabular-nums",
                  texto: `🏆 ${g.vitorias} vitória(s)`,
                }),
              ],
            })
          );
        });
      }
      conteudo.appendChild(lista);
    } else if (aba === "recordes") {
      // Minigames
      conteudo.appendChild(
        criarEl("div", {
          classe: "jrpg-panel",
          attrs: { style: "padding:0.85rem;display:flex;flex-direction:column;gap:0.45rem;" },
          filhos: [
            criarEl("h2", {
              classe: "font-display",
              texto: "🎮 Recordes dos 6 Minigames",
              attrs: { style: "font-size:0.9rem;color:var(--gold-jrpg);" },
            }),
            ...LISTA_MINIGAMES.map((m) => {
              const rec = jogo.obterRecordeMinigame(m.id);
              return criarEl("div", {
                attrs: {
                  style:
                    "display:flex;justify-content:space-between;align-items:center;gap:0.5rem;padding:0.35rem 0.55rem;background:var(--surface-muted);border-radius:4px;",
                },
                filhos: [
                  criarEl("span", { texto: lente === "felina" ? m.nomeFelino : m.nomeHumano }),
                  criarEl("span", {
                    attrs: { style: "display:inline-flex;align-items:center;gap:0.4rem;" },
                    filhos: [
                      criarEl("span", {
                        classe: "font-mono tabular-nums",
                        texto: rec ? `${rec.melhorPontuacao} pts (${rec.vezesJogadas}x)` : "—",
                        attrs: { style: "font-size:0.78rem;" },
                      }),
                      rec ? criarIconePixel("ranks", rec.melhorRank, 24, `Rank ${rec.melhorRank}`) : null,
                    ],
                  }),
                ],
              });
            }),
          ],
        })
      );

      // Desafios
      conteudo.appendChild(
        criarEl("div", {
          classe: "jrpg-panel",
          attrs: { style: "padding:0.85rem;display:flex;flex-direction:column;gap:0.45rem;" },
          filhos: [
            criarEl("h2", {
              classe: "font-display",
              texto: "🏰 Melhores Ranks — 5 Provas do Beco",
              attrs: { style: "font-size:0.9rem;color:var(--gold-jrpg);" },
            }),
            ...CATALOGO_DESAFIOS.map((d) => {
              const r = jogo.obterMelhorRankDesafio(d.codigo);
              return criarEl("div", {
                attrs: {
                  style:
                    "display:flex;justify-content:space-between;align-items:center;padding:0.35rem 0.55rem;background:var(--surface-muted);border-radius:4px;",
                },
                filhos: [
                  criarEl("span", { texto: `${d.titulo} (${d.dificuldade})` }),
                  r
                    ? criarIconePixel("ranks", r, 24, `Rank ${r}`)
                    : criarEl("span", { classe: "badge-pill", texto: "Pendente" }),
                ],
              });
            }),
          ],
        })
      );

      // 5 Causos
      const concluidas = new Set(jogo.listarMissoesSecundariasConcluidas());
      conteudo.appendChild(
        criarEl("div", {
          classe: "jrpg-panel",
          attrs: { style: "padding:0.85rem;display:flex;flex-direction:column;gap:0.45rem;" },
          filhos: [
            criarEl("h2", {
              classe: "font-display",
              texto: `📜 Causos do Quarteirão (${concluidas.size}/5)`,
              attrs: { style: "font-size:0.9rem;color:var(--gold-jrpg);" },
            }),
            ...CODIGOS_MISSOES_SECUNDARIAS.map((id) =>
              criarEl("div", {
                attrs: {
                  style:
                    "display:flex;justify-content:space-between;align-items:center;padding:0.35rem 0.55rem;background:var(--surface-muted);border-radius:4px;",
                },
                filhos: [
                  criarEl("span", {
                    texto: `${FabricaMissoesSecundarias.NOMES_CAUSOS[id]} · 🏅 ${TITULOS_MISSOES_SECUNDARIAS[id]}`,
                  }),
                  criarEl("span", {
                    classe: `badge-pill ${concluidas.has(id) ? "badge-pill--heal" : ""}`,
                    texto: concluidas.has(id) ? "✓ Concluído" : "Não concluído",
                  }),
                ],
              })
            ),
          ],
        })
      );

      // 6 Relíquias enciclopédia
      conteudo.appendChild(
        criarEl("div", {
          classe: "jrpg-panel",
          attrs: { style: "padding:0.85rem;display:flex;flex-direction:column;gap:0.55rem;" },
          filhos: [
            criarEl("h2", {
              classe: "font-display",
              texto: "🍖 Catálogo de Petiscos-Relíquia (6)",
              attrs: { style: "font-size:0.9rem;color:var(--gold-jrpg);" },
            }),
            criarEl("div", {
              classe: "medalhas-grid",
              filhos: LISTA_PETISCOS_RELIQUIA.map((rel) =>
                criarEl("div", {
                  classe: "medalha-card",
                  filhos: [
                    criarIconePixel("reliquias", rel.codigo, 56, rel.nome),
                    criarEl("strong", { texto: rel.nome, attrs: { style: "font-size:0.82rem;" } }),
                    criarEl("span", { classe: "badge-pill", texto: rel.parodiaDe }),
                    criarEl("p", { texto: rel.descricao, attrs: { style: "font-size:0.72rem;color:var(--text-secondary);" } }),
                  ],
                })
              ),
            }),
          ],
        })
      );
    } else {
      conteudo.appendChild(
        criarEl("div", {
          classe: "medalhas-grid",
          filhos: titulos.map((t) => {
            const img = document.createElement("img");
            img.src = assetResolver.obterUrlMedalhaTitulo(t.titulo, t.desbloqueado);
            img.alt = t.titulo;
            img.className = "pixel-art";
            const tam = t.supremo ? 64 : 48;
            img.width = tam;
            img.height = tam;
            img.style.width = `${tam}px`;
            img.style.height = `${tam}px`;
            img.style.objectFit = "contain";

            return criarEl("article", {
              classe: `medalha-card${t.supremo ? " medalha-card--suprema" : ""}${!t.desbloqueado ? " medalha-card--bloqueada" : ""}`,
              filhos: [
                img,
                t.supremo
                  ? criarEl("span", { classe: "badge-pill badge-pill--gold", texto: "👑 BRASÃO SUPREMO" })
                  : criarEl("span", { classe: "badge-pill", texto: t.categoria.toUpperCase() }),
                criarEl("strong", {
                  classe: "font-display",
                  texto: t.titulo,
                  attrs: { style: "font-size:0.78rem;" },
                }),
                criarEl("p", {
                  texto: t.regra,
                  attrs: { style: "font-size:0.72rem;color:var(--text-secondary);" },
                }),
              ],
            });
          }),
        })
      );
    }

    root.append(
      criarEl("div", {
        classe: "view-header",
        filhos: [
          criarEl("div", {
            filhos: [
              criarEl("h1", { classe: "view-header__title", texto: "🏆 Ranking & Medalhas" }),
              criarEl("p", {
                classe: "view-header__subtitle",
                texto: `Hall da Fama persistente · ${totalDesbl}/16 Títulos Oficiais desbloqueados.`,
              }),
            ],
          }),
        ],
      }),
      tabs,
      conteudo
    );
  };

  render();

  return {
    elemento: root,
    destruir: () => root.remove(),
  };
}
