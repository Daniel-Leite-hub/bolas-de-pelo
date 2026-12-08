import type { Gato } from "../../domain/entities/Gato";
import type { ModoBatalha } from "../../domain/modes/ModoBatalha";
import type {
  EventoCombate,
  LentePercepcao,
  PainelLenteHumana,
  PrevisaoAcaoIA,
} from "../../domain/types/CombateTypes";
import { assetResolver } from "../AssetResolver";
import { criarBotao, criarEl, criarIconePixel, prefersReducedMotion } from "../components/DomUtils";
import { ControladorSpritesheet } from "../vfx/ControladorSpritesheet";
import { ControladorVfx } from "../vfx/ControladorVfx";
import { MotorParticulasCanvas } from "../vfx/MotorParticulasCanvas";
import { RenderizadorCutIn } from "../vfx/RenderizadorCutIn";
import type {
  ContextoPalco,
  DadosCutInCombo,
  DadosCutInFinal,
  InfoUnidadePalco,
  NivelShake,
  OpcoesDisparoVfx,
  PontoPalco,
  PresetParticulas,
  TipoAnimacaoSprite,
  TipoPopupCombate,
  VelocidadeAnimacao,
} from "../vfx/VfxTypes";
import { ArenaLayoutConfig, type SlotResolvidoArena } from "./ArenaLayoutConfig";

export type ModoAlvoArena = "nenhum" | "atacar" | "especial" | "explorar" | "reposicionar";

export interface OpcoesPalcoArenaView {
  readonly batalha: ModoBatalha;
  readonly obterLente: () => LentePercepcao;
  readonly onClicarUnidade: (gato: Gato) => void;
  readonly onClicarElemento: (elementoId: string) => void;
  readonly onAbrirModalFase2: (evento: EventoCombate) => Promise<void>;
  readonly onFase2Confirmada: (evento: EventoCombate) => void;
  readonly slotVizinhanca?: HTMLElement | null;
}

interface RegistroUnidadeDom {
  readonly gatoId: number;
  readonly unitEl: HTMLElement;
  readonly spriteWrap: HTMLElement;
  readonly spriteEl: HTMLElement;
  readonly anelAtivo: HTMLElement;
  readonly microHud: HTMLElement;
  readonly balaoIntencao: HTMLElement;
  readonly ctrl: ControladorSpritesheet;
}

/**
 * Palco tático `16:9` da Arena 2×2 (Módulos `09` e `10`).
 * Implementa `ContextoPalco` de forma puramente polimórfica e estrutural (zero checagem de classe concreta).
 * Regras críticas garantidas:
 * - `.boss-vip-hp-bar` centralizada com `max-width: 560px` + selo de 50% + anti-spoiler de Oncinha;
 * - `.micro-hud--acima` no `slot 0` (superior) e `.micro-hud--abaixo` no `slot 1` / solo / VIP;
 * - `scaleX(-1)` apenas no sprite do Esquadrão B (jamais no Micro-HUD);
 * - Pins de `arenaElementos` clicáveis (inclusive indisponíveis, disparando erro real do domínio) e
 *   com `z-index` elevado quando `.modo-explorar` está ativo.
 */
export class PalcoArenaView implements ContextoPalco {
  private readonly _opcoes: OpcoesPalcoArenaView;
  private readonly _layout: ArenaLayoutConfig;
  private readonly _viewport: HTMLElement;
  private readonly _stage: HTMLElement;
  private readonly _bgImg: HTMLImageElement;
  private readonly _bossVipBar: HTMLElement;
  private readonly _bossVipTitulo: HTMLElement;
  private readonly _bossVipHpTexto: HTMLElement;
  private readonly _bossVipFill: HTMLElement;
  private readonly _bossVipSelo: HTMLElement;
  private readonly _elementosLayer: HTMLElement;
  private readonly _unitsLayer: HTMLElement;
  private readonly _svgSetas: SVGSVGElement;
  private readonly _vfxCanvas: HTMLCanvasElement;
  private readonly _cutInLayer: HTMLElement;
  private readonly _popupsLayer: HTMLElement;
  private readonly _radarDrawer: HTMLElement;
  private readonly _radarBody: HTMLElement;
  private readonly _tooltip: HTMLElement;

  private readonly _controladorVfx: ControladorVfx;
  private readonly _particulas: MotorParticulasCanvas;
  private readonly _cutIn: RenderizadorCutIn;
  private readonly _unidadesDom: Map<number, RegistroUnidadeDom> = new Map();
  private _slotsAtuais: Map<number, SlotResolvidoArena> = new Map();

  private _stageScale: number = 1;
  private _velocidade: VelocidadeAnimacao = "1x";
  private _modoAlvo: ModoAlvoArena = "nenhum";
  private _alvoDestacadoId: number | null = null;
  private _inimigoHoverId: number | null = null;
  private _radarAberto: boolean = false;
  private _seloQuebrado: boolean = false;
  private _destruido: boolean = false;
  private _rafSprites: number | null = null;
  private _ultimoSpriteMs: number = 0;
  private _resizeObserver: ResizeObserver | null = null;

  constructor(opcoes: OpcoesPalcoArenaView) {
    this._opcoes = opcoes;
    this._layout = new ArenaLayoutConfig();
    this._controladorVfx = new ControladorVfx();
    this._particulas = new MotorParticulasCanvas({
      reducedMotion: prefersReducedMotion,
      controladorVfx: this._controladorVfx,
    });

    this._bgImg = document.createElement("img");
    this._bgImg.className = "arena-bg pixel-art";
    this._bgImg.src = assetResolver.obterUrlCenario(opcoes.batalha.terreno.codigo);
    this._bgImg.alt = opcoes.batalha.terreno.nome;
    this._bgImg.draggable = false;

    const filtroPeriodo = criarEl("div", { classe: "arena-filtro-periodo" });
    const molduraHumana = criarEl("div", { classe: "arena-moldura-humana" });

    // Barra VIP de Don Bigode (max-width: 560px centralizada)
    this._bossVipTitulo = criarEl("span", {
      classe: "font-display",
      attrs: { style: "font-size:0.78rem;color:#fff3c4;" },
    });
    this._bossVipHpTexto = criarEl("span", {
      classe: "font-mono tabular-nums",
      attrs: { style: "font-size:0.74rem;color:#fde68a;font-weight:700;" },
    });
    this._bossVipFill = criarEl("div", { classe: "boss-vip-hp-bar__fill" });
    this._bossVipSelo = criarEl("div", {
      classe: "boss-vip-hp-bar__selo-50",
      titulo: "Selo de Despertar (50% HP)",
    });
    this._bossVipBar = criarEl("div", {
      classe: "boss-vip-hp-bar",
      filhos: [
        criarEl("div", {
          attrs: { style: "display:flex;justify-content:space-between;align-items:center;gap:0.5rem;" },
          filhos: [this._bossVipTitulo, this._bossVipHpTexto],
        }),
        criarEl("div", {
          classe: "boss-vip-hp-bar__track",
          filhos: [this._bossVipFill, this._bossVipSelo],
        }),
      ],
    });
    this._bossVipBar.hidden = true;

    this._elementosLayer = criarEl("div", { classe: "arena-elementos-layer" });
    this._unitsLayer = criarEl("div", {
      attrs: { style: "position:absolute;inset:0;z-index:20;pointer-events:none;" },
    });

    this._svgSetas = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    this._svgSetas.setAttribute("viewBox", "0 0 1280 720");
    this._svgSetas.style.cssText =
      "position:absolute;inset:0;width:100%;height:100%;z-index:25;pointer-events:none;";

    this._vfxCanvas = document.createElement("canvas");
    this._vfxCanvas.className = "arena-vfx-canvas";
    this._vfxCanvas.width = ArenaLayoutConfig.LARGURA_REFERENCIA;
    this._vfxCanvas.height = ArenaLayoutConfig.ALTURA_REFERENCIA;
    this._particulas.anexarCanvas(this._vfxCanvas, this._controladorVfx);

    this._popupsLayer = criarEl("div", {
      attrs: { style: "position:absolute;inset:0;z-index:38;pointer-events:none;" },
    });
    this._cutInLayer = criarEl("div", { classe: "arena-cutin-layer" });
    this._cutIn = new RenderizadorCutIn(this._cutInLayer);

    // Radar do Bairro (retrátil na Lente Humana)
    this._radarBody = criarEl("div", {
      attrs: { style: "margin-top:0.35rem;display:flex;flex-direction:column;gap:0.25rem;" },
    });
    this._radarBody.hidden = true;
    const btnToggleRadar = criarBotao("📡 Radar do Bairro ▾", "btn btn-ghost btn-sm", () => {
      this._radarAberto = !this._radarAberto;
      this._radarBody.hidden = !this._radarAberto;
      btnToggleRadar.textContent = this._radarAberto ? "📡 Radar do Bairro ▴" : "📡 Radar do Bairro ▾";
    });
    btnToggleRadar.style.padding = "0.12rem 0.35rem";
    btnToggleRadar.style.minHeight = "24px";
    btnToggleRadar.style.fontSize = "0.72rem";
    this._radarDrawer = criarEl("aside", {
      classe: "jrpg-panel--hud radar-drawer",
      filhos: [btnToggleRadar, this._radarBody],
    });
    this._radarDrawer.hidden = true;

    this._stage = criarEl("div", {
      classe: "arena-stage",
      attrs: { "data-periodo": opcoes.batalha.terreno.periodoAtual },
      filhos: [
        this._bgImg,
        filtroPeriodo,
        this._elementosLayer,
        this._unitsLayer,
        this._svgSetas,
        this._vfxCanvas,
        this._popupsLayer,
        this._bossVipBar,
        this._radarDrawer,
        opcoes.slotVizinhanca ?? null,
        molduraHumana,
        this._cutInLayer,
      ],
    });

    this._viewport = criarEl("div", {
      classe: "batalha-palco-viewport",
      filhos: [this._stage],
    });

    this._tooltip = criarEl("div", {
      classe: "jrpg-panel jrpg-panel--hud battle-tooltip",
      attrs: { role: "tooltip" },
    });
    this._tooltip.hidden = true;
    document.body.appendChild(this._tooltip);

    this.criarUnidadesIniciais();
    this.atualizarEscala();
    this.sincronizar();
    this.iniciarLoopSprites();

    if (typeof ResizeObserver !== "undefined") {
      this._resizeObserver = new ResizeObserver(() => this.atualizarEscala());
      this._resizeObserver.observe(this._stage);
    }
  }

  public get elemento(): HTMLElement {
    return this._viewport;
  }

  public definirVelocidade(vel: VelocidadeAnimacao): void {
    this._velocidade = vel;
    this._particulas.definirVelocidade(vel);
  }

  public definirModoAlvo(modo: ModoAlvoArena, alvoDestacadoId: number | null = null): void {
    this._modoAlvo = modo;
    this._alvoDestacadoId = alvoDestacadoId;
    this._stage.classList.toggle("modo-explorar", modo === "explorar");
    this.sincronizar();
  }

  public atualizarEscala(): void {
    const rect = this._stage.getBoundingClientRect();
    const w = rect.width > 0 ? rect.width : ArenaLayoutConfig.LARGURA_REFERENCIA;
    this._stageScale = this._layout.calcularEscalaPalco(w);
    this._stage.style.setProperty("--stage-scale", this._stageScale.toFixed(4));
    this._particulas.definirEscala(1); // canvas sempre trabalha na resolução lógica 1280×720
    this.reaplicarSprites();
  }

  public mostrarBarkLine(gatoId: number, texto: string): void {
    const slot = this._slotsAtuais.get(gatoId);
    if (!slot) return;
    const el = criarEl("div", {
      classe: "bark-line-float",
      texto,
    });
    el.style.left = `${slot.x * 100}%`;
    el.style.top = `${Math.max(12, slot.y * 100 - (slot.ehBossVip ? 34 : 24))}%`;
    this._popupsLayer.appendChild(el);
    const duracao = this._velocidade === "2x" ? 1300 : 2200;
    setTimeout(() => el.remove(), duracao);
  }

  public sincronizar(): void {
    const { batalha, obterLente } = this._opcoes;
    const lente = obterLente();
    const periodo = batalha.terreno.periodoAtual;
    this._stage.setAttribute("data-periodo", periodo);

    const slots = this._layout.resolverFormacao(
      batalha.terreno.codigo,
      batalha.esquadraoA.membros,
      batalha.esquadraoB.membros
    );
    this._slotsAtuais = new Map(slots.map((s) => [s.gatoId, s]));

    const ator = batalha.gatoDaVez;
    const ladoAtor = ator ? batalha.obterLadoDoGato(ator.id) : "A";
    const esqInimigo = ladoAtor === "A" ? batalha.esquadraoB : batalha.esquadraoA;
    const alvosInimigosValidos = new Set(
      ator ? esqInimigo.listarAlvosValidos(ator).map((g) => g.id) : []
    );

    const painelHumano: PainelLenteHumana | null =
      lente === "humana" ? batalha.obterPainelLenteHumana("A") : null;
    const previsaoPorId = new Map<number, PrevisaoAcaoIA>(
      painelHumano?.previsoesIA.map((p) => [p.atorId, p]) ?? []
    );
    const ameacaPorId = new Map(
      painelHumano?.ameacasPublicasPvP.map((a) => [a.gatoId, a]) ?? []
    );

    // Barra VIP de Don Bigode (detectada via sheetOverride — sem checar subclasse)
    const bossVip = batalha
      .listarTodosOsGatos()
      .find((g) => assetResolver.possuiSheetOverride(g.spriteVarianteId));
    if (bossVip) {
      this._bossVipBar.hidden = false;
      const fase2 = bossVip.spriteVarianteId === "don-bigode-fase2";
      this._bossVipBar.classList.toggle("boss-vip-hp-bar--fase2", fase2);
      const subAntiSpoiler =
        lente === "humana"
          ? "Gato Fofão da Casa do Fundo"
          : fase2
            ? "FASE 2 · Rei Demônio Desperto"
            : "Rei Demônio do Quarteirão";
      this._bossVipTitulo.textContent = `👑 ${bossVip.nome} — ${subAntiSpoiler}`;
      this._bossVipHpTexto.textContent = `${bossVip.vida}/${bossVip.vidaMaxima} HP`;
      const pct = Math.max(0, Math.min(100, (bossVip.vida / bossVip.vidaMaxima) * 100));
      this._bossVipFill.style.width = `${pct.toFixed(1)}%`;
      this._bossVipSelo.classList.toggle("quebrado", fase2 || this._seloQuebrado);
    } else {
      this._bossVipBar.hidden = true;
    }

    // Atualiza unidades
    for (const gato of batalha.listarTodosOsGatos()) {
      const reg = this._unidadesDom.get(gato.id);
      const slot = this._slotsAtuais.get(gato.id);
      if (!reg || !slot) continue;

      // Troca automática de variante (ex.: Don Bigode F1 → F2)
      if (reg.ctrl.spriteVarianteId !== gato.spriteVarianteId) {
        reg.ctrl.trocarVariante(gato.spriteVarianteId, "idle");
      }

      const alturaCssPx = slot.spriteCellHeight * this._stageScale;
      const topPct = slot.y * 100;
      reg.unitEl.style.left = `${slot.x * 100}%`;
      reg.unitEl.style.top = `calc(${topPct}% - ${alturaCssPx * (slot.baselineY / slot.spriteCellHeight)}px)`;
      reg.unitEl.style.zIndex = String(slot.zIndex);

      reg.spriteWrap.classList.toggle("arena-sprite-wrap--espelhado", slot.espelhado);

      const vivo = gato.estaVivo();
      const ehVez = !batalha.encerrada && ator?.id === gato.id;
      const venceuLado = batalha.encerrada && batalha.ladoVencedor === slot.lado && vivo;
      reg.unitEl.classList.toggle("estado-defeated", !vivo);
      reg.unitEl.classList.toggle("estado-victory", venceuLado);
      reg.anelAtivo.hidden = !ehVez;
      if (ehVez) {
        const ctrl = batalha.obterControladorDoGato(gato.id);
        const cor =
          ctrl === "jogador_1"
            ? "var(--player-j1)"
            : ctrl === "jogador_2"
              ? "var(--player-j2)"
              : ctrl === "jogador_3"
                ? "var(--player-j3)"
                : ctrl === "jogador_4"
                  ? "var(--player-j4)"
                  : "var(--danger)";
        reg.anelAtivo.style.setProperty("--anel-cor", cor);
      }

      if (!vivo && reg.ctrl.animacaoAtual !== "defeat" && reg.ctrl.animacaoAtual !== "hurt") {
        reg.ctrl.definirAnimacao("defeat", { travarNoUltimoFrame: true });
      }

      // Classes de destaque de alvo (alvos cobertos e derrotados CONTINUAM clicáveis!)
      const ehInimigoDoAtor = Boolean(ator && slot.lado !== ladoAtor);
      const ehAliadoDoAtor = Boolean(ator && slot.lado === ladoAtor);
      const alvoInimigoOk =
        (this._modoAlvo === "atacar" || this._modoAlvo === "especial") &&
        ehInimigoDoAtor &&
        vivo &&
        alvosInimigosValidos.has(gato.id);
      const alvoAliadoOk =
        (this._modoAlvo === "especial" && Boolean(ator?.especialAceitaAliado) && ehAliadoDoAtor && vivo) ||
        (this._modoAlvo === "reposicionar" && ehAliadoDoAtor && vivo && ator?.id !== gato.id && gato.posicao !== ator?.posicao);
      const alvoCoberto =
        (this._modoAlvo === "atacar" || this._modoAlvo === "especial") &&
        ehInimigoDoAtor &&
        vivo &&
        !alvosInimigosValidos.has(gato.id);

      reg.unitEl.classList.toggle("alvo-valido", alvoInimigoOk);
      reg.unitEl.classList.toggle("alvo-aliado-valido", alvoAliadoOk);
      reg.unitEl.classList.toggle("alvo-coberto", alvoCoberto);
      reg.unitEl.style.outline =
        this._alvoDestacadoId === gato.id ? "2px dashed #fde68a" : "none";

      // Micro-HUD ancorado sem sobreposição (slot 0 acima, slot 1/solo/VIP abaixo)
      reg.microHud.className = `micro-hud micro-hud--${slot.ancoraMicroHud}`;
      this.preencherMicroHud(reg.microHud, gato, slot.ehBossVip, ameacaPorId.get(gato.id));

      // Balão de intenção PvE na Lente Humana
      const prev = previsaoPorId.get(gato.id);
      if (lente === "humana" && prev && vivo) {
        reg.balaoIntencao.hidden = false;
        reg.balaoIntencao.textContent = prev.alertaEspecial
          ? `⚠️ ${prev.comando.tipo}`
          : this.resumirBalaoIa(prev);
        reg.balaoIntencao.title = prev.alertaEspecial ?? prev.resumoHumano;
      } else {
        reg.balaoIntencao.hidden = true;
      }

      reg.ctrl.aplicarEmElementoCss(reg.spriteEl, this._stageScale);
    }

    // Pins interativos de cenário (1:1 com ElementoCenario.id)
    this.renderizarPinsElementos();

    // Radar do Bairro + Seta pontilhada de intenção (Lente Humana)
    this.atualizarRadarESetas(painelHumano);
  }

  private resumirBalaoIa(prev: PrevisaoAcaoIA): string {
    switch (prev.comando.tipo) {
      case "ATACAR":
        return "⚔ Atacar";
      case "ESPECIAL":
        return "⭐ Especial!";
      case "AFIAR_GARRAS":
        return "🛡️ Afiar";
      case "COCHILO_DA_TARDE":
        return "💤 Cochilo";
      case "EXPLORAR_CENARIO":
        return "🌳 Cenário";
      case "REPOSICIONAR":
        return "⇄ Mover";
    }
  }

  private preencherMicroHud(
    el: HTMLElement,
    gato: Gato,
    ehBossVip: boolean,
    ameacaPvP?: { readonly prontoParaUsar: boolean; readonly alerta: string }
  ): void {
    el.replaceChildren();
    const ctrl = this._opcoes.batalha.obterControladorDoGato(gato.id);
    const pct = Math.max(0, Math.min(100, Math.round((gato.vida / gato.vidaMaxima) * 100)));

    const linhaNome = criarEl("div", {
      attrs: {
        style: "display:flex;justify-content:space-between;align-items:center;gap:2px;font-weight:700;",
      },
      filhos: [
        criarEl("span", {
          texto: gato.nome,
          attrs: { style: "overflow:hidden;text-overflow:ellipsis;white-space:nowrap;" },
        }),
        criarEl("span", {
          texto: ctrl === "ia" ? "" : ctrl.replace("jogador_", "J"),
          attrs: { style: "font-size:0.6rem;color:#fde68a;flex-shrink:0;" },
        }),
      ],
    });
    el.appendChild(linhaNome);

    if (!ehBossVip) {
      const fill = criarEl("div", {
        classe: `micro-hud__hp-fill${pct <= 25 ? " micro-hud__hp-fill--baixo" : pct <= 55 ? " micro-hud__hp-fill--medio" : ""}`,
      });
      fill.style.width = `${pct}%`;
      el.appendChild(criarEl("div", { classe: "micro-hud__hp-track", filhos: [fill] }));
      el.appendChild(
        criarEl("div", {
          classe: "font-mono tabular-nums",
          texto: gato.estaVivo() ? `${gato.vida}/${gato.vidaMaxima}` : "CAÍDO",
          attrs: { style: "font-size:0.6rem;color:#cbd5e1;display:flex;justify-content:space-between;" },
        })
      );
    }

    // Pips de Pontos de Garra + cargas polimórficas (Tampa / Sachê)
    const pips = criarEl("div", { classe: "micro-hud__pips" });
    for (let i = 0; i < gato.pontosHabilidadeMaximos; i++) {
      const ic = criarIconePixel("recursos", "ponto_garra", 11);
      if (i >= gato.pontosHabilidade) {
        ic.style.opacity = "0.24";
        ic.style.filter = "grayscale(1)";
      }
      pips.appendChild(ic);
    }

    const cargas = gato.indicadorCargas;
    if (cargas) {
      const chave = cargas.tipo === "tampa" ? "tampa_lata" : "sache_atum";
      const badgeCarga = criarEl("span", {
        attrs: {
          style: "display:inline-flex;align-items:center;gap:1px;margin-left:auto;font-size:0.6rem;",
          title:
            cargas.tipo === "tampa"
              ? `Tampa de Lata: ${cargas.atual}/${cargas.maximo}`
              : `Sachês de Atum: ${cargas.atual}/${cargas.maximo}`,
        },
        filhos: [criarIconePixel("recursos", chave, 12), `${cargas.atual}`],
      });
      pips.appendChild(badgeCarga);
    }
    el.appendChild(pips);

    // Chips de status + ameaça pública PvP
    if (gato.efeitos.length > 0 || ameacaPvP?.prontoParaUsar) {
      const chips = criarEl("div", { classe: "micro-hud__chips" });
      for (const ef of gato.efeitos) {
        const chip = criarEl("span", {
          titulo: `${ef.nome} (${ef.turnosRestantes}t)`,
          attrs: {
            style:
              "display:inline-flex;align-items:center;gap:1px;padding:0 2px;border-radius:3px;background:rgba(255,255,255,0.12);font-size:0.58rem;",
          },
          filhos: [criarIconePixel("status", ef.id, 12, ef.nome), `${ef.turnosRestantes}`],
        });
        chips.appendChild(chip);
      }
      if (ameacaPvP?.prontoParaUsar) {
        chips.appendChild(
          criarEl("span", {
            texto: "⚠️",
            titulo: ameacaPvP.alerta,
            attrs: { style: "font-size:0.65rem;" },
          })
        );
      }
      el.appendChild(chips);
    }
  }

  private renderizarPinsElementos(): void {
    const { batalha } = this._opcoes;
    const periodo = batalha.terreno.periodoAtual;
    const pins = this._layout.obterPinsElementos(batalha.terreno.codigo);
    this._elementosLayer.replaceChildren();

    for (const pin of pins) {
      const elem = batalha.terreno.obterElementoPorId(pin.elementoId);
      if (!elem) continue;
      const disp = elem.estaDisponivel(periodo);
      const btn = criarEl("button", {
        classe: `arena-pin${this._modoAlvo === "explorar" && disp ? " arena-pin--pulsando" : ""}${!disp ? " arena-pin--indisponivel" : ""}`,
        attrs: {
          type: "button",
          "data-elemento-id": elem.id,
          title: `${elem.nome} — ${elem.descricao}${!disp ? " (Indisponível agora — clique para ver a regra POO)" : ""}`,
        },
        filhos: [
          criarIconePixel("cenario", elem.id, 24, elem.nome),
          criarEl("span", {
            texto:
              elem.usosRestantes === null
                ? disp
                  ? elem.nome.split(" ")[0] ?? "Usar"
                  : "Só Dia"
                : `${elem.usosRestantes}x`,
            attrs: { style: "font-size:0.6rem;font-weight:800;line-height:1;" },
          }),
        ],
      });
      btn.style.left = `${pin.x * 100}%`;
      btn.style.top = `${pin.y * 100}%`;
      btn.addEventListener("click", (ev) => {
        ev.stopPropagation();
        this._opcoes.onClicarElemento(elem.id);
      });
      this._elementosLayer.appendChild(btn);
    }
  }

  private atualizarRadarESetas(painel: PainelLenteHumana | null): void {
    this._svgSetas.replaceChildren();
    if (!painel) {
      this._radarDrawer.hidden = true;
      return;
    }

    this._radarDrawer.hidden = false;
    this._radarBody.replaceChildren(
      criarEl("div", {
        texto: `🌦 ${painel.previsaoTerreno}`,
        attrs: { style: "color:#fde68a;font-size:0.72rem;" },
      }),
      ...painel.previsoesIA.map((p) =>
        criarEl("div", {
          texto: `• ${p.alertaEspecial ?? p.resumoHumano}`,
          attrs: { style: "font-size:0.7rem;color:#e2e8f0;" },
        })
      ),
      ...painel.ameacasPublicasPvP.map((a) =>
        criarEl("div", {
          texto: `${a.prontoParaUsar ? "⚠️" : "•"} ${a.alerta}`,
          attrs: {
            style: `font-size:0.7rem;color:${a.prontoParaUsar ? "#fca5a5" : "#cbd5e1"};`,
          },
        })
      )
    );

    // Seta pontilhada do inimigo sob hover (ou do próximo inimigo IA a agir)
    const alvoPrev =
      (this._inimigoHoverId !== null
        ? painel.previsoesIA.find((p) => p.atorId === this._inimigoHoverId)
        : null) ?? painel.previsoesIA[0];
    if (alvoPrev?.comando.alvoId !== undefined) {
      const origem = this._slotsAtuais.get(alvoPrev.atorId);
      const dest = this._slotsAtuais.get(alvoPrev.comando.alvoId);
      if (origem && dest) {
        const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
        line.setAttribute("x1", String(Math.round(origem.x * 1280)));
        line.setAttribute("y1", String(Math.round(origem.y * 720 - 65)));
        line.setAttribute("x2", String(Math.round(dest.x * 1280)));
        line.setAttribute("y2", String(Math.round(dest.y * 720 - 65)));
        line.setAttribute("stroke", alvoPrev.comando.tipo === "ESPECIAL" ? "#f5c542" : "#e04f5f");
        line.setAttribute("stroke-width", "3");
        line.setAttribute("stroke-dasharray", "8 6");
        this._svgSetas.appendChild(line);
      }
    }
  }

  private criarUnidadesIniciais(): void {
    for (const gato of this._opcoes.batalha.listarTodosOsGatos()) {
      const ctrl = new ControladorSpritesheet(gato.spriteVarianteId, { animacaoInicial: "idle" });
      const spriteEl = criarEl("div", { classe: "arena-sprite-el pixel-art" });
      const anelAtivo = criarEl("div", { classe: "arena-unit__anel-ativo" });
      anelAtivo.hidden = true;

      const spriteWrap = criarEl("div", {
        classe: "arena-sprite-wrap",
        filhos: [anelAtivo, spriteEl],
      });

      const microHud = criarEl("div", { classe: "micro-hud micro-hud--abaixo" });
      const balaoIntencao = criarEl("div", {
        attrs: {
          style:
            "position:absolute;top:-22px;left:50%;transform:translateX(-50%);padding:1px 6px;border-radius:999px;background:rgba(20,14,30,0.92);color:#fde68a;border:1px solid #e04f5f;font-size:0.62rem;font-weight:800;white-space:nowrap;pointer-events:none;z-index:35;",
        },
      });
      balaoIntencao.hidden = true;

      const unitEl = criarEl("div", {
        classe: "arena-unit",
        attrs: { "data-gato-id": String(gato.id) },
        filhos: [balaoIntencao, spriteWrap, microHud],
      });

      unitEl.addEventListener("click", () => this._opcoes.onClicarUnidade(gato));
      unitEl.addEventListener("pointerenter", (ev) => {
        this._inimigoHoverId = gato.id;
        this.mostrarTooltip(gato, ev.clientX, ev.clientY);
        if (this._opcoes.obterLente() === "humana") {
          this.atualizarRadarESetas(this._opcoes.batalha.obterPainelLenteHumana("A"));
        }
      });
      unitEl.addEventListener("pointermove", (ev) => this.posicionarTooltip(ev.clientX, ev.clientY));
      unitEl.addEventListener("pointerleave", () => {
        if (this._inimigoHoverId === gato.id) {
          this._inimigoHoverId = null;
        }
        this._tooltip.hidden = true;
      });

      this._unitsLayer.appendChild(unitEl);
      this._unidadesDom.set(gato.id, {
        gatoId: gato.id,
        unitEl,
        spriteWrap,
        spriteEl,
        anelAtivo,
        microHud,
        balaoIntencao,
        ctrl,
      });
    }
  }

  private mostrarTooltip(gato: Gato, clientX: number, clientY: number): void {
    const pec = gato.raca.peculiaridade;
    this._tooltip.replaceChildren(
      criarEl("strong", { texto: `${gato.nome} (#${gato.id})` }),
      criarEl("div", {
        texto: `${gato.raca.nome} · ${gato.classeNome}`,
        attrs: { style: "color:#fde68a;font-size:0.72rem;" },
      }),
      criarEl("div", {
        classe: "font-mono tabular-nums",
        texto: `HP ${gato.vida}/${gato.vidaMaxima} · FOR ${gato.forca} · DEF ${gato.defesa} · VEL ${gato.velocidade} · FUR ${gato.furtividade} · INT ${gato.inteligencia}`,
        attrs: { style: "font-size:0.68rem;margin:3px 0;" },
      }),
      criarEl("div", {
        texto: `Linha: ${gato.posicao} · Alcance: ${gato.alcance.replace(/_/g, " ")}`,
        attrs: { style: "font-size:0.7rem;color:#cbd5e1;" },
      }),
      criarEl("div", {
        texto: `⭐ ${gato.nomeHabilidadeEspecial} (${gato.custoPontosEspecial} pts)`,
        attrs: { style: "font-size:0.7rem;color:#67d8ef;margin-top:2px;" },
      }),
      criarEl("div", {
        texto: `🎭 ${pec.titulo}: + ${pec.descricaoBonus}`,
        attrs: { style: "font-size:0.66rem;color:#86efac;margin-top:2px;" },
      })
    );
    this._tooltip.hidden = false;
    this.posicionarTooltip(clientX, clientY);
  }

  private posicionarTooltip(clientX: number, clientY: number): void {
    if (this._tooltip.hidden) return;
    const pad = 14;
    const w = this._tooltip.offsetWidth || 260;
    const h = this._tooltip.offsetHeight || 110;
    const x = clientX + pad + w > window.innerWidth ? Math.max(8, clientX - w - pad) : clientX + pad;
    const y = clientY + pad + h > window.innerHeight ? Math.max(8, clientY - h - pad) : clientY + pad;
    this._tooltip.style.left = `${x}px`;
    this._tooltip.style.top = `${y}px`;
  }

  private reaplicarSprites(): void {
    for (const reg of this._unidadesDom.values()) {
      reg.ctrl.aplicarEmElementoCss(reg.spriteEl, this._stageScale);
    }
  }

  private iniciarLoopSprites(): void {
    this._ultimoSpriteMs = performance.now();
    const tick = (agora: number): void => {
      if (this._destruido) return;
      const dt = Math.min(64, Math.max(1, agora - this._ultimoSpriteMs));
      this._ultimoSpriteMs = agora;
      if (!prefersReducedMotion()) {
        for (const reg of this._unidadesDom.values()) {
          reg.ctrl.avancar(dt, this._velocidade);
          reg.ctrl.aplicarEmElementoCss(reg.spriteEl, this._stageScale);
        }
      }
      this._rafSprites = requestAnimationFrame(tick);
    };
    this._rafSprites = requestAnimationFrame(tick);
  }

  // === Implementação de `ContextoPalco` (contrato do `SequenciadorCombate`) ===

  public obterCoordenadaSlot(gatoId: number): PontoPalco | null {
    const slot = this._slotsAtuais.get(gatoId);
    if (!slot) return null;
    return this._layout.normalizadoParaPixels(
      slot,
      ArenaLayoutConfig.LARGURA_REFERENCIA,
      ArenaLayoutConfig.ALTURA_REFERENCIA
    );
  }

  public obterElementoSprite(gatoId: number): HTMLElement | null {
    return this._unidadesDom.get(gatoId)?.spriteWrap ?? null;
  }

  public obterInfoUnidade(gatoId: number): InfoUnidadePalco | null {
    const gato = this._opcoes.batalha.listarTodosOsGatos().find((g) => g.id === gatoId);
    const slot = this._slotsAtuais.get(gatoId);
    if (!gato || !slot) return null;
    return {
      id: gato.id,
      nome: gato.nome,
      lado: slot.lado,
      spriteVarianteId: gato.spriteVarianteId,
      codigoJob: gato.codigoJob,
      ehBossVip: slot.ehBossVip,
      ...(slot.ehBossVip
        ? { faseChefe: gato.spriteVarianteId === "don-bigode-fase2" ? 2 : 1 }
        : {}),
      vivo: gato.estaVivo(),
      vidaAtual: gato.vida,
      cellHeight: slot.spriteCellHeight,
      baselineY: slot.baselineY,
    };
  }

  public listarAliadosVivos(): readonly InfoUnidadePalco[] {
    return this._opcoes.batalha.esquadraoA
      .listarVivos()
      .map((g) => this.obterInfoUnidade(g.id))
      .filter((i): i is InfoUnidadePalco => i !== null);
  }

  public obterLente(): LentePercepcao {
    return this._opcoes.obterLente();
  }

  public aplicarShake(nivel: NivelShake): void {
    const cls = `shake-${nivel}`;
    this._stage.classList.remove("shake-micro", "shake-medio", "shake-pesado");
    void this._stage.offsetWidth;
    this._stage.classList.add(cls);
    setTimeout(() => this._stage.classList.remove(cls), 340);
  }

  public animarSprite(gatoId: number, animacao: TipoAnimacaoSprite, classeCss?: string): void {
    const reg = this._unidadesDom.get(gatoId);
    if (!reg) return;
    reg.ctrl.definirAnimacao(animacao, {
      reiniciar: true,
      travarNoUltimoFrame: animacao === "defeat",
    });
    reg.ctrl.aplicarEmElementoCss(reg.spriteEl, this._stageScale);
    if (classeCss) {
      reg.spriteWrap.classList.remove(classeCss);
      void reg.spriteWrap.offsetWidth;
      reg.spriteWrap.classList.add(classeCss);
      setTimeout(() => reg.spriteWrap.classList.remove(classeCss), 440);
    }
  }

  public dispararVfxStrip(opcoes: OpcoesDisparoVfx): void {
    this._controladorVfx.disparar(opcoes, {
      velocidade: this._velocidade,
      reducedMotion: prefersReducedMotion(),
    });
    this._particulas.acordarSeNecessario();
  }

  public pausarVfxHitstop(duracaoMs: number): void {
    this._controladorVfx.pausarHitstop(duracaoMs);
  }

  public emitirParticulas(
    preset: PresetParticulas,
    x: number,
    y: number,
    opcoes?: { readonly destinoX?: number; readonly destinoY?: number; readonly quantidade?: number }
  ): void {
    this._particulas.emitir(preset, x, y, opcoes);
  }

  public mostrarPopup(gatoId: number, texto: string, tipo: TipoPopupCombate): void {
    const slot = this._slotsAtuais.get(gatoId);
    if (!slot) return;
    const pop = criarEl("div", {
      classe: `vfx-popup vfx-popup--${tipo}`,
      texto,
    });
    pop.style.left = `${slot.x * 100 + (Math.random() - 0.5) * 3}%`;
    pop.style.top = `${Math.max(10, slot.y * 100 - (tipo === "badge" ? 21 : 15))}%`;
    this._popupsLayer.appendChild(pop);
    setTimeout(() => pop.remove(), 800);
  }

  public mostrarCutIn(dados: DadosCutInCombo, onSkip: () => void): void {
    this._cutIn.mostrarComboDuplo(dados, onSkip);
  }

  public mostrarCutInFinal(dados: DadosCutInFinal, onSkip: () => void): void {
    this._cutIn.mostrarComboFinal(dados, onSkip);
  }

  public ocultarCutIn(): void {
    this._cutIn.ocultar();
  }

  public aplicarFlashTela(corCss: string, duracaoMs: number): void {
    const ov = criarEl("div", { classe: "arena-flash-overlay" });
    ov.style.backgroundColor = corCss;
    ov.style.animationDuration = `${Math.max(100, duracaoMs)}ms`;
    this._stage.appendChild(ov);
    setTimeout(() => ov.remove(), Math.max(120, duracaoMs + 40));
  }

  public estilhacarSeloVip(): void {
    this._seloQuebrado = true;
    this._bossVipSelo.classList.add("quebrado");
  }

  public atualizarHudEstadoFinal(): void {
    this.sincronizar();
  }

  public abrirModalFase2(evento: EventoCombate): Promise<void> {
    return this._opcoes.onAbrirModalFase2(evento);
  }

  public onFase2Confirmada(evento: EventoCombate): void {
    this._opcoes.onFase2Confirmada(evento);
    this.sincronizar();
  }

  public destruir(): void {
    this._destruido = true;
    if (this._rafSprites !== null) {
      cancelAnimationFrame(this._rafSprites);
      this._rafSprites = null;
    }
    this._resizeObserver?.disconnect();
    this._particulas.destruir();
    this._cutIn.ocultar();
    this._tooltip.remove();
    this._viewport.remove();
  }
}
