import type { Gato } from "../../domain/entities/Gato";
import {
  FabricaMinigames,
  type CodigoMinigame,
  type ResultadoMinigame,
} from "../../domain/minigames";
import type {
  ModoCampanhaCidade,
  ModoDesafiosTaticos,
  ModoDuelo,
  ModoMultiplayer,
} from "../../domain/modes";
import { exibirCaixaDialogo } from "../components/CaixaDialogoView";
import { abrirModalResultado } from "../components/ModaisCampanha";
import type { ContextoShellUI } from "./ContextoShellUI";

/**
 * Subcontrolador UI dedicado aos modos paralelos (Duelo, Desafios Táticos, Multiplayer Local)
 * e à execução do palco de Minigames (tanto no Hub livre quanto dentro da Campanha),
 * com carregamento sob demanda (`dynamic import`) de `BatalhaView` e `MinigameStageView`.
 */
export class ControladorPartidasLivresUI {
  private readonly _shell: ContextoShellUI;
  private readonly _onRetornarMapaCampanha: (campanha: ModoCampanhaCidade) => Promise<boolean>;

  constructor(
    shell: ContextoShellUI,
    onRetornarMapaCampanha: (campanha: ModoCampanhaCidade) => Promise<boolean>
  ) {
    this._shell = shell;
    this._onRetornarMapaCampanha = onRetornarMapaCampanha;
  }

  public async iniciarMinigame(
    id: CodigoMinigame,
    protagonista: Gato,
    naCampanha: boolean
  ): Promise<void> {
    const token = this._shell.prepararSubtela("minigame");
    const { MinigameStageView } = await import("../minigames/MinigameStageView");
    if (!this._shell.tokenAindaValido(token)) return;

    const stage = new MinigameStageView({
      minigameId: id,
      protagonista,
      recordeAnterior: this._shell.jogo.obterRecordeMinigame(id),
      obterLente: () => this._shell.obterLente(),
      onAlternarLente: () => this._shell.alternarLente(),
      audio: this._shell.audio,
      naCampanha,
      onSair: () => {
        const camp = this._shell.obterCampanhaAtiva();
        if (naCampanha && camp) {
          void this._onRetornarMapaCampanha(camp);
        } else {
          void this._shell.renderizarRotaMenu("minigames");
        }
      },
      onConcluir: (res) => void this.finalizarMinigame(id, protagonista, res, naCampanha),
    });
    stage.montar(this._shell.main);
    this._shell.registrarCleanup(() => stage.destruir());
  }

  public async iniciarBatalhaDuelo(duelo: ModoDuelo): Promise<void> {
    const token = this._shell.prepararSubtela("batalha");
    const { BatalhaView } = await import("../battle/BatalhaView");
    if (!this._shell.tokenAindaValido(token)) return;

    const idA = duelo.esquadraoA.membros[0]!.id;
    const idB = duelo.esquadraoB.membros[0]!.id;
    const terreno = duelo.terreno.codigo;
    const periodo = duelo.terreno.periodoAtual;
    const ctrl = duelo.tipoControle;

    const bv = new BatalhaView({
      batalha: duelo,
      audio: this._shell.audio,
      obterLente: () => this._shell.obterLente(),
      onAlternarLente: () => this._shell.alternarLente(),
      onPeriodoAlterado: (p) => this._shell.definirPeriodoDocumento(p),
      onErro: (err) => this._shell.toast.exibirErro(err),
      onSair: () => void this._shell.renderizarRotaMenu("duelo"),
      onEncerrada: async () => {
        const creditou = this._shell.jogo.registrarResultadoDuelo(duelo);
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
          await this.iniciarBatalhaDuelo(
            this._shell.jogo.iniciarDuelo(idA, idB, {
              codigoTerreno: terreno,
              periodoInicial: periodo,
              tipoControle: ctrl,
            })
          );
        } else {
          await this._shell.renderizarRotaMenu("duelo");
        }
      },
    });
    bv.montar(this._shell.main);
    this._shell.registrarBatalhaAtual(bv);
    this._shell.registrarCleanup(() => bv.destruir());
  }

  public async iniciarBatalhaDesafio(desafio: ModoDesafiosTaticos): Promise<void> {
    const token = this._shell.prepararSubtela("batalha");
    const { BatalhaView } = await import("../battle/BatalhaView");
    if (!this._shell.tokenAindaValido(token)) return;

    const bv = new BatalhaView({
      batalha: desafio,
      audio: this._shell.audio,
      obterLente: () => this._shell.obterLente(),
      onAlternarLente: () => this._shell.alternarLente(),
      onPeriodoAlterado: (p) => this._shell.definirPeriodoDocumento(p),
      onErro: (err) => this._shell.toast.exibirErro(err),
      ehAtoFinalCampanha: false,
      onSair: () => void this._shell.renderizarRotaMenu("desafios"),
      onEncerrada: async () => {
        const res = desafio.avaliarResultado();
        this._shell.jogo.registrarResultadoDesafio(res);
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
          await this.iniciarBatalhaDesafio(
            this._shell.jogo.iniciarDesafioTatico(desafio.definicao.codigo, idsJogador)
          );
        } else {
          await this._shell.renderizarRotaMenu("desafios");
        }
      },
    });
    bv.montar(this._shell.main);
    this._shell.registrarBatalhaAtual(bv);
    this._shell.registrarCleanup(() => bv.destruir());
  }

  public async iniciarBatalhaMultiplayer(partida: ModoMultiplayer): Promise<void> {
    const token = this._shell.prepararSubtela("batalha");
    const { BatalhaView } = await import("../battle/BatalhaView");
    if (!this._shell.tokenAindaValido(token)) return;

    const bv = new BatalhaView({
      batalha: partida,
      audio: this._shell.audio,
      obterLente: () => this._shell.obterLente(),
      onAlternarLente: () => this._shell.alternarLente(),
      onPeriodoAlterado: (p) => this._shell.definirPeriodoDocumento(p),
      onErro: (err) => this._shell.toast.exibirErro(err),
      vizinhanca: {
        obterStatus: () => partida.obterStatusVizinhanca(),
        dispararEvento: (ev) => {
          const gerados = partida.aplicarEventoVizinhanca(ev);
          this._shell.audio.tocarSfx("sfx_ui_confirmar");
          const msg = gerados[0]?.mensagem ?? "Evento da Vizinhança disparado!";
          this._shell.toast.info("🎉 Vizinhança Interativa!", msg);
        },
      },
      onSair: () => void this._shell.renderizarRotaMenu("multiplayer"),
      onEncerrada: async () => {
        const creditou = this._shell.jogo.registrarResultadoMultiplayer(partida);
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
        await this._shell.renderizarRotaMenu("multiplayer");
      },
    });
    bv.montar(this._shell.main);
    this._shell.registrarBatalhaAtual(bv);
    this._shell.registrarCleanup(() => bv.destruir());
  }

  private async finalizarMinigame(
    id: CodigoMinigame,
    protagonista: Gato,
    resultado: ResultadoMinigame,
    naCampanha: boolean
  ): Promise<void> {
    const camp = naCampanha ? this._shell.obterCampanhaAtiva() ?? undefined : undefined;
    const reg = this._shell.jogo.registrarResultadoMinigame(resultado, camp);
    const lente = this._shell.obterLente();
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
      this._shell.audio.tocarSfx("sfx_missao_concluida");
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
      await this.iniciarMinigame(id, protagonista, naCampanha);
    } else if (naCampanha && camp) {
      await this._onRetornarMapaCampanha(camp);
      for (const ent of entregas) {
        this._shell.obterMapaAtual()?.pausar();
        await exibirCaixaDialogo({
          cena: ent.entrega.cenaDesfecho,
          contexto: { nomeLider: camp.lider.nome },
          obterLente: () => this._shell.obterLente(),
          onAlternarLente: () => this._shell.alternarLente(),
          audio: this._shell.audio,
        });
        this._shell.obterMapaAtual()?.retomar();
      }
    } else {
      await this._shell.renderizarRotaMenu("minigames");
    }
  }
}
