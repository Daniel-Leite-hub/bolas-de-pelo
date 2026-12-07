import type { Gato } from "../../domain/entities/Gato";
import type { ModoBatalha } from "../../domain/modes/ModoBatalha";
import { BancoDialogos, type CodigoNpc } from "../../domain/narrative";
import type { EventoCombate, LentePercepcao, PeriodoDia } from "../../domain/types/CombateTypes";
import { assetResolver } from "../AssetResolver";
import type { IControladorAudio } from "../audio/AudioTypes";
import { exibirCaixaDialogo } from "../components/CaixaDialogoView";
import { criarEl, ehFocoEmCampoEditavel, prefersReducedMotion } from "../components/DomUtils";
import { haModalAberto } from "../components/ModalBase";
import { SequenciadorCombate } from "../vfx/SequenciadorCombate";
import type { VelocidadeAnimacao } from "../vfx/VfxTypes";
import { DockComandosView } from "./DockComandosView";
import { HudTopoBatalha, type AdaptadorVizinhancaHud } from "./HudTopoBatalha";
import { PalcoArenaView, type ModoAlvoArena } from "./PalcoArenaView";

export interface OpcoesBatalhaView {
  readonly batalha: ModoBatalha;
  readonly audio: IControladorAudio;
  readonly obterLente: () => LentePercepcao;
  readonly onAlternarLente: () => void;
  readonly onPeriodoAlterado: (periodo: PeriodoDia) => void;
  readonly onErro: (erro: unknown) => void;
  readonly onEncerrada: (batalha: ModoBatalha) => void;
  readonly onSair: () => void;
  readonly ehAtoFinalCampanha?: boolean;
  readonly nomeLiderDialogo?: string;
  readonly vizinhanca?: AdaptadorVizinhancaHud;
  readonly velocidadeInicial?: VelocidadeAnimacao;
}

function inferirNpcIdCombate(gato: Gato): CodigoNpc | null {
  if (assetResolver.possuiSheetOverride(gato.spriteVarianteId)) {
    return "npc_don_bigode";
  }
  const n = gato.nome.toLowerCase();
  if (n.includes("bolinha")) return "npc_bolinha";
  if (n.includes("lata-velha") || n.includes("lata velha")) return "npc_capitao_lata";
  if (n.includes("sombra de veludo")) return "npc_sombra_veludo";
  if (n.includes("paçoca")) return "npc_general_pacoca";
  return null;
}

/**
 * Orquestrador completo da Tela de Batalha (`100vh` zero-scroll em desktop `1280×720` — Módulo `09`).
 * Zero checagem de subclasse concreta: usa exclusivamente getters polimórficos e callbacks injetados.
 */
export class BatalhaView {
  private readonly _opcoes: OpcoesBatalhaView;
  private readonly _root: HTMLElement;
  private readonly _hudTopo: HudTopoBatalha;
  private readonly _palco: PalcoArenaView;
  private readonly _dock: DockComandosView;
  private readonly _sequenciador: SequenciadorCombate;

  private _modoAlvo: ModoAlvoArena = "nenhum";
  private _indiceAlvoTeclado: number = 0;
  private _ocupado: boolean = false;
  private _encerramentoEmitido: boolean = false;
  private _destruido: boolean = false;
  private _timerIa: ReturnType<typeof setTimeout> | null = null;
  private _ultimoPeriodo: PeriodoDia;
  private readonly _onKeyDown: (ev: KeyboardEvent) => void;

  constructor(opcoes: OpcoesBatalhaView) {
    this._opcoes = opcoes;
    this._ultimoPeriodo = opcoes.batalha.terreno.periodoAtual;

    this._sequenciador = new SequenciadorCombate({
      velocidadeInicial: opcoes.velocidadeInicial ?? "1x",
      reducedMotion: prefersReducedMotion,
      onSfx: (sfxId, vel) => opcoes.audio.tocarSfx(sfxId, { velocidade: vel }),
      onLoteSfxInstantaneo: (ids) => opcoes.audio.tocarLoteInstantaneo(ids),
      onDucking: (modo) => opcoes.audio.aplicarDucking(modo),
    });

    this._hudTopo = new HudTopoBatalha({
      onAlternarLente: () => {
        opcoes.onAlternarLente();
        this.sincronizarTudo();
      },
      onAlternarVelocidade: () => this.alternarVelocidade(),
      onAlternarMudo: () => {
        opcoes.audio.alternarMudo();
        this.sincronizarTudo();
      },
      onSair: () => opcoes.onSair(),
      ...(opcoes.vizinhanca
        ? {
            vizinhanca: {
              obterStatus: opcoes.vizinhanca.obterStatus,
              dispararEvento: (ev) => this.lidarEventoVizinhanca(ev),
            },
          }
        : {}),
    });

    this._palco = new PalcoArenaView({
      batalha: opcoes.batalha,
      obterLente: opcoes.obterLente,
      onClicarUnidade: (gato) => this.aoClicarUnidade(gato),
      onClicarElemento: (elId) => this.aoClicarElemento(elId),
      onAbrirModalFase2: (ev) => this.abrirModalFase2(ev),
      onFase2Confirmada: () => {
        this._opcoes.audio.tocarBgm("bgm_chefe_fase2", { imediato: true });
      },
      slotVizinhanca: this._hudTopo.slotVizinhanca,
    });

    this._dock = new DockComandosView({
      onEscolherAcao: (acao) => this.aoEscolherAcao(acao),
      onEscolherElemento: (elId) => this.aoClicarElemento(elId),
      onEscolherAliadoTroca: (aliadoId) => this.executarReposicionar(aliadoId),
      onCancelarModo: () => this.definirModoAlvo("nenhum"),
    });

    this._root = criarEl("div", {
      classe: "batalha-shell",
      filhos: [this._hudTopo.elemento, this._palco.elemento, this._dock.elemento],
    });

    this._onKeyDown = (ev: KeyboardEvent) => this.aoKeyDown(ev);
    window.addEventListener("keydown", this._onKeyDown);
  }

  public get elemento(): HTMLElement {
    return this._root;
  }

  public montar(container: HTMLElement): void {
    container.replaceChildren(this._root);
    this._palco.atualizarEscala();
    this.configurarTrilhaInicial();
    this._opcoes.onPeriodoAlterado(this._opcoes.batalha.terreno.periodoAtual);
    this.sincronizarTudo();
    this.dispararBarkEntrada();
    this.agendarTurnoIaSeNecessario();
  }

  public sincronizarTudo(): void {
    if (this._destruido) return;
    const { batalha, obterLente, audio } = this._opcoes;
    const lente = obterLente();
    const periodo = batalha.terreno.periodoAtual;

    if (periodo !== this._ultimoPeriodo) {
      this._ultimoPeriodo = periodo;
      audio.definirPeriodo(periodo);
      this._opcoes.onPeriodoAlterado(periodo);
    }
    audio.definirHoraDaRacao(batalha.nivelHoraDaRacao > 0);

    const snapAudio = audio.obterEstado();
    this._hudTopo.atualizar(batalha, lente, this._sequenciador.velocidade, snapAudio.mudo);
    this._palco.sincronizar();
    this._dock.atualizar(batalha, lente, this._modoAlvo, this._ocupado);
  }

  public alternarVelocidade(): void {
    const nova = this._sequenciador.alternarVelocidade();
    this._palco.definirVelocidade(nova);
    this._opcoes.audio.tocarSfx("sfx_ui_clique");
    this.sincronizarTudo();
  }

  public destruir(): void {
    this._destruido = true;
    if (this._timerIa !== null) {
      clearTimeout(this._timerIa);
      this._timerIa = null;
    }
    this._sequenciador.cancelar();
    window.removeEventListener("keydown", this._onKeyDown);
    this._opcoes.audio.definirHoraDaRacao(false);
    this._opcoes.audio.aplicarDucking("nenhum");
    this._hudTopo.destruir();
    this._palco.destruir();
    this._dock.destruir();
    this._root.remove();
  }

  private configurarTrilhaInicial(): void {
    const { batalha, audio } = this._opcoes;
    audio.definirPeriodo(batalha.terreno.periodoAtual);
    const boss = batalha
      .listarTodosOsGatos()
      .find((g) => assetResolver.possuiSheetOverride(g.spriteVarianteId));
    if (boss) {
      audio.tocarBgm(
        boss.spriteVarianteId === "don-bigode-fase2" ? "bgm_chefe_fase2" : "bgm_chefe_fase1"
      );
    } else {
      audio.tocarBgm("bgm_batalha_comum");
    }
  }

  private dispararBarkEntrada(): void {
    const lente = this._opcoes.obterLente();
    for (const g of this._opcoes.batalha.esquadraoB.membros) {
      const npcId = inferirNpcIdCombate(g);
      if (!npcId) continue;
      const bark = BancoDialogos.obterBarkLine(npcId, "entrada_campo");
      if (bark) {
        this._palco.mostrarBarkLine(g.id, lente === "felina" ? bark.textoFelino : bark.textoHumano);
        break;
      }
    }
  }

  private emitirBarksDoLote(eventos: readonly EventoCombate[]): void {
    const lente = this._opcoes.obterLente();
    for (const ev of eventos) {
      if (ev.tipo === "TERRITORIO" && ev.mensagem.toUpperCase().includes("PACTO DO CETRO")) {
        const boss = this._opcoes.batalha.esquadraoB.membros.find((g) =>
          assetResolver.possuiSheetOverride(g.spriteVarianteId)
        );
        const bark = BancoDialogos.obterBarkLine("npc_don_bigode", "tregua_chrono");
        if (boss && bark) {
          this._palco.mostrarBarkLine(
            boss.id,
            lente === "felina" ? bark.textoFelino : bark.textoHumano
          );
        }
      } else if (ev.tipo === "HABILIDADE") {
        const ator = this._opcoes.batalha.listarTodosOsGatos().find((g) => g.id === ev.atorId);
        const npcId = ator ? inferirNpcIdCombate(ator) : null;
        if (ator && npcId) {
          const bark = BancoDialogos.obterBarkLine(npcId, "especial");
          if (bark) {
            this._palco.mostrarBarkLine(
              ator.id,
              lente === "felina" ? bark.textoFelino : bark.textoHumano
            );
          }
        }
      }
    }
  }

  private listarCandidatosTeclado(): Gato[] {
    const { batalha } = this._opcoes;
    const ator = batalha.gatoDaVez;
    if (!ator) return [];
    const lado = batalha.obterLadoDoGato(ator.id);
    const inimigos = (lado === "A" ? batalha.esquadraoB : batalha.esquadraoA).listarAlvosValidos(
      ator
    );
    if (this._modoAlvo === "especial" && ator.especialAceitaAliado) {
      const aliados = (lado === "A" ? batalha.esquadraoA : batalha.esquadraoB).listarVivos();
      return [...aliados, ...inimigos];
    }
    return inimigos;
  }

  private definirModoAlvo(modo: ModoAlvoArena): void {
    this._modoAlvo = modo;
    this._indiceAlvoTeclado = 0;
    const cand = this.listarCandidatosTeclado();
    const destacado =
      modo === "atacar" || modo === "especial" ? (cand[0]?.id ?? null) : null;
    this._palco.definirModoAlvo(modo, destacado);
    this._dock.atualizar(
      this._opcoes.batalha,
      this._opcoes.obterLente(),
      this._modoAlvo,
      this._ocupado
    );
  }

  private aoEscolherAcao(
    acao:
      | "ATACAR"
      | "ESPECIAL"
      | "AFIAR_GARRAS"
      | "COCHILO_DA_TARDE"
      | "EXPLORAR_CENARIO"
      | "REPOSICIONAR"
  ): void {
    if (this._ocupado || this._opcoes.batalha.encerrada || this._opcoes.batalha.ehTurnoDeIA()) {
      return;
    }
    const ator = this._opcoes.batalha.gatoDaVez;
    if (!ator) return;

    if (acao === "ATACAR") {
      const lado = this._opcoes.batalha.obterLadoDoGato(ator.id);
      const validos = (
        lado === "A" ? this._opcoes.batalha.esquadraoB : this._opcoes.batalha.esquadraoA
      ).listarAlvosValidos(ator);
      if (validos.length === 1 && validos[0]) {
        void this.executarComando({ tipo: "ATACAR", atorId: ator.id, alvoId: validos[0].id });
        return;
      }
      this._opcoes.audio.tocarSfx("sfx_ui_clique");
      this.definirModoAlvo("atacar");
      return;
    }

    if (acao === "ESPECIAL") {
      // Se esmaecido (!especialPronto), dispara imediatamente contra alvo padrão para exibir EnergiaInsuficienteError real!
      if (!ator.especialPronto) {
        const lado = this._opcoes.batalha.obterLadoDoGato(ator.id);
        const esqInim =
          lado === "A" ? this._opcoes.batalha.esquadraoB : this._opcoes.batalha.esquadraoA;
        const alvoPadrao = ator.especialAceitaAliado
          ? ator
          : esqInim.listarAlvosValidos(ator)[0] ?? esqInim.membros[0];
        void this.executarComando({
          tipo: "ESPECIAL",
          atorId: ator.id,
          ...(alvoPadrao ? { alvoId: alvoPadrao.id } : {}),
        });
        return;
      }
      this._opcoes.audio.tocarSfx("sfx_ui_clique");
      this.definirModoAlvo("especial");
      return;
    }

    if (acao === "AFIAR_GARRAS" || acao === "COCHILO_DA_TARDE") {
      void this.executarComando({ tipo: acao, atorId: ator.id });
      return;
    }

    if (acao === "EXPLORAR_CENARIO") {
      this._opcoes.audio.tocarSfx("sfx_ui_clique");
      this.definirModoAlvo(this._modoAlvo === "explorar" ? "nenhum" : "explorar");
      return;
    }

    if (acao === "REPOSICIONAR") {
      const lado = this._opcoes.batalha.obterLadoDoGato(ator.id);
      const esq =
        lado === "A" ? this._opcoes.batalha.esquadraoA : this._opcoes.batalha.esquadraoB;
      const outra = ator.posicao === "infantaria" ? "retaguarda" : "infantaria";
      const naOutra = esq.listarLinha(outra, true);
      if (naOutra.length < 2) {
        this.executarReposicionar(undefined);
      } else {
        this._opcoes.audio.tocarSfx("sfx_ui_clique");
        this.definirModoAlvo("reposicionar");
      }
    }
  }

  private aoClicarUnidade(alvo: Gato): void {
    if (this._ocupado || this._opcoes.batalha.encerrada || this._opcoes.batalha.ehTurnoDeIA()) {
      return;
    }
    const ator = this._opcoes.batalha.gatoDaVez;
    if (!ator) return;

    if (this._modoAlvo === "reposicionar") {
      this.executarReposicionar(alvo.id);
      return;
    }

    if (this._modoAlvo === "atacar" || this._modoAlvo === "especial") {
      void this.executarComando({
        tipo: this._modoAlvo === "atacar" ? "ATACAR" : "ESPECIAL",
        atorId: ator.id,
        alvoId: alvo.id,
      });
      return;
    }

    // Clique direto num inimigo sem apertar [1] tenta ATACAR (ótimo fluxo e dispara erros POO ao clicar em coberto/caído!)
    const ladoAtor = this._opcoes.batalha.obterLadoDoGato(ator.id);
    const ladoAlvo = this._opcoes.batalha.obterLadoDoGato(alvo.id);
    if (ladoAlvo !== ladoAtor) {
      void this.executarComando({ tipo: "ATACAR", atorId: ator.id, alvoId: alvo.id });
    }
  }

  private aoClicarElemento(elementoId: string): void {
    if (this._ocupado || this._opcoes.batalha.encerrada || this._opcoes.batalha.ehTurnoDeIA()) {
      return;
    }
    const ator = this._opcoes.batalha.gatoDaVez;
    if (!ator) return;
    void this.executarComando({ tipo: "EXPLORAR_CENARIO", atorId: ator.id, elementoId });
  }

  private executarReposicionar(aliadoTrocaId?: number): void {
    const ator = this._opcoes.batalha.gatoDaVez;
    if (!ator) return;
    void this.executarComando({
      tipo: "REPOSICIONAR",
      atorId: ator.id,
      ...(aliadoTrocaId !== undefined ? { aliadoTrocaId } : {}),
    });
  }

  private async executarComando(comando: Parameters<ModoBatalha["executarComando"]>[0]): Promise<void> {
    if (this._ocupado || this._destruido) return;
    try {
      const resultado = this._opcoes.batalha.executarComando(comando);
      this._ocupado = true;
      this.definirModoAlvo("nenhum");
      this.emitirBarksDoLote(resultado.eventos);
      await this._sequenciador.reproduzirLote(resultado.eventos, this._palco);
      if (this._destruido) return;
      this._ocupado = false;
      this.sincronizarTudo();
      this.verificarEncerramentoOuIa();
    } catch (err) {
      this._ocupado = false;
      this._opcoes.onErro(err);
      this.sincronizarTudo();
    }
  }

  private lidarEventoVizinhanca(evento: Parameters<AdaptadorVizinhancaHud["dispararEvento"]>[0]): void {
    if (this._ocupado || this._destruido || !this._opcoes.vizinhanca) return;
    try {
      this._opcoes.vizinhanca.dispararEvento(evento);
      this.sincronizarTudo();
      this.verificarEncerramentoOuIa();
    } catch (err) {
      this._opcoes.onErro(err);
    }
  }

  private verificarEncerramentoOuIa(): void {
    if (this._destruido) return;
    const { batalha } = this._opcoes;
    if (batalha.encerrada && !this._encerramentoEmitido) {
      this._encerramentoEmitido = true;
      const venceuJogador = batalha.ladoVencedor === "A";
      const suprimirFanfarra = Boolean(this._opcoes.ehAtoFinalCampanha && venceuJogador);
      if (venceuJogador) {
        this._sequenciador.dispararVitoria(suprimirFanfarra);
      } else {
        this._opcoes.audio.tocarSfx("sfx_derrota_fuga");
      }
      setTimeout(() => {
        if (!this._destruido) {
          this._opcoes.onEncerrada(batalha);
        }
      }, this._sequenciador.velocidade === "instantaneo" ? 120 : 520);
      return;
    }
    this.agendarTurnoIaSeNecessario();
  }

  private agendarTurnoIaSeNecessario(): void {
    if (this._destruido || this._ocupado || this._opcoes.batalha.encerrada) return;
    if (!this._opcoes.batalha.ehTurnoDeIA()) return;

    const atraso =
      this._sequenciador.velocidade === "instantaneo"
        ? 45
        : this._sequenciador.velocidade === "2x"
          ? 240
          : 480;

    if (this._timerIa !== null) clearTimeout(this._timerIa);
    this._timerIa = setTimeout(async () => {
      this._timerIa = null;
      if (this._destruido || this._ocupado || this._opcoes.batalha.encerrada) return;
      if (!this._opcoes.batalha.ehTurnoDeIA()) return;
      try {
        this._ocupado = true;
        this.sincronizarTudo();
        const res = this._opcoes.batalha.executarTurnoIA();
        this.emitirBarksDoLote(res.eventos);
        await this._sequenciador.reproduzirLote(res.eventos, this._palco);
        if (this._destruido) return;
        this._ocupado = false;
        this.sincronizarTudo();
        this.verificarEncerramentoOuIa();
      } catch (err) {
        this._ocupado = false;
        this._opcoes.onErro(err);
      }
    }, atraso);
  }

  private async abrirModalFase2(evento: EventoCombate): Promise<void> {
    this._opcoes.audio.tocarSfx("sfx_fase2_despertar");
    await exibirCaixaDialogo({
      cena: {
        titulo: "DESPERTAR DO REI DEMÔNIO — FASE 2!",
        subtitulo: "O Selo de 50% foi estilhaçado!",
        falas: [
          {
            falante: "Don Bigode",
            papel: "Rei Demônio do Quarteirão",
            npcId: "npc_don_bigode",
            expressao: "furia",
            tituloFelino: "Rei Demônio Desperto — Fase 2",
            tituloHumano: "Gato Fofão da Casa do Fundo",
            oncinhaRevelado: false,
            textoFelino: evento.mensagem,
            textoHumano:
              evento.mensagemHumana ??
              "O gatão arrepiou o pelo inteiro, soltou um miado dramático e virou o dobro do tamanho!",
          },
        ],
      },
      contexto: { nomeLider: this._opcoes.nomeLiderDialogo ?? "Herói" },
      obterLente: this._opcoes.obterLente,
      onAlternarLente: this._opcoes.onAlternarLente,
      audio: this._opcoes.audio,
      periodo: this._opcoes.batalha.terreno.periodoAtual,
      modoVipModal: true,
    });
  }

  private aoKeyDown(ev: KeyboardEvent): void {
    if (this._destruido || ehFocoEmCampoEditavel(ev.target)) return;
    if (haModalAberto() || document.querySelector(".dialogo-backdrop") !== null) return;

    if (ev.key === "v" || ev.key === "V") {
      ev.preventDefault();
      this.alternarVelocidade();
      return;
    }

    if (ev.key === " " && this._ocupado) {
      ev.preventDefault();
      this._sequenciador.pularAtual();
      return;
    }

    if (this._ocupado || this._opcoes.batalha.encerrada || this._opcoes.batalha.ehTurnoDeIA()) {
      return;
    }

    if (ev.key === "Escape" && this._modoAlvo !== "nenhum") {
      ev.preventDefault();
      this.definirModoAlvo("nenhum");
      return;
    }

    if (this._modoAlvo === "atacar" || this._modoAlvo === "especial") {
      const cand = this.listarCandidatosTeclado();
      if (cand.length > 0) {
        if (ev.key === "ArrowRight" || ev.key === "ArrowDown") {
          ev.preventDefault();
          this._indiceAlvoTeclado = (this._indiceAlvoTeclado + 1) % cand.length;
          this._palco.definirModoAlvo(this._modoAlvo, cand[this._indiceAlvoTeclado]!.id);
          return;
        }
        if (ev.key === "ArrowLeft" || ev.key === "ArrowUp") {
          ev.preventDefault();
          this._indiceAlvoTeclado = (this._indiceAlvoTeclado - 1 + cand.length) % cand.length;
          this._palco.definirModoAlvo(this._modoAlvo, cand[this._indiceAlvoTeclado]!.id);
          return;
        }
        if (ev.key === "Enter") {
          ev.preventDefault();
          const alvo = cand[this._indiceAlvoTeclado];
          if (alvo) this.aoClicarUnidade(alvo);
          return;
        }
      }
    }

    switch (ev.key) {
      case "1":
        this.aoEscolherAcao("ATACAR");
        break;
      case "2":
        this.aoEscolherAcao("ESPECIAL");
        break;
      case "3":
        this.aoEscolherAcao("AFIAR_GARRAS");
        break;
      case "4":
        this.aoEscolherAcao("COCHILO_DA_TARDE");
        break;
      case "5":
        this.aoEscolherAcao("EXPLORAR_CENARIO");
        break;
      case "6":
        this.aoEscolherAcao("REPOSICIONAR");
        break;
    }
  }
}
