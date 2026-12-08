import { DominioError } from "../../domain/exceptions";
import type { IControladorAudio } from "../audio/AudioTypes";
import { criarEl } from "./DomUtils";

export type CodigoErroDominioOficial =
  | "JOGADOR_DUPLICADO"
  | "JOGADOR_NAO_ENCONTRADO"
  | "JOGADOR_DERROTADO"
  | "ENERGIA_INSUFICIENTE"
  | "BATALHA_INVALIDA"
  | "VALIDACAO_DOMINIO"
  | "ALVO_INVALIDO"
  | "COMBINACAO_RACA_CLASSE_INVALIDA";

export type VarianteToastCss =
  | "sucesso"
  | "info"
  | "fury"
  | "danger"
  | "claw"
  | "shield"
  | "debuff";

export interface ConfigToastDominio {
  readonly codigo: CodigoErroDominioOficial;
  readonly classeErro: string;
  readonly icone: string;
  readonly variante: VarianteToastCss;
  readonly tokenCor: string;
  readonly tituloPadrao: string;
}

/**
 * Mapeamento exaustivo das **`8/8` subclasses de `DominioError`** (Módulo `13` · 3.3).
 * Cada exceção real do domínio ganha acento semântico próprio, ícone e tag discreta POO.
 */
export const MAPA_TOAST_DOMINIO: Readonly<Record<CodigoErroDominioOficial, ConfigToastDominio>> = {
  JOGADOR_DUPLICADO: {
    codigo: "JOGADOR_DUPLICADO",
    classeErro: "JogadorDuplicadoError",
    icone: "⚠️",
    variante: "fury",
    tokenCor: "--fury",
    tituloPadrao: "ID já cadastrado",
  },
  JOGADOR_NAO_ENCONTRADO: {
    codigo: "JOGADOR_NAO_ENCONTRADO",
    classeErro: "JogadorNaoEncontradoError",
    icone: "🔎",
    variante: "fury",
    tokenCor: "--fury",
    tituloPadrao: "Gato não encontrado",
  },
  JOGADOR_DERROTADO: {
    codigo: "JOGADOR_DERROTADO",
    classeErro: "JogadorDerrotadoError",
    icone: "💤",
    variante: "danger",
    tokenCor: "--danger",
    tituloPadrao: "Gato fora de combate",
  },
  ENERGIA_INSUFICIENTE: {
    codigo: "ENERGIA_INSUFICIENTE",
    classeErro: "EnergiaInsuficienteError",
    icone: "🐾",
    variante: "claw",
    tokenCor: "--claw",
    tituloPadrao: "Pontos de Garra insuficientes",
  },
  BATALHA_INVALIDA: {
    codigo: "BATALHA_INVALIDA",
    classeErro: "BatalhaInvalidaError",
    icone: "⛔",
    variante: "danger",
    tokenCor: "--danger",
    tituloPadrao: "Ação indisponível",
  },
  VALIDACAO_DOMINIO: {
    codigo: "VALIDACAO_DOMINIO",
    classeErro: "ValidacaoDominioError",
    icone: "📋",
    variante: "fury",
    tokenCor: "--fury",
    tituloPadrao: "Validação de domínio",
  },
  ALVO_INVALIDO: {
    codigo: "ALVO_INVALIDO",
    classeErro: "AlvoInvalidoError",
    icone: "🛡️",
    variante: "shield",
    tokenCor: "--shield",
    tituloPadrao: "Alvo protegido / inválido",
  },
  COMBINACAO_RACA_CLASSE_INVALIDA: {
    codigo: "COMBINACAO_RACA_CLASSE_INVALIDA",
    classeErro: "CombinacaoRacaClasseError",
    icone: "🔒",
    variante: "debuff",
    tokenCor: "--debuff",
    tituloPadrao: "Combinação bloqueada",
  },
};

export const TODOS_CODIGOS_ERRO_DOMINIO: readonly CodigoErroDominioOficial[] = Object.keys(
  MAPA_TOAST_DOMINIO
) as CodigoErroDominioOficial[];

export interface PayloadToast {
  readonly titulo: string;
  readonly mensagem: string;
  readonly icone: string;
  readonly variante: VarianteToastCss;
  readonly tagPoo?: string;
}

/**
 * Converte polimorficamente qualquer `DominioError` (ou erro desconhecido) em um `PayloadToast`
 * tipado e testável sem DOM (usado pelo Vitest para validar a cobertura `8/8`).
 */
export function obterConfigToastDominio(erro: DominioError): ConfigToastDominio {
  const codigo = erro.codigo as CodigoErroDominioOficial;
  const encontrado = MAPA_TOAST_DOMINIO[codigo];
  if (encontrado) {
    return encontrado;
  }
  return {
    codigo: "BATALHA_INVALIDA",
    classeErro: erro.name || erro.constructor.name || "DominioError",
    icone: "⛔",
    variante: "danger",
    tokenCor: "--danger",
    tituloPadrao: erro.titulo || "Regra do jogo",
  };
}

export function ehErroDeDominio(erro: unknown): erro is DominioError {
  if (erro instanceof DominioError) {
    return true;
  }
  if (typeof erro === "object" && erro !== null) {
    const rec = erro as Record<string, unknown>;
    return (
      typeof rec["codigo"] === "string" &&
      typeof rec["titulo"] === "string" &&
      typeof rec["message"] === "string"
    );
  }
  return false;
}

export function montarPayloadToastErro(erro: unknown): PayloadToast {
  if (ehErroDeDominio(erro)) {
    const cfg = obterConfigToastDominio(erro);
    return {
      titulo: erro.titulo || cfg.tituloPadrao,
      mensagem: erro.message,
      icone: cfg.icone,
      variante: cfg.variante,
      tagPoo: `${cfg.classeErro} · ${erro.codigo}`,
    };
  }
  if (erro instanceof Error) {
    return {
      titulo: "Algo deu errado",
      mensagem: erro.message || "Erro inesperado na interface.",
      icone: "⚠️",
      variante: "danger",
    };
  }
  return {
    titulo: "Aviso",
    mensagem: String(erro),
    icone: "⚠️",
    variante: "danger",
  };
}

interface ItemToastAtivo {
  readonly el: HTMLElement;
  timerId: ReturnType<typeof setTimeout> | null;
  restanteMs: number;
  inicioMs: number;
}

/**
 * Serviço global de Toasts acessíveis (`role="status"` / `role="alert"`), máximo 3 visíveis,
 * auto-fechamento em `4.5s` com pausa ao passar o mouse e `sfx_ui_erro_dominio` integrado.
 * Substitui 100% qualquer `alert()` nativo.
 */
export class ToastService {
  public static readonly MAX_VISIVEIS = 3;
  public static readonly DURACAO_PADRAO_MS = 4500;

  private readonly _audio: IControladorAudio | null;
  private readonly _ativos: ItemToastAtivo[] = [];
  private _container: HTMLElement | null = null;

  constructor(audio?: IControladorAudio) {
    this._audio = audio ?? null;
  }

  public montar(parent: HTMLElement = document.body): void {
    if (this._container && this._container.isConnected) {
      return;
    }
    const stack = criarEl("div", {
      classe: "toast-stack",
      attrs: { "aria-live": "polite", "aria-relevant": "additions removals" },
    });
    parent.appendChild(stack);
    this._container = stack;
  }

  public exibir(payload: PayloadToast, duracaoMs: number = ToastService.DURACAO_PADRAO_MS): void {
    if (typeof document === "undefined") {
      return;
    }
    if (!this._container || !this._container.isConnected) {
      this.montar(document.body);
    }
    const stack = this._container;
    if (!stack) {
      return;
    }

    while (this._ativos.length >= ToastService.MAX_VISIVEIS) {
      const maisAntigo = this._ativos[0];
      if (maisAntigo) {
        this.removerItem(maisAntigo);
      } else {
        break;
      }
    }

    const ehAlerta = payload.variante !== "sucesso" && payload.variante !== "info";
    const iconeEl = criarEl("div", {
      texto: payload.icone,
      attrs: { "aria-hidden": "true" },
    });
    iconeEl.style.fontSize = "1.1rem";
    iconeEl.style.lineHeight = "1.2";

    const corpo = criarEl("div", {
      filhos: [
        criarEl("div", { classe: "toast-item__titulo", texto: payload.titulo }),
        criarEl("div", { classe: "toast-item__msg", texto: payload.mensagem }),
        payload.tagPoo
          ? criarEl("span", { classe: "toast-poo-tag", texto: payload.tagPoo })
          : null,
      ],
    });

    const btnFechar = criarEl("button", {
      classe: "toast-item__fechar",
      texto: "×",
      attrs: { type: "button", "aria-label": "Fechar notificação" },
    });

    const itemEl = criarEl("div", {
      classe: `toast-item toast-item--${payload.variante}`,
      attrs: { role: ehAlerta ? "alert" : "status" },
      filhos: [iconeEl, corpo, btnFechar],
    });

    const item: ItemToastAtivo = {
      el: itemEl,
      timerId: null,
      restanteMs: Math.max(1500, duracaoMs),
      inicioMs: Date.now(),
    };

    const agendar = (): void => {
      if (item.timerId !== null) {
        clearTimeout(item.timerId);
      }
      item.inicioMs = Date.now();
      item.timerId = setTimeout(() => this.removerItem(item), item.restanteMs);
    };

    const pausar = (): void => {
      if (item.timerId !== null) {
        clearTimeout(item.timerId);
        item.timerId = null;
        const decorrido = Date.now() - item.inicioMs;
        item.restanteMs = Math.max(800, item.restanteMs - decorrido);
      }
    };

    btnFechar.addEventListener("click", () => this.removerItem(item));
    itemEl.addEventListener("mouseenter", pausar);
    itemEl.addEventListener("mouseleave", agendar);
    itemEl.addEventListener("focusin", pausar);
    itemEl.addEventListener("focusout", agendar);

    stack.appendChild(itemEl);
    this._ativos.push(item);
    agendar();
  }

  public sucesso(titulo: string, mensagem: string, icone: string = "✨"): void {
    this.exibir({ titulo, mensagem, icone, variante: "sucesso" });
  }

  public info(titulo: string, mensagem: string, icone: string = "🐾"): void {
    this.exibir({ titulo, mensagem, icone, variante: "info" });
  }

  public exibirErro(erro: unknown): PayloadToast {
    const payload = montarPayloadToastErro(erro);
    this._audio?.tocarSfx("sfx_ui_erro_dominio");
    this.exibir(payload, ehErroDeDominio(erro) ? 5000 : ToastService.DURACAO_PADRAO_MS);
    return payload;
  }

  public limpar(): void {
    for (const item of [...this._ativos]) {
      this.removerItem(item);
    }
  }

  public destruir(): void {
    this.limpar();
    this._container?.remove();
    this._container = null;
  }

  private removerItem(item: ItemToastAtivo): void {
    if (item.timerId !== null) {
      clearTimeout(item.timerId);
      item.timerId = null;
    }
    const idx = this._ativos.indexOf(item);
    if (idx >= 0) {
      this._ativos.splice(idx, 1);
    }
    item.el.remove();
  }
}
