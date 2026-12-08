import type { Gato } from "../../domain/entities/Gato";
import {
  FabricaMinigames,
  type CodigoMinigame,
  type ComandoMinigame,
  type EstadoMinigame,
  type EventoMinigame,
  type MinigameBairro,
  type RecordeMinigame,
  type ResultadoMinigame,
} from "../../domain/minigames";
import type { LentePercepcao } from "../../domain/types/CombateTypes";
import { assetResolver } from "../AssetResolver";
import type { EstiloMiadoSerenata, IControladorAudio } from "../audio/AudioTypes";
import { obterNotaMiadoSerenata } from "../audio/CatalogoAudio";
import {
  criarBotao,
  criarEl,
  criarIconePixel,
  ehCodigoBgmValido,
  ehCodigoSfxValido,
} from "../components/DomUtils";
import { ControladorSpritesheet } from "../vfx/ControladorSpritesheet";
import { ControladorEntradaMinigame } from "./ControladorEntradaMinigame";
import {
  MINIGAME_LOG_H,
  MINIGAME_LOG_W,
  RenderizadorCenasMinigame,
} from "./RenderizadorCenasMinigame";

export interface OpcoesMinigameStageView {
  readonly minigameId: CodigoMinigame;
  readonly protagonista: Gato;
  readonly recordeAnterior: RecordeMinigame | null;
  readonly obterLente: () => LentePercepcao;
  readonly onAlternarLente: () => void;
  readonly audio: IControladorAudio;
  readonly naCampanha: boolean;
  readonly onConcluir: (resultado: ResultadoMinigame) => void;
  readonly onSair: () => void;
}

/**
 * Palco unificado `16:9` dos **6 Minigames do Bairro** (Módulos `03` & `13`):
 * coordena HUD, áudio/vozes e o loop `requestAnimationFrame`, delegando
 * a renderização Canvas 2D a `RenderizadorCenasMinigame` e os controles a
 * `ControladorEntradaMinigame`.
 */
export class MinigameStageView {
  private readonly _opcoes: OpcoesMinigameStageView;
  private readonly _definicao;
  private readonly _instancia: MinigameBairro;
  private readonly _root: HTMLElement;
  private readonly _canvas: HTMLCanvasElement;
  private readonly _ctx: CanvasRenderingContext2D | null;
  private readonly _controlesEl: HTMLElement;
  private readonly _hudTitulo: HTMLElement;
  private readonly _hudScore: HTMLElement;
  private readonly _hudTempo: HTMLElement;
  private readonly _hudCombo: HTMLElement;
  private readonly _hudRankWrap: HTMLElement;
  private readonly _feedbackEl: HTMLElement;
  private readonly _overlayInicio: HTMLElement;
  private readonly _overlayTitulo: HTMLElement;
  private readonly _btnLente: HTMLButtonElement;
  private readonly _vinhetaSerenata: HTMLImageElement;

  private readonly _ctrlHeroi: ControladorSpritesheet;
  private readonly _renderizador: RenderizadorCenasMinigame;
  private readonly _entrada: ControladorEntradaMinigame;

  private _rafId: number | null = null;
  private _ultimoFrameMs: number = 0;
  private _tempoVisualMs: number = 0;
  private _camadaEspecialAnterior: boolean = false;
  private _concluidoEmitido: boolean = false;
  private _destruido: boolean = false;

  private readonly _onKeyDown: (ev: KeyboardEvent) => void;
  private readonly _onKeyUp: (ev: KeyboardEvent) => void;

  constructor(opcoes: OpcoesMinigameStageView) {
    this._opcoes = opcoes;
    this._definicao = FabricaMinigames.obterDefinicao(opcoes.minigameId);
    this._instancia = FabricaMinigames.criar(opcoes.minigameId, {
      ...(opcoes.recordeAnterior ? { recordeAnterior: opcoes.recordeAnterior } : {}),
    });

    this._ctrlHeroi = new ControladorSpritesheet(opcoes.protagonista.spriteVarianteId, {
      animacaoInicial: "idle",
    });
    this._renderizador = new RenderizadorCenasMinigame(
      opcoes.minigameId,
      opcoes.protagonista,
      this._ctrlHeroi
    );
    this._entrada = new ControladorEntradaMinigame({
      minigameId: opcoes.minigameId,
      estaDestruido: () => this._destruido,
      obterEstado: () => this._instancia.obterEstado(),
      iniciarPartida: () => this.iniciarPartida(),
      enviarComando: (cmd) => this.enviarComando(cmd),
    });

    this._hudTitulo = criarEl("strong", {
      classe: "font-display",
      attrs: { style: "font-size:0.86rem;color:var(--gold-jrpg);" },
    });
    this._hudScore = criarEl("span", {
      classe: "badge-pill badge-pill--gold font-mono tabular-nums",
      texto: "PTS 0",
    });
    this._hudCombo = criarEl("span", {
      classe: "badge-pill badge-pill--fury font-mono tabular-nums",
      texto: "COMBO 0x",
    });
    this._hudTempo = criarEl("span", {
      classe: "badge-pill badge-pill--shield font-mono tabular-nums",
      texto: `${(this._definicao.duracaoTotalMs / 1000).toFixed(1)}s`,
    });
    this._hudRankWrap = criarEl("span", {
      attrs: { style: "display:inline-flex;align-items:center;gap:4px;" },
    });

    this._btnLente = criarBotao("", "btn btn-secondary btn-sm", () => {
      this._opcoes.onAlternarLente();
      this.atualizarTextosLente();
    });

    const topo = criarEl("div", {
      classe: "jrpg-panel",
      attrs: {
        style:
          "display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:0.55rem;padding:0.55rem 0.85rem;",
      },
      filhos: [
        criarEl("div", {
          attrs: { style: "display:flex;align-items:center;gap:0.55rem;flex-wrap:wrap;" },
          filhos: [
            this._hudTitulo,
            this._opcoes.naCampanha
              ? criarEl("span", {
                  classe: "badge-pill badge-pill--heal",
                  texto: "Campanha (vale bônus + causo!)",
                })
              : criarEl("span", {
                  classe: "badge-pill",
                  texto: "Treino Livre (recorde salvo)",
                }),
          ],
        }),
        criarEl("div", {
          attrs: { style: "display:flex;align-items:center;gap:0.4rem;flex-wrap:wrap;" },
          filhos: [
            this._hudScore,
            this._hudCombo,
            this._hudTempo,
            this._hudRankWrap,
            this._btnLente,
            criarBotao("Sair", "btn btn-ghost btn-sm", () => {
              this._opcoes.audio.definirCamadaEspecial(false);
              this._opcoes.onSair();
            }),
          ],
        }),
      ],
    });

    this._canvas = document.createElement("canvas");
    this._canvas.width = MINIGAME_LOG_W;
    this._canvas.height = MINIGAME_LOG_H;
    this._canvas.style.width = "100%";
    this._canvas.style.height = "100%";
    this._canvas.style.display = "block";
    this._canvas.addEventListener("pointerdown", (ev) =>
      this._entrada.aoPointerDownCanvas(this._canvas, ev)
    );
    this._canvas.addEventListener("pointerup", () => this._entrada.aoPointerUpCanvas());
    this._canvas.addEventListener("pointercancel", () => this._entrada.aoPointerUpCanvas());
    this._ctx = this._canvas.getContext("2d");

    this._vinhetaSerenata = document.createElement("img");
    this._vinhetaSerenata.src = assetResolver.obterUrlMinigameBackground(
      "vinheta-serenata-tigela-pb"
    );
    this._vinhetaSerenata.alt = "Modo Paixão Felina — tigela de ração";
    this._vinhetaSerenata.className = "pixel-art";
    this._vinhetaSerenata.style.cssText =
      "position:absolute;top:12px;right:14px;width:28%;aspect-ratio:16/9;object-fit:cover;border:3px solid #fff3c4;border-radius:4px;opacity:0;pointer-events:none;transition:opacity 280ms ease;box-shadow:0 8px 24px rgba(0,0,0,0.65);filter:grayscale(1) contrast(1.15);";

    this._feedbackEl = criarEl("div", {
      attrs: {
        role: "status",
        "aria-live": "polite",
        style:
          "position:absolute;left:50%;top:14px;transform:translateX(-50%);padding:0.3rem 0.75rem;border-radius:999px;background:rgba(16,12,26,0.86);color:#fff3c4;border:1px solid var(--gold-jrpg-dark-bg);font-size:0.8rem;font-weight:700;pointer-events:none;max-width:86%;text-align:center;",
      },
      texto: "Prepare-se!",
    });

    const btnIniciar = criarBotao("▶ COMEÇAR MINIGAME!", "btn btn-primary btn-lg", () =>
      this.iniciarPartida()
    );
    this._overlayTitulo = criarEl("h2", {
      classe: "font-display",
      texto:
        this._opcoes.obterLente() === "felina"
          ? this._definicao.nomeFelino
          : this._definicao.nomeHumano,
      attrs: { style: "font-size:1.35rem;color:#fff3c4;" },
    });
    this._overlayInicio = criarEl("div", {
      classe: "minigame-overlay-inicio",
      filhos: [
        criarEl("div", {
          classe: "badge-pill badge-pill--gold",
          texto: this._definicao.generoMecanico,
        }),
        this._overlayTitulo,
        criarEl("p", {
          texto: `Protagonista: ${this._opcoes.protagonista.nome} (${this._opcoes.protagonista.classeNome})`,
          attrs: { style: "font-size:0.88rem;color:#fde68a;" },
        }),
        criarEl("p", {
          texto: `⌨️ ${this._definicao.resumoControlesTeclado}`,
          attrs: { style: "font-size:0.82rem;max-width:640px;" },
        }),
        criarEl("p", {
          texto: `🖱️ ${this._definicao.resumoControlesMouse}`,
          attrs: { style: "font-size:0.82rem;max-width:640px;color:#cbd5e1;" },
        }),
        criarEl("div", {
          classe: "font-mono tabular-nums",
          texto: `Metas → Rank A: ${this._definicao.limiarRankA} pts · Rank S: ${this._definicao.limiarRankS} pts`,
          attrs: { style: "font-size:0.78rem;color:#67d8ef;" },
        }),
        btnIniciar,
      ],
    });

    const stage = criarEl("div", {
      classe: "minigame-stage",
      filhos: [this._canvas, this._vinhetaSerenata, this._feedbackEl, this._overlayInicio],
    });

    this._controlesEl = criarEl("div", {
      classe: "jrpg-panel",
      attrs: {
        style:
          "display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:0.55rem;padding:0.65rem 0.85rem;",
      },
    });
    this._entrada.montarControlesMouse(this._controlesEl);

    this._root = criarEl("div", {
      classe: "view-container",
      filhos: [topo, stage, this._controlesEl],
    });

    this._onKeyDown = (ev: KeyboardEvent) => this._entrada.aoKeyDown(ev);
    this._onKeyUp = (ev: KeyboardEvent) => this._entrada.aoKeyUp(ev);
    window.addEventListener("keydown", this._onKeyDown);
    window.addEventListener("keyup", this._onKeyUp);

    this.atualizarTextosLente();
    this.atualizarHud(this._instancia.obterEstado());
  }

  public get elemento(): HTMLElement {
    return this._root;
  }

  public montar(container: HTMLElement): void {
    container.replaceChildren(this._root);
    if (ehCodigoBgmValido(this._definicao.bgmId)) {
      this._opcoes.audio.tocarBgm(this._definicao.bgmId);
    }
    this._opcoes.audio.definirCamadaEspecial(false);
    this._ultimoFrameMs = performance.now();
    this.iniciarLoop();
  }

  public destruir(): void {
    this._destruido = true;
    if (this._rafId !== null) {
      cancelAnimationFrame(this._rafId);
      this._rafId = null;
    }
    this._opcoes.audio.definirCamadaEspecial(false);
    window.removeEventListener("keydown", this._onKeyDown);
    window.removeEventListener("keyup", this._onKeyUp);
    this._root.remove();
  }

  private iniciarPartida(): void {
    if (this._instancia.status !== "aguardando") {
      return;
    }
    if (
      document.activeElement instanceof HTMLElement &&
      this._overlayInicio.contains(document.activeElement)
    ) {
      document.activeElement.blur();
    }
    this._overlayInicio.hidden = true;
    this._opcoes.audio.desbloquearComGesto();
    if (this._opcoes.minigameId === "mini_serenata_telhado") {
      this._opcoes.audio.tocarBgm("bgm_serenata_telhado", { imediato: true, reiniciar: true });
    }
    const eventos = this._instancia.iniciar();
    this.processarEventos(eventos);
    this.atualizarHud(this._instancia.obterEstado());
  }

  private enviarComando(cmd: ComandoMinigame): void {
    if (this._instancia.status !== "em_andamento") {
      return;
    }
    const eventos = this._instancia.processarComando(cmd);
    const faixaSerenata: 0 | 1 | 2 | null =
      this._opcoes.minigameId === "mini_serenata_telhado"
        ? cmd === "faixa_0"
          ? 0
          : cmd === "faixa_1"
            ? 1
            : cmd === "faixa_2"
              ? 2
              : null
        : null;
    this.processarEventos(eventos, faixaSerenata);
    this.verificarConclusao();
  }

  private processarEventos(
    eventos: readonly EventoMinigame[],
    faixaSerenata: 0 | 1 | 2 | null = null
  ): void {
    const lente = this._opcoes.obterLente();
    const tempoSerenataMs =
      faixaSerenata !== null ? this._instancia.obterEstado().tempoDecorridoMs : 0;

    for (const ev of eventos) {
      if (faixaSerenata !== null) {
        const estiloBase: EstiloMiadoSerenata =
          faixaSerenata === 0 ? "agudo" : faixaSerenata === 1 ? "grave" : "uivo";
        const notaMidi = obterNotaMiadoSerenata(tempoSerenataMs, faixaSerenata);
        if (ev.tipo === "acerto_perfeito" || ev.tipo === "acerto_bom") {
          this._opcoes.audio.tocarMiadoSerenata(notaMidi, estiloBase, ev.tipo === "acerto_perfeito");
        } else if (ev.tipo === "erro") {
          this._opcoes.audio.tocarMiadoSerenata(notaMidi, "desafinado", false);
          if (ehCodigoSfxValido(ev.sfxId)) {
            this._opcoes.audio.tocarSfx(ev.sfxId);
          }
        } else if (ehCodigoSfxValido(ev.sfxId)) {
          this._opcoes.audio.tocarSfx(ev.sfxId);
        }
      } else if (ehCodigoSfxValido(ev.sfxId)) {
        this._opcoes.audio.tocarSfx(ev.sfxId);
      }
      this._feedbackEl.textContent = lente === "felina" ? ev.mensagemFelina : ev.mensagemHumana;
      if (
        ev.tipo === "acerto_perfeito" ||
        ev.tipo === "combo_especial" ||
        ev.tipo === "captura_peixe"
      ) {
        this._ctrlHeroi.definirAnimacao("special", { reiniciar: true });
      } else if (ev.tipo === "acerto_bom") {
        this._ctrlHeroi.definirAnimacao("attack", { reiniciar: true });
      } else if (ev.tipo === "erro" || ev.tipo === "susto_buzina" || ev.tipo === "vizinho_xo") {
        this._ctrlHeroi.definirAnimacao("hurt", { reiniciar: true });
      }
    }
  }

  private verificarConclusao(): void {
    if (this._concluidoEmitido || this._instancia.status !== "concluido") {
      return;
    }
    this._concluidoEmitido = true;
    this._opcoes.audio.definirCamadaEspecial(false);
    const resultado = this._instancia.obterResultado();
    const sfxRank =
      resultado.rank === "S"
        ? "sfx_mini_rank_s"
        : resultado.rank === "A"
          ? "sfx_mini_rank_a"
          : "sfx_mini_rank_b";
    this._opcoes.audio.tocarSfx(sfxRank);
    this._opcoes.onConcluir(resultado);
  }

  private atualizarTextosLente(): void {
    const lente = this._opcoes.obterLente();
    const titulo = lente === "felina" ? this._definicao.nomeFelino : this._definicao.nomeHumano;
    this._hudTitulo.textContent = titulo;
    this._overlayTitulo.textContent = titulo;
    this._btnLente.textContent = lente === "felina" ? "✨ Felina" : "🏠 Humana";
  }

  private atualizarHud(est: EstadoMinigame): void {
    this._hudScore.textContent = `PTS ${est.pontuacao}`;
    this._hudCombo.textContent = `COMBO ${est.combo}x`;
    this._hudTempo.textContent = `${(est.tempoRestanteMs / 1000).toFixed(1)}s`;

    this._hudRankWrap.replaceChildren(
      criarIconePixel("ranks", est.rankAtual, 24, `Rank ${est.rankAtual}`)
    );

    if (est.camadaEspecialAtiva !== this._camadaEspecialAnterior) {
      this._camadaEspecialAnterior = est.camadaEspecialAtiva;
      this._opcoes.audio.definirCamadaEspecial(est.camadaEspecialAtiva);
    }

    if (est.especifico.minigameId === "mini_serenata_telhado") {
      this._vinhetaSerenata.style.opacity = est.especifico.modoPaixaoAtivo ? "1" : "0";
    } else {
      this._vinhetaSerenata.style.opacity = "0";
    }
  }

  private iniciarLoop(): void {
    const tick = (agora: number): void => {
      if (this._destruido) return;
      const dtMs = Math.min(50, Math.max(1, agora - this._ultimoFrameMs));
      this._ultimoFrameMs = agora;
      this._tempoVisualMs += dtMs;

      if (this._instancia.status === "em_andamento") {
        const eventos = this._instancia.avancarTempo(dtMs);
        if (eventos.length > 0) {
          this.processarEventos(eventos);
        }
        this.verificarConclusao();
      }

      const est = this._instancia.obterEstado();
      this._ctrlHeroi.avancar(dtMs, "1x");
      this.atualizarHud(est);
      if (this._ctx) {
        this._renderizador.desenharCena(this._ctx, est, dtMs, this._tempoVisualMs);
      }

      this._rafId = requestAnimationFrame(tick);
    };
    this._rafId = requestAnimationFrame(tick);
  }
}
