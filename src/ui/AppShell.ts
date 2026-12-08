import { GerenciadorJogo } from "../application/GerenciadorJogo";
import type { Gato } from "../domain/entities/Gato";
import type { InteracaoDisponivel } from "../domain/map/MapaTypes";
import {
  FabricaMinigames,
  type CodigoMinigame,
  type ResultadoMinigame,
} from "../domain/minigames";
import type {
  ModoBatalha,
  ModoCampanhaCidade,
  ModoDesafiosTaticos,
  ModoDuelo,
  ModoMultiplayer,
  NumeroAtoCampanha,
} from "../domain/modes";
import { BancoDialogos, obterNpcPorId, type CenaNarrativa, type CodigoNpc } from "../domain/narrative";
import type { CodigoMissaoSecundaria } from "../domain/quests";
import type { LentePercepcao, PeriodoDia } from "../domain/types/CombateTypes";
import { AssetResolver } from "./AssetResolver";
import { AudioService } from "./audio/AudioService";
import { BatalhaView } from "./battle/BatalhaView";
import {
  abrirModalAvisoPreChefe,
  abrirModalBase,
  abrirModalDraftReliquia,
  abrirModalFormacaoCampanha,
  abrirModalMapaExpandido,
  abrirModalResultado,
  abrirModalSonecaMuro,
  abrirModalTavernaMimi,
  aplicarAtributosDocumento,
  BarraGlobal,
  confirmarModal,
  criarBotao,
  criarCardGato,
  criarEl,
  ehFocoEmCampoEditavel,
  executarEpilogoCincoBatidas,
  exibirCaixaDialogo,
  haModalAberto,
  ToastService,
  type AbaFormacaoArtefatos,
  type RotaApp,
} from "./components";
import { MapaBairroView } from "./map/MapaBairroView";
import { MinigameStageView } from "./minigames/MinigameStageView";
import {
  criarDesafiosView,
  criarDueloView,
  criarMeusGatosView,
  criarMinigamesHubView,
  criarMultiplayerLobbyView,
  criarRankingMedalhasView,
  criarTituloView,
} from "./views";

type SessaoSubtela = "menu" | "mapa" | "batalha" | "minigame";

/**
 * Shell principal e roteador em memória de **Bolas de Pelo: Guerra dos Becos** (Módulo `13`).
 * - Gerencia `BarraGlobal`, `ToastService` (fronteira polimórfica de `DominioError`),
 *   `AudioService` sincronizado à persistência e atalhos globais (`M`, `L`, `Tab`, `Esc`).
 * - Mantém `ModoCampanhaCidade` pausada e 100% isolada quando o jogador visita modos paralelos.
 */
export class AppShell {
  private readonly _root: HTMLElement;
  private readonly _jogo: GerenciadorJogo;
  private readonly _audio: AudioService;
  private readonly _toast: ToastService;
  private readonly _barra: BarraGlobal;
  private readonly _main: HTMLElement;

  private _rotaAtual: RotaApp = "titulo";
  private _subtela: SessaoSubtela = "menu";
  private _periodoDoc: PeriodoDia = "dia";
  private _campanhaAtiva: ModoCampanhaCidade | null = null;
  private _cleanupAtual: (() => void) | null = null;
  private _mapaAtual: MapaBairroView | null = null;
  private _batalhaAtualView: BatalhaView | null = null;
  private readonly _rotacaoFalasNpc: Map<CodigoNpc, number> = new Map();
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
      attrs: { style: "flex:1;display:flex;flex-direction:column;min-height:0;min-width:0;width:100%;max-width:100%;" },
    });

    const appWrap = criarEl("div", {
      attrs: { style: "min-height:100vh;width:100%;max-width:100%;min-width:0;display:flex;flex-direction:column;" },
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
      this.renderizarRotaMenu(this._rotaAtual);
    }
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
      this.entrarEmCampanha();
      return;
    }

    this.desmontarAtual();
    this._subtela = "menu";
    this.sincronizarBarra();
    this.renderizarRotaMenu(rota);
  }

  private renderizarRotaMenu(rota: RotaApp): void {
    this.desmontarAtual();
    this._subtela = "menu";
    this.sincronizarBarra();

    if (rota === "titulo") {
      this._audio.tocarBgm("bgm_mapa_bairro");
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
        onNovaCampanha: () => void this.abrirModalNovaCampanha(),
        onContinuarCampanha: () => void this.navegarPara("campanha"),
        onNavegar: (r) => void this.navegarPara(r),
        onElencoAlterado: () => this.renderizarRotaMenu("titulo"),
      });
      this._main.replaceChildren(v.elemento);
      this._cleanupAtual = v.destruir;
      return;
    }

    this._audio.tocarBgm("bgm_mapa_bairro");

    switch (rota) {
      case "meus-gatos": {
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
        break;
      }

      case "duelo": {
        const v = criarDueloView({
          jogo: this._jogo,
          audio: this._audio,
          toast: this._toast,
          obterLente: () => this.obterLente(),
          onIniciarDuelo: (duelo) => this.iniciarBatalhaDuelo(duelo),
          onIrMeusGatos: () => void this.navegarPara("meus-gatos"),
        });
        this._main.replaceChildren(v.elemento);
        this._cleanupAtual = v.destruir;
        break;
      }

      case "desafios": {
        const v = criarDesafiosView({
          jogo: this._jogo,
          audio: this._audio,
          toast: this._toast,
          obterLente: () => this.obterLente(),
          onIniciarDesafio: (desafio) => this.iniciarBatalhaDesafio(desafio),
        });
        this._main.replaceChildren(v.elemento);
        this._cleanupAtual = v.destruir;
        break;
      }

      case "minigames": {
        const v = criarMinigamesHubView({
          jogo: this._jogo,
          audio: this._audio,
          obterLente: () => this.obterLente(),
          onJogarMinigame: (id, prot) => this.iniciarMinigame(id, prot, false),
        });
        this._main.replaceChildren(v.elemento);
        this._cleanupAtual = v.destruir;
        break;
      }

      case "multiplayer": {
        const v = criarMultiplayerLobbyView({
          jogo: this._jogo,
          audio: this._audio,
          toast: this._toast,
          obterLente: () => this.obterLente(),
          onIniciarMultiplayer: (partida) => this.iniciarBatalhaMultiplayer(partida),
        });
        this._main.replaceChildren(v.elemento);
        this._cleanupAtual = v.destruir;
        break;
      }

      case "ranking": {
        const v = criarRankingMedalhasView({
          jogo: this._jogo,
          audio: this._audio,
          obterLente: () => this.obterLente(),
        });
        this._main.replaceChildren(v.elemento);
        this._cleanupAtual = v.destruir;
        break;
      }

      case "campanha":
        this.entrarEmCampanha();
        break;
    }
  }

  // === FLUXO DE CAMPANHA (PRÓLOGO DQ3 + MAPA-MÚNDI + 5 ATOS + 5 CAUSOS + EPÍLOGO) ===

  private entrarEmCampanha(): void {
    if (!this._campanhaAtiva) {
      this.renderizarRotaMenu("titulo");
      void this.abrirModalNovaCampanha();
      return;
    }

    const camp = this._campanhaAtiva;
    if (camp.estado === "em_batalha" && camp.batalhaAtual && !camp.batalhaAtual.encerrada) {
      this.montarBatalhaAtoCampanha(camp, camp.batalhaAtual, camp.atoAtual.numero);
      return;
    }
    if (
      camp.estado === "em_batalha_missao" &&
      camp.batalhaMissaoAtual &&
      !camp.batalhaMissaoAtual.encerrada
    ) {
      this.montarBatalhaDesforraVaral(camp, camp.batalhaMissaoAtual);
      return;
    }

    this.montarMapaCampanha(camp);

    if (camp.estado === "prologo_varanda") {
      void this.executarPrologoDq3(camp);
    } else if (camp.estado === "prologo_taverna") {
      void this.abrirTaverna(camp);
    } else if (camp.estado === "pos_ato_recompensa" && camp.precisaEscolherReliquia) {
      void this.conduzirDraftESoneca(camp);
    }
  }

  private async abrirModalNovaCampanha(): Promise<void> {
    if (this._campanhaAtiva) {
      const ok = await confirmarModal({
        titulo: "Iniciar uma nova Campanha?",
        mensagem:
          "Você já tem uma Campanha em andamento. Deseja começar uma nova jornada do início? (Seu elenco, recordes e medalhas salvos continuam intactos!)",
        textoConfirmar: "Nova Jornada",
      });
      if (!ok) return;
    }

    if (this._jogo.listarGatos().length < 4) {
      this._jogo.carregarElencoDemo();
      this._toast.info(
        "Elenco Demo pronto!",
        "Os 6 gatos de demonstração foram carregados para sua jornada."
      );
    }

    const elenco = this._jogo.listarGatos();
    let liderId = elenco[0]!.id;
    const cleanups: (() => void)[] = [];
    const grid = criarEl("div", { classe: "gatos-lista" });

    const inpNome = criarEl("input", {
      classe: "input-field",
      attrs: {
        type: "text",
        value: "Irmandade da Luz de Poste",
        maxlength: "40",
        placeholder: "Nome do esquadrão...",
      },
    });

    const renderCards = (): void => {
      while (cleanups.length > 0) cleanups.pop()?.();
      grid.replaceChildren();
      for (const g of elenco) {
        const res = criarCardGato(g, {
          variante: "compacto",
          selecionado: g.id === liderId,
          onClick: () => {
            liderId = g.id;
            this._audio.tocarSfx("sfx_ui_clique");
            renderCards();
          },
        });
        cleanups.push(res.destruir);
        grid.appendChild(res.elemento);
      }
    };
    renderCards();

    const iniciar = (pularPrologo: boolean): void => {
      try {
        const ids = pularPrologo
          ? [liderId, ...elenco.filter((g) => g.id !== liderId).slice(0, 3).map((g) => g.id)]
          : [liderId];
        this._campanhaAtiva = this._jogo.iniciarCampanha(ids, inpNome.value, { pularPrologo });
        this._audio.tocarSfx("sfx_ui_confirmar");
        modal.fechar();
        this._rotaAtual = "campanha";
        this.entrarEmCampanha();
      } catch (err) {
        this._toast.exibirErro(err);
      }
    };

    const modal = abrirModalBase({
      titulo: "🗺️ Nova Campanha da Cidade",
      subtitulo: "Escolha o Líder silencioso da sua jornada pelo quarteirão!",
      tamanho: "lg",
      conteudo: [
        criarEl("label", {
          texto: "Nome da Irmandade / Esquadrão:",
          attrs: { style: "font-size:0.8rem;font-weight:700;" },
          filhos: [inpNome],
        }),
        criarEl("p", {
          texto:
            "Prólogo clássico: você começa com 1 Líder na Varanda do Rei Ronrom I e recruta 3 aliados na Taverna do Leite Morno (Dona Mimi).",
          attrs: { style: "font-size:0.82rem;color:var(--text-secondary);" },
        }),
        grid,
      ],
      rodape: [
        criarBotao("Cancelar", "btn btn-ghost", () => modal.fechar()),
        criarBotao("⚡ Pular Prólogo (4 gatos)", "btn btn-secondary", () => iniciar(true)),
        criarBotao("👑 Começar Prólogo!", "btn btn-primary", () => iniciar(false)),
      ],
      onFechar: () => {
        while (cleanups.length > 0) cleanups.pop()?.();
      },
    });
  }

  private montarMapaCampanha(campanha: ModoCampanhaCidade): void {
    this.desmontarAtual();
    this._rotaAtual = "campanha";
    this._subtela = "mapa";
    this.definirPeriodoDocumento("dia");
    this.sincronizarBarra();
    this._audio.tocarBgm("bgm_mapa_bairro");

    const mapa = new MapaBairroView({
      campanha,
      obterLente: () => this.obterLente(),
      audio: this._audio,
      toast: this._toast,
      onInteragir: (interacao) => void this.lidarInteracaoMapa(campanha, interacao),
      onAbrirMapaExpandido: () => this.abrirMapaExpandido(campanha),
      onAbrirTaverna: () => void this.abrirTaverna(campanha),
      onAbrirFormacao: (aba) => void this.abrirFormacaoCampanha(campanha, aba),
    });
    mapa.montar(this._main);
    this._mapaAtual = mapa;
    this._cleanupAtual = () => mapa.destruir();
  }

  private abrirMapaExpandido(campanha: ModoCampanhaCidade): void {
    this._mapaAtual?.pausar();
    abrirModalMapaExpandido({
      campanha,
      lente: this.obterLente(),
      audio: this._audio,
      toast: this._toast,
      onTeletransportar: () => {
        this._mapaAtual?.sincronizarHud(true);
        this._mapaAtual?.retomar();
      },
    });
    // Ao fechar por Esc/X, retoma automaticamente porque haModalAberto() vira false
    const check = setInterval(() => {
      if (!haModalAberto()) {
        clearInterval(check);
        this._mapaAtual?.retomar();
      }
    }, 100);
  }

  private async executarPrologoDq3(campanha: ModoCampanhaCidade): Promise<void> {
    this._mapaAtual?.pausar();
    await exibirCaixaDialogo({
      cena: campanha.cenaPrologoVaranda,
      contexto: { nomeLider: campanha.lider.nome },
      obterLente: () => this.obterLente(),
      onAlternarLente: () => this.alternarLente(),
      audio: this._audio,
      periodo: "dia",
    });

    if (campanha.estado === "prologo_varanda") {
      campanha.concluirAudienciaRei();
      this._toast.sucesso(
        "Tampinha Brilhante obtida!",
        "Vá até a janela da Dona Mimi (Taverna do Leite Morno · R2) para montar seu quarteto!"
      );
    }

    await exibirCaixaDialogo({
      cena: campanha.cenaPrologoTaverna,
      contexto: { nomeLider: campanha.lider.nome },
      obterLente: () => this.obterLente(),
      onAlternarLente: () => this.alternarLente(),
      audio: this._audio,
      periodo: "dia",
    });

    await this.abrirTaverna(campanha);
  }

  private async abrirTaverna(campanha: ModoCampanhaCidade): Promise<void> {
    this._mapaAtual?.pausar();
    if (campanha.estado === "exploracao_bairro") {
      this._toast.info("Taverna do Leite Morno", "Dona Mimi abriu a janela com leite morno!");
    }
    await abrirModalTavernaMimi({
      jogo: this._jogo,
      campanha,
      audio: this._audio,
      toast: this._toast,
      onIrMeusGatos: () => void this.navegarPara("meus-gatos"),
      onAtualizado: () => this._mapaAtual?.sincronizarHud(),
    });
    this._mapaAtual?.retomar();
  }

  private async abrirFormacaoCampanha(
    campanha: ModoCampanhaCidade,
    abaInicial: AbaFormacaoArtefatos = "formacao"
  ): Promise<void> {
    this._mapaAtual?.pausar();
    let irTaverna = false;
    await abrirModalFormacaoCampanha({
      campanha,
      lente: this.obterLente(),
      audio: this._audio,
      toast: this._toast,
      abaInicial,
      onAbrirTaverna: () => {
        irTaverna = true;
      },
      onAlterado: () => this._mapaAtual?.sincronizarHud(),
    });
    if (irTaverna) {
      await this.abrirTaverna(campanha);
      return;
    }
    this._mapaAtual?.sincronizarHud();
    this._mapaAtual?.retomar();
  }

  private async lidarInteracaoMapa(
    campanha: ModoCampanhaCidade,
    interacao: InteracaoDisponivel
  ): Promise<void> {
    try {
      // Varanda (R1)
      if (interacao.pontoId === "R1" && campanha.estado === "prologo_varanda") {
        await this.executarPrologoDq3(campanha);
        return;
      }

      // Taverna da Dona Mimi (R2)
      if (interacao.tipo === "taverna") {
        await this.abrirTaverna(campanha);
        return;
      }

      // Próximo Ato principal pendente (R5, G3, B1, C1, Q4)
      const proxAto = campanha.atosConcluidos + 1;
      if (
        interacao.atoNumero &&
        interacao.atoNumero === proxAto &&
        campanha.estado === "exploracao_bairro"
      ) {
        if (interacao.atoNumero === 5) {
          let decisao = await abrirModalAvisoPreChefe(campanha);
          while (decisao === "formacao") {
            await abrirModalFormacaoCampanha({
              campanha,
              lente: this.obterLente(),
              audio: this._audio,
              toast: this._toast,
              onAlterado: () => this._mapaAtual?.sincronizarHud(),
            });
            decisao = await abrirModalAvisoPreChefe(campanha);
          }
          if (decisao !== "encarar") {
            this._mapaAtual?.retomar();
            return;
          }
        }
        await this.iniciarAtoCampanha(campanha, interacao.atoNumero);
        return;
      }

      // Missão Secundária (*Causo do Quarteirão*) associada ao POI
      if (interacao.missaoSecundariaId && campanha.estado === "exploracao_bairro") {
        const missao = campanha.missoes.obterMissao(interacao.missaoSecundariaId);
        if (missao.estado !== "bloqueada" && missao.estado !== "concluida") {
          const tratou = await this.conduzirMissaoSecundaria(
            campanha,
            interacao.missaoSecundariaId,
            interacao.minigameId
          );
          if (tratou) return;
        }
      }

      // Minigame puro (ou pós-conclusão da missão em R6)
      if (interacao.minigameId && campanha.estado === "exploracao_bairro") {
        this.iniciarMinigame(interacao.minigameId, campanha.lider, true);
        return;
      }

      // Fala rotativa de NPC morador / easter egg / chefe já vencido
      const npcIds = interacao.npcIds;
      if (npcIds.length > 0) {
        await this.exibirFalaRotativaNpc(campanha, npcIds);
      }
    } catch (err) {
      this._toast.exibirErro(err);
    }

    this._mapaAtual?.retomar();
  }

  private async exibirFalaRotativaNpc(
    campanha: ModoCampanhaCidade,
    npcIds: readonly CodigoNpc[]
  ): Promise<void> {
    const filtro = {
      atoAtual: Math.min(5, campanha.atosConcluidos + 1),
      campanhaConcluida: campanha.estado === "vitoria_campanha",
    };

    const falasCena = [];
    for (const npcId of npcIds) {
      const idx = this._rotacaoFalasNpc.get(npcId) ?? 0;
      const falaMapa = BancoDialogos.obterFalaMapaRotativa(npcId, idx, filtro);
      this._rotacaoFalasNpc.set(npcId, idx + 1);
      if (!falaMapa) continue;
      const npc = obterNpcPorId(npcId);
      falasCena.push({
        falante: npc.nome,
        papel: npc.tituloFelino,
        npcId,
        ...(falaMapa.expressao ? { expressao: falaMapa.expressao } : {}),
        textoFelino: falaMapa.textoFelino,
        textoHumano: falaMapa.textoHumano,
      });
    }

    if (falasCena.length === 0) return;

    const primeiroNpc = obterNpcPorId(npcIds[0]!);
    await exibirCaixaDialogo({
      cena: {
        titulo: primeiroNpc.obterNomeExibicao(this.obterLente(), {
          oncinhaRevelado: campanha.estado === "vitoria_campanha",
        }),
        subtitulo: "Conversa pelo bairro",
        falas: falasCena,
      },
      contexto: { nomeLider: campanha.lider.nome },
      obterLente: () => this.obterLente(),
      onAlternarLente: () => this.alternarLente(),
      audio: this._audio,
      oncinhaReveladoGlobal: campanha.estado === "vitoria_campanha",
    });
  }

  private async conduzirMissaoSecundaria(
    campanha: ModoCampanhaCidade,
    missaoId: CodigoMissaoSecundaria,
    minigameNoPoi?: CodigoMinigame
  ): Promise<boolean> {
    const missao = campanha.missoes.obterMissao(missaoId);
    const ctx = {
      nomeLider: campanha.lider.nome,
      listaAliados: campanha.esquadraoJogador.membros.map((g) => g.nome).join(", "),
    };

    if (missao.estado === "disponivel") {
      const resDlg = await exibirCaixaDialogo({
        cena: missao.cenas.abertura,
        contexto: ctx,
        obterLente: () => this.obterLente(),
        onAlternarLente: () => this.alternarLente(),
        audio: this._audio,
      });

      if (resDlg.ultimoEfeito === "recusar_missao") {
        if (minigameNoPoi) {
          this.iniciarMinigame(minigameNoPoi, campanha.lider, true);
          return true;
        }
        return false;
      }

      const aceite = campanha.aceitarMissaoSecundaria(missaoId);
      this._audio.tocarSfx("sfx_missao_aceita");
      this._toast.sucesso(
        "Causo aceito!",
        this.obterLente() === "felina" ? missao.tituloFelino : missao.tituloHumano,
        "📜"
      );

      if (aceite.reconhecidaRetroativamente) {
        await this.entregarMissaoEAnimar(campanha, missaoId);
        return false;
      }

      // Se for a Trégua de Chrono, já oferece executar a sequência interativa das 3 batidas!
      if (missaoId === "side_quintal_tregua_cerbero") {
        await this.executarSequenciaChrono(campanha);
        return false;
      }
      if (missaoId === "side_grama_desforra_varal") {
        const batalha = campanha.iniciarCombateMissaoDesforraVaral();
        this.montarBatalhaDesforraVaral(campanha, batalha);
        return true;
      }
      if (minigameNoPoi) {
        this.iniciarMinigame(minigameNoPoi, campanha.lider, true);
        return true;
      }
      return false;
    }

    if (missao.estado === "pronta_para_entrega") {
      await this.entregarMissaoEAnimar(campanha, missaoId);
      return false;
    }

    if (missao.estado === "ativa") {
      if (missaoId === "side_quintal_tregua_cerbero") {
        await this.executarSequenciaChrono(campanha);
        return false;
      }
      if (missaoId === "side_grama_desforra_varal") {
        const iniciar = await confirmarModal({
          titulo: "⚔️ Desforra Sagrada do Varal",
          mensagem:
            "Treino honroso contra Capitão Lata-Velha! Vença E conquiste a Carne no Varal (🌳 Cenário). Se falhar, seu HP pré-treino é restaurado sem Fuga pra Varanda!",
          textoConfirmar: "Iniciar Treino!",
        });
        if (iniciar) {
          const batalha = campanha.iniciarCombateMissaoDesforraVaral();
          this.montarBatalhaDesforraVaral(campanha, batalha);
          return true;
        }
        return false;
      }

      const miniAlvo = minigameNoPoi ?? missao.objetivo.minigameAlvo;
      if (miniAlvo) {
        const def = FabricaMinigames.obterDefinicao(miniAlvo);
        const ir = await confirmarModal({
          titulo: `📜 ${missao.tituloHumano}`,
          mensagem: `Objetivo ativo: atingir Rank A ou S em ${def.nomeHumano}. Deseja jogar agora?`,
          textoConfirmar: "🎮 Jogar Minigame!",
        });
        if (ir) {
          this.iniciarMinigame(miniAlvo, campanha.lider, true);
          return true;
        }
      }
    }

    return false;
  }

  private async executarSequenciaChrono(campanha: ModoCampanhaCidade): Promise<void> {
    const missao = campanha.missoes.obterMissao("side_quintal_tregua_cerbero");
    if (missao.cenas.sequenciaInterativa) {
      await exibirCaixaDialogo({
        cena: missao.cenas.sequenciaInterativa,
        contexto: { nomeLider: campanha.lider.nome },
        obterLente: () => this.obterLente(),
        onAlternarLente: () => this.alternarLente(),
        audio: this._audio,
      });
    }
    const entrega = campanha.concluirInteracaoTreguaChrono();
    this._jogo.sincronizarMissoesCampanha(campanha);
    this._audio.tocarSfx("sfx_missao_concluida");
    this._audio.tocarSfx("sfx_latido_chrono_feliz");
    if (entrega) {
      await exibirCaixaDialogo({
        cena: entrega.entrega.cenaDesfecho,
        contexto: { nomeLider: campanha.lider.nome },
        obterLente: () => this.obterLente(),
        onAlternarLente: () => this.alternarLente(),
        audio: this._audio,
      });
      this._toast.sucesso(
        "🦴 Trégua de Chrono selada!",
        `Título "${entrega.entrega.recompensa.titulo}" desbloqueado! Chrono poupará seu bando na Rodada 2 do Ato V!`
      );
    }
    this._mapaAtual?.sincronizarHud();
  }

  private async entregarMissaoEAnimar(
    campanha: ModoCampanhaCidade,
    missaoId: CodigoMissaoSecundaria
  ): Promise<void> {
    const res = campanha.entregarMissaoSecundaria(missaoId);
    this._jogo.sincronizarMissoesCampanha(campanha);
    this._audio.tocarSfx("sfx_missao_concluida");
    await exibirCaixaDialogo({
      cena: res.entrega.cenaDesfecho,
      contexto: { nomeLider: campanha.lider.nome },
      obterLente: () => this.obterLente(),
      onAlternarLente: () => this.alternarLente(),
      audio: this._audio,
    });
    this._toast.sucesso(
      "Causo concluído! 🏅",
      `Título "${res.entrega.recompensa.titulo}" desbloqueado!${res.curaTotalAplicada ? " Esquadrão curado 100%!" : ""}`
    );
    if (res.bonusStatus?.precisaDecisao && res.bonusStatus.pendente) {
      await abrirModalResultado({
        titulo: "⚡ Novo Bônus de Pré-Luta",
        bonusConflito: {
          atual: res.bonusStatus.ativo,
          novo: res.bonusStatus.pendente,
          lente: this.obterLente(),
          onDecidir: (d) => campanha.resolverBonusPreLutaPendente(d),
        },
        acoes: [{ id: "ok", rotulo: "Continuar", classe: "btn btn-primary" }],
      });
    }
    this._mapaAtual?.sincronizarHud();
  }

  private async iniciarAtoCampanha(
    campanha: ModoCampanhaCidade,
    numeroAto: NumeroAtoCampanha
  ): Promise<void> {
    const cenaAbertura: CenaNarrativa = BancoDialogos.obterCenaAto(numeroAto).abertura;
    await exibirCaixaDialogo({
      cena: cenaAbertura,
      contexto: {
        nomeLider: campanha.lider.nome,
        listaAliados: campanha.esquadraoJogador.membros.map((g) => g.nome).join(", "),
      },
      obterLente: () => this.obterLente(),
      onAlternarLente: () => this.alternarLente(),
      audio: this._audio,
      periodo: numeroAto === 3 || numeroAto === 4 ? "noite" : "dia",
      mostrarBotaoPular: true,
    });

    const batalha = campanha.iniciarAto(numeroAto);
    this.montarBatalhaAtoCampanha(campanha, batalha, numeroAto);
  }

  private montarBatalhaAtoCampanha(
    campanha: ModoCampanhaCidade,
    batalha: ModoBatalha,
    numeroAto: NumeroAtoCampanha
  ): void {
    this.desmontarAtual();
    this._subtela = "batalha";
    this.sincronizarBarra();

    const bv = new BatalhaView({
      batalha,
      audio: this._audio,
      obterLente: () => this.obterLente(),
      onAlternarLente: () => this.alternarLente(),
      onPeriodoAlterado: (p) => this.definirPeriodoDocumento(p),
      onErro: (err) => this._toast.exibirErro(err),
      ehAtoFinalCampanha: numeroAto === 5,
      nomeLiderDialogo: campanha.lider.nome,
      onSair: () => void this.navegarPara("titulo"),
      onEncerrada: () => void this.finalizarAtoCampanha(campanha),
    });
    bv.montar(this._main);
    this._batalhaAtualView = bv;
    this._cleanupAtual = () => bv.destruir();
  }

  private async finalizarAtoCampanha(campanha: ModoCampanhaCidade): Promise<void> {
    const res = campanha.concluirAtoAtual();

    if (res.fugiuParaVaranda) {
      this.montarMapaCampanha(campanha);
      this._mapaAtual?.pausar();
      await exibirCaixaDialogo({
        cena: res.cena,
        contexto: { nomeLider: campanha.lider.nome },
        obterLente: () => this.obterLente(),
        onAlternarLente: () => this.alternarLente(),
        audio: this._audio,
      });
      this._toast.info(
        "🏃 Fuga pra Varanda!",
        "Seu bando recuou para R1 com 100% HP. Relíquias, Atos e Causos foram mantidos!",
        "🏠"
      );
      this._mapaAtual?.sincronizarHud(true);
      this._mapaAtual?.retomar();
      return;
    }

    if (res.campanhaConcluida) {
      this._jogo.registrarConclusaoCampanha(campanha);
      const destino = await executarEpilogoCincoBatidas({
        campanha,
        audio: this._audio,
        obterLente: () => this.obterLente(),
        onAlternarLente: () => this.alternarLente(),
      });
      if (destino === "ranking") {
        this._subtela = "menu";
        void this.navegarPara("ranking");
      } else if (destino === "titulo") {
        this._subtela = "menu";
        void this.navegarPara("titulo");
      } else {
        this.montarMapaCampanha(campanha);
      }
      return;
    }

    // Vitória em Atos I–IV → Cena de Vitória → Draft 1 de 3 Relíquias → Soneca no Muro 50%
    await exibirCaixaDialogo({
      cena: res.cena,
      contexto: { nomeLider: campanha.lider.nome },
      obterLente: () => this.obterLente(),
      onAlternarLente: () => this.alternarLente(),
      audio: this._audio,
      mostrarBotaoPular: true,
    });

    await this.conduzirDraftESoneca(campanha);
  }

  private async conduzirDraftESoneca(campanha: ModoCampanhaCidade): Promise<void> {
    if (campanha.precisaEscolherReliquia && campanha.opcoesDraftAtual.length > 0) {
      const cod = await abrirModalDraftReliquia({
        atoTitulo: campanha.atoAtual.titulo,
        opcoesDraft: campanha.opcoesDraftAtual,
        audio: this._audio,
      });
      const rel = campanha.escolherReliquia(cod);
      this._toast.sucesso("Relíquia equipada!", `${rel.nome} aplicada a todo o esquadrão!`);
    }

    const ret = campanha.retornarAoMapaAposAto();
    const escolha = await abrirModalSonecaMuro({
      membros: campanha.esquadraoJogador.membros,
      curas: ret.curaSonecaPorGato,
      proximoAtoTitulo: ret.proximoAto.titulo,
      missoesDesbloqueadas: ret.missoesDesbloqueadas.map((m) => m.tituloHumano),
    });

    if (escolha === "proximo_ato") {
      await this.iniciarAtoCampanha(campanha, ret.proximoAto.numero);
    } else {
      this.montarMapaCampanha(campanha);
    }
  }

  private montarBatalhaDesforraVaral(
    campanha: ModoCampanhaCidade,
    batalha: ModoBatalha
  ): void {
    this.desmontarAtual();
    this._subtela = "batalha";
    this.sincronizarBarra();

    const bv = new BatalhaView({
      batalha,
      audio: this._audio,
      obterLente: () => this.obterLente(),
      onAlternarLente: () => this.alternarLente(),
      onPeriodoAlterado: (p) => this.definirPeriodoDocumento(p),
      onErro: (err) => this._toast.exibirErro(err),
      ehAtoFinalCampanha: false,
      nomeLiderDialogo: campanha.lider.nome,
      onSair: () => this.montarMapaCampanha(campanha),
      onEncerrada: async () => {
        const res = campanha.concluirCombateMissaoDesforraVaral();
        this._jogo.sincronizarMissoesCampanha(campanha);
        this.montarMapaCampanha(campanha);
        this._mapaAtual?.pausar();

        if (res.objetivoCumprido) {
          this._audio.tocarSfx("sfx_missao_concluida");
        }
        await exibirCaixaDialogo({
          cena: res.cena,
          contexto: { nomeLider: campanha.lider.nome },
          obterLente: () => this.obterLente(),
          onAlternarLente: () => this.alternarLente(),
          audio: this._audio,
        });

        if (res.objetivoCumprido) {
          this._toast.sucesso(
            "Desforra concluída! 🏅",
            "Esquadrão curado 100% + bônus Guarda de Lata disponível!"
          );
          const bs = res.entregaAutomatica?.bonusStatus;
          if (bs?.precisaDecisao && bs.pendente) {
            await abrirModalResultado({
              titulo: "⚡ Bônus Guarda de Lata",
              bonusConflito: {
                atual: bs.ativo,
                novo: bs.pendente,
                lente: this.obterLente(),
                onDecidir: (d) => campanha.resolverBonusPreLutaPendente(d),
              },
              acoes: [{ id: "ok", rotulo: "Voltar ao Mapa", classe: "btn btn-primary" }],
            });
          }
        } else {
          this._toast.info(
            "Treino reiniciável",
            res.venceuCombate && !res.conquistouVaral
              ? "Você venceu, mas faltou conquistar a Carne no Varal! HP pré-treino restaurado."
              : "HP pré-treino restaurado sem Fuga pra Varanda! Fale com o Capitão para tentar de novo."
          );
        }
        this._mapaAtual?.sincronizarHud();
        this._mapaAtual?.retomar();
      },
    });
    bv.montar(this._main);
    this._batalhaAtualView = bv;
    this._cleanupAtual = () => bv.destruir();
  }

  // === MINIGAMES (MODO LIVRE OU DENTRO DA CAMPANHA) ===

  private iniciarMinigame(
    id: CodigoMinigame,
    protagonista: Gato,
    naCampanha: boolean
  ): void {
    this.desmontarAtual();
    this._subtela = "minigame";
    this.sincronizarBarra();

    const stage = new MinigameStageView({
      minigameId: id,
      protagonista,
      recordeAnterior: this._jogo.obterRecordeMinigame(id),
      obterLente: () => this.obterLente(),
      onAlternarLente: () => this.alternarLente(),
      audio: this._audio,
      naCampanha,
      onSair: () => {
        if (naCampanha && this._campanhaAtiva) {
          this.montarMapaCampanha(this._campanhaAtiva);
        } else {
          this.renderizarRotaMenu("minigames");
        }
      },
      onConcluir: (res) => void this.finalizarMinigame(id, protagonista, res, naCampanha),
    });
    stage.montar(this._main);
    this._cleanupAtual = () => stage.destruir();
  }

  private async finalizarMinigame(
    id: CodigoMinigame,
    protagonista: Gato,
    resultado: ResultadoMinigame,
    naCampanha: boolean
  ): Promise<void> {
    const camp = naCampanha ? this._campanhaAtiva ?? undefined : undefined;
    const reg = this._jogo.registrarResultadoMinigame(resultado, camp);
    const lente = this.obterLente();
    const def = FabricaMinigames.obterDefinicao(id);

    const detalhes: string[] = [
      lente === "felina" ? resultado.mensagemFinalFelina : resultado.mensagemFinalHumana,
      `Perfeitos: ${resultado.acertosPerfeitos} · Bons: ${resultado.acertosBons} · Erros: ${resultado.erros}`,
    ];

    const bs = reg.retornoCampanha?.bonusStatus;
    if (bs && bs.aplicado) {
      detalhes.push(
        `⚡ Bônus de Pré-Luta equipado: ${bs.ativo.nome} — ${
          lente === "felina" ? bs.ativo.descricaoFelina : bs.ativo.descricaoHumana
        }`
      );
    }

    const entregas = reg.retornoCampanha?.entregasAutomaticas ?? [];
    for (const ent of entregas) {
      this._audio.tocarSfx("sfx_missao_concluida");
      detalhes.push(`📜 Causo entregue automaticamente! Título: ${ent.entrega.recompensa.titulo}`);
    }

    const acao = await abrirModalResultado({
      titulo: lente === "felina" ? def.nomeFelino : def.nomeHumano,
      subtitulo: naCampanha ? "Resultado na Campanha" : "Resultado no Treino Livre",
      rank: resultado.rank,
      novoRecorde: reg.novoRecorde,
      pontuacao: resultado.pontuacao,
      maiorCombo: resultado.maiorCombo,
      tituloDesbloqueado: resultado.tituloDesbloqueado,
      detalhes,
      bonusConflito:
        camp && bs?.precisaDecisao && bs.pendente
          ? {
              atual: bs.ativo,
              novo: bs.pendente,
              lente,
              onDecidir: (d) => camp.resolverBonusPreLutaPendente(d),
            }
          : null,
      acoes: [
        { id: "replay", rotulo: "🔄 Jogar Novamente", classe: "btn btn-secondary" },
        {
          id: "voltar",
          rotulo: naCampanha ? "🗺️ Voltar ao Mapa" : "🎮 Hub de Minigames",
          classe: "btn btn-primary",
        },
      ],
    });

    if (acao === "replay") {
      this.iniciarMinigame(id, protagonista, naCampanha);
    } else if (naCampanha && camp) {
      this.montarMapaCampanha(camp);
      for (const ent of entregas) {
        this._mapaAtual?.pausar();
        await exibirCaixaDialogo({
          cena: ent.entrega.cenaDesfecho,
          contexto: { nomeLider: camp.lider.nome },
          obterLente: () => this.obterLente(),
          onAlternarLente: () => this.alternarLente(),
          audio: this._audio,
        });
        this._mapaAtual?.retomar();
      }
    } else {
      this.renderizarRotaMenu("minigames");
    }
  }

  // === BATALHAS DOS MODOS PARALELOS (ISOLADAS DA CAMPANHA PAUSADA) ===

  private iniciarBatalhaDuelo(duelo: ModoDuelo): void {
    this.desmontarAtual();
    this._subtela = "batalha";
    this.sincronizarBarra();

    const idA = duelo.esquadraoA.membros[0]!.id;
    const idB = duelo.esquadraoB.membros[0]!.id;
    const terreno = duelo.terreno.codigo;
    const periodo = duelo.terreno.periodoAtual;
    const ctrl = duelo.tipoControle;

    const bv = new BatalhaView({
      batalha: duelo,
      audio: this._audio,
      obterLente: () => this.obterLente(),
      onAlternarLente: () => this.alternarLente(),
      onPeriodoAlterado: (p) => this.definirPeriodoDocumento(p),
      onErro: (err) => this._toast.exibirErro(err),
      onSair: () => this.renderizarRotaMenu("duelo"),
      onEncerrada: async () => {
        const creditou = this._jogo.registrarResultadoDuelo(duelo);
        const acao = await abrirModalResultado({
          titulo: `🏆 Vitória de ${duelo.esquadraoVencedor?.nome ?? "—"}!`,
          subtitulo: duelo.nomeModo,
          detalhes: [
            `Encerrado na Rodada ${duelo.rodadaAtual}.`,
            creditou
              ? "Vitória contabilizada no Ranking oficial!"
              : ctrl === "simulacao_ia"
                ? "Simulação IA vs IA não contabiliza vitórias no Ranking."
                : "Vitória da IA (sem incremento de ranking).",
          ],
          acoes: [
            { id: "revanche", rotulo: "🔄 Revanche (100% HP)", classe: "btn btn-secondary" },
            { id: "voltar", rotulo: "Voltar ao Duelo", classe: "btn btn-primary" },
          ],
        });
        if (acao === "revanche") {
          this.iniciarBatalhaDuelo(
            this._jogo.iniciarDuelo(idA, idB, {
              codigoTerreno: terreno,
              periodoInicial: periodo,
              tipoControle: ctrl,
            })
          );
        } else {
          this.renderizarRotaMenu("duelo");
        }
      },
    });
    bv.montar(this._main);
    this._batalhaAtualView = bv;
    this._cleanupAtual = () => bv.destruir();
  }

  private iniciarBatalhaDesafio(desafio: ModoDesafiosTaticos): void {
    this.desmontarAtual();
    this._subtela = "batalha";
    this.sincronizarBarra();

    const bv = new BatalhaView({
      batalha: desafio,
      audio: this._audio,
      obterLente: () => this.obterLente(),
      onAlternarLente: () => this.alternarLente(),
      onPeriodoAlterado: (p) => this.definirPeriodoDocumento(p),
      onErro: (err) => this._toast.exibirErro(err),
      ehAtoFinalCampanha: false, // Prova 5 toca sfx_vitoria_fanfarra normalmente, sem Epílogo!
      onSair: () => this.renderizarRotaMenu("desafios"),
      onEncerrada: async () => {
        const res = desafio.avaliarResultado();
        this._jogo.registrarResultadoDesafio(res);
        const acao = await abrirModalResultado({
          titulo: res.concluido
            ? `🏆 ${desafio.definicao.titulo} — Concluída!`
            : `💫 ${desafio.definicao.titulo} — Tente Novamente`,
          subtitulo: `Dificuldade: ${desafio.definicao.dificuldade}`,
          rank: res.rank,
          detalhes: [
            res.motivoRank,
            `Rodadas usadas: ${res.rodadasUsadas} · Aliados caídos: ${res.aliadosCaidos}`,
          ],
          acoes: [
            { id: "retry", rotulo: "🔄 Tentar Novamente", classe: "btn btn-secondary" },
            { id: "voltar", rotulo: "🏰 Desafios", classe: "btn btn-primary" },
          ],
        });
        if (acao === "retry") {
          const idsJogador = desafio.usouTimeRecomendado
            ? undefined
            : desafio.esquadraoA.membros.map((g) => g.id);
          this.iniciarBatalhaDesafio(
            this._jogo.iniciarDesafioTatico(desafio.definicao.codigo, idsJogador)
          );
        } else {
          this.renderizarRotaMenu("desafios");
        }
      },
    });
    bv.montar(this._main);
    this._batalhaAtualView = bv;
    this._cleanupAtual = () => bv.destruir();
  }

  private iniciarBatalhaMultiplayer(partida: ModoMultiplayer): void {
    this.desmontarAtual();
    this._subtela = "batalha";
    this.sincronizarBarra();

    const bv = new BatalhaView({
      batalha: partida,
      audio: this._audio,
      obterLente: () => this.obterLente(),
      onAlternarLente: () => this.alternarLente(),
      onPeriodoAlterado: (p) => this.definirPeriodoDocumento(p),
      onErro: (err) => this._toast.exibirErro(err),
      vizinhanca: {
        obterStatus: () => partida.obterStatusVizinhanca(),
        dispararEvento: (ev) => {
          const gerados = partida.aplicarEventoVizinhanca(ev);
          this._audio.tocarSfx("sfx_ui_confirmar");
          const msg = gerados[0]?.mensagem ?? "Evento da Vizinhança disparado!";
          this._toast.info("🎉 Vizinhança Interativa!", msg);
        },
      },
      onSair: () => this.renderizarRotaMenu("multiplayer"),
      onEncerrada: async () => {
        const creditou = this._jogo.registrarResultadoMultiplayer(partida);
        await abrirModalResultado({
          titulo: `🏆 Vitória: ${partida.esquadraoVencedor?.nome ?? "—"}!`,
          subtitulo: partida.nomeModo,
          detalhes: [
            `Encerrado na Rodada ${partida.rodadaAtual}.`,
            creditou
              ? "Estatísticas e vitórias atualizadas no Ranking!"
              : "Simulação IA vs IA não contabiliza vitórias no Ranking.",
          ],
          acoes: [
            { id: "voltar", rotulo: "👥 Voltar ao Lobby", classe: "btn btn-primary" },
          ],
        });
        this.renderizarRotaMenu("multiplayer");
      },
    });
    bv.montar(this._main);
    this._batalhaAtualView = bv;
    this._cleanupAtual = () => bv.destruir();
  }

  // === ATALHOS GLOBAIS (`F11`, `M`, `L`, `Tab`, `Esc`) ===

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
      this.abrirMapaExpandido(this._campanhaAtiva);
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
      void this.abrirFormacaoCampanha(
        this._campanhaAtiva,
        ev.key === "i" || ev.key === "I" ? "artefatos" : "formacao"
      );
    }
  }

  public destruir(): void {
    window.removeEventListener("keydown", this._onKeyDownGlobal);
    this.desmontarAtual();
    this._barra.destruir();
    this._toast.destruir();
    this._audio.destruir();
  }
}
