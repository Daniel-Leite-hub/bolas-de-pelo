import {
  obterNpcPorId,
  SessaoDialogo,
  type CenaNarrativa,
  type ContextoInterpolacaoDialogo,
  type EfeitoOpcaoDialogo,
  type FalaDialogo,
  type TemaMolduraNpc,
} from "../../domain/narrative";
import type { LentePercepcao, PeriodoDia } from "../../domain/types/CombateTypes";
import { assetResolver } from "../AssetResolver";
import type { IControladorAudio } from "../audio/AudioTypes";
import { FabricaSvgVfx } from "../vfx/FabricaSvgVfx";
import {
  criarBotao,
  criarEl,
  ehCodigoSfxValido,
  parsearSvgConfiavel,
  prefersReducedMotion,
} from "./DomUtils";

export interface OpcoesCaixaDialogo {
  readonly cena: CenaNarrativa;
  readonly contexto?: ContextoInterpolacaoDialogo;
  readonly obterLente: () => LentePercepcao;
  readonly onAlternarLente?: () => void;
  readonly periodo?: PeriodoDia;
  readonly audio?: IControladorAudio;
  readonly modoVipModal?: boolean;
  readonly oncinhaReveladoGlobal?: boolean;
  readonly onFalaExibida?: (fala: FalaDialogo, indice: number, sessao: SessaoDialogo) => void;
  readonly onOpcaoEscolhida?: (opcaoId: string, efeito: EfeitoOpcaoDialogo) => void;
  readonly mostrarBotaoPular?: boolean;
}

export interface ResultadoCaixaDialogo {
  readonly escolhas: readonly string[];
  readonly ultimoEfeito: EfeitoOpcaoDialogo | null;
  readonly pulado: boolean;
}

const MS_POR_CARACTERE = 22;
const INTERVALO_BLIP_CHARS = 3;

/**
 * Caixa de Diálogo JRPG bilíngue (*Lente Felina* × *Humana*) conduzida por `SessaoDialogo`
 * (Módulos `06` & `13` · 3.3):
 * - Retrato `160×160` com 5 molduras de facção ↔ polaroid; brasão SVG para o Narrador;
 * - Anti-spoiler rigoroso de **Oncinha** via `NpcBairro.obterNomeExibicao` / `obterTitulo`;
 * - Typewriter `~22ms/char` (instantâneo sob `prefers-reduced-motion`); 1º clique completa, 2º avança;
 * - Alternância de Lente inline sem reiniciar o progresso da digitação;
 * - Opções empilhadas estilo *Dragon Quest III* (`↑`/`↓` + `Enter`).
 */
export function exibirCaixaDialogo(opcoes: OpcoesCaixaDialogo): Promise<ResultadoCaixaDialogo> {
  return new Promise((resolve) => {
    const sessao = new SessaoDialogo(opcoes.cena, opcoes.contexto);
    if (sessao.estaConcluida) {
      resolve({ escolhas: [], ultimoEfeito: null, pulado: false });
      return;
    }

    const focoAnterior =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const periodo = opcoes.periodo ?? "dia";
    const reduced = prefersReducedMotion();

    opcoes.audio?.aplicarDucking(opcoes.modoVipModal ? "destaque" : "dialogo");

    let ultimoEfeito: EfeitoOpcaoDialogo | null = null;
    let timerTypewriter: ReturnType<typeof setInterval> | null = null;
    let textoCompleto = "";
    let charsVisiveis = 0;
    let falaAtual: FalaDialogo | null = null;
    let concluindo = false;
    let indiceOpcaoFocada = 0;
    let botoesOpcoes: HTMLButtonElement[] = [];

    const backdrop = criarEl("div", {
      classe: `dialogo-backdrop${opcoes.modoVipModal ? " dialogo-backdrop--modal-vip" : ""}`,
      attrs: { role: "presentation" },
    });

    const caixa = criarEl("section", {
      classe: "jrpg-panel jrpg-panel--elevated caixa-dialogo",
      attrs: {
        role: "dialog",
        "aria-modal": "true",
        "aria-label": opcoes.cena.titulo,
        "data-faccao": opcoes.modoVipModal ? "boss_vip" : "aliado_bairro",
        tabindex: "-1",
      },
    });

    const retratoBox = criarEl("div", { classe: "caixa-dialogo__retrato-box" });
    const falanteEl = criarEl("div", { classe: "caixa-dialogo__falante" });
    const papelEl = criarEl("div", { classe: "caixa-dialogo__papel" });
    const contadorEl = criarEl("span", { classe: "font-mono tabular-nums" });
    const textoEl = criarEl("p", {
      classe: "caixa-dialogo__texto",
      attrs: { "aria-live": "polite" },
    });
    const opcoesEl = criarEl("div", { classe: "caixa-dialogo__opcoes" });
    const dicaEl = criarEl("span", { texto: "Clique ou pressione Enter / Espaço para continuar ▾" });

    const btnLente = criarBotao(
      "",
      "btn btn-secondary btn-sm",
      (ev) => {
        ev.stopPropagation();
        opcoes.onAlternarLente?.();
        atualizarTextoPorTrocaDeLente();
      },
      { titulo: "Alternar Lente Felina ↔ Humana sem reiniciar a fala (L)" }
    );
    if (!opcoes.onAlternarLente) {
      btnLente.hidden = true;
    }

    const btnPular = criarBotao(
      "Pular",
      "btn btn-ghost btn-sm",
      (ev) => {
        ev.stopPropagation();
        encerrar(true);
      },
      { titulo: "Encerrar esta cena" }
    );
    if (!opcoes.mostrarBotaoPular) {
      btnPular.hidden = true;
    }

    const btnAvancar = criarBotao("Continuar ▸", "btn btn-primary btn-sm", (ev) => {
      ev.stopPropagation();
      lidarAvanco();
    });

    const topo = criarEl("div", {
      classe: "caixa-dialogo__topo",
      filhos: [
        criarEl("div", {
          filhos: [
            criarEl("div", {
              texto: opcoes.cena.titulo,
              attrs: { style: "font-size:0.7rem;color:var(--text-muted);font-weight:700;" },
            }),
            falanteEl,
            papelEl,
          ],
        }),
        criarEl("div", {
          attrs: { style: "display:flex;align-items:center;gap:0.35rem;flex-shrink:0;" },
          filhos: [contadorEl, btnLente, btnPular],
        }),
      ],
    });

    const rodape = criarEl("div", {
      classe: "caixa-dialogo__rodape",
      filhos: [dicaEl, btnAvancar],
    });

    const corpo = criarEl("div", {
      classe: "caixa-dialogo__corpo",
      filhos: [topo, textoEl, opcoesEl, rodape],
    });

    caixa.appendChild(retratoBox);
    caixa.appendChild(corpo);
    backdrop.appendChild(caixa);

    const pararTypewriter = (): void => {
      if (timerTypewriter !== null) {
        clearInterval(timerTypewriter);
        timerTypewriter = null;
      }
    };

    const encerrar = (pulado: boolean): void => {
      if (concluindo) {
        return;
      }
      concluindo = true;
      pararTypewriter();
      document.removeEventListener("keydown", aoKeydown, true);
      opcoes.audio?.aplicarDucking("nenhum");
      backdrop.remove();
      if (focoAnterior && focoAnterior.isConnected) {
        focoAnterior.focus();
      }
      resolve({
        escolhas: sessao.escolhasRealizadas,
        ultimoEfeito,
        pulado,
      });
    };

    const resolverTemaFaccao = (fala: FalaDialogo): TemaMolduraNpc => {
      if (opcoes.modoVipModal) {
        return "boss_vip";
      }
      if (fala.npcId) {
        return obterNpcPorId(fala.npcId).temaMoldura;
      }
      return "aliado_bairro";
    };

    const atualizarCabecalhoERetrato = (fala: FalaDialogo): void => {
      const lente = opcoes.obterLente();
      btnLente.textContent = lente === "felina" ? "✨ Felina" : "🏠 Humana";
      const oncinhaRevelado = Boolean(opcoes.oncinhaReveladoGlobal || fala.oncinhaRevelado);

      caixa.setAttribute("data-faccao", resolverTemaFaccao(fala));

      if (fala.npcId) {
        const npc = obterNpcPorId(fala.npcId);
        const expr = npc.resolverExpressao(fala.expressao);
        falanteEl.textContent = npc.obterNomeExibicao(lente, { oncinhaRevelado });
        const tituloCalc =
          lente === "felina"
            ? fala.tituloFelino ?? npc.obterTitulo(lente, { oncinhaRevelado })
            : oncinhaRevelado
              ? fala.tituloHumano ?? npc.obterTitulo(lente, { oncinhaRevelado })
              : npc.obterTitulo(lente, { oncinhaRevelado: false });
        papelEl.textContent = tituloCalc;

        const img = document.createElement("img");
        img.src = assetResolver.obterUrlRetratoNpc(npc.obterChaveRetrato(expr), expr);
        img.alt = falanteEl.textContent;
        img.className = `caixa-dialogo__retrato-img pixel-art retrato-expr-${expr}`;
        img.draggable = false;
        retratoBox.replaceChildren(img);
      } else {
        falanteEl.textContent = fala.falante;
        papelEl.textContent =
          lente === "felina"
            ? fala.tituloFelino ?? fala.papel
            : fala.tituloHumano ?? fala.papel;
        const svg = parsearSvgConfiavel(FabricaSvgVfx.criarBrasaoNarrador(periodo, 112));
        if (svg) {
          retratoBox.replaceChildren(svg);
        } else {
          retratoBox.replaceChildren(criarEl("span", { texto: "📜" }));
        }
      }

      contadorEl.textContent = sessao.exibindoReacao
        ? "Reação"
        : `${Math.min(sessao.indiceAtual + 1, sessao.totalFalas)}/${sessao.totalFalas}`;
    };

    const renderizarOpcoesSeProntas = (): void => {
      opcoesEl.replaceChildren();
      botoesOpcoes = [];

      const digitando = charsVisiveis < textoCompleto.length;
      const temOpcoes = sessao.temOpcoesPendentes() && Boolean(falaAtual?.opcoesResposta?.length);

      if (!digitando && temOpcoes && falaAtual?.opcoesResposta) {
        btnAvancar.hidden = true;
        dicaEl.textContent = "Escolha uma resposta (↑/↓ + Enter ou clique)";
        indiceOpcaoFocada = 0;

        falaAtual.opcoesResposta.forEach((op, idx) => {
          const btn = criarBotao(
            `${idx === 0 ? "▶ " : "• "}${op.rotulo}`,
            `btn ${idx === 0 ? "btn-primary" : "btn-secondary"} btn-sm`,
            (ev) => {
              ev.stopPropagation();
              selecionarOpcao(op.id);
            }
          );
          btn.style.justifyContent = "flex-start";
          btn.addEventListener("focus", () => {
            indiceOpcaoFocada = idx;
          });
          botoesOpcoes.push(btn);
          opcoesEl.appendChild(btn);
        });
        botoesOpcoes[0]?.focus();
      } else {
        btnAvancar.hidden = false;
        const ultima =
          !sessao.exibindoReacao &&
          !sessao.temOpcoesPendentes() &&
          sessao.indiceAtual >= sessao.totalFalas - 1;
        btnAvancar.textContent = digitando
          ? "Completar ▸"
          : opcoes.modoVipModal && ultima
            ? "ENFRENTAR! ⚔️"
            : ultima
              ? "Concluir ✓"
              : "Continuar ▸";
        dicaEl.textContent = digitando
          ? "Clique ou pressione Enter para mostrar tudo"
          : "Clique ou pressione Enter / Espaço para avançar ▾";
      }
    };

    const atualizarTextoPorTrocaDeLente = (): void => {
      if (!falaAtual) {
        return;
      }
      const lente = opcoes.obterLente();
      const estavaCompleto = charsVisiveis >= textoCompleto.length;
      const proporcao =
        textoCompleto.length > 0 ? Math.min(1, charsVisiveis / textoCompleto.length) : 1;

      atualizarCabecalhoERetrato(falaAtual);
      textoCompleto = lente === "humana" ? falaAtual.textoHumano : falaAtual.textoFelino;
      charsVisiveis = estavaCompleto
        ? textoCompleto.length
        : Math.max(1, Math.round(textoCompleto.length * proporcao));
      textoEl.textContent = textoCompleto.slice(0, charsVisiveis);
      if (estavaCompleto) {
        renderizarOpcoesSeProntas();
      }
    };

    const selecionarOpcao = (opcaoId: string): void => {
      opcoes.audio?.tocarSfx("sfx_ui_confirmar");
      const res = sessao.escolherOpcao(opcaoId);
      ultimoEfeito = res.efeito;
      opcoes.onOpcaoEscolhida?.(res.opcaoId, res.efeito);

      if (res.concluida || !res.falaAtual) {
        encerrar(false);
        return;
      }
      exibirFala(res.falaAtual);
    };

    const exibirFala = (fala: FalaDialogo): void => {
      pararTypewriter();
      falaAtual = fala;
      atualizarCabecalhoERetrato(fala);

      if (ehCodigoSfxValido(fala.sfxId)) {
        opcoes.audio?.tocarSfx(fala.sfxId);
      }

      opcoes.onFalaExibida?.(fala, sessao.indiceAtual, sessao);

      const lente = opcoes.obterLente();
      textoCompleto = lente === "humana" ? fala.textoHumano : fala.textoFelino;

      if (reduced || textoCompleto.length === 0) {
        charsVisiveis = textoCompleto.length;
        textoEl.textContent = textoCompleto;
        renderizarOpcoesSeProntas();
        return;
      }

      charsVisiveis = 0;
      textoEl.textContent = "";
      renderizarOpcoesSeProntas();

      timerTypewriter = setInterval(() => {
        if (concluindo) {
          pararTypewriter();
          return;
        }
        charsVisiveis += 1;
        textoEl.textContent = textoCompleto.slice(0, charsVisiveis);

        const ch = textoCompleto[charsVisiveis - 1] ?? "";
        if (charsVisiveis % INTERVALO_BLIP_CHARS === 0 && ch.trim().length > 0) {
          opcoes.audio?.tocarBlipNpc(fala.npcId, fala.expressao);
        }

        if (charsVisiveis >= textoCompleto.length) {
          pararTypewriter();
          renderizarOpcoesSeProntas();
        }
      }, MS_POR_CARACTERE);
    };

    const lidarAvanco = (): void => {
      if (concluindo) {
        return;
      }
      if (charsVisiveis < textoCompleto.length) {
        pararTypewriter();
        charsVisiveis = textoCompleto.length;
        textoEl.textContent = textoCompleto;
        renderizarOpcoesSeProntas();
        return;
      }
      if (sessao.temOpcoesPendentes()) {
        return;
      }

      opcoes.audio?.tocarSfx("sfx_ui_clique");
      const proxima = sessao.avancar();
      if (!proxima || sessao.estaConcluida) {
        encerrar(false);
        return;
      }
      exibirFala(proxima);
    };

    const aoKeydown = (ev: KeyboardEvent): void => {
      if (ev.key === "l" || ev.key === "L") {
        if (opcoes.onAlternarLente) {
          ev.preventDefault();
          ev.stopPropagation();
          opcoes.onAlternarLente();
          atualizarTextoPorTrocaDeLente();
        }
        return;
      }

      if (botoesOpcoes.length > 0 && charsVisiveis >= textoCompleto.length) {
        if (ev.key === "ArrowDown" || ev.key === "s" || ev.key === "S") {
          ev.preventDefault();
          ev.stopPropagation();
          indiceOpcaoFocada = (indiceOpcaoFocada + 1) % botoesOpcoes.length;
          botoesOpcoes[indiceOpcaoFocada]?.focus();
          return;
        }
        if (ev.key === "ArrowUp" || ev.key === "w" || ev.key === "W") {
          ev.preventDefault();
          ev.stopPropagation();
          indiceOpcaoFocada =
            (indiceOpcaoFocada - 1 + botoesOpcoes.length) % botoesOpcoes.length;
          botoesOpcoes[indiceOpcaoFocada]?.focus();
          return;
        }
        if (ev.key === "Enter" || ev.key === " ") {
          ev.preventDefault();
          ev.stopPropagation();
          botoesOpcoes[indiceOpcaoFocada]?.click();
          return;
        }
      }

      if (ev.key === "Enter" || ev.key === " ") {
        ev.preventDefault();
        ev.stopPropagation();
        lidarAvanco();
        return;
      }

      if (ev.key === "Escape" && opcoes.mostrarBotaoPular) {
        ev.preventDefault();
        ev.stopPropagation();
        encerrar(true);
      }
    };

    caixa.addEventListener("click", (ev) => {
      if ((ev.target as HTMLElement).closest("button")) {
        return;
      }
      lidarAvanco();
    });

    document.addEventListener("keydown", aoKeydown, true);
    document.body.appendChild(backdrop);

    const primeira = sessao.obterFalaAtual();
    if (!primeira) {
      encerrar(false);
      return;
    }
    exibirFala(primeira);
    caixa.focus();
  });
}
