import type { GerenciadorJogo } from "../../application/GerenciadorJogo";
import type { Gato } from "../../domain/entities/Gato";
import {
  LISTA_MINIGAMES,
  type CodigoMinigame,
} from "../../domain/minigames";
import type { LentePercepcao } from "../../domain/types/CombateTypes";
import { assetResolver } from "../AssetResolver";
import type { IControladorAudio } from "../audio/AudioTypes";
import { criarBotao, criarEl, criarIconePixel, obterNomeTerreno } from "../components/DomUtils";

export interface OpcoesMinigamesHubView {
  readonly jogo: GerenciadorJogo;
  readonly audio: IControladorAudio;
  readonly obterLente: () => LentePercepcao;
  readonly onJogarMinigame: (id: CodigoMinigame, protagonista: Gato) => void;
}

/**
 * Hub **Minigames do Bairro** (`3×2` cards com capas `bg-*.png` 16:9 dedicadas,
 * seletor de protagonista, recordes e barra *Lenda de Kamurobeco: X/6 Rank S*).
 */
export function criarMinigamesHubView(opcoes: OpcoesMinigamesHubView): {
  readonly elemento: HTMLElement;
  readonly destruir: () => void;
} {
  const { jogo, audio, obterLente } = opcoes;
  if (jogo.listarGatos().length === 0) {
    jogo.carregarElencoDemo();
  }
  const elenco = jogo.listarGatos();
  let idProtagonista = elenco[0]!.id;
  const lente = obterLente();

  const selProt = criarEl("select", {
    classe: "select-field",
    attrs: { style: "max-width:290px;" },
    filhos: elenco.map((g) =>
      criarEl("option", {
        texto: `${g.nome} (${g.raca.nome} · ${g.classeNome})`,
        attrs: { value: String(g.id) },
      })
    ),
  });
  selProt.value = String(idProtagonista);
  selProt.addEventListener("change", () => {
    idProtagonista = Number(selProt.value);
    audio.tocarSfx("sfx_ui_clique");
  });

  const totalRankS = LISTA_MINIGAMES.filter(
    (m) => jogo.obterRecordeMinigame(m.id)?.melhorRank === "S"
  ).length;

  const grid = criarEl("div", {
    classe: "minigames-grid",
    filhos: LISTA_MINIGAMES.map((def) => {
      const rec = jogo.obterRecordeMinigame(def.id);
      const img = document.createElement("img");
      img.src = assetResolver.obterUrlMinigameBackground(def.backgroundKey);
      img.alt = def.nomeHumano;
      img.className = "minigame-card__cover pixel-art";

      return criarEl("article", {
        classe: "jrpg-panel minigame-card",
        filhos: [
          img,
          criarEl("div", {
            classe: "minigame-card__body",
            filhos: [
              criarEl("div", {
                attrs: { style: "display:flex;justify-content:space-between;align-items:flex-start;gap:0.4rem;" },
                filhos: [
                  criarEl("div", {
                    filhos: [
                      criarEl("span", {
                        classe: "badge-pill badge-pill--shield",
                        texto: `📍 ${obterNomeTerreno(def.terreno, lente)}`,
                      }),
                      criarEl("h2", {
                        classe: "font-display",
                        texto: lente === "felina" ? def.nomeFelino : def.nomeHumano,
                        attrs: { style: "font-size:0.84rem;margin-top:0.25rem;" },
                      }),
                    ],
                  }),
                  rec
                    ? criarIconePixel("ranks", rec.melhorRank, 42, `Rank ${rec.melhorRank}`)
                    : criarEl("span", { classe: "badge-pill", texto: "Novo" }),
                ],
              }),
              criarEl("div", {
                texto: def.generoMecanico,
                attrs: { style: "font-size:0.76rem;color:var(--text-secondary);" },
              }),
              criarEl("div", {
                classe: "font-mono tabular-nums",
                texto: rec
                  ? `Recorde: ${rec.melhorPontuacao} pts · Rank ${rec.melhorRank} · ${rec.vezesJogadas}x`
                  : `Metas: A ${def.limiarRankA} · S ${def.limiarRankS}`,
                attrs: { style: "font-size:0.72rem;color:var(--gold-jrpg);font-weight:700;" },
              }),
              criarEl("div", {
                texto: `🏅 Rank S: ${def.tituloRankS}`,
                attrs: { style: "font-size:0.7rem;color:var(--text-muted);margin-top:auto;" },
              }),
              criarBotao("🎮 Jogar Agora", "btn btn-primary btn-sm", () => {
                const prot = jogo.buscarGatoOpcional(idProtagonista) ?? elenco[0]!;
                audio.tocarSfx("sfx_ui_confirmar");
                opcoes.onJogarMinigame(def.id, jogo.clonarGatoDoElenco(prot.id));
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
              criarEl("h1", { classe: "view-header__title", texto: "🎮 Minigames do Bairro (6)" }),
              criarEl("p", {
                classe: "view-header__subtitle",
                texto:
                  "Treino livre com recordes salvos (para ganhar Bônus de Pré-Luta e fechar Causos, jogue no Mapa da Campanha!).",
              }),
            ],
          }),
          criarEl("div", {
            attrs: { style: "display:flex;align-items:center;gap:0.55rem;flex-wrap:wrap;" },
            filhos: [
              criarEl("span", {
                classe: "badge-pill badge-pill--gold",
                texto: `🌟 Lenda de Kamurobeco: ${totalRankS}/6 Rank S`,
              }),
              criarEl("label", {
                attrs: { style: "display:flex;align-items:center;gap:0.35rem;font-size:0.78rem;font-weight:700;" },
                texto: "Gato:",
                filhos: [selProt],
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
