import { GerenciadorJogo } from "../application/GerenciadorJogo";
import type { Gato } from "../domain/entities/Gato";
import type { CodigoMinigame } from "../domain/minigames";
import type { ModoCampanhaCidade } from "../domain/modes";
import type { LentePercepcao, PeriodoDia } from "../domain/types/CombateTypes";
import { AssetResolver } from "./AssetResolver";
import { AudioService } from "./audio/AudioService";
import type { BatalhaView } from "./battle/BatalhaView";
import { BarraGlobal } from "./components/BarraGlobal";
import {
  aplicarAtributosDocumento,
  criarEl,
  ehFocoEmCampoEditavel,
  type RotaApp,
} from "./components/DomUtils";
import { confirmarModal, haModalAberto } from "./components/ModalBase";
import { ToastService } from "./components/ToastService";
import type { ContextoShellUI, SessaoSubtela } from "./controllers/ContextoShellUI";
import type { ControladorCampanhaUI } from "./controllers/ControladorCampanhaUI";
import type { ControladorPartidasLivresUI } from "./controllers/ControladorPartidasLivresUI";
import type { MapaBairroView } from "./map/MapaBairroView";

/**
 * Shell principal e roteador em memória de **Bolas de Pelo: Guerra dos Becos** (Módulo `13`).
 * - Gerencia `BarraGlobal`, `ToastService` (fronteira polimórfica de `DominioError`),
 *   `AudioService` sincronizado à persistência e atalhos globais (`F11`, `M`, `L`, `Tab`, `F`/`I`, `Esc`).
 * - Realiza **code-splitting sob demanda (`dynamic import`)** por view e por subcontrolador
 *   (`ControladorCampanhaUI`, `ControladorPartidasLivresUI`, `BatalhaView`, `MapaBairroView`, `MinigameStageView`).
 * - Mantém `ModoCampanhaCidade` pausada e 100% isolada quando o jogador visita modos paralelos.
 */
export class AppShell {
  private readonly _root: HTMLElement;
  private readonly _jogo: GerenciadorJogo;
  private readonly _audio: AudioService;
  private readonly _toast: ToastService;
  private readonly _barra: BarraGlobal;
  private readonly _main: HTMLElement;
  private readonly _contextoShell: ContextoShellUI;

  private _rotaAtual: RotaApp = "titulo";
  private _subtela: SessaoSubtela = "menu";
  private _periodoDoc: PeriodoDia = "dia";
  private _campanhaAtiva: ModoCampanhaCidade | null = null;
  private _cleanupAtual: (() => void) | null = null;
  private _mapaAtual: MapaBairroView | null = null;
  private _batalhaAtualView: BatalhaView | null = null;
  private _tokenNavegacao: number = 0;

  private _campanhaCtrlPromise: Promise<ControladorCampanhaUI> | null = null;
  private _partidasLivresCtrlPromise: Promise<ControladorPartidasLivresUI> | null = null;
  private _onKeyDownGlobal: (ev: KeyboardEvent) => void;

  constructor(root: HTMLElement, jogo?: GerenciadorJogo) {
    this._root = root;
    this._jogo = jogo ?? new GerenciadorJogo();

    AssetResolver.registrarFontesLocais();

    this._audio = new AudioService({
      mudoInicial: this._jogo.audioMudo,
      volumeMusicaInicial: this._jogo.volumeMusica,
      volumeSfxInicial: this._jogo.volumeSfx,
      onPreferenciasAlteradas: (prefs) => {
        this._jogo.audioMudo = prefs.mudo;
        this._jogo.volumeMusica = prefs.volumeMusica;
        this._jogo.volumeSfx = prefs.volumeSfx;
        this.sincronizarBarra();
      },
    });

    this._toast = new ToastService(this._audio);
    this._toast.montar(document.body);

    this._barra = new BarraGlobal({
      onNavegar: (rota) => void this.navegarPara(rota),
      onAlternarLente: () => this.alternarLente(),
      onAlternarMudo: () => {
        this._audio.alternarMudo();
        this.sincronizarBarra();
        this._batalhaAtualView?.sincronizarTudo();
      },
      onAlterarVolumeMusica: (v) => this._audio.definirVolumeMusica(v),
      onAlterarVolumeSfx: (v) => this._audio.definirVolumeSfx(v),
    });

    this._main = criarEl("main", {
      attrs: {
        style:
          "flex:1;display:flex;flex-direction:column;min-height:0;min-width:0;width:100%;max-width:100%;",
      },
    });

    this._contextoShell = {
      jogo: this._jogo,
      audio: this._audio,
      toast: this._toast,
      main: this._main,
      obterLente: () => this.obterLente(),
      alternarLente: () => this.alternarLente(),
      definirPeriodoDocumento: (p) => this.definirPeriodoDocumento(p),
      obterCampanhaAtiva: () => this._campanhaAtiva,
      definirCampanhaAtiva: (c) => {
        this._campanhaAtiva = c;
      },
      prepararSubtela: (subtela, rota) => this.prepararSubtela(subtela, rota),
      tokenAindaValido: (token) => token === this._tokenNavegacao,
      registrarCleanup: (cleanup) => {
        this._cleanupAtual = cleanup;
      },
      registrarMapaAtual: (mapa) => {
        this._mapaAtual = mapa;
      },
      obterMapaAtual: () => this._mapaAtual,
      registrarBatalhaAtual: (batalha) => {
        this._batalhaAtualView = batalha;
      },
      navegarPara: (rota) => this.navegarPara(rota),
      renderizarRotaMenu: (rota) => this.renderizarRotaMenu(rota),
      iniciarMinigame: (id, prot, naCampanha) => this.iniciarMinigame(id, prot, naCampanha),
    };

    const appWrap = criarEl("div", {
      attrs: {
        style: "min-height:100vh;width:100%;max-width:100%;min-width:0;display:flex;flex-direction:column;",
      },
      filhos: [this._barra.elemento, this._main],
    });

    this._root.replaceChildren(appWrap);
    aplicarAtributosDocumento(this._jogo.lentePreferida, this._periodoDoc);

    this._onKeyDownGlobal = (ev: KeyboardEvent) => this.aoKeyDownGlobal(ev);
    window.addEventListener("keydown", this._onKeyDownGlobal);

    void this.navegarPara("titulo");
  }

  public obterLente(): LentePercepcao {
    return this._jogo.lentePreferida;
  }

  public alternarLente(): void {
    const nova: LentePercepcao = this._jogo.lentePreferida === "felina" ? "humana" : "felina";
    this._jogo.lentePreferida = nova;
    this._audio.tocarSfx("sfx_troca_lente");
    aplicarAtributosDocumento(nova, this._periodoDoc);
    this.sincronizarBarra();

    if (this._subtela === "batalha") {
      this._batalhaAtualView?.sincronizarTudo();
    } else if (this._subtela === "mapa") {
      this._mapaAtual?.sincronizarHud(true);
    } else if (this._subtela === "menu") {
      void this.renderizarRotaMenu(this._rotaAtual);
    }
  }

  public async navegarPara(rota: RotaApp): Promise<void> {
    if (this._subtela === "batalha" || this._subtela === "minigame") {
      const sair = await confirmarModal({
        titulo: "Sair da partida atual?",
        mensagem:
          this._subtela === "batalha"
            ? "Se sair agora, o combate em andamento será encerrado sem salvar vitória."
            : "Se sair agora, o minigame atual será encerrado sem salvar recorde.",
        textoConfirmar: "Sair",
        perigoso: true,
      });
      if (!sair) return;
      this._audio.definirCamadaEspecial(false);
    }

    this._rotaAtual = rota;
    this._audio.tocarSfx("sfx_ui_clique");
    this.definirPeriodoDocumento("dia");

    if (rota === "campanha") {
      const ctrl = await this.obterControladorCampanha();
      await ctrl.entrarEmCampanha();
      return;
    }

    await this.renderizarRotaMenu(rota);
  }

  public destruir(): void {
    this._tokenNavegacao += 1;
    window.removeEventListener("keydown", this._onKeyDownGlobal);
    this.desmontarAtual();
    this._barra.destruir();
    this._toast.destruir();
    this._audio.destruir();
  }

  private definirPeriodoDocumento(periodo: PeriodoDia): void {
    this._periodoDoc = periodo;
    aplicarAtributosDocumento(this._jogo.lentePreferida, periodo);
  }

  private sincronizarBarra(): void {
    const mostrarBarra = this._rotaAtual !== "titulo" && this._subtela !== "batalha";
    this._barra.definirVisivel(mostrarBarra);
    this._barra.atualizar({
      rotaAtual: this._rotaAtual,
      lente: this._jogo.lentePreferida,
      campanhaAtiva: this._campanhaAtiva !== null,
      campanhaPausada: this._campanhaAtiva !== null && this._rotaAtual !== "campanha",
      recolhida: this._subtela === "minigame",
      audio: this._audio.obterEstado(),
    });
  }

  private desmontarAtual(): void {
    this._cleanupAtual?.();
    this._cleanupAtual = null;
    this._mapaAtual = null;
    this._batalhaAtualView = null;
  }

  private prepararSubtela(subtela: SessaoSubtela, rota?: RotaApp): number {
    this._tokenNavegacao += 1;
    this.desmontarAtual();
    if (rota !== undefined) {
      this._rotaAtual = rota;
    }
    this._subtela = subtela;
    this.sincronizarBarra();
    return this._tokenNavegacao;
  }

  private obterControladorCampanha(): Promise<ControladorCampanhaUI> {
    if (!this._campanhaCtrlPromise) {
      this._campanhaCtrlPromise = import("./controllers/ControladorCampanhaUI").then(
        ({ ControladorCampanhaUI }) => new ControladorCampanhaUI(this._contextoShell)
      );
    }
    return this._campanhaCtrlPromise;
  }

  private obterControladorPartidasLivres(): Promise<ControladorPartidasLivresUI> {
    if (!this._partidasLivresCtrlPromise) {
      this._partidasLivresCtrlPromise = import("./controllers/ControladorPartidasLivresUI").then(
        ({ ControladorPartidasLivresUI }) =>
          new ControladorPartidasLivresUI(this._contextoShell, async (camp) => {
            const ctrl = await this.obterControladorCampanha();
            return ctrl.montarMapaCampanha(camp);
          })
      );
    }
    return this._partidasLivresCtrlPromise;
  }

  private async iniciarMinigame(
    id: CodigoMinigame,
    protagonista: Gato,
    naCampanha: boolean
  ): Promise<void> {
    const ctrl = await this.obterControladorPartidasLivres();
    await ctrl.iniciarMinigame(id, protagonista, naCampanha);
  }

  private async renderizarRotaMenu(rota: RotaApp): Promise<void> {
    if (rota === "campanha") {
      const ctrl = await this.obterControladorCampanha();
      await ctrl.entrarEmCampanha();
      return;
    }

    const token = this.prepararSubtela("menu", rota);
    this.definirPeriodoDocumento("dia");
    this._audio.tocarBgm("bgm_mapa_bairro");

    switch (rota) {
      case "titulo": {
        const { criarTituloView } = await import("./views/TituloView");
        if (token !== this._tokenNavegacao) return;

        const camp = this._campanhaAtiva;
        const resumo = camp
          ? camp.estado === "vitoria_campanha"
            ? "Concluída · Livre"
            : `Ato ${Math.min(camp.atosConcluidos + 1, 5)}/5`
          : undefined;
        const v = criarTituloView({
          jogo: this._jogo,
          audio: this._audio,
          toast: this._toast,
          obterLente: () => this.obterLente(),
          onAlternarLente: () => this.alternarLente(),
          temCampanhaAtiva: camp !== null,
          ...(resumo ? { resumoCampanha: resumo } : {}),
          onNovaCampanha: () => {
            void this.obterControladorCampanha().then((c) => c.abrirModalNovaCampanha());
          },
          onContinuarCampanha: () => void this.navegarPara("campanha"),
          onNavegar: (r) => void this.navegarPara(r),
          onElencoAlterado: () => void this.renderizarRotaMenu("titulo"),
        });
        this._main.replaceChildren(v.elemento);
        this._cleanupAtual = v.destruir;
        return;
      }

      case "meus-gatos": {
        const { criarMeusGatosView } = await import("./views/MeusGatosView");
        if (token !== this._tokenNavegacao) return;

        const idsCamp = new Set(
          this._campanhaAtiva?.esquadraoJogador.membros.map((g) => g.id) ?? []
        );
        const v = criarMeusGatosView({
          jogo: this._jogo,
          audio: this._audio,
          toast: this._toast,
          idsEmUsoCampanha: idsCamp,
        });
        this._main.replaceChildren(v.elemento);
        this._cleanupAtual = v.destruir;
        return;
      }

      case "duelo": {
        const { criarDueloView } = await import("./views/DueloView");
        if (token !== this._tokenNavegacao) return;

        const v = criarDueloView({
          jogo: this._jogo,
          audio: this._audio,
          toast: this._toast,
          obterLente: () => this.obterLente(),
          onIniciarDuelo: (duelo) => {
            void this.obterControladorPartidasLivres().then((c) => c.iniciarBatalhaDuelo(duelo));
          },
          onIrMeusGatos: () => void this.navegarPara("meus-gatos"),
        });
        this._main.replaceChildren(v.elemento);
        this._cleanupAtual = v.destruir;
        return;
      }

      case "desafios": {
        const { criarDesafiosView } = await import("./views/DesafiosView");
        if (token !== this._tokenNavegacao) return;

        const v = criarDesafiosView({
          jogo: this._jogo,
          audio: this._audio,
          toast: this._toast,
          obterLente: () => this.obterLente(),
          onIniciarDesafio: (desafio) => {
            void this.obterControladorPartidasLivres().then((c) =>
              c.iniciarBatalhaDesafio(desafio)
            );
          },
        });
        this._main.replaceChildren(v.elemento);
        this._cleanupAtual = v.destruir;
        return;
      }

      case "minigames": {
        const { criarMinigamesHubView } = await import("./views/MinigamesHubView");
        if (token !== this._tokenNavegacao) return;

        const v = criarMinigamesHubView({
          jogo: this._jogo,
          audio: this._audio,
          obterLente: () => this.obterLente(),
          onJogarMinigame: (id, prot) => void this.iniciarMinigame(id, prot, false),
        });
        this._main.replaceChildren(v.elemento);
        this._cleanupAtual = v.destruir;
        return;
      }

      case "multiplayer": {
        const { criarMultiplayerLobbyView } = await import("./views/MultiplayerLobbyView");
        if (token !== this._tokenNavegacao) return;

        const v = criarMultiplayerLobbyView({
          jogo: this._jogo,
          audio: this._audio,
          toast: this._toast,
          obterLente: () => this.obterLente(),
          onIniciarMultiplayer: (partida) => {
            void this.obterControladorPartidasLivres().then((c) =>
              c.iniciarBatalhaMultiplayer(partida)
            );
          },
        });
        this._main.replaceChildren(v.elemento);
        this._cleanupAtual = v.destruir;
        return;
      }

      case "ranking": {
        const { criarRankingMedalhasView } = await import("./views/RankingMedalhasView");
        if (token !== this._tokenNavegacao) return;

        const v = criarRankingMedalhasView({
          jogo: this._jogo,
          audio: this._audio,
          obterLente: () => this.obterLente(),
        });
        this._main.replaceChildren(v.elemento);
        this._cleanupAtual = v.destruir;
        return;
      }
    }
  }

  private aoKeyDownGlobal(ev: KeyboardEvent): void {
    if (ev.key === "F11") {
      ev.preventDefault();
      if (document.fullscreenElement) {
        void document.exitFullscreen().catch(() => undefined);
      } else if (typeof document.documentElement.requestFullscreen === "function") {
        void document.documentElement.requestFullscreen().catch(() => undefined);
      }
      return;
    }

    if (ehFocoEmCampoEditavel(ev.target)) {
      return;
    }

    const temDialogo = document.querySelector(".dialogo-backdrop") !== null;
    if (ev.key === "Escape" && this._barra.popoverAberto) {
      ev.preventDefault();
      this._barra.fecharPopover();
      return;
    }

    if (ev.key === "m" || ev.key === "M") {
      ev.preventDefault();
      this._audio.alternarMudo();
      this.sincronizarBarra();
      this._batalhaAtualView?.sincronizarTudo();
      return;
    }

    if ((ev.key === "l" || ev.key === "L") && !temDialogo) {
      ev.preventDefault();
      this.alternarLente();
      return;
    }

    if (
      ev.key === "Tab" &&
      this._rotaAtual === "campanha" &&
      this._subtela === "mapa" &&
      this._campanhaAtiva &&
      !haModalAberto() &&
      !temDialogo
    ) {
      ev.preventDefault();
      const camp = this._campanhaAtiva;
      void this.obterControladorCampanha().then((c) => c.abrirMapaExpandido(camp));
      return;
    }

    if (
      (ev.key === "f" || ev.key === "F" || ev.key === "i" || ev.key === "I") &&
      this._rotaAtual === "campanha" &&
      this._subtela === "mapa" &&
      this._campanhaAtiva &&
      !haModalAberto() &&
      !temDialogo
    ) {
      ev.preventDefault();
      const camp = this._campanhaAtiva;
      const aba = ev.key === "i" || ev.key === "I" ? "artefatos" : "formacao";
      void this.obterControladorCampanha().then((c) => c.abrirFormacaoCampanha(camp, aba));
    }
  }
}
