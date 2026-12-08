import type {
  CodigoMinigame,
  ComandoMinigame,
  EstadoMinigame,
} from "../../domain/minigames";
import { criarBotao, ehFocoEmCampoEditavel } from "../components/DomUtils";

export interface AdaptadorEntradaMinigame {
  readonly minigameId: CodigoMinigame;
  readonly estaDestruido: () => boolean;
  readonly obterEstado: () => EstadoMinigame;
  readonly iniciarPartida: () => void;
  readonly enviarComando: (cmd: ComandoMinigame) => void;
}

/**
 * Subcontrolador de tradução de entrada (teclado, clique no canvas e barra tátil/mouse)
 * para comandos semânticos de `MinigameBairro`.
 */
export class ControladorEntradaMinigame {
  private readonly _adaptador: AdaptadorEntradaMinigame;
  private _segurandoTeclaEspaco: boolean = false;

  constructor(adaptador: AdaptadorEntradaMinigame) {
    this._adaptador = adaptador;
  }

  public montarControlesMouse(container: HTMLElement): void {
    container.replaceChildren();
    const enviar = this._adaptador.enviarComando;

    switch (this._adaptador.minigameId) {
      case "mini_corrida_latas":
        container.append(
          criarBotao("⬆ Muro (0)", "btn btn-secondary", () => enviar("faixa_0")),
          criarBotao("➡ Calçada (1)", "btn btn-secondary", () => enviar("faixa_1")),
          criarBotao("⬇ Meio-Fio (2)", "btn btn-secondary", () => enviar("faixa_2")),
          criarBotao("⚡ ARRANCADA [Espaço]", "btn btn-primary", () => enviar("especial"))
        );
        break;
      case "mini_treino_malhado":
        container.append(
          criarBotao("💪 FORÇA! [Espaço / Enter]", "btn btn-primary btn-lg", () =>
            enviar("acao_principal")
          )
        );
        break;
      case "mini_vigilia_soneca":
        container.append(
          criarBotao("⬅ Esquerda [A]", "btn btn-primary", () => enviar("faixa_0")),
          criarBotao("⬇ Centro [S]", "btn btn-primary", () => enviar("faixa_1")),
          criarBotao("➡ Direita [D]", "btn btn-primary", () => enviar("faixa_2"))
        );
        break;
      case "mini_rebatida_beco":
        container.append(
          criarBotao("Zona Alta [1]", "btn btn-secondary", () => enviar("faixa_0")),
          criarBotao("Zona Média [2]", "btn btn-secondary", () => enviar("faixa_1")),
          criarBotao("Zona Baixa [3]", "btn btn-secondary", () => enviar("faixa_2")),
          criarBotao("🐾 REBATER! [Espaço]", "btn btn-primary", () => enviar("acao_principal"))
        );
        break;
      case "mini_serenata_telhado":
        container.append(
          criarBotao("🎵 Miado Agudo [A]", "btn btn-primary", () => enviar("faixa_0")),
          criarBotao("🎶 Ronrom Grave [S]", "btn btn-primary", () => enviar("faixa_1")),
          criarBotao("🌙 Uivo Dramático [D]", "btn btn-primary", () => enviar("faixa_2"))
        );
        break;
      case "mini_pesca_corrego": {
        const btnPuxar = criarBotao("🎣 FISGAR / SEGURAR [Espaço]", "btn btn-primary btn-lg");
        btnPuxar.addEventListener("pointerdown", (ev) => {
          ev.preventDefault();
          const est = this._adaptador.obterEstado();
          if (est.especifico.minigameId === "mini_pesca_corrego") {
            if (est.especifico.fase === "espreita") {
              enviar("acao_principal");
            } else if (est.especifico.fase === "cabo_de_guerra") {
              enviar("segurar_inicio");
            }
          }
        });
        const soltar = (): void => {
          const est = this._adaptador.obterEstado();
          if (
            est.especifico.minigameId === "mini_pesca_corrego" &&
            est.especifico.fase === "cabo_de_guerra"
          ) {
            enviar("segurar_fim");
          }
        };
        btnPuxar.addEventListener("pointerup", soltar);
        btnPuxar.addEventListener("pointerleave", soltar);
        btnPuxar.addEventListener("pointercancel", soltar);
        container.append(btnPuxar);
        break;
      }
    }
  }

  public aoPointerDownCanvas(canvas: HTMLCanvasElement, ev: PointerEvent): void {
    const est = this._adaptador.obterEstado();
    if (est.status !== "em_andamento") return;
    const rect = canvas.getBoundingClientRect();
    const nx = (ev.clientX - rect.left) / Math.max(1, rect.width);
    const ny = (ev.clientY - rect.top) / Math.max(1, rect.height);
    const enviar = this._adaptador.enviarComando;

    switch (this._adaptador.minigameId) {
      case "mini_corrida_latas":
        enviar(ny < 0.56 ? "faixa_0" : ny < 0.76 ? "faixa_1" : "faixa_2");
        break;
      case "mini_treino_malhado":
        enviar("acao_principal");
        break;
      case "mini_vigilia_soneca":
      case "mini_serenata_telhado":
        enviar(nx < 0.36 ? "faixa_0" : nx < 0.64 ? "faixa_1" : "faixa_2");
        break;
      case "mini_rebatida_beco": {
        const faixa: ComandoMinigame = ny < 0.42 ? "faixa_0" : ny < 0.65 ? "faixa_1" : "faixa_2";
        enviar(faixa);
        enviar("acao_principal");
        break;
      }
      case "mini_pesca_corrego": {
        if (est.especifico.minigameId === "mini_pesca_corrego") {
          enviar(est.especifico.fase === "espreita" ? "acao_principal" : "segurar_inicio");
        }
        break;
      }
    }
  }

  public aoPointerUpCanvas(): void {
    const est = this._adaptador.obterEstado();
    if (this._adaptador.minigameId === "mini_pesca_corrego" && est.status === "em_andamento") {
      this._adaptador.enviarComando("segurar_fim");
    }
  }

  public aoKeyDown(ev: KeyboardEvent): void {
    if (this._adaptador.estaDestruido() || ehFocoEmCampoEditavel(ev.target)) return;

    const est = this._adaptador.obterEstado();
    if (est.status === "aguardando" && (ev.key === "Enter" || ev.key === " ")) {
      ev.preventDefault();
      this._adaptador.iniciarPartida();
      return;
    }
    if (est.status !== "em_andamento") return;

    const enviar = this._adaptador.enviarComando;
    const k = ev.key.toLowerCase();
    switch (this._adaptador.minigameId) {
      case "mini_corrida_latas":
        if (k === "arrowup" || k === "w") {
          ev.preventDefault();
          enviar("direcao_cima");
        } else if (k === "arrowdown" || k === "s") {
          ev.preventDefault();
          enviar("direcao_baixo");
        } else if (k === "1") enviar("faixa_0");
        else if (k === "2") enviar("faixa_1");
        else if (k === "3") enviar("faixa_2");
        else if (k === " " || k === "enter") {
          ev.preventDefault();
          enviar("especial");
        }
        break;
      case "mini_treino_malhado":
        if (k === " " || k === "enter") {
          ev.preventDefault();
          if (!ev.repeat) enviar("acao_principal");
        }
        break;
      case "mini_vigilia_soneca":
      case "mini_serenata_telhado":
        if (k === "a" || k === "arrowleft" || k === "1") {
          ev.preventDefault();
          enviar("faixa_0");
        } else if (k === "s" || k === "arrowdown" || k === "2") {
          ev.preventDefault();
          enviar("faixa_1");
        } else if (k === "d" || k === "arrowright" || k === "3") {
          ev.preventDefault();
          enviar("faixa_2");
        }
        break;
      case "mini_rebatida_beco":
        if (k === "arrowup" || k === "w") {
          ev.preventDefault();
          enviar("direcao_cima");
        } else if (k === "arrowdown" || k === "s") {
          ev.preventDefault();
          enviar("direcao_baixo");
        } else if (k === "1") enviar("faixa_0");
        else if (k === "2") enviar("faixa_1");
        else if (k === "3") enviar("faixa_2");
        else if (k === " " || k === "enter") {
          ev.preventDefault();
          enviar("acao_principal");
        }
        break;
      case "mini_pesca_corrego":
        if (k === " " || k === "enter") {
          ev.preventDefault();
          if (this._segurandoTeclaEspaco) return;
          this._segurandoTeclaEspaco = true;
          if (est.especifico.minigameId === "mini_pesca_corrego") {
            enviar(est.especifico.fase === "espreita" ? "acao_principal" : "segurar_inicio");
          }
        }
        break;
    }
  }

  public aoKeyUp(ev: KeyboardEvent): void {
    const k = ev.key.toLowerCase();
    if (this._adaptador.minigameId === "mini_pesca_corrego" && (k === " " || k === "enter")) {
      this._segurandoTeclaEspaco = false;
      this._adaptador.enviarComando("segurar_fim");
    }
  }
}
