import type { Gato } from "../../domain/entities/Gato";
import type {
  CodigoMinigame,
  EstadoMinigame,
  SnapshotCorridaLatas,
  SnapshotPescaCorrego,
  SnapshotRebatidaBeco,
  SnapshotSerenataTelhado,
  SnapshotTreinoMalhado,
  SnapshotVigiliaSoneca,
} from "../../domain/minigames";
import { assetResolver, type ChaveMinigameProp } from "../AssetResolver";
import type { ControladorSpritesheet } from "../vfx/ControladorSpritesheet";

export const MINIGAME_LOG_W = 1280;
export const MINIGAME_LOG_H = 720;

/**
 * Renderizador Canvas 2D dedicado aos **6 Minigames do Bairro** (Módulos `03` & `13`):
 * mantém cache de imagens, scroll alternado (`scaleX(-1)`) da Corrida das Latas,
 * invariante visual zero-atropelamento da moto e desenho de props/herói para cada snapshot.
 */
export class RenderizadorCenasMinigame {
  private readonly _minigameId: CodigoMinigame;
  private readonly _protagonista: Gato;
  private readonly _ctrlHeroi: ControladorSpritesheet;
  private readonly _imagens: Map<string, HTMLImageElement> = new Map();
  private _scrollCorridaX: number = 0;

  constructor(
    minigameId: CodigoMinigame,
    protagonista: Gato,
    ctrlHeroi: ControladorSpritesheet
  ) {
    this._minigameId = minigameId;
    this._protagonista = protagonista;
    this._ctrlHeroi = ctrlHeroi;
    this.preCarregarImagens();
  }

  public desenharCena(
    ctx: CanvasRenderingContext2D,
    est: EstadoMinigame,
    dtMs: number,
    tempoVisualMs: number
  ): void {
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, MINIGAME_LOG_W, MINIGAME_LOG_H);

    const bg = this.carregarImg(assetResolver.obterUrlMinigameBackground(this._minigameId));
    const esp = est.especifico;

    if (esp.minigameId === "mini_corrida_latas") {
      this.desenharCorridaLatas(ctx, bg, esp, dtMs, est.status === "em_andamento");
      return;
    }

    if (bg.complete && bg.naturalWidth > 0) {
      ctx.drawImage(bg, 0, 0, MINIGAME_LOG_W, MINIGAME_LOG_H);
    } else {
      ctx.fillStyle = "#1d1a2c";
      ctx.fillRect(0, 0, MINIGAME_LOG_W, MINIGAME_LOG_H);
    }

    switch (esp.minigameId) {
      case "mini_treino_malhado":
        this.desenharTreinoMalhado(ctx, esp, tempoVisualMs);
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
        this.desenharPescaCorrego(ctx, esp, tempoVisualMs);
        break;
    }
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
    this.carregarImg(assetResolver.obterUrlMinigameBackground(this._minigameId));
    this.carregarImg(assetResolver.obterUrlSprite(this._protagonista.spriteVarianteId));
    const manifest = assetResolver.obterManifest();
    for (const k of Object.keys(manifest.minigames.props) as ChaveMinigameProp[]) {
      this.obterPropImg(k);
    }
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
      ctx.drawImage(
        img,
        sx,
        0,
        cw,
        img.naturalHeight,
        cx - largura / 2,
        cy - altura / 2,
        largura,
        altura
      );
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
      assetResolver.obterUrlSprite(this._protagonista.spriteVarianteId)
    );
    if (img.complete && img.naturalWidth > 0) {
      this._ctrlHeroi.desenharEmCanvas(ctx, img, x, baselineY, escala, false);
    }
  }

  private desenharCorridaLatas(
    ctx: CanvasRenderingContext2D,
    bg: HTMLImageElement,
    esp: SnapshotCorridaLatas,
    dtMs: number,
    ativo: boolean
  ): void {
    const vel = ativo ? (esp.arrancadaAtiva ? 520 : 300) : 60;
    this._scrollCorridaX = (this._scrollCorridaX + (vel * dtMs) / 1000) % (MINIGAME_LOG_W * 2);

    if (bg.complete && bg.naturalWidth > 0) {
      const baseTile = Math.floor(this._scrollCorridaX / MINIGAME_LOG_W);
      const offset = this._scrollCorridaX % MINIGAME_LOG_W;
      for (let t = 0; t < 2; t++) {
        const dx = Math.round(t * MINIGAME_LOG_W - offset);
        const espelhado = (baseTile + t) % 2 === 1;
        ctx.save();
        if (espelhado) {
          ctx.translate(dx + MINIGAME_LOG_W, 0);
          ctx.scale(-1, 1);
          ctx.drawImage(bg, 0, 0, MINIGAME_LOG_W, MINIGAME_LOG_H);
        } else {
          ctx.drawImage(bg, dx, 0, MINIGAME_LOG_W, MINIGAME_LOG_H);
        }
        ctx.restore();
      }
    }

    const faixasY: readonly number[] = [355, 495, 625];
    const nomesFaixa = ["Muro", "Calçada", "Meio-Fio (atenção à buzina!)"];
    faixasY.forEach((fy, idx) => {
      ctx.fillStyle =
        esp.faixaAtual === idx ? "rgba(245, 197, 66, 0.22)" : "rgba(18, 14, 28, 0.25)";
      ctx.fillRect(0, fy - 48, MINIGAME_LOG_W, 88);
      ctx.fillStyle = "rgba(255,255,255,0.65)";
      ctx.font = "700 13px monospace";
      ctx.fillText(nomesFaixa[idx]!, 18, fy - 24);
    });

    for (const item of esp.itens) {
      const ix = 160 + item.progressoX * (MINIGAME_LOG_W - 180);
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

    const rivalX = 240 + Math.max(0.05, Math.min(0.95, esp.rivalProgressoX)) * 780;
    ctx.fillStyle = "rgba(224,79,95,0.85)";
    ctx.fillRect(rivalX - 32, 300, 64, 20);
    ctx.fillStyle = "#fff";
    ctx.font = "700 11px monospace";
    ctx.textAlign = "center";
    ctx.fillText("BOLINHA", rivalX, 314);
    ctx.textAlign = "left";

    const heroiY = faixasY[esp.faixaAtual]! + 34 - (esp.atordoadoMs > 0 ? 48 : 0);
    this.desenharHeroi(ctx, 210, heroiY, esp.arrancadaAtiva ? 1.18 : 1.05);

    if (esp.faseMoto === "aviso") {
      this.desenharProp(ctx, "corrida-alerta-moto", MINIGAME_LOG_W - 110, 625, 96, 96);
    } else if (esp.faseMoto === "passagem") {
      const mx = esp.motoProgressoX * (MINIGAME_LOG_W + 240) - 120;
      this.desenharProp(ctx, "corrida-moto-passagem", mx, 672, 220, 110);
    }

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
    esp: SnapshotTreinoMalhado,
    tempoVisualMs: number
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
      Math.floor(tempoVisualMs / 250),
      1
    );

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

      const bomX = bx + (esp.alvoCentro - esp.toleranciaBom) * bw;
      const bomW = esp.toleranciaBom * 2 * bw;
      ctx.fillStyle = "rgba(78, 168, 222, 0.65)";
      ctx.fillRect(bomX, by, bomW, 28);

      const perfX = bx + (esp.alvoCentro - esp.toleranciaPerfeito) * bw;
      const perfW = esp.toleranciaPerfeito * 2 * bw;
      ctx.fillStyle = "#34c77b";
      ctx.fillRect(perfX, by, perfW, 28);

      const cx = bx + esp.cursorPosicao * bw;
      ctx.fillStyle = "#fff3c4";
      ctx.fillRect(cx - 5, by - 8, 10, 44);

      ctx.fillStyle = "#fff3c4";
      ctx.font = "700 16px monospace";
      ctx.textAlign = "center";
      ctx.fillText(
        `SÉRIE ${esp.serieAtual}/3 · REP ${esp.repeticaoAtual}/4 — ${esp.exercicioAtual.replace(/_/g, " ").toUpperCase()}`,
        MINIGAME_LOG_W / 2,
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
        MINIGAME_LOG_W / 2,
        602
      );
      ctx.textAlign = "left";
    }
  }

  private desenharVigiliaSoneca(
    ctx: CanvasRenderingContext2D,
    esp: SnapshotVigiliaSoneca
  ): void {
    const cx = MINIGAME_LOG_W / 2;
    const cy = 530;
    this.desenharHeroi(ctx, cx, cy + 40, 1.35);

    const origens: readonly { readonly x: number; readonly y: number; readonly rotulo: string }[] = [
      { x: 180, y: 200, rotulo: "[A] ESQ" },
      { x: MINIGAME_LOG_W / 2, y: 120, rotulo: "[S] CENTRO" },
      { x: MINIGAME_LOG_W - 180, y: 200, rotulo: "[D] DIR" },
    ];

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

    const hPalpebra = Math.round(esp.palpebrasFechamento * (MINIGAME_LOG_H * 0.42));
    if (hPalpebra > 0) {
      ctx.fillStyle = "rgba(12, 8, 22, 0.88)";
      ctx.fillRect(0, 0, MINIGAME_LOG_W, hPalpebra);
      ctx.fillRect(0, MINIGAME_LOG_H - hPalpebra, MINIGAME_LOG_W, hPalpebra);
    }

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
    esp: SnapshotPescaCorrego,
    tempoVisualMs: number
  ): void {
    this.desenharHeroi(ctx, 290, 430, 1.25);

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
      const tremor = Math.sin(tempoVisualMs * 0.04) * 10;
      this.desenharProp(ctx, propPeixe, 740 + tremor, 460, 148, 108);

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
      this.desenharProp(ctx, propPeixe, MINIGAME_LOG_W / 2, 320, 220, 160);
    }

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
