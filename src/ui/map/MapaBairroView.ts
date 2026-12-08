import {
  PlantaBairro,
  type DirecaoOverworld,
  type InteracaoDisponivel,
  type Vetor2D,
} from "../../domain/map";
import type { ModoCampanhaCidade } from "../../domain/modes/ModoCampanhaCidade";
import type { CodigoNpc } from "../../domain/narrative/DialogoTypes";
import type { PinMapaMissao } from "../../domain/quests/MissaoTypes";
import type { LentePercepcao } from "../../domain/types/CombateTypes";
import {
  assetResolver,
  type ChaveOverworldNpc,
  type ChaveOverworldProp,
  type EntradaOverworldNpcSpec,
  type EntradaOverworldPropSpec,
} from "../AssetResolver";
import type { IControladorAudio } from "../audio/AudioTypes";
import { ehFocoEmCampoEditavel } from "../components/DomUtils";
import { HudExploracaoMapa } from "../components/HudExploracaoMapa";
import { haModalAberto } from "../components/ModalBase";
import type { AbaFormacaoArtefatos } from "../components/ModalFormacaoArtefatos";
import type { ToastService } from "../components/ToastService";
import { ControladorSpritesheet } from "../vfx/ControladorSpritesheet";

export interface OpcoesMapaBairroView {
  readonly campanha: ModoCampanhaCidade;
  readonly obterLente: () => LentePercepcao;
  readonly audio: IControladorAudio;
  readonly toast: ToastService;
  readonly onInteragir: (interacao: InteracaoDisponivel) => void;
  readonly onAbrirMapaExpandido: () => void;
  readonly onAbrirTaverna: () => void;
  readonly onAbrirFormacao: (aba?: AbaFormacaoArtefatos) => void;
}

interface EntidadeDesenho {
  readonly sortY: number;
  readonly desenhar: (ctx: CanvasRenderingContext2D) => void;
}

const TECLAS_DIR = new Set([
  "w",
  "a",
  "s",
  "d",
  "W",
  "A",
  "S",
  "D",
  "ArrowUp",
  "ArrowDown",
  "ArrowLeft",
  "ArrowRight",
]);

function animacaoOverworld(direcao: DirecaoOverworld, andando: boolean): string {
  return `${andando ? "walk" : "idle"}_${direcao}`;
}

/**
 * Renderizador `<canvas>` 2D do Mapa-Múndi top-down `2560×1440` (Módulo `08`):
 * - `mapa-bairro-topdown.png` (chão) + `mapa-bairro-foreground.png` (copas/beirais acima das entidades);
 * - Movimento 4-vias (`WASD`/setas) + `Shift` sprint + clique-para-andar;
 * - Filinha (*caterpillar*) `1→4` usando os `13` sheets `overworld.heroes`;
 * - `18` `overworld.npcs` animados + `3` `overworld.props` dinâmicos (`BAR_03`, `BAR_04`, `BAR_06`);
 * - Pins `!` / `?` / `✓` dos 5 Causos, `⚔` do próximo Ato e `🎮` dos minigames;
 * - Pausa obrigatória de movimento enquanto diálogos ou modais estiverem abertos.
 */
export class MapaBairroView {
  private readonly _opcoes: OpcoesMapaBairroView;
  private readonly _root: HTMLElement;
  private readonly _canvas: HTMLCanvasElement;
  private readonly _ctx: CanvasRenderingContext2D | null;
  private readonly _hud: HudExploracaoMapa;

  private readonly _imagens: Map<string, HTMLImageElement> = new Map();
  private readonly _ctrlHerois: Map<string, ControladorSpritesheet> = new Map();
  private readonly _npcEntries: {
    readonly id: ChaveOverworldNpc;
    readonly spec: EntradaOverworldNpcSpec;
    readonly ctrl: ControladorSpritesheet;
    readonly url: string;
  }[] = [];
  private readonly _propEntries: {
    readonly id: ChaveOverworldProp;
    readonly spec: EntradaOverworldPropSpec;
    readonly url: string;
  }[] = [];

  private readonly _teclasAtivas: Set<string> = new Set();
  private _shiftAtivo: boolean = false;
  private _pausado: boolean = false;
  private _destruido: boolean = false;
  private _rafId: number | null = null;
  private _ultimoFrameMs: number = 0;
  private _tempoAnimMs: number = 0;
  private _ultimoHudMs: number = 0;
  private _ultimoAvisoBarreiraMs: number = 0;
  private _ultimoAvisoBarreiraId: string | null = null;
  private _poiAlvoClique: InteracaoDisponivel | null = null;

  private _camX: number = 0;
  private _camY: number = 0;
  private _zoom: number = 1;

  private readonly _onKeyDown: (ev: KeyboardEvent) => void;
  private readonly _onKeyUp: (ev: KeyboardEvent) => void;
  private readonly _onBlur: () => void;
  private readonly _onResize: () => void;

  constructor(opcoes: OpcoesMapaBairroView) {
    this._opcoes = opcoes;

    this._root = document.createElement("section");
    this._root.className = "mapa-shell";
    this._root.setAttribute("aria-label", "Exploração do Mapa do Bairro");

    this._canvas = document.createElement("canvas");
    this._canvas.style.width = "100%";
    this._canvas.style.height = "100%";
    this._canvas.style.display = "block";
    this._canvas.style.cursor = "pointer";
    this._canvas.tabIndex = 0;
    this._ctx = this._canvas.getContext("2d");
    this._root.appendChild(this._canvas);

    this._hud = new HudExploracaoMapa({
      onAbrirMapaExpandido: () => this._opcoes.onAbrirMapaExpandido(),
      onAbrirTavernaRapida: () => this._opcoes.onAbrirTaverna(),
      onAbrirFormacao: (aba) => this._opcoes.onAbrirFormacao(aba),
      onInteragirProximo: () => this.tentarInteragirProximo(),
    });
    this._hud.montar(this._root);

    this.inicializarAssets();

    this._canvas.addEventListener("pointerdown", (ev) => this.aoClicarCanvas(ev));

    this._onKeyDown = (ev: KeyboardEvent) => {
      if (this._destruido || this.estaBloqueado()) {
        return;
      }
      if (ehFocoEmCampoEditavel(ev.target)) {
        return;
      }
      if (ev.key === "Shift") {
        this._shiftAtivo = true;
        return;
      }
      if (TECLAS_DIR.has(ev.key)) {
        ev.preventDefault();
        this._teclasAtivas.add(ev.key);
        this._poiAlvoClique = null;
        this._opcoes.campanha.exploracao.definirDestinoClique(null);
        return;
      }
      if (ev.key === "e" || ev.key === "E" || ev.key === "Enter" || ev.key === " ") {
        const prox = this._opcoes.campanha.exploracao.obterInteracaoProxima(
          this._opcoes.campanha.obterProgressoMapa(),
          this._opcoes.obterLente()
        );
        if (prox) {
          ev.preventDefault();
          this.dispararInteracao(prox);
        }
      }
    };

    this._onKeyUp = (ev: KeyboardEvent) => {
      if (ev.key === "Shift") {
        this._shiftAtivo = false;
      }
      this._teclasAtivas.delete(ev.key);
    };

    this._onBlur = () => {
      this._teclasAtivas.clear();
      this._shiftAtivo = false;
      this._opcoes.campanha.exploracao.pararMovimento();
    };

    this._onResize = () => this.redimensionarCanvas();

    window.addEventListener("keydown", this._onKeyDown);
    window.addEventListener("keyup", this._onKeyUp);
    window.addEventListener("blur", this._onBlur);
    window.addEventListener("resize", this._onResize);
  }

  public get elemento(): HTMLElement {
    return this._root;
  }

  public montar(container: HTMLElement): void {
    container.replaceChildren(this._root);
    this.redimensionarCanvas();
    this.centralizarCamera(true);
    const setor = this._opcoes.campanha.exploracao.obterSetorAtual();
    this._hud.mostrarBannerSetor(setor, this._opcoes.obterLente(), true);
    this._hud.atualizar(this._opcoes.campanha, this._opcoes.obterLente());
    this.iniciarLoop();
  }

  public pausar(): void {
    this._pausado = true;
    this._teclasAtivas.clear();
    this._shiftAtivo = false;
    this._poiAlvoClique = null;
    this._opcoes.campanha.exploracao.definirDestinoClique(null);
    this._opcoes.campanha.exploracao.pararMovimento();
  }

  public retomar(): void {
    this._pausado = false;
    this._teclasAtivas.clear();
    this._shiftAtivo = false;
    this.sincronizarHud();
  }

  public sincronizarHud(anunciarSetor: boolean = false): void {
    if (anunciarSetor) {
      this.centralizarCamera(true);
      this._hud.mostrarBannerSetor(
        this._opcoes.campanha.exploracao.obterSetorAtual(),
        this._opcoes.obterLente(),
        true
      );
    }
    this._hud.atualizar(this._opcoes.campanha, this._opcoes.obterLente());
  }

  public destruir(): void {
    this._destruido = true;
    if (this._rafId !== null) {
      cancelAnimationFrame(this._rafId);
      this._rafId = null;
    }
    window.removeEventListener("keydown", this._onKeyDown);
    window.removeEventListener("keyup", this._onKeyUp);
    window.removeEventListener("blur", this._onBlur);
    window.removeEventListener("resize", this._onResize);
    this._hud.destruir();
    this._root.remove();
  }

  private estaBloqueado(): boolean {
    return (
      this._pausado ||
      haModalAberto() ||
      document.querySelector(".dialogo-backdrop") !== null
    );
  }

  private carregarImagem(url: string): HTMLImageElement {
    const existente = this._imagens.get(url);
    if (existente) {
      return existente;
    }
    const img = new Image();
    img.src = url;
    this._imagens.set(url, img);
    return img;
  }

  private inicializarAssets(): void {
    this.carregarImagem(assetResolver.obterUrlCenario("mapa-bairro-topdown"));
    this.carregarImagem(assetResolver.obterUrlCenario("mapa-bairro-foreground"));

    const manifest = assetResolver.obterManifest();
    for (const id of Object.keys(manifest.overworld.npcs) as ChaveOverworldNpc[]) {
      const spec = assetResolver.obterSpecOverworldNpc(id);
      const url = assetResolver.obterUrlOverworldNpc(id);
      if (spec && url) {
        this.carregarImagem(url);
        this._npcEntries.push({
          id,
          spec,
          url,
          ctrl: new ControladorSpritesheet(id, {
            specCustomizado: spec.sheetSpec,
            urlCustomizada: url,
            animacaoInicial: "idle",
          }),
        });
      }
    }

    for (const id of Object.keys(manifest.overworld.props) as ChaveOverworldProp[]) {
      const spec = assetResolver.obterSpecOverworldProp(id);
      const url = assetResolver.obterUrlOverworldProp(id);
      if (spec && url) {
        this.carregarImagem(url);
        this._propEntries.push({ id, spec, url });
      }
    }
  }

  private obterCtrlHeroi(chave: string, spriteVarianteId: string): ControladorSpritesheet {
    const existente = this._ctrlHerois.get(chave);
    const url = assetResolver.obterUrlOverworldHeroi(spriteVarianteId);
    this.carregarImagem(url);
    if (existente && existente.spriteVarianteId === spriteVarianteId) {
      return existente;
    }
    const novo = new ControladorSpritesheet(spriteVarianteId, {
      specCustomizado: assetResolver.obterSpecOverworldHeroi(),
      urlCustomizada: url,
      animacaoInicial: "idle_down",
    });
    this._ctrlHerois.set(chave, novo);
    return novo;
  }

  private redimensionarCanvas(): void {
    const rect = this._root.getBoundingClientRect();
    const w = Math.max(320, Math.round(rect.width || window.innerWidth));
    const h = Math.max(240, Math.round(rect.height || window.innerHeight - 56));
    this._canvas.width = w;
    this._canvas.height = h;
    // Zoom suave preservando visibilidade confortável em 1280×720 e telas menores
    this._zoom = Math.max(0.75, Math.min(1.25, w / 1180));
  }

  private telaParaMundo(clientX: number, clientY: number): Vetor2D {
    const rect = this._canvas.getBoundingClientRect();
    const sx = ((clientX - rect.left) / Math.max(1, rect.width)) * this._canvas.width;
    const sy = ((clientY - rect.top) / Math.max(1, rect.height)) * this._canvas.height;
    return {
      x: this._camX + sx / this._zoom,
      y: this._camY + sy / this._zoom,
    };
  }

  private aoClicarCanvas(ev: PointerEvent): void {
    if (this.estaBloqueado()) {
      return;
    }
    const alvo = this.telaParaMundo(ev.clientX, ev.clientY);
    const { campanha, obterLente } = this._opcoes;
    const progresso = campanha.obterProgressoMapa();
    const lente = obterLente();

    // Verifica se clicou diretamente em um POI ativo
    const poisAtivos = campanha.exploracao.planta.listarPontosAtivos(progresso);
    let poiClicado: InteracaoDisponivel | null = null;
    for (const poi of poisAtivos) {
      if (!poi.interativoNoMapa) continue;
      if (poi.calcularDistancia(alvo) <= 56) {
        poiClicado = {
          pontoId: poi.id,
          tipo: poi.tipo,
          setor: poi.setor,
          distancia: poi.calcularDistancia(campanha.exploracao.posicaoLider),
          rotuloFelino: poi.rotuloFelino,
          rotuloHumano: poi.rotuloHumano,
          rotuloAtual: poi.obterRotulo(lente),
          npcIds: poi.npcIds,
          ...(poi.atoNumero !== undefined ? { atoNumero: poi.atoNumero } : {}),
          ...(poi.minigameId !== undefined ? { minigameId: poi.minigameId } : {}),
          ...(poi.missaoSecundariaId !== undefined
            ? { missaoSecundariaId: poi.missaoSecundariaId }
            : {}),
        };
        if (poi.estaAoAlcance(campanha.exploracao.posicaoLider)) {
          this.dispararInteracao(poiClicado);
          return;
        }
        break;
      }
    }

    this._poiAlvoClique = poiClicado;
    campanha.exploracao.definirDestinoClique(alvo);
  }

  private tentarInteragirProximo(): void {
    if (this.estaBloqueado()) {
      return;
    }
    const prox = this._opcoes.campanha.exploracao.obterInteracaoProxima(
      this._opcoes.campanha.obterProgressoMapa(),
      this._opcoes.obterLente()
    );
    if (prox) {
      this.dispararInteracao(prox);
    }
  }

  private dispararInteracao(interacao: InteracaoDisponivel): void {
    this._poiAlvoClique = null;
    this.pausar();
    this._opcoes.audio.tocarSfx("sfx_ui_confirmar");
    this._opcoes.onInteragir(interacao);
  }

  private iniciarLoop(): void {
    this._ultimoFrameMs = performance.now();
    const tick = (agora: number): void => {
      if (this._destruido) {
        return;
      }
      const dtMs = Math.min(50, Math.max(1, agora - this._ultimoFrameMs));
      this._ultimoFrameMs = agora;
      this._tempoAnimMs += dtMs;

      this.atualizarLogica(dtMs, agora);
      this.renderizar(dtMs);

      this._rafId = requestAnimationFrame(tick);
    };
    this._rafId = requestAnimationFrame(tick);
  }

  private atualizarLogica(dtMs: number, agora: number): void {
    const { campanha, obterLente, toast } = this._opcoes;
    const progresso = campanha.obterProgressoMapa();
    const lente = obterLente();

    if (this.estaBloqueado()) {
      campanha.exploracao.pararMovimento();
      return;
    }

    let dx = 0;
    let dy = 0;
    if (this._teclasAtivas.has("ArrowLeft") || this._teclasAtivas.has("a") || this._teclasAtivas.has("A")) dx -= 1;
    if (this._teclasAtivas.has("ArrowRight") || this._teclasAtivas.has("d") || this._teclasAtivas.has("D")) dx += 1;
    if (this._teclasAtivas.has("ArrowUp") || this._teclasAtivas.has("w") || this._teclasAtivas.has("W")) dy -= 1;
    if (this._teclasAtivas.has("ArrowDown") || this._teclasAtivas.has("s") || this._teclasAtivas.has("S")) dy += 1;

    const dtSeg = dtMs / 1000;
    const res =
      dx !== 0 || dy !== 0
        ? campanha.exploracao.moverPorVetor(dx, dy, dtSeg, progresso, this._shiftAtivo)
        : campanha.exploracao.avancarCliqueParaAndar(dtSeg, progresso, this._shiftAtivo);

    if (res.mudouSetor) {
      this._hud.mostrarBannerSetor(res.setorAtual, lente);
    }

    if (res.barreiraBloqueadora) {
      const id = res.barreiraBloqueadora.id;
      if (this._ultimoAvisoBarreiraId !== id || agora - this._ultimoAvisoBarreiraMs > 2800) {
        this._ultimoAvisoBarreiraId = id;
        this._ultimoAvisoBarreiraMs = agora;
        toast.info(
          "Passagem bloqueada",
          lente === "felina"
            ? res.barreiraBloqueadora.avisoFelino
            : res.barreiraBloqueadora.avisoHumano,
          "🚧"
        );
      }
    }

    // Se clicou num POI e chegou ao alcance, abre automaticamente!
    if (this._poiAlvoClique) {
      const poi = campanha.exploracao.planta.obterPonto(this._poiAlvoClique.pontoId);
      if (poi.estaAoAlcance(campanha.exploracao.posicaoLider)) {
        this.dispararInteracao(this._poiAlvoClique);
        return;
      }
      if (!campanha.exploracao.destinoClique) {
        this._poiAlvoClique = null;
      }
    }

    this.centralizarCamera(false);

    if (agora - this._ultimoHudMs >= 120) {
      this._ultimoHudMs = agora;
      this._hud.atualizar(campanha, lente);
    }
  }

  private centralizarCamera(instantanea: boolean): void {
    const pos = this._opcoes.campanha.exploracao.posicaoLider;
    const viewW = this._canvas.width / this._zoom;
    const viewH = this._canvas.height / this._zoom;

    const maxCamX = Math.max(0, PlantaBairro.LARGURA_MUNDO - viewW);
    const maxCamY = Math.max(0, PlantaBairro.ALTURA_MUNDO - viewH);
    const alvoX = Math.max(0, Math.min(maxCamX, pos.x - viewW / 2));
    const alvoY = Math.max(0, Math.min(maxCamY, pos.y - viewH / 2));

    if (instantanea) {
      this._camX = alvoX;
      this._camY = alvoY;
    } else {
      this._camX += (alvoX - this._camX) * 0.16;
      this._camY += (alvoY - this._camY) * 0.16;
    }
  }

  private renderizar(dtMs: number): void {
    const ctx = this._ctx;
    if (!ctx) {
      return;
    }
    const { campanha, obterLente } = this._opcoes;
    const progresso = campanha.obterProgressoMapa();
    const lente = obterLente();

    ctx.clearRect(0, 0, this._canvas.width, this._canvas.height);
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.scale(this._zoom, this._zoom);
    ctx.translate(-Math.round(this._camX), -Math.round(this._camY));

    // 1. Chão base 2560×1440
    const bgImg = this.carregarImagem(assetResolver.obterUrlCenario("mapa-bairro-topdown"));
    if (bgImg.complete && bgImg.naturalWidth > 0) {
      ctx.drawImage(bgImg, 0, 0, PlantaBairro.LARGURA_MUNDO, PlantaBairro.ALTURA_MUNDO);
    } else {
      ctx.fillStyle = "#2b402c";
      ctx.fillRect(0, 0, PlantaBairro.LARGURA_MUNDO, PlantaBairro.ALTURA_MUNDO);
    }

    // 2. Props de chão (`camada: "ground"`, ex.: poça da avenida)
    const estadoBarreiras = new Map(
      campanha.exploracao.obterEstadoBarreiras(progresso).map((b) => [b.id, b])
    );
    const entidades: EntidadeDesenho[] = [];

    for (const entry of this._propEntries) {
      const bar = estadoBarreiras.get(entry.spec.barreiraId as never);
      const visivel = bar
        ? entry.spec.visivelQuando === "bloqueada"
          ? bar.bloqueada
          : !bar.bloqueada
        : false;
      if (!visivel) continue;

      const img = this.carregarImagem(entry.url);
      const desenharProp = (c: CanvasRenderingContext2D): void => {
        if (!img.complete || img.naturalWidth === 0) return;
        const frames = Math.max(1, entry.spec.frames);
        const fps = Math.max(1, entry.spec.fps ?? 4);
        const idx = frames > 1 ? Math.floor((this._tempoAnimMs / 1000) * fps) % frames : 0;
        const sx = idx * entry.spec.cellWidth;
        const dw = entry.spec.cellWidth;
        const dh = entry.spec.cellHeight;
        c.drawImage(
          img,
          sx,
          0,
          entry.spec.cellWidth,
          entry.spec.cellHeight,
          Math.round(entry.spec.anchor.x - dw / 2),
          Math.round(entry.spec.anchor.y - dh / 2),
          dw,
          dh
        );
      };

      if (entry.spec.camada === "ground") {
        desenharProp(ctx);
      } else {
        entidades.push({
          sortY: entry.spec.sortY ?? entry.spec.anchor.y,
          desenhar: desenharProp,
        });
      }
    }

    // 3. Marcador de clique-para-andar
    const destino = campanha.exploracao.destinoClique;
    if (destino) {
      const pulso = 10 + Math.sin(this._tempoAnimMs * 0.01) * 3;
      ctx.strokeStyle = "#f5c542";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(destino.x, destino.y, pulso, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 4. 18 NPCs animados (Y-sorted)
    const poisAtivosMap = new Map(
      campanha.exploracao.planta.listarPontosAtivos(progresso).map((p) => [p.id, p])
    );

    for (const npc of this._npcEntries) {
      npc.ctrl.avancar(dtMs, "1x");
      const img = this.carregarImagem(npc.url);
      const poi = poisAtivosMap.get(npc.spec.poi as never);
      const ativo = Boolean(poi);

      entidades.push({
        sortY: npc.spec.anchor.y,
        desenhar: (c) => {
          if (npc.spec.shadow) {
            c.fillStyle = "rgba(0,0,0,0.28)";
            c.beginPath();
            c.ellipse(npc.spec.anchor.x, npc.spec.anchor.y - 2, 18, 7, 0, 0, Math.PI * 2);
            c.fill();
          }
          if (img.complete && img.naturalWidth > 0) {
            c.save();
            if (!ativo) c.globalAlpha = 0.72;
            npc.ctrl.desenharEmCanvas(c, img, npc.spec.anchor.x, npc.spec.anchor.y, 1, false);
            c.restore();
          }
        },
      });
    }

    // 5. Filinha (caterpillar 1→4 gatos do jogador)
    const membros = campanha.esquadraoJogador.membros;
    const posicoes = campanha.exploracao.obterPosicoesFilinha(membros.length);
    for (let i = 0; i < posicoes.length; i++) {
      const p = posicoes[i]!;
      const gato = membros[i];
      if (!gato) continue;

      const ctrl = this.obterCtrlHeroi(`slot_${i}_${gato.id}`, gato.spriteVarianteId);
      const anim = animacaoOverworld(p.direcao, p.emMovimento);
      ctrl.definirAnimacao(anim);
      ctrl.avancar(dtMs * (campanha.exploracao.correndo ? 1.35 : 1), "1x");
      const img = this.carregarImagem(assetResolver.obterUrlOverworldHeroi(gato.spriteVarianteId));

      entidades.push({
        sortY: p.y,
        desenhar: (c) => {
          c.fillStyle = i === 0 ? "rgba(245, 197, 66, 0.35)" : "rgba(0, 0, 0, 0.28)";
          c.beginPath();
          c.ellipse(p.x, p.y - 1, i === 0 ? 20 : 16, 7, 0, 0, Math.PI * 2);
          c.fill();
          if (img.complete && img.naturalWidth > 0) {
            ctrl.desenharEmCanvas(c, img, p.x, p.y, 1, false);
          }
        },
      });
    }

    // Ordenação por Y crescente (profundidade 2.5D natural)
    entidades.sort((a, b) => a.sortY - b.sortY);
    for (const ent of entidades) {
      ent.desenhar(ctx);
    }

    // 6. Camada foreground (copas de árvores / beirais sobre os gatos)
    const fgImg = this.carregarImagem(assetResolver.obterUrlCenario("mapa-bairro-foreground"));
    if (fgImg.complete && fgImg.naturalWidth > 0) {
      ctx.drawImage(fgImg, 0, 0, PlantaBairro.LARGURA_MUNDO, PlantaBairro.ALTURA_MUNDO);
    }

    // 7. Pins semânticos flutuantes (próximo Ato, Causos `!`/`?`/`✓`, Minigames `🎮`)
    const interacaoProxima = campanha.exploracao.obterInteracaoProxima(progresso, lente);
    const proxAto = campanha.atosConcluidos + 1;
    const bob = Math.sin(this._tempoAnimMs * 0.006) * 4;

    for (const poi of poisAtivosMap.values()) {
      if (!poi.interativoNoMapa) continue;

      let textoPin: string | null = null;
      let corPin = "#f5c542";

      if (poi.id === "R2" && !campanha.quartetoMontado) {
        textoPin = "🥛!";
        corPin = "#f5c542";
      } else if (poi.atoNumero === proxAto && campanha.estado !== "vitoria_campanha") {
        textoPin = `⚔ ATO ${poi.atoNumero}`;
        corPin = "#e04f5f";
      } else if (poi.missaoSecundariaId) {
        const resumo = campanha.missoes.obterMissao(poi.missaoSecundariaId).obterResumo();
        const pinInfo = this.traduzirPinMissao(resumo.pinMapa);
        if (pinInfo) {
          textoPin = pinInfo.texto;
          corPin = pinInfo.cor;
        }
      }

      if (!textoPin && poi.minigameId) {
        textoPin = "🎮";
        corPin = "#38bdf8";
      }

      if (textoPin) {
        const py = poi.posicao.y - 62 + bob;
        this.desenharBadgePin(ctx, poi.posicao.x, py, textoPin, corPin);
      }

      // Destaque discreto quando o líder está ao alcance do POI
      if (interacaoProxima?.pontoId === poi.id) {
        ctx.strokeStyle = "#fde68a";
        ctx.lineWidth = 2.5;
        ctx.setLineDash([6, 4]);
        ctx.beginPath();
        ctx.arc(poi.posicao.x, poi.posicao.y - 10, 34, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }

    // Evita warning caso algum NPC precise de referência futura de tipagem
    void (0 as unknown as CodigoNpc);

    ctx.restore();
  }

  private traduzirPinMissao(pin: PinMapaMissao): { readonly texto: string; readonly cor: string } | null {
    switch (pin) {
      case "exclamacao_dourada":
        return { texto: "!", cor: "#f5c542" };
      case "exclamacao_azul":
        return { texto: "!", cor: "#38bdf8" };
      case "interrogacao_dourada":
        return { texto: "?", cor: "#facc15" };
      case "concluida":
        return { texto: "✓", cor: "#34c77b" };
      case "oculto":
        return null;
    }
  }

  private desenharBadgePin(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    texto: string,
    cor: string
  ): void {
    ctx.save();
    ctx.font = "700 12px monospace";
    const largura = Math.max(24, ctx.measureText(texto).width + 12);
    const altura = 22;
    const rx = Math.round(x - largura / 2);
    const ry = Math.round(y - altura / 2);

    ctx.fillStyle = "rgba(18, 14, 28, 0.92)";
    ctx.fillRect(rx, ry, largura, altura);
    ctx.strokeStyle = cor;
    ctx.lineWidth = 2;
    ctx.strokeRect(rx, ry, largura, altura);

    ctx.fillStyle = cor;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(texto, x, y + 1);
    ctx.restore();
  }
}
