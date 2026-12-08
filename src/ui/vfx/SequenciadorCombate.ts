import {
  CatalogoCombos,
  COMBO_FINAL_QUARTEIRAO,
} from "../../domain/battle/CatalogoCombos";
import type { EventoCombate } from "../../domain/types/CombateTypes";
import { AssetResolver, assetResolver } from "../AssetResolver";
import type { CodigoSfx } from "../audio/AudioTypes";
import {
  resolverVfxIdParaBoss,
  resolverVfxIdParaCombo,
  resolverVfxIdParaJob,
} from "./ControladorVfx";
import type {
  ContextoPalco,
  InfoUnidadePalco,
  OpcoesSequenciadorCombate,
  ResumoExecucaoLote,
  VelocidadeAnimacao,
} from "./VfxTypes";

const ORDEM_VELOCIDADES: readonly VelocidadeAnimacao[] = ["1x", "2x", "instantaneo"];
const HITSTOP_MINIMO_2X_MS = 40;

function esperaPadrao(ms: number, signal?: AbortSignal): Promise<void> {
  if (ms <= 0 || signal?.aborted) {
    return Promise.resolve();
  }
  return new Promise((resolve) => {
    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", aoAbortar);
      resolve();
    }, ms);
    const aoAbortar = (): void => {
      clearTimeout(timer);
      resolve();
    };
    signal?.addEventListener("abort", aoAbortar, { once: true });
  });
}

/**
 * Calcula a duração ajustada por velocidade (`1x` integral · `2x` metade · `instantaneo` `0`).
 * Para *hitstop*, garante o piso legível de **`40ms`** em `2x` (Módulo `10` · 3.4).
 */
export function escalarDuracaoMs(
  msBase: number,
  velocidade: VelocidadeAnimacao,
  ehHitstop: boolean = false
): number {
  if (velocidade === "instantaneo" || msBase <= 0) {
    return 0;
  }
  if (velocidade === "2x") {
    const metade = Math.round(msBase / 2);
    return ehHitstop ? Math.max(HITSTOP_MINIMO_2X_MS, metade) : Math.max(16, metade);
  }
  return msBase;
}

/**
 * Mapeia um `EventoCombate` para sua lista ordenada de gatilhos `CodigoSfx` oficiais (`10`/`12`).
 * **Zero `instanceof`!** Usa exclusivamente campos do evento e `InfoUnidadePalco`.
 */
export function mapearSfxEvento(
  evento: EventoCombate,
  infoAtor?: InfoUnidadePalco | null
): CodigoSfx[] {
  const sfxs: CodigoSfx[] = [];

  switch (evento.tipo) {
    case "ATAQUE":
      sfxs.push(evento.absorvidoPorTampa ? "sfx_tampa_clang" : "sfx_ataque_arranhao");
      if (evento.quebrouEscudo) sfxs.push("sfx_escudo_quebrado");
      break;
    case "CRITICO":
      sfxs.push(evento.absorvidoPorTampa ? "sfx_tampa_clang" : "sfx_critico_impacto");
      if (evento.quebrouEscudo) sfxs.push("sfx_escudo_quebrado");
      break;
    case "ESQUIVA":
      sfxs.push("sfx_esquiva_whoosh");
      break;
    case "AFIAR_GARRAS":
      sfxs.push("sfx_afiar_garras");
      break;
    case "COCHILO_DA_TARDE":
      sfxs.push("sfx_cochilo_ronrono");
      break;
    case "REPOSICIONAR":
      sfxs.push("sfx_inversao_flanco");
      break;
    case "CURA":
      sfxs.push("sfx_cura_sache");
      break;
    case "SUSTO":
      sfxs.push(evento.absorvidoPorTampa ? "sfx_tampa_clang" : "sfx_susto_miado");
      break;
    case "HABILIDADE":
      if (infoAtor?.ehBossVip) {
        sfxs.push(
          infoAtor.spriteVarianteId === "don-bigode-fase2"
            ? "sfx_miado_rei_furioso"
            : "sfx_miado_chefao"
        );
      } else if (infoAtor?.codigoJob === "fortaleza_lata") {
        sfxs.push("sfx_especial_lata_sonica");
      } else if (infoAtor?.codigoJob === "mago_negro_caldeirao") {
        sfxs.push("sfx_especial_magia");
      } else if (infoAtor?.codigoJob === "sacerdote_sache") {
        sfxs.push("sfx_cura_sache");
      } else {
        sfxs.push("sfx_especial_corte");
      }
      if (evento.absorvidoPorTampa) sfxs.push("sfx_tampa_clang");
      if (evento.quebrouEscudo) sfxs.push("sfx_escudo_quebrado");
      if (evento.inverterFlancoAlvo === true) sfxs.push("sfx_inversao_flanco");
      else if (evento.inverterFlancoAlvo === false) sfxs.push("sfx_peso_pesado");
      break;
    case "PULO_EM_BANDO":
      sfxs.push("sfx_combo_cutin", "sfx_combo_impacto");
      break;
    case "MUDANCA_FASE":
      sfxs.push("sfx_selo_quebrado", "sfx_fase2_despertar");
      break;
    case "HORA_DA_RACAO":
      sfxs.push("sfx_hora_da_racao");
      break;
    case "TERRITORIO": {
      const msgLower = evento.mensagem.toLowerCase();
      if (msgLower.includes("chrono") || msgLower.includes("latido")) {
        sfxs.push("sfx_latido_chrono");
      } else if (
        msgLower.includes("anoiteceu") ||
        msgLower.includes("amanheceu") ||
        msgLower.includes("noite") ||
        msgLower.includes("dia")
      ) {
        sfxs.push("sfx_turno_dia_noite");
      }
      break;
    }
    case "VIZINHANCA": {
      const msgLower = evento.mensagem.toLowerCase();
      if (msgLower.includes("cachorro") || msgLower.includes("lat")) {
        sfxs.push("sfx_latido_chrono");
      } else if (msgLower.includes("horário") || msgLower.includes("noite") || msgLower.includes("dia")) {
        sfxs.push("sfx_turno_dia_noite");
      } else if (msgLower.includes("sardinha")) {
        sfxs.push("sfx_cura_sache");
      }
      break;
    }
    case "STATUS_APLICADO":
      if (evento.statusAplicado?.toLowerCase().includes("adoentado")) {
        sfxs.push("sfx_especial_magia");
      }
      break;
    case "STATUS_TICK":
      if (evento.dano && evento.dano > 0) {
        sfxs.push("sfx_ataque_arranhao");
      }
      break;
    case "CENARIO":
      if (evento.cura && evento.cura > 0) sfxs.push("sfx_cura_sache");
      break;
    case "RELIQUIA":
      break;
  }

  return sfxs;
}

/**
 * Motor de fila assíncrona cancelável de animações, cut-ins, VFX RGBA e SFX sincronizados
 * (`1x` / `2x` / `instantaneo` — Módulo `10` · 3.4).
 * - Em `"instantaneo"`, aplica imediatamente o estado final, colapsa SFX via `onLoteSfxInstantaneo`,
 *   e **preserva obrigatoriamente a pausa modal única da Fase 2 de Don Bigode** (`abrirModalFase2`).
 * - Detecta golpe letal de um herói aliado em `GatoChefe` Fase 2 para disparar `combo_final_quarteirao`.
 */
export class SequenciadorCombate {
  private readonly _resolver: AssetResolver;
  private readonly _onSfx?: (sfxId: CodigoSfx, velocidade: VelocidadeAnimacao) => void;
  private readonly _onLoteSfxInstantaneo?: (sfxIds: readonly CodigoSfx[]) => void;
  private readonly _onDucking?: (modo: "nenhum" | "destaque") => void;
  private readonly _agendarEspera: (ms: number, signal?: AbortSignal) => Promise<void>;
  private readonly _reducedMotion: () => boolean;

  private _velocidade: VelocidadeAnimacao;
  private _emExecucao: boolean = false;
  private _abortLote: AbortController | null = null;
  private _abortEtapaAtual: AbortController | null = null;

  constructor(
    opcoes: OpcoesSequenciadorCombate = {},
    resolver: AssetResolver = assetResolver
  ) {
    this._resolver = resolver;
    this._velocidade = opcoes.velocidadeInicial ?? "1x";
    if (opcoes.onSfx) this._onSfx = opcoes.onSfx;
    if (opcoes.onLoteSfxInstantaneo) this._onLoteSfxInstantaneo = opcoes.onLoteSfxInstantaneo;
    if (opcoes.onDucking) this._onDucking = opcoes.onDucking;
    this._agendarEspera = opcoes.agendarEspera ?? esperaPadrao;
    this._reducedMotion = opcoes.reducedMotion ?? (() => false);
  }

  public get velocidade(): VelocidadeAnimacao {
    return this._velocidade;
  }

  public get emExecucao(): boolean {
    return this._emExecucao;
  }

  public definirVelocidade(velocidade: VelocidadeAnimacao): void {
    this._velocidade = velocidade;
    if (velocidade === "instantaneo") {
      this.pularAtual();
    }
  }

  public alternarVelocidade(): VelocidadeAnimacao {
    const idx = ORDEM_VELOCIDADES.indexOf(this._velocidade);
    const proxima = ORDEM_VELOCIDADES[(idx + 1) % ORDEM_VELOCIDADES.length]!;
    this.definirVelocidade(proxima);
    return proxima;
  }

  /**
   * Pula o cut-in / animação da etapa em curso (clique ou tecla `Espaço`).
   */
  public pularAtual(): void {
    this._abortEtapaAtual?.abort();
  }

  /**
   * Cancela o lote inteiro em execução (ex.: jogador saiu da batalha).
   */
  public cancelar(): void {
    this._abortEtapaAtual?.abort();
    this._abortLote?.abort();
  }

  /**
   * Dispara `sfx_vitoria_fanfarra`, respeitando a supressão obrigatória no Ato V contra
   * Don Bigode para preservar acorde suspenso + `sfx_record_scratch` do Epílogo (`11`/`12`).
   */
  public dispararVitoria(suprimirFanfarraAtoV: boolean): boolean {
    if (suprimirFanfarraAtoV) {
      return false;
    }
    this._onSfx?.("sfx_vitoria_fanfarra", this._velocidade);
    return true;
  }

  public async reproduzirLote(
    eventos: readonly EventoCombate[],
    contexto: ContextoPalco
  ): Promise<ResumoExecucaoLote> {
    this.cancelar();

    const abortLote = new AbortController();
    this._abortLote = abortLote;
    this._emExecucao = true;

    const sfxDisparados: CodigoSfx[] = [];
    let acionouFase2 = false;
    let acionouComboFinal = false;

    const indiceGolpeLetalChefe = this.detectarIndiceGolpeLetalBossFase2(eventos, contexto);

    try {
      // Caminho rápido: modo "instantaneo"
      if (this._velocidade === "instantaneo") {
        for (let i = 0; i < eventos.length; i++) {
          const ev = eventos[i]!;
          const infoAtor = contexto.obterInfoUnidade?.(ev.atorId) ?? null;
          sfxDisparados.push(...mapearSfxEvento(ev, infoAtor));

          if (i === indiceGolpeLetalChefe) {
            acionouComboFinal = true;
            sfxDisparados.push("sfx_combo_final_fanfarra");
          }

          if (ev.tipo === "MUDANCA_FASE") {
            acionouFase2 = true;
            contexto.estilhacarSeloVip?.();
            // Pausa modal da Fase 2 de Don Bigode é PRESERVADA mesmo em "instantaneo" (Módulo 10 · 3.4)!
            await contexto.abrirModalFase2(ev);
            contexto.onFase2Confirmada?.(ev);
          }
        }

        if (sfxDisparados.length > 0) {
          if (this._onLoteSfxInstantaneo) {
            this._onLoteSfxInstantaneo(sfxDisparados);
          } else {
            this._onSfx?.(sfxDisparados[0]!, "instantaneo");
          }
        }
        contexto.atualizarHudEstadoFinal?.();
        return {
          eventosProcessados: eventos.length,
          velocidade: "instantaneo",
          sfxDisparados,
          acionouFase2,
          acionouComboFinal,
          cancelado: abortLote.signal.aborted,
        };
      }

      // Caminho animado ("1x" ou "2x")
      for (let i = 0; i < eventos.length; i++) {
        if (abortLote.signal.aborted) {
          break;
        }
        const ev = eventos[i]!;

        if (ev.tipo === "MUDANCA_FASE") {
          acionouFase2 = true;
          await this.executarTransicaoFase2(ev, contexto, sfxDisparados, abortLote.signal);
          continue;
        }

        if (i === indiceGolpeLetalChefe) {
          acionouComboFinal = true;
          await this.executarComboFinalQuarteirao(ev, contexto, sfxDisparados, abortLote.signal);
          continue;
        }

        await this.executarEventoPadrao(ev, contexto, sfxDisparados, abortLote.signal);
      }

      contexto.atualizarHudEstadoFinal?.();
      return {
        eventosProcessados: eventos.length,
        velocidade: this._velocidade,
        sfxDisparados,
        acionouFase2,
        acionouComboFinal,
        cancelado: abortLote.signal.aborted,
      };
    } finally {
      contexto.ocultarCutIn?.();
      this._onDucking?.("nenhum");
      if (this._abortLote === abortLote) {
        this._abortLote = null;
      }
      this._abortEtapaAtual = null;
      this._emExecucao = false;
    }
  }

  private detectarIndiceGolpeLetalBossFase2(
    eventos: readonly EventoCombate[],
    contexto: ContextoPalco
  ): number {
    for (let i = eventos.length - 1; i >= 0; i--) {
      const ev = eventos[i]!;
      if (ev.alvoId === undefined || !ev.dano || ev.dano <= 0) {
        continue;
      }
      const infoAlvo = contexto.obterInfoUnidade?.(ev.alvoId);
      const infoAtor = contexto.obterInfoUnidade?.(ev.atorId);
      if (
        infoAlvo?.ehBossVip &&
        infoAlvo.faseChefe === 2 &&
        (!infoAlvo.vivo || infoAlvo.vidaAtual <= 0) &&
        infoAtor?.lado === "A"
      ) {
        return i;
      }
    }
    return -1;
  }

  private async esperarEtapa(
    msBase: number,
    signalLote: AbortSignal,
    ehHitstop: boolean = false
  ): Promise<boolean> {
    const ms = escalarDuracaoMs(msBase, this._velocidade, ehHitstop);
    if (ms <= 0 || signalLote.aborted) {
      return !signalLote.aborted;
    }
    const etapaCtrl = new AbortController();
    this._abortEtapaAtual = etapaCtrl;

    const propagarCancelamento = (): void => etapaCtrl.abort();
    signalLote.addEventListener("abort", propagarCancelamento, { once: true });
    try {
      await this._agendarEspera(ms, etapaCtrl.signal);
    } finally {
      signalLote.removeEventListener("abort", propagarCancelamento);
      if (this._abortEtapaAtual === etapaCtrl) {
        this._abortEtapaAtual = null;
      }
    }
    return !signalLote.aborted && !etapaCtrl.signal.aborted;
  }

  private emitirSfx(id: CodigoSfx, registro: CodigoSfx[]): void {
    registro.push(id);
    this._onSfx?.(id, this._velocidade);
  }

  private async executarTransicaoFase2(
    evento: EventoCombate,
    contexto: ContextoPalco,
    sfxRegistro: CodigoSfx[],
    signalLote: AbortSignal
  ): Promise<void> {
    // Cue Sheet VIP Don Bigode (Módulo 10 · 3.3 & Módulo 11)
    contexto.estilhacarSeloVip?.();
    contexto.pausarVfxHitstop?.(escalarDuracaoMs(130, this._velocidade, true));
    this.emitirSfx("sfx_selo_quebrado", sfxRegistro);
    await this.esperarEtapa(130, signalLote, true);

    if (signalLote.aborted) return;
    this.emitirSfx("sfx_fase2_despertar", sfxRegistro);
    contexto.aplicarShake("pesado");
    contexto.animarSprite?.(evento.atorId, "transform");
    await this.esperarEtapa(570, signalLote);

    if (signalLote.aborted) return;
    this._onDucking?.("destaque");
    await contexto.abrirModalFase2(evento);
    this._onDucking?.("nenhum");

    contexto.onFase2Confirmada?.(evento);
    if (!this._reducedMotion()) {
      contexto.aplicarFlashTela?.("rgba(124, 58, 237, 0.72)", 250);
    }
    await this.esperarEtapa(250, signalLote);
  }

  private async executarComboFinalQuarteirao(
    evento: EventoCombate,
    contexto: ContextoPalco,
    sfxRegistro: CodigoSfx[],
    signalLote: AbortSignal
  ): Promise<void> {
    const lente = contexto.obterLente?.() ?? "felina";
    const vivos = contexto.listarAliadosVivos?.() ?? [];
    const retratos = vivos.map((u) => this._resolver.obterUrlRetratoHeroi(u.spriteVarianteId));

    this._onDucking?.("destaque");
    this.emitirSfx("sfx_combo_final_fanfarra", sfxRegistro);
    contexto.mostrarCutInFinal?.(
      {
        titulo:
          lente === "humana"
            ? COMBO_FINAL_QUARTEIRAO.tituloHumano
            : COMBO_FINAL_QUARTEIRAO.tituloFelino,
        subtitulo:
          lente === "humana"
            ? COMBO_FINAL_QUARTEIRAO.descricaoHumana
            : COMBO_FINAL_QUARTEIRAO.descricaoFelina,
        retratosUrls: retratos,
      },
      () => this.pularAtual()
    );
    await this.esperarEtapa(500, signalLote);
    contexto.ocultarCutIn?.();

    if (signalLote.aborted) return;
    const coordAlvo =
      evento.alvoId !== undefined ? contexto.obterCoordenadaSlot(evento.alvoId) : null;
    const infoAlvo =
      evento.alvoId !== undefined ? (contexto.obterInfoUnidade?.(evento.alvoId) ?? null) : null;

    if (coordAlvo) {
      contexto.dispararVfxStrip?.({
        vfxId: "vfx-combo-final-quarteirao",
        alvoX: coordAlvo.x,
        alvoY: coordAlvo.y,
        alvoCellHeight: infoAlvo?.cellHeight ?? 256,
        atacanteLado: "A",
        duracaoBoilMs: 550,
      });
      contexto.emitirParticulas?.("poeira", coordAlvo.x, coordAlvo.y - 60, { quantidade: 18 });
    }
    await this.esperarEtapa(550, signalLote);

    if (signalLote.aborted) return;
    contexto.aplicarShake("pesado");
    contexto.pausarVfxHitstop?.(escalarDuracaoMs(150, this._velocidade, true));
    if (!this._reducedMotion()) {
      contexto.aplicarFlashTela?.("rgba(255, 243, 196, 0.85)", 220);
    }
    if (evento.alvoId !== undefined) {
      if (evento.dano) {
        contexto.mostrarPopup?.(evento.alvoId, `-${evento.dano}`, "critico");
      }
      contexto.animarSprite?.(evento.alvoId, "defeat");
    }
    await this.esperarEtapa(150, signalLote, true);
    await this.esperarEtapa(550, signalLote);
    this._onDucking?.("nenhum");
  }

  private async executarEventoPadrao(
    evento: EventoCombate,
    contexto: ContextoPalco,
    sfxRegistro: CodigoSfx[],
    signalLote: AbortSignal
  ): Promise<void> {
    const infoAtor = contexto.obterInfoUnidade?.(evento.atorId) ?? null;
    const infoAlvo =
      evento.alvoId !== undefined ? (contexto.obterInfoUnidade?.(evento.alvoId) ?? null) : null;
    const coordAtor = contexto.obterCoordenadaSlot(evento.atorId);
    const coordAlvo =
      evento.alvoId !== undefined ? contexto.obterCoordenadaSlot(evento.alvoId) : null;
    const ladoAtor = infoAtor?.lado ?? "A";
    const sfxs = mapearSfxEvento(evento, infoAtor);

    if (evento.tipo === "PULO_EM_BANDO") {
      const def = evento.comboId ? CatalogoCombos.obterPorId(evento.comboId) : null;
      const ehNomeado = def !== null;
      const iniciador =
        evento.iniciadorComboId !== undefined
          ? (contexto.obterInfoUnidade?.(evento.iniciadorComboId) ?? infoAtor)
          : infoAtor;
      const retratoA = this._resolver.obterUrlRetratoHeroi(
        iniciador?.spriteVarianteId ?? "vira-lata-guerreiro-poste"
      );
      const retratoB = this._resolver.obterUrlRetratoHeroi(
        infoAtor?.spriteVarianteId ?? "siames-ninja-telhado"
      );
      const lente = contexto.obterLente?.() ?? "felina";

      this._onDucking?.("destaque");
      this.emitirSfx("sfx_combo_cutin", sfxRegistro);
      contexto.mostrarCutIn?.(
        {
          ...(def ? { comboId: def.id } : {}),
          titulo: def ? def.nomeFelino.toUpperCase() : "PULO EM BANDO!",
          subtitulo:
            lente === "humana" ? (evento.mensagemHumana ?? evento.mensagem) : evento.mensagem,
          retratosUrls: [retratoA, retratoB],
          corPrimaria: def?.corPrimaria ?? "#f5c542",
          corSecundaria: def?.corSecundaria ?? "#3b82f6",
        },
        () => this.pularAtual()
      );
      await this.esperarEtapa(ehNomeado ? 350 : 280, signalLote);
      contexto.ocultarCutIn?.();

      if (signalLote.aborted) return;
      contexto.animarSprite?.(evento.atorId, "special");
      if (coordAlvo) {
        contexto.dispararVfxStrip?.({
          vfxId: resolverVfxIdParaCombo(evento.comboId),
          alvoX: coordAlvo.x,
          alvoY: coordAlvo.y,
          alvoCellHeight: infoAlvo?.cellHeight ?? 160,
          atacanteLado: ladoAtor,
        });
      }
      await this.esperarEtapa(ehNomeado ? 300 : 240, signalLote);

      if (signalLote.aborted) return;
      this.emitirSfx("sfx_combo_impacto", sfxRegistro);
      contexto.aplicarShake("medio");
      const hitstop = ehNomeado ? 90 : 80;
      contexto.pausarVfxHitstop?.(escalarDuracaoMs(hitstop, this._velocidade, true));
      if (evento.alvoId !== undefined) {
        contexto.animarSprite?.(evento.alvoId, "hurt", "vfx-hit-flash");
        if (evento.dano !== undefined) {
          contexto.mostrarPopup?.(evento.alvoId, `COMBO -${evento.dano}`, "critico");
        }
      }
      if (coordAlvo) {
        contexto.emitirParticulas?.("critico", coordAlvo.x, coordAlvo.y - 60);
      }
      await this.esperarEtapa(hitstop, signalLote, true);
      await this.esperarEtapa(ehNomeado ? 410 : 300, signalLote);
      this._onDucking?.("nenhum");
      return;
    }

    if (evento.tipo === "ATAQUE" || evento.tipo === "CRITICO") {
      const ehCrit = evento.tipo === "CRITICO";
      contexto.animarSprite?.(evento.atorId, "attack");
      await this.esperarEtapa(ehCrit ? 220 : 180, signalLote);
      if (signalLote.aborted) return;

      for (const s of sfxs) this.emitirSfx(s, sfxRegistro);
      if (coordAlvo) {
        contexto.dispararVfxStrip?.({
          vfxId: ehCrit ? "vfx-impacto-critico" : "vfx-impacto-garra",
          alvoX: coordAlvo.x,
          alvoY: coordAlvo.y,
          alvoCellHeight: infoAlvo?.cellHeight ?? 160,
          atacanteLado: ladoAtor,
        });
        contexto.emitirParticulas?.(
          evento.quebrouEscudo ? "escudo_estilhaco" : ehCrit ? "critico" : "impacto",
          coordAlvo.x,
          coordAlvo.y - 56
        );
      }
      contexto.aplicarShake(ehCrit ? "medio" : "micro");
      const hitstop = ehCrit ? 90 : 50;
      contexto.pausarVfxHitstop?.(escalarDuracaoMs(hitstop, this._velocidade, true));
      if (evento.alvoId !== undefined) {
        contexto.animarSprite?.(evento.alvoId, "hurt", "vfx-hit-flash");
        if (evento.absorvidoPorTampa) {
          contexto.mostrarPopup?.(evento.alvoId, "TAMPA!", "badge");
        } else if (evento.dano !== undefined) {
          contexto.mostrarPopup?.(
            evento.alvoId,
            ehCrit ? `CRÍTICO -${evento.dano}` : `-${evento.dano}`,
            ehCrit ? "critico" : "dano"
          );
        }
      }
      await this.esperarEtapa(hitstop, signalLote, true);
      await this.esperarEtapa(ehCrit ? 250 : 190, signalLote);
      return;
    }

    if (evento.tipo === "HABILIDADE") {
      contexto.animarSprite?.(evento.atorId, "special");
      const ehFortaleza = infoAtor?.codigoJob === "fortaleza_lata" && !infoAtor.ehBossVip;
      if (ehFortaleza && coordAtor && coordAlvo && evento.alvoId !== evento.atorId) {
        contexto.emitirParticulas?.("vapor_mecha", coordAtor.x, coordAtor.y - 50);
        contexto.dispararVfxStrip?.({
          vfxId: "vfx-proj-lata-sonica",
          origemX: coordAtor.x,
          origemY: coordAtor.y,
          alvoX: coordAlvo.x,
          alvoY: coordAlvo.y,
          alvoCellHeight: infoAlvo?.cellHeight ?? 160,
          atacanteLado: ladoAtor,
        });
        await this.esperarEtapa(220, signalLote);
      } else {
        await this.esperarEtapa(250, signalLote);
      }
      if (signalLote.aborted) return;

      for (const s of sfxs) this.emitirSfx(s, sfxRegistro);
      const ehBossF2 = infoAtor?.ehBossVip && infoAtor.spriteVarianteId === "don-bigode-fase2";
      if (coordAlvo) {
        const vfxId = infoAtor?.ehBossVip
          ? resolverVfxIdParaBoss(infoAtor.spriteVarianteId)
          : infoAtor?.codigoJob
            ? resolverVfxIdParaJob(infoAtor.codigoJob)
            : "vfx-impacto-critico";
        contexto.dispararVfxStrip?.({
          vfxId,
          alvoX: coordAlvo.x,
          alvoY: coordAlvo.y,
          alvoCellHeight: infoAlvo?.cellHeight ?? 160,
          atacanteLado: ladoAtor,
        });
        if (infoAtor?.codigoJob === "cavaleiro_sombrio_beco" && coordAtor) {
          contexto.emitirParticulas?.("roubo_vida", coordAlvo.x, coordAlvo.y - 56, {
            destinoX: coordAtor.x,
            destinoY: coordAtor.y - 56,
          });
        } else if (evento.quebrouEscudo) {
          contexto.emitirParticulas?.("escudo_estilhaco", coordAlvo.x, coordAlvo.y - 56);
        }
      }
      contexto.aplicarShake(ehBossF2 ? "pesado" : "medio");
      const hitstop = ehBossF2 ? 110 : 85;
      contexto.pausarVfxHitstop?.(escalarDuracaoMs(hitstop, this._velocidade, true));

      if (evento.alvoId !== undefined) {
        if (evento.dano && evento.dano > 0) {
          contexto.animarSprite?.(
            evento.alvoId,
            "hurt",
            evento.inverterFlancoAlvo === false ? "vfx-peso-pesado" : "vfx-hit-flash"
          );
          contexto.mostrarPopup?.(evento.alvoId, `-${evento.dano}`, "dano");
        }
        if (evento.inverterFlancoAlvo === true) {
          contexto.mostrarPopup?.(evento.alvoId, "FLANCO INVERTIDO!", "badge");
        } else if (evento.inverterFlancoAlvo === false) {
          contexto.mostrarPopup?.(evento.alvoId, "PESO PESADO!", "badge");
        }
        if (evento.cura && evento.cura > 0) {
          contexto.mostrarPopup?.(evento.alvoId, `+${evento.cura}`, "cura");
        }
      }
      await this.esperarEtapa(hitstop, signalLote, true);
      await this.esperarEtapa(380, signalLote);
      return;
    }

    // Demais eventos (ESQUIVA, CURA, AFIAR_GARRAS, COCHILO, REPOSICIONAR, SUSTO, STATUS, TERRITORIO, etc.)
    for (const s of sfxs) this.emitirSfx(s, sfxRegistro);

    if (evento.tipo === "ESQUIVA" && evento.alvoId !== undefined) {
      contexto.animarSprite?.(evento.alvoId, "idle", "vfx-esquiva");
      contexto.mostrarPopup?.(evento.alvoId, "ESQUIVOU!", "badge");
      await this.esperarEtapa(380, signalLote);
      return;
    }
    if (evento.tipo === "CURA") {
      if (coordAlvo) {
        contexto.dispararVfxStrip?.({
          vfxId: "vfx-esp-sacerdote",
          alvoX: coordAlvo.x,
          alvoY: coordAlvo.y,
          alvoCellHeight: infoAlvo?.cellHeight ?? 160,
          atacanteLado: ladoAtor,
        });
        contexto.emitirParticulas?.("cura", coordAlvo.x, coordAlvo.y - 45);
      }
      if (evento.alvoId !== undefined && evento.cura) {
        contexto.mostrarPopup?.(evento.alvoId, `+${evento.cura}`, "cura");
      }
      await this.esperarEtapa(520, signalLote);
      return;
    }
    if (evento.tipo === "SUSTO") {
      contexto.aplicarShake("micro");
      if (evento.alvoId !== undefined) {
        contexto.animarSprite?.(evento.alvoId, "hurt", "vfx-susto");
        contexto.mostrarPopup?.(
          evento.alvoId,
          evento.absorvidoPorTampa
            ? "BLINDADO!"
            : evento.inverterFlancoAlvo
              ? "RECUOU!"
              : "!",
          "badge"
        );
      }
      await this.esperarEtapa(480, signalLote);
      return;
    }
    if (evento.tipo === "AFIAR_GARRAS") {
      if (evento.pontosDelta) {
        contexto.mostrarPopup?.(evento.atorId, `+${evento.pontosDelta} 🐾`, "garra");
      }
      await this.esperarEtapa(420, signalLote);
      return;
    }
    if (evento.tipo === "COCHILO_DA_TARDE") {
      if (coordAtor) {
        contexto.emitirParticulas?.("zzz", coordAtor.x, coordAtor.y - 75);
      }
      if (evento.pontosDelta) {
        contexto.mostrarPopup?.(evento.atorId, `+${evento.pontosDelta} 🐾`, "garra");
      }
      if (evento.cura && evento.cura > 0) {
        contexto.mostrarPopup?.(evento.atorId, `+${evento.cura}`, "cura");
      }
      await this.esperarEtapa(460, signalLote);
      return;
    }
    if (evento.tipo === "REPOSICIONAR") {
      if (evento.inverterFlancoAlvo) {
        contexto.mostrarPopup?.(evento.alvoId ?? evento.atorId, "MUDOU DE LINHA!", "badge");
      }
      await this.esperarEtapa(320, signalLote);
      return;
    }
    if (evento.tipo === "STATUS_TICK") {
      if (evento.dano && evento.dano > 0) {
        contexto.aplicarShake("micro");
        contexto.mostrarPopup?.(evento.alvoId ?? evento.atorId, `-${evento.dano}`, "sangramento");
      }
      await this.esperarEtapa(360, signalLote);
      return;
    }
    if (evento.tipo === "TERRITORIO" && sfxs.includes("sfx_latido_chrono")) {
      contexto.aplicarShake("pesado");
      await this.esperarEtapa(580, signalLote);
      return;
    }

    await this.esperarEtapa(420, signalLote);
  }
}
