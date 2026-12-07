import { criarBotao, criarEl } from "./DomUtils";

export type TamanhoModal = "sm" | "md" | "lg";

export interface OpcoesModalBase {
  readonly titulo: string;
  readonly subtitulo?: string;
  readonly tamanho?: TamanhoModal;
  readonly fechavelPorEsc?: boolean;
  readonly fechavelPorBackdrop?: boolean;
  readonly mostrarBotaoFechar?: boolean;
  readonly onFechar?: () => void;
  readonly conteudo: HTMLElement | readonly HTMLElement[];
  readonly rodape?: readonly HTMLElement[];
  readonly classeExtra?: string;
}

export interface InstanciaModal {
  readonly backdrop: HTMLElement;
  readonly dialog: HTMLElement;
  readonly body: HTMLElement;
  readonly footer: HTMLElement | null;
  fechar: () => void;
}

const pilhaModaisAbertos: InstanciaModal[] = [];

export function haModalAberto(): boolean {
  return pilhaModaisAbertos.length > 0;
}

function listarFocaveis(container: HTMLElement): HTMLElement[] {
  const seletor =
    'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
  return Array.from(container.querySelectorAll<HTMLElement>(seletor)).filter(
    (el) => el.offsetParent !== null || el === document.activeElement
  );
}

/**
 * Modal acessível reutilizável com *focus trap*, suporte a `Esc`,
 * fechamento opcional por backdrop e restauração de foco ao sair.
 */
export function abrirModalBase(opcoes: OpcoesModalBase): InstanciaModal {
  const focoAnterior =
    document.activeElement instanceof HTMLElement ? document.activeElement : null;

  const fechavelEsc = opcoes.fechavelPorEsc ?? true;
  const fechavelBackdrop = opcoes.fechavelPorBackdrop ?? true;
  const mostrarBotaoFechar = opcoes.mostrarBotaoFechar ?? fechavelEsc;

  const backdrop = criarEl("div", {
    classe: "modal-backdrop",
    attrs: { role: "presentation" },
  });

  const classeTam =
    opcoes.tamanho === "lg"
      ? " modal-dialog--lg"
      : opcoes.tamanho === "sm"
        ? " modal-dialog--sm"
        : "";
  const idTitulo = `modal-title-${Math.random().toString(36).slice(2, 9)}`;

  const dialog = criarEl("div", {
    classe: `jrpg-panel jrpg-panel--elevated modal-dialog${classeTam}${opcoes.classeExtra ? ` ${opcoes.classeExtra}` : ""}`,
    attrs: {
      role: "dialog",
      "aria-modal": "true",
      "aria-labelledby": idTitulo,
      tabindex: "-1",
    },
  });

  let fechado = false;
  const fechar = (): void => {
    if (fechado) {
      return;
    }
    fechado = true;
    document.removeEventListener("keydown", aoKeydown, true);
    const idx = pilhaModaisAbertos.indexOf(instancia);
    if (idx >= 0) {
      pilhaModaisAbertos.splice(idx, 1);
    }
    backdrop.remove();
    opcoes.onFechar?.();
    if (focoAnterior && focoAnterior.isConnected) {
      focoAnterior.focus();
    }
  };

  const titleWrap = criarEl("div", {
    filhos: [
      criarEl("h2", {
        classe: "modal-dialog__title",
        texto: opcoes.titulo,
        attrs: { id: idTitulo },
      }),
      opcoes.subtitulo
        ? criarEl("div", {
            classe: "view-header__subtitle",
            texto: opcoes.subtitulo,
          })
        : null,
    ],
  });

  const header = criarEl("div", {
    classe: "modal-dialog__header",
    filhos: [
      titleWrap,
      mostrarBotaoFechar
        ? criarBotao("✕", "btn btn-ghost btn-sm", fechar, { ariaLabel: "Fechar janela" })
        : null,
    ],
  });

  const body = criarEl("div", { classe: "modal-dialog__body" });
  const itens = Array.isArray(opcoes.conteudo) ? opcoes.conteudo : [opcoes.conteudo];
  for (const item of itens) {
    body.appendChild(item);
  }

  let footer: HTMLElement | null = null;
  if (opcoes.rodape && opcoes.rodape.length > 0) {
    footer = criarEl("div", {
      classe: "modal-dialog__footer",
      filhos: opcoes.rodape,
    });
  }

  dialog.appendChild(header);
  dialog.appendChild(body);
  if (footer) {
    dialog.appendChild(footer);
  }
  backdrop.appendChild(dialog);

  const aoKeydown = (ev: KeyboardEvent): void => {
    const topo = pilhaModaisAbertos[pilhaModaisAbertos.length - 1];
    if (topo !== instancia) {
      return;
    }
    if (ev.key === "Escape" && fechavelEsc) {
      ev.preventDefault();
      ev.stopPropagation();
      fechar();
      return;
    }
    if (ev.key === "Tab") {
      const focaveis = listarFocaveis(dialog);
      if (focaveis.length === 0) {
        ev.preventDefault();
        dialog.focus();
        return;
      }
      const primeiro = focaveis[0]!;
      const ultimo = focaveis[focaveis.length - 1]!;
      if (ev.shiftKey && (document.activeElement === primeiro || document.activeElement === dialog)) {
        ev.preventDefault();
        ultimo.focus();
      } else if (!ev.shiftKey && document.activeElement === ultimo) {
        ev.preventDefault();
        primeiro.focus();
      }
    }
  };

  if (fechavelBackdrop) {
    backdrop.addEventListener("mousedown", (ev) => {
      if (ev.target === backdrop) {
        fechar();
      }
    });
  }

  const instancia: InstanciaModal = {
    backdrop,
    dialog,
    body,
    footer,
    fechar,
  };

  pilhaModaisAbertos.push(instancia);
  document.addEventListener("keydown", aoKeydown, true);
  document.body.appendChild(backdrop);

  const primeiroFocavel = listarFocaveis(dialog)[0];
  (primeiroFocavel ?? dialog).focus();

  return instancia;
}

/**
 * Substitui 100% o `confirm()` nativo do navegador com modal estilizado e acessível.
 */
export function confirmarModal(opcoes: {
  readonly titulo: string;
  readonly mensagem: string;
  readonly textoConfirmar?: string;
  readonly textoCancelar?: string;
  readonly perigoso?: boolean;
}): Promise<boolean> {
  return new Promise((resolve) => {
    let decidido = false;
    const finalizar = (valor: boolean): void => {
      if (decidido) {
        return;
      }
      decidido = true;
      modal.fechar();
      resolve(valor);
    };

    const p = criarEl("p", { texto: opcoes.mensagem });
    p.style.lineHeight = "1.55";

    const btnCancelar = criarBotao(
      opcoes.textoCancelar ?? "Cancelar",
      "btn btn-secondary",
      () => finalizar(false)
    );
    const btnConfirmar = criarBotao(
      opcoes.textoConfirmar ?? "Confirmar",
      opcoes.perigoso ? "btn btn-danger" : "btn btn-primary",
      () => finalizar(true)
    );

    const modal = abrirModalBase({
      titulo: opcoes.titulo,
      tamanho: "sm",
      conteudo: p,
      rodape: [btnCancelar, btnConfirmar],
      onFechar: () => {
        if (!decidido) {
          decidido = true;
          resolve(false);
        }
      },
    });
  });
}
