import { Gato } from "../../domain/entities/Gato";
import type { ModoBatalha } from "../../domain/modes/ModoBatalha";
import type { LentePercepcao } from "../../domain/types/CombateTypes";
import { assetResolver } from "../AssetResolver";
import { criarBotao, criarEl, criarIconePixel } from "../components/DomUtils";
import type { ModoAlvoArena } from "./PalcoArenaView";

export interface OpcoesDockComandosView {
  readonly onEscolherAcao: (acao: "ATACAR" | "ESPECIAL" | "AFIAR_GARRAS" | "COCHILO_DA_TARDE" | "EXPLORAR_CENARIO" | "REPOSICIONAR") => void;
  readonly onEscolherElemento: (elementoId: string) => void;
  readonly onEscolherAliadoTroca: (aliadoId?: number) => void;
  readonly onCancelarModo: () => void;
}

/**
 * Faixa 3 da Arena (`height: 148px` — Dock 66% + Log Dual 34% — Módulo `09` · 3.1).
 * - Mini-card do gato ativo com retrato `160×160`, HP, Pontos de Garra e cargas polimórficas;
 * - 6 ações com `Cochilo` calculado dinamicamente via `gato.raca.peculiaridade.pontosCochiloDaTarde`;
 * - `Reposicionar` com badge `GRÁTIS` via `batalha.proximoReposicionarEhGratis(lado)`;
 * - `Especial` esmaecido (`.btn-esmaecido`) **ainda clicável** para disparar `EnergiaInsuficienteError` real!
 * - Log de combate bilíngue reagindo instantaneamente à Lente Felina ↔ Humana.
 */
export class DockComandosView {
  private readonly _opcoes: OpcoesDockComandosView;
  private readonly _root: HTMLElement;
  private readonly _miniCard: HTMLElement;
  private readonly _acoesArea: HTMLElement;
  private readonly _logDual: HTMLElement;

  constructor(opcoes: OpcoesDockComandosView) {
    this._opcoes = opcoes;

    this._miniCard = criarEl("div", {
      classe: "jrpg-panel",
      attrs: {
        style: "padding:0.45rem 0.55rem;display:flex;align-items:center;gap:0.5rem;min-width:0;height:100%;",
      },
    });

    this._acoesArea = criarEl("div", {
      attrs: { style: "display:flex;flex-direction:column;gap:0.35rem;min-width:0;" },
    });

    const dock = criarEl("div", {
      classe: "dock-comandos",
      filhos: [this._miniCard, this._acoesArea],
    });

    this._logDual = criarEl("aside", {
      classe: "log-dual",
      attrs: { "aria-label": "Registro de combate", "aria-live": "polite" },
    });

    this._root = criarEl("footer", {
      classe: "batalha-rodape",
      filhos: [dock, this._logDual],
    });
  }

  public get elemento(): HTMLElement {
    return this._root;
  }

  public atualizar(
    batalha: ModoBatalha,
    lente: LentePercepcao,
    modoAlvo: ModoAlvoArena,
    ocupado: boolean
  ): void {
    const ator = batalha.gatoDaVez;
    this.atualizarMiniCard(ator);
    this.atualizarAcoes(batalha, ator, modoAlvo, ocupado);
    this.atualizarLog(batalha, lente);
  }

  private atualizarMiniCard(ator: Gato | null): void {
    this._miniCard.replaceChildren();
    if (!ator) {
      this._miniCard.appendChild(
        criarEl("span", { texto: "Batalha encerrada", attrs: { style: "font-size:0.8rem;" } })
      );
      return;
    }

    const img = document.createElement("img");
    img.src = assetResolver.obterUrlRetratoHeroi(ator.spriteVarianteId);
    img.alt = ator.nome;
    img.className = "pixel-art";
    img.style.width = "58px";
    img.style.height = "58px";
    img.style.borderRadius = "4px";
    img.style.border = "2px solid var(--gold-jrpg)";
    img.style.background = "var(--portrait-bg)";
    img.style.flexShrink = "0";
    img.style.objectFit = "contain";

    const cargas = ator.indicadorCargas;
    const textoCarga = cargas
      ? cargas.tipo === "tampa"
        ? ` · 🛡️${cargas.atual}/${cargas.maximo}`
        : ` · 🐟${cargas.atual}/${cargas.maximo}`
      : "";

    const info = criarEl("div", {
      attrs: { style: "min-width:0;flex:1;font-size:0.74rem;line-height:1.25;" },
      filhos: [
        criarEl("div", {
          texto: ator.nome,
          attrs: { style: "font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;" },
          titulo: ator.nome,
        }),
        criarEl("div", {
          texto: ator.classeNome,
          attrs: {
            style:
              "font-size:0.66rem;color:var(--text-secondary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;",
          },
        }),
        criarEl("div", {
          classe: "font-mono tabular-nums",
          texto: `HP ${ator.vida}/${ator.vidaMaxima}`,
          attrs: { style: "font-weight:700;margin-top:2px;color:var(--heal);" },
        }),
        criarEl("div", {
          classe: "font-mono tabular-nums",
          texto: `🐾 ${ator.pontosHabilidade}/${ator.pontosHabilidadeMaximos}${textoCarga}`,
          attrs: { style: "font-size:0.68rem;color:var(--gold-jrpg);font-weight:700;" },
        }),
        criarEl("div", {
          texto: ator.posicao === "infantaria" ? "🛡️ Infantaria" : "🏹 Retaguarda",
          attrs: { style: "font-size:0.64rem;color:var(--text-muted);" },
        }),
      ],
    });

    this._miniCard.append(img, info);
  }

  private atualizarAcoes(
    batalha: ModoBatalha,
    ator: Gato | null,
    modoAlvo: ModoAlvoArena,
    ocupado: boolean
  ): void {
    this._acoesArea.replaceChildren();

    if (batalha.encerrada) {
      this._acoesArea.appendChild(
        criarEl("div", {
          classe: "font-display",
          texto: `🏆 Vitória: ${batalha.esquadraoVencedor?.nome ?? "—"}!`,
          attrs: { style: "color:var(--gold-jrpg);font-size:0.95rem;" },
        })
      );
      return;
    }

    if (!ator) return;

    if (batalha.ehTurnoDeIA()) {
      this._acoesArea.appendChild(
        criarEl("div", {
          classe: "jrpg-panel",
          attrs: {
            style: "padding:0.75rem 1rem;display:flex;align-items:center;justify-content:space-between;gap:0.5rem;",
          },
          filhos: [
            criarEl("strong", {
              texto: `🤖 Turno da IA — ${ator.nome} está decidindo a jogada...`,
              attrs: { style: "font-size:0.86rem;" },
            }),
            criarEl("span", {
              classe: "badge-pill",
              texto: "Dica: [V] acelera · [Espaço] pula cut-in",
            }),
          ],
        })
      );
      return;
    }

    if (ocupado) {
      this._acoesArea.appendChild(
        criarEl("div", {
          classe: "jrpg-panel",
          attrs: { style: "padding:0.75rem 1rem;font-size:0.84rem;" },
          texto: "✨ Executando ação... (clique no cut-in ou pressione Espaço para pular)",
        })
      );
      return;
    }

    // Sub-menu de seleção de alvo / cenário / reposicionamento
    if (modoAlvo === "atacar" || modoAlvo === "especial") {
      const textoGuia =
        modoAlvo === "especial" && ator.especialAceitaAliado
          ? `⭐ ${ator.nomeHabilidadeEspecial}: clique em um ALIADO (curar) ou INIMIGO (Miar Sagrado) · Setas + Enter`
          : modoAlvo === "especial"
            ? `⭐ ${ator.nomeHabilidadeEspecial}: clique em um INIMIGO no palco (alvos cobertos exibem aviso POO!) · Setas + Enter`
            : "⚔️ Atacar: clique em um INIMIGO no palco (alvos cobertos ou caídos mostram regra POO!) · Setas + Enter";
      this._acoesArea.append(
        criarEl("div", {
          attrs: { style: "display:flex;align-items:center;justify-content:space-between;gap:0.5rem;" },
          filhos: [
            criarEl("strong", { texto: textoGuia, attrs: { style: "font-size:0.8rem;color:var(--gold-jrpg);" } }),
            criarBotao("Cancelar [Esc]", "btn btn-secondary btn-sm", this._opcoes.onCancelarModo),
          ],
        })
      );
    } else if (modoAlvo === "explorar") {
      const periodo = batalha.terreno.periodoAtual;
      const botoes = batalha.terreno.elementos.map((el) => {
        const disp = el.estaDisponivel(periodo);
        const btn = criarEl("button", {
          classe: `btn btn-sm ${disp ? "btn-primary" : "btn-secondary btn-esmaecido"}`,
          attrs: { type: "button", title: el.descricao },
          filhos: [
            criarIconePixel("cenario", el.id, 18, el.nome),
            criarEl("span", {
              texto: `${el.nome}${el.usosRestantes !== null ? ` (${el.usosRestantes}x)` : disp ? "" : " (Só Dia)"}`,
            }),
          ],
        });
        btn.addEventListener("click", () => this._opcoes.onEscolherElemento(el.id));
        return btn;
      });
      this._acoesArea.append(
        criarEl("div", {
          attrs: { style: "display:flex;align-items:center;justify-content:space-between;gap:0.4rem;" },
          filhos: [
            criarEl("strong", {
              texto: "🌳 Clique no pin brilhando no cenário ou escolha abaixo:",
              attrs: { style: "font-size:0.78rem;color:var(--gold-jrpg);" },
            }),
            criarBotao("Voltar [Esc]", "btn btn-secondary btn-sm", this._opcoes.onCancelarModo),
          ],
        }),
        criarEl("div", {
          attrs: { style: "display:flex;flex-wrap:wrap;gap:0.4rem;" },
          filhos: botoes,
        })
      );
      return;
    } else if (modoAlvo === "reposicionar") {
      const lado = batalha.obterLadoDoGato(ator.id);
      const esq = lado === "A" ? batalha.esquadraoA : batalha.esquadraoB;
      const outraLinha = ator.posicao === "infantaria" ? "retaguarda" : "infantaria";
      const naOutra = esq.listarLinha(outraLinha, true);
      const botoes: HTMLElement[] =
        naOutra.length >= 2
          ? naOutra.map((al) =>
              criarBotao(`⇄ Trocar com ${al.nome}`, "btn btn-primary btn-sm", () =>
                this._opcoes.onEscolherAliadoTroca(al.id)
              )
            )
          : [
              criarBotao(`⇄ Mover para ${outraLinha}`, "btn btn-primary btn-sm", () =>
                this._opcoes.onEscolherAliadoTroca(undefined)
              ),
            ];
      this._acoesArea.append(
        criarEl("div", {
          attrs: { style: "display:flex;align-items:center;justify-content:space-between;gap:0.4rem;" },
          filhos: [
            criarEl("strong", {
              texto: "⇄ Escolha com quem trocar de fileira (NÃO consome o turno!):",
              attrs: { style: "font-size:0.78rem;color:var(--gold-jrpg);" },
            }),
            criarBotao("Voltar [Esc]", "btn btn-secondary btn-sm", this._opcoes.onCancelarModo),
          ],
        }),
        criarEl("div", {
          attrs: { style: "display:flex;flex-wrap:wrap;gap:0.4rem;" },
          filhos: botoes,
        })
      );
      return;
    }

    // Grade principal 3×2 de ações
    const ganhoCochilo =
      ator.raca.peculiaridade.pontosCochiloDaTarde ?? Gato.GANHO_PONTOS_COCHILO_DA_TARDE;
    const ladoAtor = batalha.obterLadoDoGato(ator.id);
    const repoGratis = batalha.proximoReposicionarEhGratis(ladoAtor);
    const podeEspecial = ator.especialPronto;
    const podeReposicionar = repoGratis || ator.pontosHabilidade >= 1;

    const grid = criarEl("div", {
      classe: "dock-acoes-grid",
      filhos: [
        criarBotao("[1] ⚔️ Atacar (+1 🐾)", "btn btn-primary btn-sm", () =>
          this._opcoes.onEscolherAcao("ATACAR")
        ),
        criarBotao(
          `[2] ⭐ ${ator.nomeHabilidadeEspecial.split(" ").slice(0, 2).join(" ")} (${ator.custoPontosEspecial} 🐾)`,
          `btn btn-sm ${podeEspecial ? "btn-primary" : "btn-secondary btn-esmaecido"}`,
          () => this._opcoes.onEscolherAcao("ESPECIAL"),
          {
            titulo: podeEspecial
              ? `${ator.nomeHabilidadeEspecial}: ${ator.descricaoHabilidadeEspecial}`
              : `Precisa de ${ator.custoPontosEspecial} Pontos de Garra (clique para ver EnergiaInsuficienteError!)`,
          }
        ),
        criarBotao(
          ator.raca.peculiaridade.afiarGarrasSemEscudo
            ? "[3] 🔥 Afiar (+2 🐾)"
            : "[3] 🛡️ Afiar (+2 🐾 + Escudo)",
          "btn btn-secondary btn-sm",
          () => this._opcoes.onEscolherAcao("AFIAR_GARRAS")
        ),
        criarBotao(
          `[4] 💤 Cochilo (+${ganhoCochilo} 🐾)`,
          "btn btn-secondary btn-sm",
          () => this._opcoes.onEscolherAcao("COCHILO_DA_TARDE"),
          {
            titulo:
              ganhoCochilo === 2
                ? "Vira-Lata dorme de olho aberto: gera +2 Pontos de Garra!"
                : "Recupera +3 Pontos de Garra (+ cura extra se Persa/Dia/Relíquia).",
          }
        ),
        criarBotao("[5] 🌳 Cenário", "btn btn-secondary btn-sm", () =>
          this._opcoes.onEscolherAcao("EXPLORAR_CENARIO")
        ),
        criarBotao(
          repoGratis ? "[6] ⇄ Mover (GRÁTIS!)" : "[6] ⇄ Mover (1 🐾)",
          `btn btn-sm ${podeReposicionar ? "btn-secondary" : "btn-secondary btn-esmaecido"}`,
          () => this._opcoes.onEscolherAcao("REPOSICIONAR"),
          { titulo: "Alterna Infantaria ↔ Retaguarda sem gastar o turno!" }
        ),
      ],
    });

    this._acoesArea.appendChild(grid);
  }

  private atualizarLog(batalha: ModoBatalha, lente: LentePercepcao): void {
    const recentes = batalha.historico.slice(-18).reverse();
    this._logDual.replaceChildren();
    if (recentes.length === 0) {
      this._logDual.appendChild(
        criarEl("div", {
          texto: `📍 ${batalha.terreno.nome} — ${batalha.terreno.regraResumo}`,
          attrs: { style: "color:var(--text-secondary);" },
        })
      );
      return;
    }

    recentes.forEach((ev, idx) => {
      const texto = lente === "humana" && ev.mensagemHumana ? ev.mensagemHumana : ev.mensagem;
      const item = criarEl("div", {
        texto,
        attrs: {
          style: `padding:2px 4px;border-radius:3px;line-height:1.3;${
            idx === 0
              ? "background:rgba(245,185,66,0.16);font-weight:700;border-left:3px solid var(--gold-jrpg);"
              : "opacity:0.86;"
          }`,
        },
      });
      this._logDual.appendChild(item);
    });
  }

  public destruir(): void {
    this._root.remove();
  }
}
