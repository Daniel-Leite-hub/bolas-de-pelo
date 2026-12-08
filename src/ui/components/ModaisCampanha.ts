import type { GerenciadorJogo } from "../../application/GerenciadorJogo";
import type { Gato } from "../../domain/entities/Gato";
import type { PetiscoReliquia, CodigoPetiscoReliquia } from "../../domain/items/PetiscoReliquia";
import type { BonusPreLuta, RankMinigame } from "../../domain/minigames/MinigameTypes";
import type { ModoCampanhaCidade } from "../../domain/modes/ModoCampanhaCidade";
import type { RankDesafio } from "../../domain/modes/ModoDesafiosTaticos";
import type { CodigoTerreno } from "../../domain/territories/TerrenoCidade";
import type { LentePercepcao } from "../../domain/types/CombateTypes";
import { assetResolver } from "../AssetResolver";
import type { IControladorAudio } from "../audio/AudioTypes";
import { exibirCaixaDialogo } from "./CaixaDialogoView";
import { criarCardGato } from "./CardGato";
import { criarBotao, criarEl, criarIconePixel, prefersReducedMotion } from "./DomUtils";
import { abrirModalBase } from "./ModalBase";
import type { ToastService } from "./ToastService";

/**
 * 1. `ModalTavernaMimi`: recrutamento inicial DQ3 (1 → 4 gatos) ou troca livre em `R2`.
 */
export function abrirModalTavernaMimi(opcoes: {
  readonly jogo: GerenciadorJogo;
  readonly campanha: ModoCampanhaCidade;
  readonly audio: IControladorAudio;
  readonly toast: ToastService;
  readonly onIrMeusGatos: () => void;
  readonly onAtualizado: () => void;
}): Promise<boolean> {
  return new Promise((resolve) => {
    const { jogo, campanha, audio, toast } = opcoes;
    const modoPrologo = campanha.estado === "prologo_taverna";
    const cardsCleanup: (() => void)[] = [];
    let idSelecionadoSair: number | null =
      !modoPrologo ? campanha.esquadraoJogador.membros[0]?.id ?? null : null;
    const idsSelecionadosRecrutar = new Set<number>();

    const wrap = criarEl("div", {
      attrs: { style: "display:flex;flex-direction:column;gap:0.85rem;" },
    });

    const btnConfirmar = criarBotao(
      modoPrologo ? "Fechar Quarteto e Partir! 🐾" : "Concluir",
      "btn btn-primary",
      () => {
        if (!modoPrologo) {
          modal.fechar();
          resolve(true);
          return;
        }
        try {
          const clones = Array.from(idsSelecionadosRecrutar).map((id) =>
            jogo.clonarGatoDoElenco(id)
          );
          campanha.montarQuartetoNaTaverna(clones);
          audio.tocarSfx("sfx_ui_confirmar");
          toast.sucesso(
            "Irmandade formada!",
            `Quarteto completo (${campanha.esquadraoJogador.membros.map((g) => g.nome).join(", ")}). A Rua das Casas está aberta!`
          );
          opcoes.onAtualizado();
          modal.fechar();
          resolve(true);
        } catch (err) {
          toast.exibirErro(err);
        }
      }
    );

    const limparCards = (): void => {
      while (cardsCleanup.length > 0) {
        cardsCleanup.pop()?.();
      }
    };

    const render = (): void => {
      limparCards();
      wrap.replaceChildren();

      const idsNoGrupo = new Set(campanha.esquadraoJogador.membros.map((g) => g.id));
      const todos = jogo.listarGatos();
      const faltantes = Math.max(0, 4 - campanha.esquadraoJogador.membros.length);

      // Saudação da Dona Mimi
      const mimiImg = document.createElement("img");
      mimiImg.src = assetResolver.obterUrlRetratoNpc("npc_dona_mimi", "feliz");
      mimiImg.alt = "Dona Mimi";
      mimiImg.className = "pixel-art";
      mimiImg.style.width = "64px";
      mimiImg.style.height = "64px";
      mimiImg.style.border = "2px solid var(--faccao-aliado)";
      mimiImg.style.borderRadius = "4px";

      wrap.appendChild(
        criarEl("div", {
          classe: "jrpg-panel",
          attrs: {
            style: "display:flex;align-items:center;gap:0.75rem;padding:0.65rem 0.85rem;",
          },
          filhos: [
            mimiImg,
            criarEl("div", {
              filhos: [
                criarEl("strong", { texto: "Dona Mimi — Taverna do Leite Morno (R2)" }),
                criarEl("p", {
                  texto: modoPrologo
                    ? `Miau! Escolha mais ${faltantes} companheiro(s) para acompanhar ${campanha.lider.nome} (selecionados: ${idsSelecionadosRecrutar.size}/${faltantes}).`
                    : "Selecione quem vai descansar na almofada e depois escolha o substituto. Todas as Relíquias conquistadas são aplicadas automaticamente sem duplicar!",
                  attrs: { style: "font-size:0.84rem;color:var(--text-secondary);margin-top:2px;" },
                }),
              ],
            }),
          ],
        })
      );

      if (todos.length < 4) {
        wrap.appendChild(
          criarEl("div", {
            attrs: { style: "display:flex;gap:0.5rem;flex-wrap:wrap;align-items:center;" },
            filhos: [
              criarEl("span", {
                texto: `Você tem apenas ${todos.length} gato(s) cadastrado(s).`,
                attrs: { style: "font-size:0.84rem;color:var(--fury);font-weight:700;" },
              }),
              criarBotao("Carregar Elenco Demo (6×6)", "btn btn-primary btn-sm", () => {
                jogo.carregarElencoDemo();
                audio.tocarSfx("sfx_ui_confirmar");
                render();
              }),
            ],
          })
        );
      }

      // Grupo atual
      const grupoGrid = criarEl("div", { classe: "gatos-lista" });
      for (const membro of campanha.esquadraoJogador.membros) {
        const resCard = criarCardGato(membro, {
          variante: "compacto",
          mostrarBarraHp: true,
          emUso: true,
          selecionado: !modoPrologo && idSelecionadoSair === membro.id,
          ...(!modoPrologo
            ? {
                onClick: () => {
                  idSelecionadoSair = membro.id;
                  audio.tocarSfx("sfx_ui_clique");
                  render();
                },
              }
            : {}),
        });
        cardsCleanup.push(resCard.destruir);
        grupoGrid.appendChild(resCard.elemento);
      }
      wrap.appendChild(
        criarEl("div", {
          filhos: [
            criarEl("h3", {
              texto: modoPrologo
                ? `Grupo Atual (${campanha.esquadraoJogador.membros.length}/4)`
                : "1. Grupo em Campo (clique em quem vai sair)",
              attrs: { style: "font-size:0.9rem;margin-bottom:0.4rem;" },
            }),
            grupoGrid,
          ],
        })
      );

      // Disponíveis no elenco
      const disponiveis = todos.filter((g) => !idsNoGrupo.has(g.id));
      const dispGrid = criarEl("div", { classe: "gatos-lista" });
      for (const cand of disponiveis) {
        const selecionado = idsSelecionadosRecrutar.has(cand.id);
        const acoes: HTMLElement[] = [];
        if (!modoPrologo) {
          acoes.push(
            criarBotao("Colocar no Grupo", "btn btn-primary btn-sm", () => {
              if (idSelecionadoSair === null) {
                toast.info("Selecione alguém", "Clique primeiro no gato do grupo que vai sair.");
                return;
              }
              try {
                const clone = jogo.clonarGatoDoElenco(cand.id);
                const saiu = campanha.trocarMembroNaTaverna(idSelecionadoSair, clone);
                audio.tocarSfx("sfx_ui_confirmar");
                toast.sucesso(
                  "Troca concluída!",
                  `${clone.nome} entrou no lugar de ${saiu.nome} (Relíquias sincronizadas!).`
                );
                idSelecionadoSair = clone.id;
                opcoes.onAtualizado();
                render();
              } catch (err) {
                toast.exibirErro(err);
              }
            })
          );
        }

        const resCard = criarCardGato(cand, {
          variante: "compacto",
          selecionado: modoPrologo && selecionado,
          acoes,
          ...(modoPrologo
            ? {
                onClick: () => {
                  if (selecionado) {
                    idsSelecionadosRecrutar.delete(cand.id);
                  } else if (idsSelecionadosRecrutar.size < faltantes) {
                    idsSelecionadosRecrutar.add(cand.id);
                  } else {
                    toast.info(
                      "Limite do quarteto",
                      `Você já marcou ${faltantes} aliado(s). Desmarque um para trocar.`
                    );
                    return;
                  }
                  audio.tocarSfx("sfx_ui_clique");
                  render();
                },
              }
            : {}),
        });
        cardsCleanup.push(resCard.destruir);
        dispGrid.appendChild(resCard.elemento);
      }

      wrap.appendChild(
        criarEl("div", {
          filhos: [
            criarEl("div", {
              attrs: {
                style:
                  "display:flex;justify-content:space-between;align-items:center;margin-bottom:0.4rem;flex-wrap:wrap;gap:0.4rem;",
              },
              filhos: [
                criarEl("h3", {
                  texto: modoPrologo
                    ? `Escolha ${faltantes} Aliado(s) (${idsSelecionadosRecrutar.size}/${faltantes})`
                    : `2. Reserva na Taverna (${disponiveis.length})`,
                  attrs: { style: "font-size:0.9rem;" },
                }),
                modoPrologo && disponiveis.length >= faltantes
                  ? criarBotao("Completar Automaticamente", "btn btn-secondary btn-sm", () => {
                      idsSelecionadosRecrutar.clear();
                      for (const g of disponiveis.slice(0, faltantes)) {
                        idsSelecionadosRecrutar.add(g.id);
                      }
                      audio.tocarSfx("sfx_ui_clique");
                      render();
                    })
                  : null,
              ],
            }),
            disponiveis.length > 0
              ? dispGrid
              : criarEl("p", {
                  texto: "Todos os seus gatos já estão no grupo! Cadastre mais em Meus Gatos.",
                  attrs: { style: "font-size:0.84rem;color:var(--text-secondary);" },
                }),
          ],
        })
      );

      if (modoPrologo) {
        btnConfirmar.textContent = `Fechar Quarteto (${idsSelecionadosRecrutar.size}/${faltantes}) 🐾`;
      }
    };

    const btnIrMeusGatos = criarBotao("Cadastrar Novo Gato", "btn btn-secondary", () => {
      modal.fechar();
      opcoes.onIrMeusGatos();
      resolve(false);
    });

    const rodape: HTMLElement[] = [btnIrMeusGatos, btnConfirmar];
    if (!modoPrologo) {
      rodape.unshift(
        criarBotao("Voltar ao Mapa", "btn btn-ghost", () => {
          modal.fechar();
          resolve(false);
        })
      );
    }

    const modal = abrirModalBase({
      titulo: modoPrologo ? "Taverna do Leite Morno — Monte seu Quarteto!" : "Taverna do Leite Morno",
      subtitulo: "Recrutamento e troca de aliados com a Dona Mimi",
      tamanho: "lg",
      fechavelPorEsc: !modoPrologo,
      fechavelPorBackdrop: !modoPrologo,
      mostrarBotaoFechar: !modoPrologo,
      conteudo: wrap,
      rodape,
      onFechar: () => {
        limparCards();
        resolve(false);
      },
    });

    render();
  });
}

/**
 * 2. `ModalDraftReliquia`: escolha `1 de 3` Petiscos-Relíquia após vencer Atos I–IV.
 */
export function abrirModalDraftReliquia(opcoes: {
  readonly atoTitulo: string;
  readonly opcoesDraft: readonly PetiscoReliquia[];
  readonly audio: IControladorAudio;
}): Promise<CodigoPetiscoReliquia> {
  return new Promise((resolve) => {
    let escolhida: CodigoPetiscoReliquia = opcoes.opcoesDraft[0]!.codigo;
    const cards: HTMLButtonElement[] = [];

    const grid = criarEl("div", { classe: "reliquia-draft-grid" });

    const atualizarSelecao = (): void => {
      for (const btn of cards) {
        const codigo = btn.dataset["codigo"];
        btn.classList.toggle("selecionada", codigo === escolhida);
        btn.setAttribute("aria-pressed", String(codigo === escolhida));
      }
    };

    for (const rel of opcoes.opcoesDraft) {
      const btn = criarEl("button", {
        classe: "reliquia-card",
        attrs: { type: "button", "data-codigo": rel.codigo },
        filhos: [
          criarIconePixel("reliquias", rel.codigo, 64, rel.nome),
          criarEl("strong", {
            classe: "font-display",
            texto: rel.nome,
            attrs: { style: "font-size:0.84rem;color:var(--gold-jrpg);" },
          }),
          criarEl("span", {
            classe: "badge-pill",
            texto: rel.parodiaDe,
          }),
          criarEl("p", {
            texto: rel.descricao,
            attrs: { style: "font-size:0.78rem;line-height:1.4;" },
          }),
          criarEl("p", {
            texto: rel.riscoRecompensa,
            attrs: { style: "font-size:0.72rem;color:var(--text-secondary);font-style:italic;" },
          }),
        ],
      });
      btn.addEventListener("click", () => {
        escolhida = rel.codigo;
        opcoes.audio.tocarSfx("sfx_ui_clique");
        atualizarSelecao();
      });
      cards.push(btn);
      grid.appendChild(btn);
    }

    atualizarSelecao();

    const btnConfirmar = criarBotao("Equipar Relíquia no Esquadrão ✨", "btn btn-primary", () => {
      opcoes.audio.tocarSfx("sfx_ui_confirmar");
      modal.fechar();
      resolve(escolhida);
    });

    const modal = abrirModalBase({
      titulo: "Draft de Relíquia (1 de 3)",
      subtitulo: `Recompensa pela vitória em ${opcoes.atoTitulo}`,
      tamanho: "lg",
      fechavelPorEsc: false,
      fechavelPorBackdrop: false,
      mostrarBotaoFechar: false,
      conteudo: grid,
      rodape: [btnConfirmar],
    });
  });
}

/**
 * 3. `ModalSonecaMuro`: resumo pós-ato da recuperação de 50% HP e desbloqueios no mapa.
 */
export function abrirModalSonecaMuro(opcoes: {
  readonly membros: readonly Gato[];
  readonly curas: ReadonlyMap<number, number>;
  readonly proximoAtoTitulo: string;
  readonly missoesDesbloqueadas: readonly string[];
}): Promise<"mapa" | "proximo_ato"> {
  return new Promise((resolve) => {
    const lista = criarEl("div", {
      attrs: { style: "display:flex;flex-direction:column;gap:0.45rem;" },
    });

    for (const gato of opcoes.membros) {
      const cura = opcoes.curas.get(gato.id) ?? 0;
      lista.appendChild(
        criarEl("div", {
          classe: "jrpg-panel",
          attrs: {
            style:
              "display:flex;justify-content:space-between;align-items:center;padding:0.45rem 0.7rem;",
          },
          filhos: [
            criarEl("span", { texto: `${gato.nome} (${gato.classeNome})` }),
            criarEl("span", {
              classe: "badge-pill badge-pill--heal font-mono tabular-nums",
              texto: `${cura > 0 ? `+${cura} HP · ` : ""}${gato.vida}/${gato.vidaMaxima} HP`,
            }),
          ],
        })
      );
    }

    if (opcoes.missoesDesbloqueadas.length > 0) {
      lista.appendChild(
        criarEl("div", {
          classe: "badge-pill badge-pill--gold",
          texto: `📜 Novo Causo no bairro: ${opcoes.missoesDesbloqueadas.join(", ")}`,
          attrs: { style: "align-self:flex-start;margin-top:0.35rem;" },
        })
      );
    }

    const modal = abrirModalBase({
      titulo: "😴 Soneca no Muro (50% Recuperação)",
      subtitulo: `Próximo capítulo: ${opcoes.proximoAtoTitulo}`,
      tamanho: "md",
      fechavelPorEsc: false,
      fechavelPorBackdrop: false,
      mostrarBotaoFechar: false,
      conteudo: [
        criarEl("p", {
          texto:
            "O bando tirou um cochilo merecido sob o muro, limpou todos os status e recarregou os Pontos de Garra iniciais!",
          attrs: { style: "font-size:0.86rem;color:var(--text-secondary);" },
        }),
        lista,
      ],
      rodape: [
        criarBotao("⚔️ Ir direto ao Próximo Ato", "btn btn-secondary", () => {
          modal.fechar();
          resolve("proximo_ato");
        }),
        criarBotao("🗺️ Explorar o Bairro", "btn btn-primary", () => {
          modal.fechar();
          resolve("mapa");
        }),
      ],
    });
  });
}

export type DecisaoAvisoPreChefe = "encarar" | "voltar" | "formacao";

/**
 * 4. `ModalAvisoPreChefe`: checklist amigável no Portão `Q4` antes de Don Bigode (Ato V).
 */
export function abrirModalAvisoPreChefe(
  campanha: ModoCampanhaCidade
): Promise<DecisaoAvisoPreChefe> {
  return new Promise((resolve) => {
    const causos = campanha.missoes.contarConcluidas();
    const bonus = campanha.bonusPreLutaAtivo;
    const tregua = campanha.missoes.treguaChronoAtiva;
    const grupoCheio = campanha.esquadraoJogador.membros.length === 4;
    const relEquip = campanha.reliquiasEquipadas.length;
    const relTotal = campanha.reliquiasAdquiridas.length;
    const inf = campanha.esquadraoJogador.listarLinha("infantaria", false).length;
    const ret = campanha.esquadraoJogador.listarLinha("retaguarda", false).length;

    const item = (ok: boolean, texto: string): HTMLElement =>
      criarEl("div", {
        classe: "jrpg-panel",
        attrs: {
          style: "display:flex;align-items:center;gap:0.55rem;padding:0.45rem 0.7rem;font-size:0.85rem;",
        },
        filhos: [
          criarEl("span", { texto: ok ? "✅" : "💡" }),
          criarEl("span", { texto }),
        ],
      });

    let decidido = false;
    const finalizar = (v: DecisaoAvisoPreChefe): void => {
      if (decidido) return;
      decidido = true;
      modal.fechar();
      resolve(v);
    };

    const modal = abrirModalBase({
      titulo: "👑 Portão do Trono — Aviso Pré-Chefe (Ato V)",
      subtitulo: "Don Bigode aguarda em 2 Fases Épicas sob os latidos de Chrono!",
      tamanho: "md",
      conteudo: [
        item(
          grupoCheio,
          `Esquadrão: ${campanha.esquadraoJogador.membros.length}/4 gatos (🛡️ ${inf} Infantaria · 🏹 ${ret} Retaguarda)`
        ),
        item(
          relTotal === 0 || relEquip > 0,
          relTotal > 0
            ? `Artefatos equipados: ${relEquip}/${relTotal} conquistado(s)`
            : "Nenhum artefato conquistado nesta jornada"
        ),
        item(
          Boolean(bonus),
          bonus
            ? `Bônus Pré-Luta ativo: ${bonus.nome}`
            : "Nenhum Bônus Pré-Luta ativo (dica: pesque no córrego ou treine na academia!)"
        ),
        item(
          tregua,
          tregua
            ? "Trégua de Chrono ativa! (Chrono poupa seu time na Rodada 2!)"
            : "Trégua de Chrono não selada (dica: fale com Chrono na cerca em Q1!)"
        ),
        item(
          causos === 5,
          `Causos do Quarteirão: ${causos}/5 (${causos === 5 ? "Festa do Portão garantida no Epílogo!" : "complete mais para cenas extras no Epílogo!"})`
        ),
      ],
      rodape: [
        criarBotao("Explorar mais", "btn btn-ghost", () => finalizar("voltar")),
        criarBotao("🛡️ Formação & Artefatos", "btn btn-secondary", () => finalizar("formacao")),
        criarBotao("⚔️ Encarar Don Bigode!", "btn btn-primary", () => finalizar("encarar")),
      ],
      onFechar: () => {
        if (!decidido) {
          decidido = true;
          resolve("voltar");
        }
      },
    });
  });
}

/**
 * 5. `ModalResultado`: resumo unificado de Batalha, Desafio, Multiplayer e Minigame,
 * incluindo ícone Rank `S/A/B` (`48×48`), `NOVO RECORDE!`, título desbloqueado e
 * decisão `Manter vs Substituir` quando `bonusPreLutaAtivo` já está ocupado.
 */
export interface AcaoModalResultado {
  readonly rotulo: string;
  readonly classe?: string;
  readonly id: string;
}

export function abrirModalResultado(opcoes: {
  readonly titulo: string;
  readonly subtitulo?: string;
  readonly venceu?: boolean;
  readonly rank?: RankDesafio | RankMinigame | null;
  readonly novoRecorde?: boolean;
  readonly pontuacao?: number;
  readonly maiorCombo?: number;
  readonly detalhes?: readonly string[];
  readonly tituloDesbloqueado?: string | null;
  readonly bonusConflito?: {
    readonly atual: BonusPreLuta;
    readonly novo: BonusPreLuta;
    readonly lente: LentePercepcao;
    readonly onDecidir: (decisao: "manter" | "substituir") => void;
  } | null;
  readonly acoes: readonly AcaoModalResultado[];
}): Promise<string> {
  return new Promise((resolve) => {
    const blocos: HTMLElement[] = [];

    if (opcoes.rank) {
      const rankWrap = criarEl("div", {
        attrs: {
          style: "display:flex;align-items:center;justify-content:center;gap:0.85rem;padding:0.4rem 0;",
        },
        filhos: [
          criarIconePixel("ranks", opcoes.rank, 56, `Rank ${opcoes.rank}`),
          criarEl("div", {
            filhos: [
              criarEl("div", {
                classe: "font-display",
                texto: `RANK ${opcoes.rank}`,
                attrs: { style: "font-size:1.45rem;color:var(--gold-jrpg);" },
              }),
              opcoes.novoRecorde
                ? criarEl("span", {
                    classe: "badge-pill badge-pill--gold",
                    texto: "🌟 NOVO RECORDE!",
                  })
                : null,
            ],
          }),
        ],
      });
      blocos.push(rankWrap);
    }

    if (opcoes.pontuacao !== undefined) {
      blocos.push(
        criarEl("div", {
          attrs: { style: "display:flex;justify-content:center;gap:0.65rem;flex-wrap:wrap;" },
          filhos: [
            criarEl("span", {
              classe: "badge-pill badge-pill--gold font-mono tabular-nums",
              texto: `Pontos: ${opcoes.pontuacao}`,
            }),
            opcoes.maiorCombo !== undefined
              ? criarEl("span", {
                  classe: "badge-pill badge-pill--fury font-mono tabular-nums",
                  texto: `Maior Combo: ${opcoes.maiorCombo}x`,
                })
              : null,
          ],
        })
      );
    }

    if (opcoes.tituloDesbloqueado) {
      blocos.push(
        criarEl("div", {
          classe: "jrpg-panel",
          attrs: {
            style:
              "display:flex;align-items:center;gap:0.6rem;padding:0.55rem 0.75rem;border-color:var(--gold-jrpg);",
          },
          filhos: [
            (() => {
              const img = document.createElement("img");
              img.src = assetResolver.obterUrlMedalhaTitulo(opcoes.tituloDesbloqueado, true);
              img.className = "pixel-art";
              img.width = 40;
              img.height = 40;
              img.alt = opcoes.tituloDesbloqueado;
              return img;
            })(),
            criarEl("div", {
              filhos: [
                criarEl("div", {
                  texto: "🏅 Título Oficial Desbloqueado!",
                  attrs: { style: "font-size:0.72rem;color:var(--gold-jrpg);font-weight:800;" },
                }),
                criarEl("strong", { texto: opcoes.tituloDesbloqueado }),
              ],
            }),
          ],
        })
      );
    }

    if (opcoes.detalhes && opcoes.detalhes.length > 0) {
      blocos.push(
        criarEl("div", {
          attrs: { style: "display:flex;flex-direction:column;gap:0.35rem;font-size:0.86rem;" },
          filhos: opcoes.detalhes.map((d) => criarEl("p", { texto: d })),
        })
      );
    }

    let conflitoResolvido = !opcoes.bonusConflito;
    if (opcoes.bonusConflito) {
      const cf = opcoes.bonusConflito;
      const statusEl = criarEl("div", {
        texto: "Você já possui um Bônus de Pré-Luta ativo (slot único — nunca empilha). Escolha:",
        attrs: { style: "font-size:0.8rem;font-weight:700;color:var(--fury);" },
      });
      const btnManter = criarBotao(`Manter: ${cf.atual.nome}`, "btn btn-secondary btn-sm", () => {
        cf.onDecidir("manter");
        conflitoResolvido = true;
        statusEl.textContent = `✅ Mantido: ${cf.atual.nome}`;
        statusEl.style.color = "var(--heal)";
        btnManter.disabled = true;
        btnSub.disabled = true;
      });
      const btnSub = criarBotao(`Substituir por: ${cf.novo.nome}`, "btn btn-primary btn-sm", () => {
        cf.onDecidir("substituir");
        conflitoResolvido = true;
        statusEl.textContent = `✅ Equipado: ${cf.novo.nome}`;
        statusEl.style.color = "var(--heal)";
        btnManter.disabled = true;
        btnSub.disabled = true;
      });

      blocos.push(
        criarEl("div", {
          classe: "jrpg-panel",
          attrs: {
            style: "padding:0.65rem 0.8rem;display:flex;flex-direction:column;gap:0.45rem;",
          },
          filhos: [
            statusEl,
            criarEl("div", {
              texto: `Atual: ${cf.lente === "felina" ? cf.atual.descricaoFelina : cf.atual.descricaoHumana}`,
              attrs: { style: "font-size:0.76rem;color:var(--text-secondary);" },
            }),
            criarEl("div", {
              texto: `Novo: ${cf.lente === "felina" ? cf.novo.descricaoFelina : cf.novo.descricaoHumana}`,
              attrs: { style: "font-size:0.76rem;color:var(--text-secondary);" },
            }),
            criarEl("div", {
              attrs: { style: "display:flex;gap:0.45rem;flex-wrap:wrap;" },
              filhos: [btnManter, btnSub],
            }),
          ],
        })
      );
    }

    const rodape = opcoes.acoes.map((a) =>
      criarBotao(a.rotulo, a.classe ?? "btn btn-secondary", () => {
        if (!conflitoResolvido && opcoes.bonusConflito) {
          opcoes.bonusConflito.onDecidir("manter");
        }
        modal.fechar();
        resolve(a.id);
      })
    );

    const modal = abrirModalBase({
      titulo: opcoes.titulo,
      ...(opcoes.subtitulo ? { subtitulo: opcoes.subtitulo } : {}),
      tamanho: "md",
      fechavelPorEsc: false,
      fechavelPorBackdrop: false,
      mostrarBotaoFechar: false,
      conteudo: blocos,
      rodape,
    });
  });
}

/**
 * 6. `ModalEpilogoDono`: sequência oficial de **5 batidas** pós-Ato V (`11` & `12`):
 *  - Batida 1: `acorde_suspenso` + discurso derrotado de Don Bigode;
 *  - Batida 2: `sfx_record_scratch` + `250ms` silêncio + `sfx_porta_creeak` + `sfx_passos_crianca` + revelação de **Oncinha**;
 *  - Batida 3: `bgm_epilogo_cozinha` + vinheta `epilogo-oncinha-sardinha.png` + `sfx_brilho_sardinha`;
 *  - Batida 4: falas bônus dos Causos (`1–4/5` ou `5/5` *Festa do Portão* com `sfx_latido_chrono_feliz`);
 *  - Batida 5: Cartão Final + créditos puláveis (~15s *"Elenco Real de Quatro Patas"*) + 3 botões.
 */
export async function executarEpilogoCincoBatidas(opcoes: {
  readonly campanha: ModoCampanhaCidade;
  readonly audio: IControladorAudio;
  readonly obterLente: () => LentePercepcao;
  readonly onAlternarLente: () => void;
}): Promise<"explorar" | "ranking" | "titulo"> {
  const { campanha, audio, obterLente, onAlternarLente } = opcoes;
  const epilogo = campanha.epilogo;
  const causos = campanha.missoes.contarConcluidas();

  // Batida 1: segura acorde suspenso de Don Bigode (sem sfx_vitoria_fanfarra!)
  audio.pararBgm("acorde_suspenso");

  if (epilogo) {
    const cenaFalas = epilogo.falas;
    let disparouRecordScratch = false;
    let disparouBgmCozinha = false;

    // Overlay de vinheta exibido durante a Batida 3+
    const vinhetaOverlay = criarEl("div", {
      attrs: {
        style:
          "position:fixed;inset:0;z-index:calc(var(--z-dialogue) - 1);display:flex;align-items:center;justify-content:center;padding:1.5rem 1.5rem 220px;background:rgba(16,12,20,0.88);opacity:0;transition:opacity 450ms ease;",
      },
    });
    const vinhetaImg = document.createElement("img");
    vinhetaImg.src = assetResolver.obterUrlVinheta("epilogo-oncinha-sardinha");
    vinhetaImg.alt = "Oncinha no colo com o prato de macarrão com sardinha";
    vinhetaImg.className = "pixel-art";
    vinhetaImg.style.maxWidth = "min(880px, 92vw)";
    vinhetaImg.style.maxHeight = "56vh";
    vinhetaImg.style.border = "4px solid var(--gold-jrpg-dark-bg)";
    vinhetaImg.style.borderRadius = "8px";
    vinhetaImg.style.boxShadow = "0 18px 48px rgba(0,0,0,0.75)";
    vinhetaOverlay.appendChild(vinhetaImg);
    document.body.appendChild(vinhetaOverlay);

    await exibirCaixaDialogo({
      cena: { ...epilogo, falas: cenaFalas },
      contexto: {
        nomeLider: campanha.lider.nome,
        listaAliados: campanha.esquadraoJogador.membros.map((g) => g.nome).join(", "),
      },
      obterLente,
      onAlternarLente,
      audio,
      periodo: "dia",
      onFalaExibida: (fala, indice) => {
        // Batida 2: A Criança interrompe Don Bigode!
        if (indice === 1 && !disparouRecordScratch) {
          disparouRecordScratch = true;
          audio.pararBgm("corte_seco");
          audio.tocarSfx("sfx_record_scratch");
          setTimeout(() => {
            audio.tocarSfx("sfx_passos_crianca");
          }, 250);
        }
        // Batida 3: Revelação de Oncinha + macarrão com sardinha + vinheta!
        if (indice === 2 && !disparouBgmCozinha) {
          disparouBgmCozinha = true;
          vinhetaOverlay.style.opacity = "1";
          audio.tocarBgm("bgm_epilogo_cozinha");
        }
        // Batida 4: Festa do Portão (5/5) — latido feliz do Chrono
        if (indice >= 3 && (causos === 5 || fala.npcId === "npc_chrono")) {
          audio.tocarSfx("sfx_latido_chrono_feliz");
        }
      },
    });

    vinhetaOverlay.remove();
  }

  audio.tocarBgm("bgm_epilogo_cozinha");

  // Batida 5: Cartão Final + Créditos "Elenco Real de Quatro Patas" (~15s puláveis)
  return new Promise((resolve) => {
    const imgFinal = document.createElement("img");
    imgFinal.src = assetResolver.obterUrlVinheta("epilogo-oncinha-sardinha");
    imgFinal.alt = "Final feliz: macarrão com sardinha";
    imgFinal.className = "pixel-art";
    imgFinal.style.width = "100%";
    imgFinal.style.maxHeight = "260px";
    imgFinal.style.objectFit = "cover";
    imgFinal.style.borderRadius = "6px";
    imgFinal.style.border = "2px solid var(--gold-jrpg)";

    const elencoReal = [
      "🐱 Homura — A Sentinela Tímida da Casa 42",
      "🐱 Thorfinn — O Sábio Dourado da Mancha de Sol",
      "🐱 Tifa — O Arauto Saltitante da Pracinha",
      "🐱 Gatinho — O Príncipe Rebelde do Muro",
      "🐶 Bill — O Cavaleiro Destemido da Lama",
      "🐶 Chrono — O Cérbero Amigável do Graveto",
      "🐶 Bell — A Dama Alegre da Cerca",
      "🐶 Querem — A Imperatriz de Ferro da Mureta",
      "👑 Oncinha (Don Bigode) — O Verdadeiro Rei do Macarrão com Sardinha",
    ];

    const creditosBox = criarEl("div", {
      classe: "jrpg-panel",
      attrs: {
        style:
          "padding:0.7rem 0.9rem;max-height:145px;overflow-y:auto;background:var(--surface-muted);font-size:0.82rem;line-height:1.65;text-align:center;",
      },
      filhos: [
        criarEl("div", {
          classe: "font-display",
          texto: "♥ ELENCO REAL DE QUATRO PATAS ♥",
          attrs: { style: "font-size:0.78rem;color:var(--gold-jrpg);margin-bottom:0.35rem;" },
        }),
        ...elencoReal.map((linha) => criarEl("div", { texto: linha })),
        criarEl("div", {
          texto:
            "Bolas de Pelo: Guerra dos Becos — Criado por Daniel Leite · IFPI / ADS (POO · Prof. Ely)",
          attrs: { style: "margin-top:0.5rem;font-size:0.74rem;color:var(--text-secondary);" },
        }),
      ],
    });

    let timerScroll: ReturnType<typeof setInterval> | null = null;
    if (!prefersReducedMotion()) {
      timerScroll = setInterval(() => {
        if (!creditosBox.isConnected) {
          if (timerScroll !== null) clearInterval(timerScroll);
          return;
        }
        if (creditosBox.scrollTop + creditosBox.clientHeight < creditosBox.scrollHeight) {
          creditosBox.scrollTop += 1;
        } else if (timerScroll !== null) {
          clearInterval(timerScroll);
          timerScroll = null;
        }
      }, 65);
    }

    const fecharCom = (destino: "explorar" | "ranking" | "titulo"): void => {
      if (timerScroll !== null) {
        clearInterval(timerScroll);
        timerScroll = null;
      }
      modal.fechar();
      resolve(destino);
    };

    const modal = abrirModalBase({
      titulo: "🏆 Campanha Concluída — Salvador do Quarteirão!",
      subtitulo:
        causos === 5
          ? "Final Completo · Festa do Portão (5/5 Causos do Quarteirão!)"
          : `Epílogo de Oncinha · ${causos}/5 Causos do Quarteirão · ${campanha.reliquiasAdquiridas.length} Relíquias`,
      tamanho: "lg",
      fechavelPorEsc: false,
      fechavelPorBackdrop: false,
      mostrarBotaoFechar: false,
      conteudo: [
        imgFinal,
        criarEl("div", {
          attrs: { style: "display:flex;justify-content:center;gap:0.5rem;flex-wrap:wrap;" },
          filhos: [
            criarEl("span", {
              classe: "badge-pill badge-pill--gold",
              texto: "🏅 Título: Salvador do Quarteirão",
            }),
            criarEl("span", {
              classe: "badge-pill badge-pill--heal",
              texto: `📜 Causos: ${causos}/5`,
            }),
            criarEl("span", {
              classe: "badge-pill badge-pill--shield",
              texto: `🏃 Fugas pra Varanda: ${campanha.fugasParaVaranda}`,
            }),
          ],
        }),
        creditosBox,
      ],
      rodape: [
        criarBotao("🏠 Tela Inicial", "btn btn-ghost", () => fecharCom("titulo")),
        criarBotao("🏆 Ver Ranking & Medalhas", "btn btn-secondary", () => fecharCom("ranking")),
        criarBotao("🗺️ Continuar Explorando o Bairro", "btn btn-primary", () =>
          fecharCom("explorar")
        ),
      ],
    });
  });
}

/**
 * 7. `ModalMapaExpandido`: aberto por `Tab` ou clique no minimapa,
 * com 5 pins de **Viagem Rápida** e legenda de Causos / Minigames.
 */
export function abrirModalMapaExpandido(opcoes: {
  readonly campanha: ModoCampanhaCidade;
  readonly lente: LentePercepcao;
  readonly audio: IControladorAudio;
  readonly toast: ToastService;
  readonly onTeletransportar: (setor: CodigoTerreno) => void;
}): void {
  const { campanha, lente, audio, toast } = opcoes;
  const progresso = campanha.obterProgressoMapa();
  const planta = campanha.exploracao.planta;
  const setorAtual = campanha.exploracao.obterSetorAtual();

  const imgWrap = criarEl("div", {
    attrs: {
      style:
        "position:relative;width:100%;aspect-ratio:16/9;overflow:hidden;border:2px solid var(--gold-jrpg);border-radius:6px;background:#1a241b;",
    },
  });
  const mapaImg = document.createElement("img");
  mapaImg.src = assetResolver.obterUrlCenario("mapa-bairro-topdown");
  mapaImg.alt = "Mapa do Bairro";
  mapaImg.className = "pixel-art";
  mapaImg.style.width = "100%";
  mapaImg.style.height = "100%";
  mapaImg.style.objectFit = "cover";
  imgWrap.appendChild(mapaImg);

  // Pins de Viagem Rápida sobre o mapa
  for (const setor of planta.setores) {
    const desbloqueado = planta.setorEstaDesbloqueado(setor.codigo, progresso);
    const pt = setor.pontoViagemRapida;
    const pin = criarBotao(
      `${setor.codigo === setorAtual ? "📍 " : desbloqueado ? "✈ " : "🔒 "}${
        lente === "felina" ? setor.nomeFelino : setor.nomeHumano
      }`,
      `btn btn-sm ${desbloqueado ? "btn-primary" : "btn-secondary btn-esmaecido"}`,
      () => {
        try {
          campanha.exploracao.teletransportarViagemRapida(setor.codigo, progresso);
          audio.tocarSfx("sfx_ui_confirmar");
          modal.fechar();
          opcoes.onTeletransportar(setor.codigo);
        } catch (err) {
          toast.exibirErro(err);
        }
      }
    );
    const pctX = (pt.x / 2560) * 100;
    const pctY = (pt.y / 1440) * 100;
    const shiftX = pctX > 76 ? "-94%" : pctX < 18 ? "-6%" : "-50%";
    pin.style.position = "absolute";
    pin.style.left = `${pctX}%`;
    pin.style.top = `${pctY}%`;
    pin.style.transform = `translate(${shiftX}, -50%)`;
    pin.style.fontSize = "0.68rem";
    pin.style.padding = "0.2rem 0.45rem";
    pin.style.maxWidth = "250px";
    pin.style.whiteSpace = "nowrap";
    pin.style.overflow = "hidden";
    pin.style.textOverflow = "ellipsis";
    imgWrap.appendChild(pin);
  }

  // Lista resumida dos 5 Causos
  const listaCausos = criarEl("div", {
    attrs: {
      style: "display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:0.45rem;",
    },
    filhos: campanha.missoes.listarResumos().map((m) => {
      const simbolo =
        m.estado === "concluida"
          ? "✓"
          : m.estado === "pronta_para_entrega"
            ? "?"
            : m.estado === "ativa"
              ? "!"
              : m.estado === "disponivel"
                ? "★"
                : "🔒";
      return criarEl("div", {
        classe: "jrpg-panel",
        attrs: { style: "padding:0.4rem 0.55rem;font-size:0.74rem;" },
        filhos: [
          criarEl("strong", {
            texto: `${simbolo} ${lente === "felina" ? m.tituloFelino : m.tituloHumano}`,
          }),
          criarEl("div", {
            texto:
              m.estado === "bloqueada"
                ? `Libera após Ato ${m.atoMinimoDesbloqueio}`
                : lente === "felina"
                  ? m.descricaoObjetivoFelina
                  : m.descricaoObjetivoHumana,
            attrs: { style: "color:var(--text-secondary);font-size:0.7rem;margin-top:2px;" },
          }),
        ],
      });
    }),
  });

  const modal = abrirModalBase({
    titulo: "🗺️ Mapa do Quarteirão & Viagem Rápida",
    subtitulo: "Clique em qualquer setor liberado para teletransportar a filinha instantaneamente!",
    tamanho: "lg",
    conteudo: [
      imgWrap,
      criarEl("div", {
        attrs: { style: "font-size:0.78rem;color:var(--text-secondary);" },
        texto:
          "Legenda: ✈ Viagem Rápida liberada · 🔒 Setor bloqueado (clique para ver a regra POO) · ★ Causo disponível · ! Ativo · ? Pronto para entregar · ✓ Concluído",
      }),
      listaCausos,
    ],
    rodape: [criarBotao("Fechar (Esc)", "btn btn-primary", () => modal.fechar())],
  });
}
