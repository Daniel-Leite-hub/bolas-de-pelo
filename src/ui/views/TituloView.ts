import type { GerenciadorJogo } from "../../application/GerenciadorJogo";
import type { LentePercepcao } from "../../domain/types/CombateTypes";
import { assetResolver } from "../AssetResolver";
import type { IControladorAudio } from "../audio/AudioTypes";
import { criarBotao, criarEl, type RotaApp } from "../components/DomUtils";
import type { ToastService } from "../components/ToastService";

export interface OpcoesTituloView {
  readonly jogo: GerenciadorJogo;
  readonly audio: IControladorAudio;
  readonly toast: ToastService;
  readonly obterLente: () => LentePercepcao;
  readonly onAlternarLente: () => void;
  readonly temCampanhaAtiva: boolean;
  readonly resumoCampanha?: string;
  readonly onNovaCampanha: () => void;
  readonly onContinuarCampanha: () => void;
  readonly onNavegar: (rota: RotaApp) => void;
  readonly onElencoAlterado: () => void;
}

/**
 * Tela Título com Key Art 1280×720 (`tela-inicial.png` + fallback `mapa-bairro-topdown.png`),
 * entrada direta para Campanha DQ3, 4 modos paralelos, Meus Gatos, Ranking e 1-clique Elenco Demo.
 */
export function criarTituloView(opcoes: OpcoesTituloView): {
  readonly elemento: HTMLElement;
  readonly destruir: () => void;
} {
  const { jogo, audio, toast } = opcoes;
  const lente = opcoes.obterLente();

  const bg = document.createElement("img");
  bg.className = "titulo-bg-img pixel-art";
  bg.src = assetResolver.obterUrlVinheta("tela-inicial");
  bg.alt = "Bolas de Pelo: Guerra dos Becos";
  bg.onerror = () => {
    bg.onerror = null;
    bg.src = assetResolver.obterUrlCenario("mapa-bairro-topdown");
  };

  const barraTopo = criarEl("div", {
    attrs: {
      style:
        "position:relative;z-index:2;width:min(1180px,100%);display:flex;justify-content:space-between;align-items:center;gap:0.5rem;flex-wrap:wrap;",
    },
    filhos: [
      criarEl("span", {
        classe: "badge-pill badge-pill--gold",
        texto: `🐾 ${jogo.listarGatos().length} gato(s) · 🏅 ${jogo.obterTitulosDesbloqueados().length}/16 títulos`,
      }),
      criarEl("div", {
        attrs: { style: "display:flex;gap:0.4rem;" },
        filhos: [
          criarBotao(
            lente === "felina" ? "✨ Lente Felina" : "🏠 Lente Humana",
            "btn btn-secondary btn-sm",
            () => opcoes.onAlternarLente()
          ),
          criarBotao(
            audio.obterEstado().mudo ? "🔇 Mudo" : "🔊 Som",
            "btn btn-secondary btn-sm",
            () => {
              audio.alternarMudo();
              opcoes.onElencoAlterado();
            }
          ),
        ],
      }),
    ],
  });

  const logoWrap = criarEl("div", {
    classe: "titulo-logo-wrap",
    filhos: [
      criarEl("h1", { classe: "titulo-logo", texto: "BOLAS DE PELO" }),
      criarEl("div", {
        classe: "titulo-subtitulo",
        texto:
          lente === "felina"
            ? "⚔️ GUERRA DOS BECOS — A Crônica Épica da Luz de Poste"
            : "🏠 GUERRA DOS BECOS — 15 minutinhos de confusão antes do jantar",
      }),
    ],
  });

  const ctasPrincipais: HTMLElement[] = [];
  if (opcoes.temCampanhaAtiva) {
    ctasPrincipais.push(
      criarBotao(
        `▶ Continuar Campanha${opcoes.resumoCampanha ? ` (${opcoes.resumoCampanha})` : ""}`,
        "btn btn-primary btn-lg",
        () => opcoes.onContinuarCampanha()
      ),
      criarBotao("🗺️ Nova Campanha", "btn btn-secondary btn-lg", () => opcoes.onNovaCampanha())
    );
  } else {
    ctasPrincipais.push(
      criarBotao("🗺️ Iniciar Campanha da Cidade", "btn btn-primary btn-lg", () =>
        opcoes.onNovaCampanha()
      )
    );
  }

  const demoBtn = criarBotao("✨ Carregar Elenco Demo (6×6)", "btn btn-heal btn-sm", () => {
    const add = jogo.carregarElencoDemo();
    audio.tocarSfx("sfx_ui_confirmar");
    if (add.length > 0) {
      toast.sucesso(
        "Elenco Demo carregado!",
        `${add.length} gato(s) adicionados cobrindo todas as 6 Raças × 6 Jobs.`
      );
    } else {
      toast.info("Elenco Demo já presente", "Todos os 6 gatos de demonstração já estão no elenco!");
    }
    opcoes.onElencoAlterado();
  });

  const menuPanel = criarEl("div", {
    classe: "jrpg-panel jrpg-panel--hud titulo-menu-wrap",
    attrs: { style: "padding:1rem 1.15rem;display:flex;flex-direction:column;gap:0.75rem;" },
    filhos: [
      criarEl("div", {
        attrs: { style: "display:flex;justify-content:center;gap:0.65rem;flex-wrap:wrap;" },
        filhos: ctasPrincipais,
      }),
      criarEl("div", {
        classe: "titulo-menu-grid",
        filhos: [
          criarBotao("⚔️ Duelo 1v1", "btn btn-secondary", () => opcoes.onNavegar("duelo")),
          criarBotao("🏰 Desafios (5)", "btn btn-secondary", () => opcoes.onNavegar("desafios")),
          criarBotao("🎮 Minigames (6)", "btn btn-secondary", () => opcoes.onNavegar("minigames")),
          criarBotao("👥 Multiplayer", "btn btn-secondary", () => opcoes.onNavegar("multiplayer")),
        ],
      }),
      criarEl("div", {
        attrs: {
          style: "display:flex;justify-content:center;align-items:center;gap:0.55rem;flex-wrap:wrap;",
        },
        filhos: [
          criarBotao("🐱 Meus Gatos", "btn btn-ghost btn-sm", () => opcoes.onNavegar("meus-gatos")),
          criarBotao("🏆 Ranking & Medalhas", "btn btn-ghost btn-sm", () =>
            opcoes.onNavegar("ranking")
          ),
          demoBtn,
        ],
      }),
      criarEl("div", {
        texto: "IFPI / ADS — POO · 100% TypeScript + Pixel Art 32-bit + Web Audio · Offline-First",
        attrs: { style: "font-size:0.72rem;color:var(--surface-hud-muted);" },
      }),
    ],
  });

  const root = criarEl("section", {
    classe: "titulo-view",
    filhos: [bg, criarEl("div", { classe: "titulo-vinheta" }), barraTopo, logoWrap, menuPanel],
  });

  return {
    elemento: root,
    destruir: () => root.remove(),
  };
}
