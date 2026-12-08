import { FabricaMinigames, type CodigoMinigame } from "../../domain/minigames";
import type { ModoBatalha, ModoCampanhaCidade } from "../../domain/modes";
import { BancoDialogos, obterNpcPorId, type CodigoNpc } from "../../domain/narrative";
import type { CodigoMissaoSecundaria } from "../../domain/quests";
import { exibirCaixaDialogo } from "../components/CaixaDialogoView";
import { abrirModalResultado } from "../components/ModaisCampanha";
import { confirmarModal } from "../components/ModalBase";
import type { ContextoShellUI } from "./ContextoShellUI";

/**
 * Subcontrolador UI dedicado aos **5 Causos do Quarteirão** (Missões Secundárias),
 * batalha de treino da Desforra do Varal, Trégua de Chrono e falas rotativas de NPCs no mapa.
 */
export class FluxoMissoesCampanhaUI {
  private readonly _shell: ContextoShellUI;
  private readonly _montarMapa: (campanha: ModoCampanhaCidade) => Promise<boolean>;
  private readonly _rotacaoFalasNpc: Map<CodigoNpc, number> = new Map();

  constructor(
    shell: ContextoShellUI,
    montarMapa: (campanha: ModoCampanhaCidade) => Promise<boolean>
  ) {
    this._shell = shell;
    this._montarMapa = montarMapa;
  }

  public async exibirFalaRotativaNpc(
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
        titulo: primeiroNpc.obterNomeExibicao(this._shell.obterLente(), {
          oncinhaRevelado: campanha.estado === "vitoria_campanha",
        }),
        subtitulo: "Conversa pelo bairro",
        falas: falasCena,
      },
      contexto: { nomeLider: campanha.lider.nome },
      obterLente: () => this._shell.obterLente(),
      onAlternarLente: () => this._shell.alternarLente(),
      audio: this._shell.audio,
      oncinhaReveladoGlobal: campanha.estado === "vitoria_campanha",
    });
  }

  public async conduzirMissaoSecundaria(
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
        obterLente: () => this._shell.obterLente(),
        onAlternarLente: () => this._shell.alternarLente(),
        audio: this._shell.audio,
      });

      if (resDlg.ultimoEfeito === "recusar_missao") {
        if (minigameNoPoi) {
          await this._shell.iniciarMinigame(minigameNoPoi, campanha.lider, true);
          return true;
        }
        return false;
      }

      const aceite = campanha.aceitarMissaoSecundaria(missaoId);
      this._shell.audio.tocarSfx("sfx_missao_aceita");
      this._shell.toast.sucesso(
        "Causo aceito!",
        this._shell.obterLente() === "felina" ? missao.tituloFelino : missao.tituloHumano,
        "📜"
      );

      if (aceite.reconhecidaRetroativamente) {
        await this.entregarMissaoEAnimar(campanha, missaoId);
        return false;
      }

      if (missaoId === "side_quintal_tregua_cerbero") {
        await this.executarSequenciaChrono(campanha);
        return false;
      }
      if (missaoId === "side_grama_desforra_varal") {
        const batalha = campanha.iniciarCombateMissaoDesforraVaral();
        await this.montarBatalhaDesforraVaral(campanha, batalha);
        return true;
      }
      if (minigameNoPoi) {
        await this._shell.iniciarMinigame(minigameNoPoi, campanha.lider, true);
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
          await this.montarBatalhaDesforraVaral(campanha, batalha);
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
          await this._shell.iniciarMinigame(miniAlvo, campanha.lider, true);
          return true;
        }
      }
    }

    return false;
  }

  public async montarBatalhaDesforraVaral(
    campanha: ModoCampanhaCidade,
    batalha: ModoBatalha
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
      ehAtoFinalCampanha: false,
      nomeLiderDialogo: campanha.lider.nome,
      onSair: () => void this._montarMapa(campanha),
      onEncerrada: async () => {
        const res = campanha.concluirCombateMissaoDesforraVaral();
        this._shell.jogo.sincronizarMissoesCampanha(campanha);
        await this._montarMapa(campanha);
        this._shell.obterMapaAtual()?.pausar();

        if (res.objetivoCumprido) {
          this._shell.audio.tocarSfx("sfx_missao_concluida");
        }
        await exibirCaixaDialogo({
          cena: res.cena,
          contexto: { nomeLider: campanha.lider.nome },
          obterLente: () => this._shell.obterLente(),
          onAlternarLente: () => this._shell.alternarLente(),
          audio: this._shell.audio,
        });

        if (res.objetivoCumprido) {
          this._shell.toast.sucesso(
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
                lente: this._shell.obterLente(),
                onDecidir: (d) => campanha.resolverBonusPreLutaPendente(d),
              },
              acoes: [{ id: "ok", rotulo: "Voltar ao Mapa", classe: "btn btn-primary" }],
            });
          }
        } else {
          this._shell.toast.info(
            "Treino reiniciável",
            res.venceuCombate && !res.conquistouVaral
              ? "Você venceu, mas faltou conquistar a Carne no Varal! HP pré-treino restaurado."
              : "HP pré-treino restaurado sem Fuga pra Varanda! Fale com o Capitão para tentar de novo."
          );
        }
        this._shell.obterMapaAtual()?.sincronizarHud();
        this._shell.obterMapaAtual()?.retomar();
      },
    });
    bv.montar(this._shell.main);
    this._shell.registrarBatalhaAtual(bv);
    this._shell.registrarCleanup(() => bv.destruir());
  }

  private async executarSequenciaChrono(campanha: ModoCampanhaCidade): Promise<void> {
    const missao = campanha.missoes.obterMissao("side_quintal_tregua_cerbero");
    if (missao.cenas.sequenciaInterativa) {
      await exibirCaixaDialogo({
        cena: missao.cenas.sequenciaInterativa,
        contexto: { nomeLider: campanha.lider.nome },
        obterLente: () => this._shell.obterLente(),
        onAlternarLente: () => this._shell.alternarLente(),
        audio: this._shell.audio,
      });
    }
    const entrega = campanha.concluirInteracaoTreguaChrono();
    this._shell.jogo.sincronizarMissoesCampanha(campanha);
    this._shell.audio.tocarSfx("sfx_missao_concluida");
    this._shell.audio.tocarSfx("sfx_latido_chrono_feliz");
    if (entrega) {
      await exibirCaixaDialogo({
        cena: entrega.entrega.cenaDesfecho,
        contexto: { nomeLider: campanha.lider.nome },
        obterLente: () => this._shell.obterLente(),
        onAlternarLente: () => this._shell.alternarLente(),
        audio: this._shell.audio,
      });
      this._shell.toast.sucesso(
        "🦴 Trégua de Chrono selada!",
        `Título "${entrega.entrega.recompensa.titulo}" desbloqueado! Chrono poupará seu bando na Rodada 2 do Ato V!`
      );
    }
    this._shell.obterMapaAtual()?.sincronizarHud();
  }

  private async entregarMissaoEAnimar(
    campanha: ModoCampanhaCidade,
    missaoId: CodigoMissaoSecundaria
  ): Promise<void> {
    const res = campanha.entregarMissaoSecundaria(missaoId);
    this._shell.jogo.sincronizarMissoesCampanha(campanha);
    this._shell.audio.tocarSfx("sfx_missao_concluida");
    await exibirCaixaDialogo({
      cena: res.entrega.cenaDesfecho,
      contexto: { nomeLider: campanha.lider.nome },
      obterLente: () => this._shell.obterLente(),
      onAlternarLente: () => this._shell.alternarLente(),
      audio: this._shell.audio,
    });
    this._shell.toast.sucesso(
      "Causo concluído! 🏅",
      `Título "${res.entrega.recompensa.titulo}" desbloqueado!${res.curaTotalAplicada ? " Esquadrão curado 100%!" : ""}`
    );
    if (res.bonusStatus?.precisaDecisao && res.bonusStatus.pendente) {
      await abrirModalResultado({
        titulo: "⚡ Novo Bônus de Pré-Luta",
        bonusConflito: {
          atual: res.bonusStatus.ativo,
          novo: res.bonusStatus.pendente,
          lente: this._shell.obterLente(),
          onDecidir: (d) => campanha.resolverBonusPreLutaPendente(d),
        },
        acoes: [{ id: "ok", rotulo: "Continuar", classe: "btn btn-primary" }],
      });
    }
    this._shell.obterMapaAtual()?.sincronizarHud();
  }
}
