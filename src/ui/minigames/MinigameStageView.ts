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
  type SnapshotCorridaLatas,
  type SnapshotPescaCorrego,
  type SnapshotRebatidaBeco,
  type SnapshotSerenataTelhado,
  type SnapshotTreinoMalhado,
  type SnapshotVigiliaSoneca,
} from "../../domain/minigames";
import type { LentePercepcao } from "../../domain/types/CombateTypes";
import { assetResolver, type ChaveMinigameProp } from "../AssetResolver";
import type { EstiloMiadoSerenata, IControladorAudio } from "../audio/AudioTypes";
import { obterNotaMiadoSerenata } from "../audio/CatalogoAudio";
import {
  criarBotao,
  criarEl,
  criarIconePixel,
  ehCodigoBgmValido,
  ehCodigoSfxValido,
  ehFocoEmCampoEditavel,
} from "../components/DomUtils";
import { ControladorSpritesheet } from "../vfx/ControladorSpritesheet";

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

const LOG_W = 1280;
const LOG_H = 720;

/**
 * Palco unificado `16:9` dos **6 Minigames do Bairro** (Módulos `03` & `13`):
 * - Consome `SnapshotEspecificoMinigame` discriminado por `minigameId` (zero `any`);
 * - Espelha 100% os controles em **teclado E mouse/toque**;
 * - Alterna `Lente Felina ↔ Humana` ao vivo e sincroniza `bgmId` + `camadaEspecial`;
 * - `mini_corrida_latas`: scroll horizontal contínuo de `bg-corrida-latas.png` com
 *   **espelhamento alternado (`scaleX(-1)`)**; `corrida-moto-passagem.png` trafega
 *   exclusivamente na faixa inferior, **jamais atropelando gatos** (apenas susto!).
 * - `mini_serenata_telhado`: sobrepõe `vinheta-serenata-tigela-pb.png` no *Modo Paixão Felina*.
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

  private readonly _imagens: Map<string, HTMLImageElement> = new Map();
  private readonly _ctrlHeroi: ControladorSpritesheet;
  private _rafId: number | null = null;
  private _ultimoFrameMs: number = 0;
  private _scrollCorridaX: number = 0;
  private _tempoVisualMs: number = 0;
  private _camadaEspecialAnterior: boolean = false;
  private _concluidoEmitido: boolean = false;
  private _destruido: boolean = false;
  private _segurandoTeclaEspaco: boolean = false;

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

    this.preCarregarImagens();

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
    this._canvas.width = LOG_W;
    this._canvas.height = LOG_H;
    this._canvas.style.width = "100%";
    this._canvas.style.height = "100%";
    this._canvas.style.display = "block";
    this._canvas.addEventListener("pointerdown", (ev) => this.aoPointerDownCanvas(ev));
    this._canvas.addEventListener("pointerup", () => this.aoPointerUpCanvas());
    this._canvas.addEventListener("pointercancel", () => this.aoPointerUpCanvas());
    this._ctx = this._canvas.getContext("2d");

    // Vinheta P&B exclusiva do Modo Paixão Felina na Serenata (homenagem Baka Mitai)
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
    this.montarControlesMouse();

    this._root = criarEl("div", {
      classe: "view-container",
      filhos: [topo, stage, this._controlesEl],
    });

    this._onKeyDown = (ev: KeyboardEvent) => this.aoKeyDown(ev);
    this._onKeyUp = (ev: KeyboardEvent) => this.aoKeyUp(ev);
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

  private carregarImg(url: string): HTMLImageElement {
    const cache = this._imagens.get(url);
    if (cache) return cache;
    const img = new Image();
    img.src = url;
    this._imagens.set(url, img);
    return img;
  }

  private obterPropImg(id: ChaveMinigameProp): HTMLImageElement | null {
    const url = assetResolver.obterUrlMinigameProp(id);
    return url ? this.carregarImg(url) : null;
  }

  private preCarregarImagens(): void {
    this.carregarImg(assetResolver.obterUrlMinigameBackground(this._opcoes.minigameId));
    this.carregarImg(assetResolver.obterUrlSprite(this._opcoes.protagonista.spriteVarianteId));
    const manifest = assetResolver.obterManifest();
    for (const k of Object.keys(manifest.minigames.props) as ChaveMinigameProp[]) {
      this.obterPropImg(k);
    }
  }

  private iniciarPartida(): void {
    if (this._instancia.status !== "aguardando") {
      return;
    }
    if (document.activeElement instanceof HTMLElement && this._overlayInicio.contains(document.activeElement)) {
      document.activeElement.blur();
    }
    this._overlayInicio.hidden = true;
    this._opcoes.audio.desbloquearComGesto();
    // Na Serenata do Telhado, reinicia a balada felina no compasso 1 para cravar nas 26 notas (32.0s)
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
      if (ev.tipo === "acerto_perfeito" || ev.tipo === "combo_especial" || ev.tipo === "captura_peixe") {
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

  private montarControlesMouse(): void {
    this._controlesEl.replaceChildren();
    switch (this._opcoes.minigameId) {
      case "mini_corrida_latas":
        this._controlesEl.append(
          criarBotao("⬆ Muro (0)", "btn btn-secondary", () => this.enviarComando("faixa_0")),
          criarBotao("➡ Calçada (1)", "btn btn-secondary", () => this.enviarComando("faixa_1")),
          criarBotao("⬇ Meio-Fio (2)", "btn btn-secondary", () => this.enviarComando("faixa_2")),
          criarBotao("⚡ ARRANCADA [Espaço]", "btn btn-primary", () =>
            this.enviarComando("especial")
          )
        );
        break;
      case "mini_treino_malhado":
        this._controlesEl.append(
          criarBotao("💪 FORÇA! [Espaço / Enter]", "btn btn-primary btn-lg", () =>
            this.enviarComando("acao_principal")
          )
        );
        break;
      case "mini_vigilia_soneca":
        this._controlesEl.append(
          criarBotao("⬅ Esquerda [A]", "btn btn-primary", () => this.enviarComando("faixa_0")),
          criarBotao("⬇ Centro [S]", "btn btn-primary", () => this.enviarComando("faixa_1")),
          criarBotao("➡ Direita [D]", "btn btn-primary", () => this.enviarComando("faixa_2"))
        );
        break;
      case "mini_rebatida_beco":
        this._controlesEl.append(
          criarBotao("Zona Alta [1]", "btn btn-secondary", () => this.enviarComando("faixa_0")),
          criarBotao("Zona Média [2]", "btn btn-secondary", () => this.enviarComando("faixa_1")),
          criarBotao("Zona Baixa [3]", "btn btn-secondary", () => this.enviarComando("faixa_2")),
          criarBotao("🐾 REBATER! [Espaço]", "btn btn-primary", () =>
            this.enviarComando("acao_principal")
          )
        );
        break;
      case "mini_serenata_telhado":
        this._controlesEl.append(
          criarBotao("🎵 Miado Agudo [A]", "btn btn-primary", () => this.enviarComando("faixa_0")),
          criarBotao("🎶 Ronrom Grave [S]", "btn btn-primary", () => this.enviarComando("faixa_1")),
          criarBotao("🌙 Uivo Dramático [D]", "btn btn-primary", () => this.enviarComando("faixa_2"))
        );
        break;
      case "mini_pesca_corrego": {
        const btnPuxar = criarBotao("🎣 FISGAR / SEGURAR [Espaço]", "btn btn-primary btn-lg");
        btnPuxar.addEventListener("pointerdown", (ev) => {
          ev.preventDefault();
          const est = this._instancia.obterEstado();
          if (est.especifico.minigameId === "mini_pesca_corrego") {
            if (est.especifico.fase === "espreita") {
              this.enviarComando("acao_principal");
            } else if (est.especifico.fase === "cabo_de_guerra") {
              this.enviarComando("segurar_inicio");
            }
          }
        });
        const soltar = (): void => {
          const est = this._instancia.obterEstado();
          if (
            est.especifico.minigameId === "mini_pesca_corrego" &&
            est.especifico.fase === "cabo_de_guerra"
          ) {
            this.enviarComando("segurar_fim");
          }
        };
        btnPuxar.addEventListener("pointerup", soltar);
        btnPuxar.addEventListener("pointerleave", soltar);
        btnPuxar.addEventListener("pointercancel", soltar);
        this._controlesEl.append(btnPuxar);
        break;
      }
    }
  }

  private aoPointerDownCanvas(ev: PointerEvent): void {
    if (this._instancia.status !== "em_andamento") return;
    const rect = this._canvas.getBoundingClientRect();
    const nx = (ev.clientX - rect.left) / Math.max(1, rect.width);
    const ny = (ev.clientY - rect.top) / Math.max(1, rect.height);

    switch (this._opcoes.minigameId) {
      case "mini_corrida_latas":
        this.enviarComando(ny < 0.56 ? "faixa_0" : ny < 0.76 ? "faixa_1" : "faixa_2");
        break;
      case "mini_treino_malhado":
        this.enviarComando("acao_principal");
        break;
      case "mini_vigilia_soneca":
      case "mini_serenata_telhado":
        this.enviarComando(nx < 0.36 ? "faixa_0" : nx < 0.64 ? "faixa_1" : "faixa_2");
        break;
      case "mini_rebatida_beco": {
        const faixa: ComandoMinigame = ny < 0.42 ? "faixa_0" : ny < 0.65 ? "faixa_1" : "faixa_2";
        this.enviarComando(faixa);
        this.enviarComando("acao_principal");
        break;
      }
      case "mini_pesca_corrego": {
        const est = this._instancia.obterEstado();
        if (est.especifico.minigameId === "mini_pesca_corrego") {
          if (est.especifico.fase === "espreita") {
            this.enviarComando("acao_principal");
          } else {
            this.enviarComando("segurar_inicio");
          }
        }
        break;
      }
    }
  }

  private aoPointerUpCanvas(): void {
    if (this._opcoes.minigameId === "mini_pesca_corrego" && this._instancia.status === "em_andamento") {
      this.enviarComando("segurar_fim");
    }
  }

  private aoKeyDown(ev: KeyboardEvent): void {
    if (this._destruido || ehFocoEmCampoEditavel(ev.target)) return;

    if (this._instancia.status === "aguardando" && (ev.key === "Enter" || ev.key === " ")) {
      ev.preventDefault();
      this.iniciarPartida();
      return;
    }
    if (this._instancia.status !== "em_andamento") return;

    const k = ev.key.toLowerCase();
    switch (this._opcoes.minigameId) {
      case "mini_corrida_latas":
        if (k === "arrowup" || k === "w") { ev.preventDefault(); this.enviarComando("direcao_cima"); }
        else if (k === "arrowdown" || k === "s") { ev.preventDefault(); this.enviarComando("direcao_baixo"); }
        else if (k === "1") this.enviarComando("faixa_0");
        else if (k === "2") this.enviarComando("faixa_1");
        else if (k === "3") this.enviarComando("faixa_2");
        else if (k === " " || k === "enter") { ev.preventDefault(); this.enviarComando("especial"); }
        break;
      case "mini_treino_malhado":
        if (k === " " || k === "enter") {
          ev.preventDefault();
          if (!ev.repeat) this.enviarComando("acao_principal");
        }
        break;
      case "mini_vigilia_soneca":
      case "mini_serenata_telhado":
        if (k === "a" || k === "arrowleft" || k === "1") { ev.preventDefault(); this.enviarComando("faixa_0"); }
        else if (k === "s" || k === "arrowdown" || k === "2") { ev.preventDefault(); this.enviarComando("faixa_1"); }
        else if (k === "d" || k === "arrowright" || k === "3") { ev.preventDefault(); this.enviarComando("faixa_2"); }
        break;
      case "mini_rebatida_beco":
        if (k === "arrowup" || k === "w") { ev.preventDefault(); this.enviarComando("direcao_cima"); }
        else if (k === "arrowdown" || k === "s") { ev.preventDefault(); this.enviarComando("direcao_baixo"); }
        else if (k === "1") this.enviarComando("faixa_0");
        else if (k === "2") this.enviarComando("faixa_1");
        else if (k === "3") this.enviarComando("faixa_2");
        else if (k === " " || k === "enter") { ev.preventDefault(); this.enviarComando("acao_principal"); }
        break;
      case "mini_pesca_corrego":
        if (k === " " || k === "enter") {
          ev.preventDefault();
          if (this._segurandoTeclaEspaco) return;
          this._segurandoTeclaEspaco = true;
          const est = this._instancia.obterEstado();
          if (est.especifico.minigameId === "mini_pesca_corrego") {
            if (est.especifico.fase === "espreita") {
              this.enviarComando("acao_principal");
            } else {
              this.enviarComando("segurar_inicio");
            }
          }
        }
        break;
    }
  }

  private aoKeyUp(ev: KeyboardEvent): void {
    const k = ev.key.toLowerCase();
    if (this._opcoes.minigameId === "mini_pesca_corrego" && (k === " " || k === "enter")) {
      this._segurandoTeclaEspaco = false;
      this.enviarComando("segurar_fim");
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
      this.desenharCena(est, dtMs);

      this._rafId = requestAnimationFrame(tick);
    };
    this._rafId = requestAnimationFrame(tick);
  }

  private desenharProp(
    ctx: CanvasRenderingContext2D,
    id: ChaveMinigameProp,
    cx: number,
    cy: number,
    largura: number,
    altura: number,
    frameIdx?: number,
    totalFrames: number = 1
  ): void {
    const img = this.obterPropImg(id);
    if (!img || !img.complete || img.naturalWidth === 0) return;
    if (totalFrames > 1 && frameIdx !== undefined) {
      const cw = img.naturalWidth / totalFrames;
      const sx = (frameIdx % totalFrames) * cw;
      ctx.drawImage(img, sx, 0, cw, img.naturalHeight, cx - largura / 2, cy - altura / 2, largura, altura);
    } else {
      ctx.drawImage(img, cx - largura / 2, cy - altura / 2, largura, altura);
    }
  }

  private desenharHeroi(
    ctx: CanvasRenderingContext2D,
    x: number,
    baselineY: number,
    escala: number = 1.1
  ): void {
    const img = this.carregarImg(
      assetResolver.obterUrlSprite(this._opcoes.protagonista.spriteVarianteId)
    );
    if (img.complete && img.naturalWidth > 0) {
      this._ctrlHeroi.desenharEmCanvas(ctx, img, x, baselineY, escala, false);
    }
  }

  private desenharCena(est: EstadoMinigame, dtMs: number): void {
    const ctx = this._ctx;
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, LOG_W, LOG_H);

    const bg = this.carregarImg(assetResolver.obterUrlMinigameBackground(this._opcoes.minigameId));
    const esp = est.especifico;

    if (esp.minigameId === "mini_corrida_latas") {
      this.desenharCorridaLatas(ctx, bg, esp, dtMs, est.status === "em_andamento");
      return;
    }

    if (bg.complete && bg.naturalWidth > 0) {
      ctx.drawImage(bg, 0, 0, LOG_W, LOG_H);
    } else {
      ctx.fillStyle = "#1d1a2c";
      ctx.fillRect(0, 0, LOG_W, LOG_H);
    }

    switch (esp.minigameId) {
      case "mini_treino_malhado":
        this.desenharTreinoMalhado(ctx, esp);
        break;
      case "mini_vigilia_soneca":
        this.desenharVigiliaSoneca(ctx, esp);
        break;
      case "mini_rebatida_beco":
        this.desenharRebatidaBeco(ctx, esp);
        break;
      case "mini_serenata_telhado":
        this.desenharSerenataTelhado(ctx, esp);
        break;
      case "mini_pesca_corrego":
        this.desenharPescaCorrego(ctx, esp);
        break;
    }
  }

  /**
   * Corrida das Latas: scroll horizontal contínuo com **espelhamento alternado (`scaleX(-1)`)**
   * e `corrida-moto-passagem.png` trafegando **somente na faixa inferior sem colisão física**.
   */
  private desenharCorridaLatas(
    ctx: CanvasRenderingContext2D,
    bg: HTMLImageElement,
    esp: SnapshotCorridaLatas,
    dtMs: number,
    ativo: boolean
  ): void {
    const vel = ativo ? (esp.arrancadaAtiva ? 520 : 300) : 60;
    this._scrollCorridaX = (this._scrollCorridaX + (vel * dtMs) / 1000) % (LOG_W * 2);

    if (bg.complete && bg.naturalWidth > 0) {
      const baseTile = Math.floor(this._scrollCorridaX / LOG_W);
      const offset = this._scrollCorridaX % LOG_W;
      for (let t = 0; t < 2; t++) {
        const dx = Math.round(t * LOG_W - offset);
        const espelhado = (baseTile + t) % 2 === 1;
        ctx.save();
        if (espelhado) {
          ctx.translate(dx + LOG_W, 0);
          ctx.scale(-1, 1);
          ctx.drawImage(bg, 0, 0, LOG_W, LOG_H);
        } else {
          ctx.drawImage(bg, dx, 0, LOG_W, LOG_H);
        }
        ctx.restore();
      }
    }

    const faixasY: readonly number[] = [355, 495, 625];
    const nomesFaixa = ["Muro", "Calçada", "Meio-Fio (atenção à buzina!)"];
    faixasY.forEach((fy, idx) => {
      ctx.fillStyle =
        esp.faixaAtual === idx ? "rgba(245, 197, 66, 0.22)" : "rgba(18, 14, 28, 0.25)";
      ctx.fillRect(0, fy - 48, LOG_W, 88);
      ctx.fillStyle = "rgba(255,255,255,0.65)";
      ctx.font = "700 13px monospace";
      ctx.fillText(nomesFaixa[idx]!, 18, fy - 24);
    });

    // Itens (latas & tampinhas douradas)
    for (const item of esp.itens) {
      const ix = 160 + item.progressoX * (LOG_W - 180);
      const iy = faixasY[item.faixa]!;
      this.desenharProp(
        ctx,
        item.tipo === "tampinha_dourada" ? "corrida-tampinha-dourada" : "corrida-lata",
        ix,
        iy,
        64,
        64
      );
    }

    // Rival Bolinha (indicador discreto à frente)
    const rivalX = 240 + Math.max(0.05, Math.min(0.95, esp.rivalProgressoX)) * 780;
    ctx.fillStyle = "rgba(224,79,95,0.85)";
    ctx.fillRect(rivalX - 32, 300, 64, 20);
    ctx.fillStyle = "#fff";
    ctx.font = "700 11px monospace";
    ctx.textAlign = "center";
    ctx.fillText("BOLINHA", rivalX, 314);
    ctx.textAlign = "left";

    // Herói (pula para o alto se estiver no meio-fio ao levar susto — ZERO atropelamento!)
    const heroiY = faixasY[esp.faixaAtual]! + 34 - (esp.atordoadoMs > 0 ? 48 : 0);
    this.desenharHeroi(ctx, 210, heroiY, esp.arrancadaAtiva ? 1.18 : 1.05);

    // Moto trafega EXCLUSIVAMENTE na faixa inferior (asfalto y=682, abaixo do gato!)
    if (esp.faseMoto === "aviso") {
      this.desenharProp(ctx, "corrida-alerta-moto", LOG_W - 110, 625, 96, 96);
    } else if (esp.faseMoto === "passagem") {
      const mx = esp.motoProgressoX * (LOG_W + 240) - 120;
      this.desenharProp(ctx, "corrida-moto-passagem", mx, 672, 220, 110);
    }

    // Barra de Arrancada (0..4)
    ctx.fillStyle = "rgba(18,14,28,0.88)";
    ctx.fillRect(24, 68, 250, 28);
    ctx.strokeStyle = "#f5c542";
    ctx.lineWidth = 2;
    ctx.strokeRect(24, 68, 250, 28);
    const pct = Math.min(1, esp.arrancadaAtiva ? 1 : esp.cargaArrancada / 4);
    ctx.fillStyle = esp.arrancadaAtiva ? "#34c77b" : "#f5c542";
    ctx.fillRect(28, 72, Math.round(242 * pct), 20);
    ctx.fillStyle = "#16121f";
    ctx.font = "700 12px monospace";
    ctx.fillText(
      esp.arrancadaAtiva ? "⚡ ARRANCADA ATIVA!" : `ARRANCADA ${esp.cargaArrancada}/4`,
      36,
      86
    );
  }

  private desenharTreinoMalhado(
    ctx: CanvasRenderingContext2D,
    esp: SnapshotTreinoMalhado
  ): void {
    const propEx: ChaveMinigameProp =
      esp.exercicioAtual === "supino_lata"
        ? "treino-supino-lata"
        : esp.exercicioAtual === "barra_muro"
          ? "treino-barra-muro"
          : "treino-caixa-agachamento";

    this.desenharProp(ctx, propEx, 520, 470, 240, 200);
    this.desenharHeroi(ctx, 410, 560, 1.35);
    this.desenharProp(
      ctx,
      "treino-mestre-pose-maromba",
      900,
      480,
      210,
      210,
      Math.floor(this._tempoVisualMs / 250),
      1
    );

    // Painel de série / barra de cadência
    ctx.fillStyle = "rgba(18,14,28,0.88)";
    ctx.fillRect(240, 575, 800, 94);
    ctx.strokeStyle = "#f5c542";
    ctx.lineWidth = 3;
    ctx.strokeRect(240, 575, 800, 94);

    if (esp.fase === "serie") {
      const bx = 280;
      const bw = 720;
      const by = 618;
      ctx.fillStyle = "#2d2640";
      ctx.fillRect(bx, by, bw, 28);

      // Zona boa e perfeita
      const bomX = bx + (esp.alvoCentro - esp.toleranciaBom) * bw;
      const bomW = esp.toleranciaBom * 2 * bw;
      ctx.fillStyle = "rgba(78, 168, 222, 0.65)";
      ctx.fillRect(bomX, by, bomW, 28);

      const perfX = bx + (esp.alvoCentro - esp.toleranciaPerfeito) * bw;
      const perfW = esp.toleranciaPerfeito * 2 * bw;
      ctx.fillStyle = "#34c77b";
      ctx.fillRect(perfX, by, perfW, 28);

      // Cursor
      const cx = bx + esp.cursorPosicao * bw;
      ctx.fillStyle = "#fff3c4";
      ctx.fillRect(cx - 5, by - 8, 10, 44);

      ctx.fillStyle = "#fff3c4";
      ctx.font = "700 16px monospace";
      ctx.textAlign = "center";
      ctx.fillText(
        `SÉRIE ${esp.serieAtual}/3 · REP ${esp.repeticaoAtual}/4 — ${esp.exercicioAtual.replace(/_/g, " ").toUpperCase()}`,
        LOG_W / 2,
        602
      );
      ctx.textAlign = "left";
    } else {
      ctx.fillStyle = "#f5c542";
      ctx.fillRect(280, 618, Math.round(7.2 * esp.progressoClimax), 28);
      ctx.fillStyle = "#fff3c4";
      ctx.font = "700 18px monospace";
      ctx.textAlign = "center";
      ctx.fillText(
        `🔥 CLÍMAX FINAL! TOQUE RÁPIDO! (${Math.round(esp.progressoClimax)}%)`,
        LOG_W / 2,
        602
      );
      ctx.textAlign = "left";
    }
  }

  private desenharVigiliaSoneca(
    ctx: CanvasRenderingContext2D,
    esp: SnapshotVigiliaSoneca
  ): void {
    const cx = LOG_W / 2;
    const cy = 530;
    this.desenharHeroi(ctx, cx, cy + 40, 1.35);

    const origens: readonly { readonly x: number; readonly y: number; readonly rotulo: string }[] = [
      { x: 180, y: 200, rotulo: "[A] ESQ" },
      { x: LOG_W / 2, y: 120, rotulo: "[S] CENTRO" },
      { x: LOG_W - 180, y: 200, rotulo: "[D] DIR" },
    ];

    // Zonas de acerto ao redor do gato
    origens.forEach((o) => {
      const tx = o.x + (cx - o.x) * 0.78;
      const ty = o.y + (cy - o.y) * 0.78;
      ctx.strokeStyle = "rgba(245,197,66,0.7)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(tx, ty, 44, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = "#fff3c4";
      ctx.font = "700 13px monospace";
      ctx.textAlign = "center";
      ctx.fillText(o.rotulo, tx, ty + 62);
    });
    ctx.textAlign = "left";

    for (const onda of esp.ondas) {
      const o = origens[onda.faixa]!;
      const ox = o.x + (cx - o.x) * onda.progresso;
      const oy = o.y + (cy - o.y) * onda.progresso;
      this.desenharProp(
        ctx,
        onda.tipo === "borboleta" ? "soneca-borboleta-bonus" : "soneca-ovelha-novelo",
        ox,
        oy,
        78,
        78
      );
    }

    if (esp.alertaPercentual < 55) {
      this.desenharProp(ctx, "soneca-bolha-zzz", cx + 75, cy - 85, 64, 64);
    }

    // Pálpebras fechando suavemente conforme o sono aumenta
    const hPalpebra = Math.round(esp.palpebrasFechamento * (LOG_H * 0.42));
    if (hPalpebra > 0) {
      ctx.fillStyle = "rgba(12, 8, 22, 0.88)";
      ctx.fillRect(0, 0, LOG_W, hPalpebra);
      ctx.fillRect(0, LOG_H - hPalpebra, LOG_W, hPalpebra);
    }

    // Medidor de Alerta
    ctx.fillStyle = "rgba(18,14,28,0.88)";
    ctx.fillRect(28, 70, 260, 26);
    ctx.fillStyle = esp.alertaPercentual > 40 ? "#34c77b" : "#e04f5f";
    ctx.fillRect(32, 74, Math.round(2.52 * esp.alertaPercentual), 18);
    ctx.fillStyle = "#fff";
    ctx.font = "700 12px monospace";
    ctx.fillText(`ALERTA ${Math.round(esp.alertaPercentual)}%`, 40, 88);
  }

  private desenharRebatidaBeco(
    ctx: CanvasRenderingContext2D,
    esp: SnapshotRebatidaBeco
  ): void {
    const zonasY: readonly number[] = [250, 390, 530];
    this.desenharProp(ctx, "rebatida-alvo-lata", 980, 220, 96, 96);
    this.desenharProp(ctx, "rebatida-alvo-carne", 1110, 320, 96, 96);
    this.desenharProp(ctx, "rebatida-lancador", 1060, 440, 140, 140);

    // 3 zonas de mira na frente do gato
    zonasY.forEach((zy, idx) => {
      const sel = esp.zonaMira === idx;
      ctx.fillStyle = sel ? "rgba(245, 197, 66, 0.34)" : "rgba(20, 16, 30, 0.35)";
      ctx.fillRect(280, zy - 52, 140, 104);
      ctx.strokeStyle = sel ? "#f5c542" : "rgba(255,255,255,0.4)";
      ctx.lineWidth = sel ? 4 : 2;
      ctx.strokeRect(280, zy - 52, 140, 104);
      ctx.fillStyle = "#fff3c4";
      ctx.font = "700 14px monospace";
      ctx.fillText(`[${idx + 1}]`, 292, zy - 30);
    });

    this.desenharHeroi(ctx, 210, zonasY[esp.zonaMira]! + 72, 1.25);

    // Bolinha em voo / telégrafo
    const bx = 1010 - esp.progressoVoo * 660;
    const by = zonasY[esp.zonaAtualBola]!;
    const propBola: ChaveMinigameProp =
      esp.tipoArremesso === "folha_seca"
        ? "rebatida-bolinha-folha"
        : esp.tipoArremesso === "curva_vento"
          ? "rebatida-pregador-curva"
          : "rebatida-bolinha-papel";
    const esc = 44 + esp.progressoVoo * 34;
    this.desenharProp(ctx, propBola, bx, by, esc, esc);

    // Indicador de arremesso
    ctx.fillStyle = "rgba(18,14,28,0.88)";
    ctx.fillRect(24, 68, 340, 32);
    ctx.fillStyle = "#fde68a";
    ctx.font = "700 14px monospace";
    ctx.fillText(
      `ARREMESSO ${esp.arremessoNumero}/${esp.totalArremessos} · ${esp.tipoArremesso.replace("_", " ").toUpperCase()} · HR: ${esp.homeRuns}`,
      36,
      89
    );
  }

  private desenharSerenataTelhado(
    ctx: CanvasRenderingContext2D,
    esp: SnapshotSerenataTelhado
  ): void {
    // Janela do vizinho (acende quando grita "XÔ!")
    this.desenharProp(ctx, "serenata-janela-vizinho", 260, 210, 180, 180);
    if (esp.janelaVizinhoAcesaMs > 0) {
      ctx.fillStyle = "rgba(253, 224, 71, 0.35)";
      ctx.fillRect(180, 130, 160, 160);
      ctx.fillStyle = "#fff3c4";
      ctx.font = "700 22px monospace";
      ctx.fillText("XÔ!! 💢", 215, 118);
    }

    this.desenharHeroi(ctx, 260, 560, 1.3);
    this.desenharProp(ctx, "serenata-microfone", 375, 495, 72, 120);

    // Trilho de 3 pistas musicais
    const pistaX: readonly number[] = [560, 740, 920];
    const cores = ["#f5c542", "#67d8ef", "#c084fc"];
    const teclas = ["A · MIADO", "S · RONROM", "D · UIVO"];
    const hitY = 580;

    ctx.fillStyle = "rgba(14, 10, 28, 0.78)";
    ctx.fillRect(470, 95, 540, 545);
    ctx.strokeStyle = esp.modoPaixaoAtivo ? "#f5c542" : "#67d8ef";
    ctx.lineWidth = 3;
    ctx.strokeRect(470, 95, 540, 545);

    pistaX.forEach((px, idx) => {
      ctx.strokeStyle = "rgba(255,255,255,0.18)";
      ctx.beginPath();
      ctx.moveTo(px, 105);
      ctx.lineTo(px, 625);
      ctx.stroke();

      ctx.strokeStyle = cores[idx]!;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(px, hitY, 32, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = cores[idx]!;
      ctx.font = "700 13px monospace";
      ctx.textAlign = "center";
      ctx.fillText(teclas[idx]!, px, 628);
    });
    ctx.textAlign = "left";

    // Notas descendo (janela visível 1800ms)
    for (const nota of esp.notasVisiveis) {
      if (nota.estado !== "pendente") continue;
      const ny = hitY - (nota.distanciaMs / 1800) * 460;
      if (ny < 95 || ny > 640) continue;
      const px = pistaX[nota.faixa]!;
      ctx.fillStyle = cores[nota.faixa]!;
      ctx.beginPath();
      ctx.arc(px, ny, 24, 0, Math.PI * 2);
      ctx.fill();
      this.desenharProp(ctx, "serenata-notas", px, ny, 40, 40, nota.faixa, 3);
    }

    if (esp.modoPaixaoAtivo) {
      ctx.fillStyle = "#fde68a";
      ctx.font = "700 20px monospace";
      ctx.fillText("✨ MODO PAIXÃO FELINA ✨", 490, 128);
    }
  }

  private desenharPescaCorrego(
    ctx: CanvasRenderingContext2D,
    esp: SnapshotPescaCorrego
  ): void {
    this.desenharHeroi(ctx, 290, 430, 1.25);

    // Linha de pesca até a água
    ctx.strokeStyle = "#e2e8f0";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(370, 325);
    ctx.lineTo(740, 470);
    ctx.stroke();

    if (esp.fase === "espreita") {
      this.desenharProp(ctx, "pesca-sombra-peixe", 740, 505, 130, 72);
      if (esp.ondulacaoAtual === "finta_folha") {
        this.desenharProp(ctx, "pesca-finta-folha", 740, 465, 84, 84);
      } else if (esp.ondulacaoAtual === "finta_chinelo") {
        this.desenharProp(ctx, "pesca-finta-chinelo", 740, 465, 96, 96);
      } else if (esp.ondulacaoAtual === "fisgada_real") {
        this.desenharProp(ctx, "pesca-boia-alerta", 740, 415, 110, 110);
      }
    } else if (esp.fase === "cabo_de_guerra") {
      const propPeixe: ChaveMinigameProp =
        esp.peixeAtual === "leviata_dourado"
          ? "pesca-leviata-dourado"
          : esp.peixeAtual === "sardinha"
            ? "pesca-peixe-sardinha"
            : "pesca-peixe-lambari";
      const tremor = Math.sin(this._tempoVisualMs * 0.04) * 10;
      this.desenharProp(ctx, propPeixe, 740 + tremor, 460, 148, 108);

      // Barra horizontal de equilíbrio
      const bx = 280;
      const bw = 720;
      ctx.fillStyle = "rgba(18,14,28,0.9)";
      ctx.fillRect(240, 560, 800, 118);
      ctx.strokeStyle = "#67d8ef";
      ctx.lineWidth = 3;
      ctx.strokeRect(240, 560, 800, 118);

      ctx.fillStyle = "#1e293b";
      ctx.fillRect(bx, 598, bw, 28);
      ctx.fillStyle = "#34c77b";
      ctx.fillRect(
        bx + esp.zonaVerdeMin * bw,
        598,
        (esp.zonaVerdeMax - esp.zonaVerdeMin) * bw,
        28
      );
      const cx = bx + esp.cursorEquilibrio * bw;
      ctx.fillStyle = "#f5c542";
      ctx.fillRect(cx - 8, 590, 16, 44);

      // Progresso da captura
      ctx.fillStyle = "#38bdf8";
      ctx.fillRect(bx, 644, Math.round(7.2 * esp.progressoCaptura), 16);
      ctx.fillStyle = "#fff3c4";
      ctx.font = "700 14px monospace";
      ctx.fillText(
        `SEGURE/SOLTE! Captura: ${Math.round(esp.progressoCaptura)}% (${(esp.tempoCaboRestanteMs / 1000).toFixed(1)}s)`,
        bx,
        586
      );
    } else if (esp.fase === "captura_celebracao" && esp.peixeAtual) {
      const propPeixe: ChaveMinigameProp =
        esp.peixeAtual === "leviata_dourado"
          ? "pesca-leviata-dourado"
          : esp.peixeAtual === "sardinha"
            ? "pesca-peixe-sardinha"
            : "pesca-peixe-lambari";
      this.desenharProp(ctx, propPeixe, LOG_W / 2, 320, 220, 160);
    }

    // Cesto de peixes capturados
    ctx.fillStyle = "rgba(18,14,28,0.85)";
    ctx.fillRect(24, 68, 250, 30);
    ctx.fillStyle = "#fde68a";
    ctx.font = "700 13px monospace";
    ctx.fillText(
      `FISGADOS: ${esp.peixesCapturados.length}/${esp.limiteCapturas}`,
      38,
      88
    );
  }
}
