import type { GerenciadorJogo } from "../../application/GerenciadorJogo";
import type { ModoDuelo, TipoControleDuelo } from "../../domain/modes/ModoDuelo";
import { ORDEM_TERRENOS_CAMPANHA, type CodigoTerreno } from "../../domain/territories";
import type {
  CodigoEstrategiaIA,
  LentePercepcao,
  PeriodoDia,
} from "../../domain/types/CombateTypes";
import type { IControladorAudio } from "../audio/AudioTypes";
import { criarCardGato } from "../components/CardGato";
import { criarBotao, criarEl, obterNomeTerreno } from "../components/DomUtils";
import type { ToastService } from "../components/ToastService";

export interface OpcoesDueloView {
  readonly jogo: GerenciadorJogo;
  readonly audio: IControladorAudio;
  readonly toast: ToastService;
  readonly obterLente: () => LentePercepcao;
  readonly onIniciarDuelo: (duelo: ModoDuelo) => void;
  readonly onIrMeusGatos: () => void;
}

/**
 * Tela **Duelo de Muro (1v1)** com painel VS + atalho 1-clique *Luta Rápida Aleatória*.
 */
export function criarDueloView(opcoes: OpcoesDueloView): {
  readonly elemento: HTMLElement;
  readonly destruir: () => void;
} {
  const { jogo, audio, toast, obterLente } = opcoes;
  const gatos = jogo.listarGatos();
  let idA: number | null = gatos[0]?.id ?? null;
  let idB: number | null = gatos[1]?.id ?? gatos[0]?.id ?? null;
  let terreno: CodigoTerreno = "rua_das_casas";
  let periodo: PeriodoDia = "dia";
  let tipoControle: TipoControleDuelo = "vs_ia";
  let iaA: CodigoEstrategiaIA = "tatica";
  let iaB: CodigoEstrategiaIA = "tatica";

  const cleanups: (() => void)[] = [];
  const root = criarEl("section", { classe: "view-container" });

  const render = (): void => {
    while (cleanups.length > 0) cleanups.pop()?.();
    root.replaceChildren();
    const lista = jogo.listarGatos();
    const lente = obterLente();

    if (lista.length > 0 && (idA === null || !lista.some((g) => g.id === idA))) {
      idA = lista[0]!.id;
    }
    if (lista.length > 0 && (idB === null || !lista.some((g) => g.id === idB))) {
      idB = (lista[1] ?? lista[0])!.id;
    }

    const header = criarEl("div", {
      classe: "view-header",
      filhos: [
        criarEl("div", {
          filhos: [
            criarEl("h1", { classe: "view-header__title", texto: "⚔️ Duelo de Muro (1v1)" }),
            criarEl("p", {
              classe: "view-header__subtitle",
              texto: "Confronto clássico 1 contra 1 com clones seguros (não altera sua Campanha pausada!).",
            }),
          ],
        }),
        criarBotao("⚡ Luta Rápida Aleatória!", "btn btn-primary", () => {
          try {
            const sorteio = jogo.sortearLutaRapidaDuelo(tipoControle);
            audio.tocarSfx("sfx_ui_confirmar");
            opcoes.onIniciarDuelo(sorteio.duelo);
          } catch (err) {
            toast.exibirErro(err);
          }
        }),
      ],
    });

    if (lista.length < 2) {
      root.append(
        header,
        criarEl("div", {
          classe: "jrpg-panel",
          attrs: { style: "padding:1.25rem;text-align:center;display:flex;flex-direction:column;gap:0.75rem;align-items:center;" },
          filhos: [
            criarEl("p", {
              texto: "Cadastre ao menos 2 gatos (ou clique em Luta Rápida / Carregar Demo) para duelar!",
            }),
            criarEl("div", {
              attrs: { style: "display:flex;gap:0.5rem;flex-wrap:wrap;" },
              filhos: [
                criarBotao("✨ Carregar Elenco Demo (6×6)", "btn btn-primary", () => {
                  jogo.carregarElencoDemo();
                  render();
                }),
                criarBotao("🐱 Ir para Meus Gatos", "btn btn-secondary", opcoes.onIrMeusGatos),
              ],
            }),
          ],
        })
      );
      return;
    }

    const selA = criarEl("select", {
      classe: "select-field",
      filhos: lista.map((g) =>
        criarEl("option", { texto: `#${g.id} ${g.nome} (${g.classeNome})`, attrs: { value: String(g.id) } })
      ),
    });
    selA.value = String(idA);
    selA.addEventListener("change", () => {
      idA = Number(selA.value);
      audio.tocarSfx("sfx_ui_clique");
      render();
    });

    const selB = criarEl("select", {
      classe: "select-field",
      filhos: lista.map((g) =>
        criarEl("option", { texto: `#${g.id} ${g.nome} (${g.classeNome})`, attrs: { value: String(g.id) } })
      ),
    });
    selB.value = String(idB);
    selB.addEventListener("change", () => {
      idB = Number(selB.value);
      audio.tocarSfx("sfx_ui_clique");
      render();
    });

    const gatoA = lista.find((g) => g.id === idA)!;
    const gatoB = lista.find((g) => g.id === idB)!;
    const cardA = criarCardGato(gatoA, { variante: "expandido" });
    const cardB = criarCardGato(gatoB, { variante: "expandido" });
    cleanups.push(cardA.destruir, cardB.destruir);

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

    const selModo = criarEl("select", {
      classe: "select-field",
      filhos: [
        criarEl("option", { texto: "Jogador vs IA", attrs: { value: "vs_ia" } }),
        criarEl("option", { texto: "2 Jogadores Local (Hotseat)", attrs: { value: "local_2p" } }),
        criarEl("option", { texto: "Simulação IA vs IA (não conta ranking)", attrs: { value: "simulacao_ia" } }),
      ],
    });
    selModo.value = tipoControle;
    selModo.addEventListener("change", () => {
      tipoControle = selModo.value as TipoControleDuelo;
      render();
    });

    const criarSelIa = (valor: CodigoEstrategiaIA, onChange: (v: CodigoEstrategiaIA) => void) => {
      const s = criarEl("select", {
        classe: "select-field",
        filhos: [
          criarEl("option", { texto: "IA Tática", attrs: { value: "tatica" } }),
          criarEl("option", { texto: "IA Agressiva", attrs: { value: "agressiva" } }),
          criarEl("option", { texto: "IA Suporte", attrs: { value: "suporte" } }),
        ],
      });
      s.value = valor;
      s.addEventListener("change", () => onChange(s.value as CodigoEstrategiaIA));
      return s;
    };

    const configBar = criarEl("div", {
      classe: "jrpg-panel",
      attrs: {
        style:
          "padding:0.85rem;display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:0.65rem;align-items:end;",
      },
      filhos: [
        criarEl("label", { texto: "Terreno", attrs: { style: "font-size:0.78rem;font-weight:700;" }, filhos: [selTerreno] }),
        criarEl("label", { texto: "Período inicial", attrs: { style: "font-size:0.78rem;font-weight:700;" }, filhos: [selPeriodo] }),
        criarEl("label", { texto: "Controle", attrs: { style: "font-size:0.78rem;font-weight:700;" }, filhos: [selModo] }),
        tipoControle === "simulacao_ia"
          ? criarEl("label", {
              texto: "Estratégia IA (A)",
              attrs: { style: "font-size:0.78rem;font-weight:700;" },
              filhos: [criarSelIa(iaA, (v) => (iaA = v))],
            })
          : null,
        tipoControle !== "local_2p"
          ? criarEl("label", {
              texto: "Estratégia IA (B)",
              attrs: { style: "font-size:0.78rem;font-weight:700;" },
              filhos: [criarSelIa(iaB, (v) => (iaB = v))],
            })
          : null,
        criarBotao("⚔️ INICIAR DUELO!", "btn btn-primary btn-lg", () => {
          try {
            const duelo = jogo.iniciarDuelo(gatoA.id, gatoB.id, {
              codigoTerreno: terreno,
              periodoInicial: periodo,
              tipoControle,
              estrategiaDesafianteIA: iaA,
              estrategiaOponenteIA: iaB,
            });
            audio.tocarSfx("sfx_ui_confirmar");
            opcoes.onIniciarDuelo(duelo);
          } catch (err) {
            toast.exibirErro(err);
          }
        }),
      ],
    });

    root.append(
      header,
      criarEl("div", {
        classe: "duelo-vs-grid",
        filhos: [
          criarEl("div", {
            classe: "jrpg-panel",
            attrs: { style: "padding:0.8rem;display:flex;flex-direction:column;gap:0.6rem;" },
            filhos: [
              criarEl("strong", { texto: "Desafiante (Lado A)" }),
              selA,
              cardA.elemento,
            ],
          }),
          criarEl("div", { classe: "duelo-vs-badge", texto: "VS" }),
          criarEl("div", {
            classe: "jrpg-panel",
            attrs: { style: "padding:0.8rem;display:flex;flex-direction:column;gap:0.6rem;" },
            filhos: [
              criarEl("strong", { texto: "Oponente (Lado B)" }),
              selB,
              cardB.elemento,
            ],
          }),
        ],
      }),
      configBar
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
