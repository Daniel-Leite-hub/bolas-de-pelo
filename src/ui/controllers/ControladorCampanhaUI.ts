import type { InteracaoDisponivel } from "../../domain/map/MapaTypes";
import type {
  ModoBatalha,
  ModoCampanhaCidade,
  NumeroAtoCampanha,
} from "../../domain/modes";
import { BancoDialogos, type CenaNarrativa } from "../../domain/narrative";
import { exibirCaixaDialogo } from "../components/CaixaDialogoView";
import { criarCardGato } from "../components/CardGato";
import { criarBotao, criarEl } from "../components/DomUtils";
import {
  abrirModalAvisoPreChefe,
  abrirModalDraftReliquia,
  abrirModalMapaExpandido,
  abrirModalSonecaMuro,
  abrirModalTavernaMimi,
  executarEpilogoCincoBatidas,
} from "../components/ModaisCampanha";
import { abrirModalBase, confirmarModal, haModalAberto } from "../components/ModalBase";
import {
  abrirModalFormacaoCampanha,
  type AbaFormacaoArtefatos,
} from "../components/ModalFormacaoArtefatos";
import type { ContextoShellUI } from "./ContextoShellUI";
import { FluxoMissoesCampanhaUI } from "./FluxoMissoesCampanhaUI";

/**
 * Subcontrolador UI dedicado ao fluxo principal da **Campanha da Cidade**:
 * Prólogo DQ3, Mapa-Múndi top-down, Taverna, Formação 2×2 & Artefatos,
 * 5 Atos principais, Draft de Relíquias, Soneca no Muro e Epílogo,
 * delegando os 5 Causos do Quarteirão a `FluxoMissoesCampanhaUI`.
 */
export class ControladorCampanhaUI {
  private readonly _shell: ContextoShellUI;
  private readonly _fluxoMissoes: FluxoMissoesCampanhaUI;

  constructor(shell: ContextoShellUI) {
    this._shell = shell;
    this._fluxoMissoes = new FluxoMissoesCampanhaUI(shell, (camp) =>
      this.montarMapaCampanha(camp)
    );
  }

  public async entrarEmCampanha(): Promise<void> {
    const camp = this._shell.obterCampanhaAtiva();
    if (!camp) {
      await this._shell.renderizarRotaMenu("titulo");
      void this.abrirModalNovaCampanha();
      return;
    }

    if (camp.estado === "em_batalha" && camp.batalhaAtual && !camp.batalhaAtual.encerrada) {
      await this.montarBatalhaAtoCampanha(camp, camp.batalhaAtual, camp.atoAtual.numero);
      return;
    }
    if (
      camp.estado === "em_batalha_missao" &&
      camp.batalhaMissaoAtual &&
      !camp.batalhaMissaoAtual.encerrada
    ) {
      await this._fluxoMissoes.montarBatalhaDesforraVaral(camp, camp.batalhaMissaoAtual);
      return;
    }

    const montou = await this.montarMapaCampanha(camp);
    if (!montou) return;

    if (camp.estado === "prologo_varanda") {
      void this.executarPrologoDq3(camp);
    } else if (camp.estado === "prologo_taverna") {
      void this.abrirTaverna(camp);
    } else if (camp.estado === "pos_ato_recompensa" && camp.precisaEscolherReliquia) {
      void this.conduzirDraftESoneca(camp);
    }
  }

  public async abrirModalNovaCampanha(): Promise<void> {
    if (this._shell.obterCampanhaAtiva()) {
      const ok = await confirmarModal({
        titulo: "Iniciar uma nova Campanha?",
        mensagem:
          "Você já tem uma Campanha em andamento. Deseja começar uma nova jornada do início? (Seu elenco, recordes e medalhas salvos continuam intactos!)",
        textoConfirmar: "Nova Jornada",
      });
      if (!ok) return;
    }

    if (this._shell.jogo.listarGatos().length < 4) {
      this._shell.jogo.carregarElencoDemo();
      this._shell.toast.info(
        "Elenco Demo pronto!",
        "Os 6 gatos de demonstração foram carregados para sua jornada."
      );
    }

    const elenco = this._shell.jogo.listarGatos();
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
            this._shell.audio.tocarSfx("sfx_ui_clique");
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
        const nova = this._shell.jogo.iniciarCampanha(ids, inpNome.value, { pularPrologo });
        this._shell.definirCampanhaAtiva(nova);
        this._shell.audio.tocarSfx("sfx_ui_confirmar");
        modal.fechar();
        void this.entrarEmCampanha();
      } catch (err) {
        this._shell.toast.exibirErro(err);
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

  public async montarMapaCampanha(campanha: ModoCampanhaCidade): Promise<boolean> {
    const token = this._shell.prepararSubtela("mapa", "campanha");
    this._shell.definirPeriodoDocumento("dia");
    this._shell.audio.tocarBgm("bgm_mapa_bairro");

    const { MapaBairroView } = await import("../map/MapaBairroView");
    if (!this._shell.tokenAindaValido(token)) {
      return false;
    }

    const mapa = new MapaBairroView({
      campanha,
      obterLente: () => this._shell.obterLente(),
      audio: this._shell.audio,
      toast: this._shell.toast,
      onInteragir: (interacao) => void this.lidarInteracaoMapa(campanha, interacao),
      onAbrirMapaExpandido: () => this.abrirMapaExpandido(campanha),
      onAbrirTaverna: () => void this.abrirTaverna(campanha),
      onAbrirFormacao: (aba) => void this.abrirFormacaoCampanha(campanha, aba),
    });
    mapa.montar(this._shell.main);
    this._shell.registrarMapaAtual(mapa);
    this._shell.registrarCleanup(() => mapa.destruir());
    return true;
  }

  public abrirMapaExpandido(campanha: ModoCampanhaCidade): void {
    this._shell.obterMapaAtual()?.pausar();
    abrirModalMapaExpandido({
      campanha,
      lente: this._shell.obterLente(),
      audio: this._shell.audio,
      toast: this._shell.toast,
      onTeletransportar: () => {
        this._shell.obterMapaAtual()?.sincronizarHud(true);
        this._shell.obterMapaAtual()?.retomar();
      },
    });
    const check = setInterval(() => {
      if (!haModalAberto()) {
        clearInterval(check);
        this._shell.obterMapaAtual()?.retomar();
      }
    }, 100);
  }

  public async abrirFormacaoCampanha(
    campanha: ModoCampanhaCidade,
    abaInicial: AbaFormacaoArtefatos = "formacao"
  ): Promise<void> {
    this._shell.obterMapaAtual()?.pausar();
    let irTaverna = false;
    await abrirModalFormacaoCampanha({
      campanha,
      lente: this._shell.obterLente(),
      audio: this._shell.audio,
      toast: this._shell.toast,
      abaInicial,
      onAbrirTaverna: () => {
        irTaverna = true;
      },
      onAlterado: () => this._shell.obterMapaAtual()?.sincronizarHud(),
    });
    if (irTaverna) {
      await this.abrirTaverna(campanha);
      return;
    }
    this._shell.obterMapaAtual()?.sincronizarHud();
    this._shell.obterMapaAtual()?.retomar();
  }

  private async executarPrologoDq3(campanha: ModoCampanhaCidade): Promise<void> {
    this._shell.obterMapaAtual()?.pausar();
    await exibirCaixaDialogo({
      cena: campanha.cenaPrologoVaranda,
      contexto: { nomeLider: campanha.lider.nome },
      obterLente: () => this._shell.obterLente(),
      onAlternarLente: () => this._shell.alternarLente(),
      audio: this._shell.audio,
      periodo: "dia",
    });

    if (campanha.estado === "prologo_varanda") {
      campanha.concluirAudienciaRei();
      this._shell.toast.sucesso(
        "Tampinha Brilhante obtida!",
        "Vá até a janela da Dona Mimi (Taverna do Leite Morno · R2) para montar seu quarteto!"
      );
    }

    await exibirCaixaDialogo({
      cena: campanha.cenaPrologoTaverna,
      contexto: { nomeLider: campanha.lider.nome },
      obterLente: () => this._shell.obterLente(),
      onAlternarLente: () => this._shell.alternarLente(),
      audio: this._shell.audio,
      periodo: "dia",
    });

    await this.abrirTaverna(campanha);
  }

  private async abrirTaverna(campanha: ModoCampanhaCidade): Promise<void> {
    this._shell.obterMapaAtual()?.pausar();
    if (campanha.estado === "exploracao_bairro") {
      this._shell.toast.info("Taverna do Leite Morno", "Dona Mimi abriu a janela com leite morno!");
    }
    await abrirModalTavernaMimi({
      jogo: this._shell.jogo,
      campanha,
      audio: this._shell.audio,
      toast: this._shell.toast,
      onIrMeusGatos: () => void this._shell.navegarPara("meus-gatos"),
      onAtualizado: () => this._shell.obterMapaAtual()?.sincronizarHud(),
    });
    this._shell.obterMapaAtual()?.retomar();
  }

  private async lidarInteracaoMapa(
    campanha: ModoCampanhaCidade,
    interacao: InteracaoDisponivel
  ): Promise<void> {
    try {
      if (interacao.pontoId === "R1" && campanha.estado === "prologo_varanda") {
        await this.executarPrologoDq3(campanha);
        return;
      }

      if (interacao.tipo === "taverna") {
        await this.abrirTaverna(campanha);
        return;
      }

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
              lente: this._shell.obterLente(),
              audio: this._shell.audio,
              toast: this._shell.toast,
              onAlterado: () => this._shell.obterMapaAtual()?.sincronizarHud(),
            });
            decisao = await abrirModalAvisoPreChefe(campanha);
          }
          if (decisao !== "encarar") {
            this._shell.obterMapaAtual()?.retomar();
            return;
          }
        }
        await this.iniciarAtoCampanha(campanha, interacao.atoNumero);
        return;
      }

      if (interacao.missaoSecundariaId && campanha.estado === "exploracao_bairro") {
        const missao = campanha.missoes.obterMissao(interacao.missaoSecundariaId);
        if (missao.estado !== "bloqueada" && missao.estado !== "concluida") {
          const tratou = await this._fluxoMissoes.conduzirMissaoSecundaria(
            campanha,
            interacao.missaoSecundariaId,
            interacao.minigameId
          );
          if (tratou) return;
        }
      }

      if (interacao.minigameId && campanha.estado === "exploracao_bairro") {
        await this._shell.iniciarMinigame(interacao.minigameId, campanha.lider, true);
        return;
      }

      if (interacao.npcIds.length > 0) {
        await this._fluxoMissoes.exibirFalaRotativaNpc(campanha, interacao.npcIds);
      }
    } catch (err) {
      this._shell.toast.exibirErro(err);
    }

    this._shell.obterMapaAtual()?.retomar();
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
      obterLente: () => this._shell.obterLente(),
      onAlternarLente: () => this._shell.alternarLente(),
      audio: this._shell.audio,
      periodo: numeroAto === 3 || numeroAto === 4 ? "noite" : "dia",
      mostrarBotaoPular: true,
    });

    const batalha = campanha.iniciarAto(numeroAto);
    await this.montarBatalhaAtoCampanha(campanha, batalha, numeroAto);
  }

  private async montarBatalhaAtoCampanha(
    campanha: ModoCampanhaCidade,
    batalha: ModoBatalha,
    numeroAto: NumeroAtoCampanha
  ): Promise<void> {
    const token = this._shell.prepararSubtela("batalha");
    const { BatalhaView } = await import("../battle/BatalhaView");
    if (!this._shell.tokenAindaValido(token)) return;

    const bv = new BatalhaView({
      batalha,
      audio: this._shell.audio,
      obterLente: () => this._shell.obterLente(),
      onAlternarLente: () => this._shell.alternarLente(),
      onPeriodoAlterado: (p) => this._shell.definirPeriodoDocumento(p),
      onErro: (err) => this._shell.toast.exibirErro(err),
      ehAtoFinalCampanha: numeroAto === 5,
      nomeLiderDialogo: campanha.lider.nome,
      onSair: () => void this._shell.navegarPara("titulo"),
      onEncerrada: () => void this.finalizarAtoCampanha(campanha),
    });
    bv.montar(this._shell.main);
    this._shell.registrarBatalhaAtual(bv);
    this._shell.registrarCleanup(() => bv.destruir());
  }

  private async finalizarAtoCampanha(campanha: ModoCampanhaCidade): Promise<void> {
    const res = campanha.concluirAtoAtual();

    if (res.fugiuParaVaranda) {
      await this.montarMapaCampanha(campanha);
      this._shell.obterMapaAtual()?.pausar();
      await exibirCaixaDialogo({
        cena: res.cena,
        contexto: { nomeLider: campanha.lider.nome },
        obterLente: () => this._shell.obterLente(),
        onAlternarLente: () => this._shell.alternarLente(),
        audio: this._shell.audio,
      });
      this._shell.toast.info(
        "🏃 Fuga pra Varanda!",
        "Seu bando recuou para R1 com 100% HP. Relíquias, Atos e Causos foram mantidos!",
        "🏠"
      );
      this._shell.obterMapaAtual()?.sincronizarHud(true);
      this._shell.obterMapaAtual()?.retomar();
      return;
    }

    if (res.campanhaConcluida) {
      this._shell.jogo.registrarConclusaoCampanha(campanha);
      const destino = await executarEpilogoCincoBatidas({
        campanha,
        audio: this._shell.audio,
        obterLente: () => this._shell.obterLente(),
        onAlternarLente: () => this._shell.alternarLente(),
      });
      if (destino === "ranking") {
        await this._shell.renderizarRotaMenu("ranking");
      } else if (destino === "titulo") {
        await this._shell.renderizarRotaMenu("titulo");
      } else {
        await this.montarMapaCampanha(campanha);
      }
      return;
    }

    await exibirCaixaDialogo({
      cena: res.cena,
      contexto: { nomeLider: campanha.lider.nome },
      obterLente: () => this._shell.obterLente(),
      onAlternarLente: () => this._shell.alternarLente(),
      audio: this._shell.audio,
      mostrarBotaoPular: true,
    });

    await this.conduzirDraftESoneca(campanha);
  }

  private async conduzirDraftESoneca(campanha: ModoCampanhaCidade): Promise<void> {
    if (campanha.precisaEscolherReliquia && campanha.opcoesDraftAtual.length > 0) {
      const cod = await abrirModalDraftReliquia({
        atoTitulo: campanha.atoAtual.titulo,
        opcoesDraft: campanha.opcoesDraftAtual,
        audio: this._shell.audio,
      });
      const rel = campanha.escolherReliquia(cod);
      this._shell.toast.sucesso("Relíquia equipada!", `${rel.nome} aplicada a todo o esquadrão!`);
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
      await this.montarMapaCampanha(campanha);
    }
  }
}
