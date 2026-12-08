import type { GerenciadorJogo } from "../../application/GerenciadorJogo";
import type { CodigoPetiscoReliquia } from "../../domain/items/PetiscoReliquia";
import {
  CATALOGO_DESAFIOS,
  type DefinicaoDesafioTatico,
  type ModoDesafiosTaticos,
} from "../../domain/modes/ModoDesafiosTaticos";
import type { LentePercepcao, PosicaoFormacao } from "../../domain/types/CombateTypes";
import { assetResolver } from "../AssetResolver";
import type { IControladorAudio } from "../audio/AudioTypes";
import { criarCardGato } from "../components/CardGato";
import {
  criarBotao,
  criarEl,
  criarIconePixel,
  obterNomeTerreno,
  rotuloPeriodo,
} from "../components/DomUtils";
import { abrirModalBase } from "../components/ModalBase";
import { abrirModalFormacaoLivre } from "../components/ModalFormacaoArtefatos";
import type { ToastService } from "../components/ToastService";

export interface OpcoesDesafiosView {
  readonly jogo: GerenciadorJogo;
  readonly audio: IControladorAudio;
  readonly toast: ToastService;
  readonly obterLente: () => LentePercepcao;
  readonly onIniciarDesafio: (desafio: ModoDesafiosTaticos) => void;
}

/**
 * Tela **Desafios Táticos — 5 Provas do Beco** (todas liberadas desde o início,
 * Rank `S/A/B` `48×48`, *Time Recomendado* 1-clique ou *Montar Meu Esquadrão*).
 */
let reliquiasDesafiosSessao: CodigoPetiscoReliquia[] = [];

export function criarDesafiosView(opcoes: OpcoesDesafiosView): {
  readonly elemento: HTMLElement;
  readonly destruir: () => void;
} {
  const { jogo, audio, toast, obterLente } = opcoes;
  const lente = obterLente();
  let reliquiasGlobais: CodigoPetiscoReliquia[] = [...reliquiasDesafiosSessao];

  const btnArtefatosHeader = criarBotao("", "btn btn-secondary btn-sm", async () => {
    const res = await abrirModalFormacaoLivre({
      titulo: "🍖 Artefatos dos Desafios",
      subtitulo: "Escolha quais artefatos equipar ao iniciar qualquer Prova do Beco (modo livre).",
      clonesPreview: [],
      reliquiasIniciais: reliquiasGlobais,
      lente,
      audio,
      toast,
      abaInicial: "artefatos",
      permitirEditarFormacao: false,
      textoConfirmar: "Salvar Artefatos",
    });
    if (res.confirmado) {
      reliquiasGlobais = [...res.reliquiasCodigos];
      atualizarBtnArtefatosHeader();
    }
  });

  const atualizarBtnArtefatosHeader = (): void => {
    reliquiasDesafiosSessao = [...reliquiasGlobais];
    btnArtefatosHeader.textContent = `🍖 Artefatos (${reliquiasGlobais.length}/6)`;
  };
  atualizarBtnArtefatosHeader();

  const abrirPreparoRecomendado = async (def: DefinicaoDesafioTatico): Promise<void> => {
    const clones = def.criarTimeRecomendado(Math.random);
    const res = await abrirModalFormacaoLivre({
      titulo: `🛡️ Preparar — ${def.titulo}`,
      subtitulo: "Ajuste a formação 2×2 do Time Recomendado e equipe artefatos antes da prova.",
      clonesPreview: clones,
      reliquiasIniciais: reliquiasGlobais,
      lente,
      audio,
      toast,
      textoConfirmar: "⚔️ Iniciar Prova!",
    });
    if (!res.confirmado) return;
    reliquiasGlobais = [...res.reliquiasCodigos];
    atualizarBtnArtefatosHeader();
    try {
      const desafio = jogo.iniciarDesafioTatico(def.codigo, undefined, undefined, {
        posicoesPorGato: res.posicoes,
        reliquiasCodigos: res.reliquiasCodigos,
      });
      audio.tocarSfx("sfx_ui_confirmar");
      opcoes.onIniciarDesafio(desafio);
    } catch (err) {
      toast.exibirErro(err);
    }
  };

  const abrirSeletorTime = (def: DefinicaoDesafioTatico): void => {
    const lista = jogo.listarGatos();
    if (lista.length === 0) {
      jogo.carregarElencoDemo();
    }
    const elenco = jogo.listarGatos();
    let ordemSelecionados: number[] = elenco
      .slice(0, def.tamanhoEsquadraoJogador)
      .map((g) => g.id);
    let posicoesCustom = new Map<number, PosicaoFormacao>();
    let reliquiasProva: CodigoPetiscoReliquia[] = [...reliquiasGlobais];
    const cleanups: (() => void)[] = [];
    const grid = criarEl("div", { classe: "gatos-lista" });
    const contador = criarEl("div", {
      attrs: { style: "font-size:0.84rem;font-weight:700;" },
    });
    const btnFormacaoModal = criarBotao("", "btn btn-secondary", async () => {
      if (ordemSelecionados.length === 0) {
        toast.info("Selecione ao menos 1 gato", "Escolha os gatos antes de ajustar a formação.");
        return;
      }
      if (ordemSelecionados.length > def.tamanhoEsquadraoJogador) {
        toast.info(
          `Máximo de ${def.tamanhoEsquadraoJogador} gato(s)`,
          "Remova o excesso para pré-visualizar a formação 2×2."
        );
        return;
      }
      const clones = ordemSelecionados.map((id) => {
        const clone = jogo.clonarGatoDoElenco(id);
        const pos = posicoesCustom.get(id);
        if (pos) clone.posicao = pos;
        return clone;
      });
      const res = await abrirModalFormacaoLivre({
        titulo: `🛡️ Formação & Artefatos — ${def.titulo}`,
        subtitulo: "Organize Infantaria/Retaguarda e equipe artefatos para esta prova.",
        clonesPreview: clones,
        reliquiasIniciais: reliquiasProva,
        lente,
        audio,
        toast,
      });
      if (res.confirmado) {
        ordemSelecionados = [...res.ordemIds];
        posicoesCustom = new Map(res.posicoes);
        reliquiasProva = [...res.reliquiasCodigos];
        reliquiasGlobais = [...res.reliquiasCodigos];
        atualizarBtnArtefatosHeader();
        renderGrid();
      }
    });

    const renderGrid = (): void => {
      while (cleanups.length > 0) cleanups.pop()?.();
      grid.replaceChildren();
      contador.textContent = `Selecionados: ${ordemSelecionados.length} / máx. ${def.tamanhoEsquadraoJogador} gato(s) · 🍖 ${reliquiasProva.length} artefato(s)`;
      btnFormacaoModal.textContent = `🛡️ Formação & Artefatos (${reliquiasProva.length})`;
      for (const g of elenco) {
        const sel = ordemSelecionados.includes(g.id);
        const posAtual = posicoesCustom.get(g.id);
        const card = criarCardGato(g, {
          variante: "compacto",
          selecionado: sel,
          ...(sel && posAtual
            ? { badgeExtra: posAtual === "infantaria" ? "🛡️ Frente" : "🏹 Fundo" }
            : {}),
          onClick: () => {
            if (sel) {
              ordemSelecionados = ordemSelecionados.filter((x) => x !== g.id);
              posicoesCustom.delete(g.id);
            } else {
              ordemSelecionados = [...ordemSelecionados, g.id]; // permite testar BatalhaInvalidaError se passar do limite!
            }
            audio.tocarSfx("sfx_ui_clique");
            renderGrid();
          },
        });
        cleanups.push(card.destruir);
        grid.appendChild(card.elemento);
      }
    };

    renderGrid();

    const modal = abrirModalBase({
      titulo: `Montar Esquadrão — ${def.titulo}`,
      subtitulo: `Escolha de 1 até ${def.tamanhoEsquadraoJogador} gato(s) e ajuste formação e artefatos.`,
      tamanho: "lg",
      conteudo: [contador, grid],
      rodape: [
        criarBotao("Cancelar", "btn btn-ghost", () => modal.fechar()),
        btnFormacaoModal,
        criarBotao("⚔️ Iniciar Prova!", "btn btn-primary", () => {
          try {
            if (ordemSelecionados.length === 0) {
              toast.info("Selecione ao menos 1 gato", "Marque um gato para iniciar a prova.");
              return;
            }
            const desafio = jogo.iniciarDesafioTatico(
              def.codigo,
              ordemSelecionados,
              undefined,
              {
                ...(posicoesCustom.size > 0 ? { posicoesPorGato: posicoesCustom } : {}),
                ...(reliquiasProva.length > 0 ? { reliquiasCodigos: reliquiasProva } : {}),
              }
            );
            audio.tocarSfx("sfx_ui_confirmar");
            modal.fechar();
            opcoes.onIniciarDesafio(desafio);
          } catch (err) {
            toast.exibirErro(err);
          }
        }),
      ],
      onFechar: () => {
        while (cleanups.length > 0) cleanups.pop()?.();
      },
    });
  };

  const totalRankS = CATALOGO_DESAFIOS.filter(
    (d) => jogo.obterMelhorRankDesafio(d.codigo) === "S"
  ).length;

  const grid = criarEl("div", {
    classe: "desafios-grid",
    filhos: CATALOGO_DESAFIOS.map((def) => {
      const melhor = jogo.obterMelhorRankDesafio(def.codigo);
      const capa = document.createElement("img");
      capa.src = assetResolver.obterUrlCenario(def.codigoTerreno);
      capa.alt = def.titulo;
      capa.className = "minigame-card__cover pixel-art";

      return criarEl("article", {
        classe: "jrpg-panel minigame-card",
        filhos: [
          capa,
          criarEl("div", {
            classe: "minigame-card__body",
            filhos: [
              criarEl("div", {
                attrs: { style: "display:flex;justify-content:space-between;align-items:center;gap:0.4rem;" },
                filhos: [
                  criarEl("div", {
                    filhos: [
                      criarEl("span", {
                        classe: `badge-pill ${def.nivel === 5 ? "badge-pill--debuff" : "badge-pill--gold"}`,
                        texto: `Nível ${def.nivel} · ${def.dificuldade}`,
                      }),
                      criarEl("h2", {
                        classe: "font-display",
                        texto: def.titulo,
                        attrs: { style: "font-size:0.9rem;margin-top:0.25rem;" },
                      }),
                    ],
                  }),
                  melhor
                    ? criarIconePixel("ranks", melhor, 44, `Melhor Rank ${melhor}`)
                    : criarEl("span", { classe: "badge-pill", texto: "Sem Rank" }),
                ],
              }),
              criarEl("div", {
                attrs: { style: "display:flex;gap:0.3rem;flex-wrap:wrap;" },
                filhos: [
                  criarEl("span", {
                    classe: "badge-pill",
                    texto: `📍 ${obterNomeTerreno(def.codigoTerreno, lente)}`,
                  }),
                  criarEl("span", { classe: "badge-pill", texto: rotuloPeriodo(def.periodoInicial) }),
                  criarEl("span", {
                    classe: "badge-pill badge-pill--shield",
                    texto: `Time: até ${def.tamanhoEsquadraoJogador}`,
                  }),
                  def.limiteRodadas
                    ? criarEl("span", {
                        classe: "badge-pill badge-pill--danger",
                        texto: `⏱ Máx. ${def.limiteRodadas}r`,
                      })
                    : null,
                  def.inimigosComecamComPontosCheios
                    ? criarEl("span", {
                        classe: "badge-pill badge-pill--fury",
                        texto: "⚡ Inimigos c/ Garra cheia",
                      })
                    : null,
                ],
              }),
              criarEl("p", { texto: def.descricao, attrs: { style: "font-size:0.8rem;line-height:1.45;" } }),
              criarEl("p", {
                texto: `💡 ${def.dicaTatica}`,
                attrs: { style: "font-size:0.75rem;color:var(--text-secondary);" },
              }),
              criarEl("div", {
                attrs: {
                  style: "font-size:0.72rem;color:var(--gold-jrpg);font-weight:700;margin-top:auto;",
                },
                texto: `Meta Rank S: 0 caídos e ≤ ${def.alvoRodadasRankS} rodadas`,
              }),
              criarEl("div", {
                attrs: { style: "display:flex;gap:0.4rem;flex-wrap:wrap;margin-top:0.25rem;" },
                filhos: [
                  criarBotao("⚡ Time Recomendado", "btn btn-primary btn-sm", () => {
                    audio.tocarSfx("sfx_ui_confirmar");
                    opcoes.onIniciarDesafio(
                      jogo.iniciarDesafioTatico(def.codigo, undefined, undefined, {
                        ...(reliquiasGlobais.length > 0
                          ? { reliquiasCodigos: reliquiasGlobais }
                          : {}),
                      })
                    );
                  }),
                  criarBotao("🐱 Meu Esquadrão", "btn btn-secondary btn-sm", () =>
                    abrirSeletorTime(def)
                  ),
                  criarBotao(
                    "🛡️",
                    "btn btn-ghost btn-sm",
                    () => void abrirPreparoRecomendado(def),
                    {
                      titulo: "Ajustar formação 2×2 e artefatos do Time Recomendado",
                      ariaLabel: `Ajustar formação e artefatos de ${def.titulo}`,
                    }
                  ),
                ],
              }),
            ],
          }),
        ],
      });
    }),
  });

  const root = criarEl("section", {
    classe: "view-container",
    filhos: [
      criarEl("div", {
        classe: "view-header",
        filhos: [
          criarEl("div", {
            filhos: [
              criarEl("h1", { classe: "view-header__title", texto: "🏰 Desafios Táticos (5 Provas)" }),
              criarEl("p", {
                classe: "view-header__subtitle",
                texto: "Todas as 5 Provas do Beco liberadas desde o início — incl. Don Bigode Fase 2 na Prova 5!",
              }),
            ],
          }),
          criarEl("div", {
            attrs: { style: "display:flex;align-items:center;gap:0.45rem;flex-wrap:wrap;" },
            filhos: [
              btnArtefatosHeader,
              criarEl("span", {
                classe: "badge-pill badge-pill--gold",
                texto: `👑 Grão-Mestre dos Telhados: ${totalRankS}/5 Rank S`,
              }),
            ],
          }),
        ],
      }),
      grid,
    ],
  });

  return {
    elemento: root,
    destruir: () => root.remove(),
  };
}
