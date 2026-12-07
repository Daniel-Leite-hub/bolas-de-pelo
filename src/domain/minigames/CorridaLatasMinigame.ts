import { MinigameBairro } from "./MinigameBairro";
import type {
  BonusPreLuta,
  ComandoMinigame,
  EventoMinigame,
  ItemCorridaLatas,
  OpcoesMinigame,
  RankMinigame,
  SnapshotCorridaLatas,
} from "./MinigameTypes";

interface ItemCorridaInterno {
  readonly id: number;
  readonly tipo: "lata" | "tampinha_dourada";
  readonly faixa: 0 | 1 | 2;
  progressoX: number;
}

/**
 * Minigame 1 (`rua_das_casas`): **Corrida das Latas** (*Can Quest* — *Like a Dragon*).
 * 3 faixas (`0 = Muro Seguro`, `1 = Calçada`, `2 = Meio-Fio`), coleta de latas (`+100`)
 * e tampinhas douradas (`+250`), **Arrancada Felina** (`2×` pontos por `3s` a cada 4 itens).
 *
 * **Invariante de Segurança Inviolável:** motos/carros NUNCA atropelam gatos — ao soar
 * a buzina (`1,2s`), ficar fora do Muro Seguro dispara `reagirAoSusto()`, fazendo o gato
 * pular imediatamente para a faixa `0` (*Muro Seguro*) antes de a moto passar.
 */
export class CorridaLatasMinigame extends MinigameBairro {
  public static readonly DURACAO_MS = 30_000;
  public static readonly LIMIAR_RANK_A = 1200;
  public static readonly LIMIAR_RANK_S = 2200;
  public static readonly TITULO_RANK_S = "Rei das Latinhas";

  private static readonly INTERVALO_SPAWN_MS = 850;
  private static readonly DURACAO_ARRANCADA_MS = 3000;
  private static readonly DURACAO_AVISO_MOTO_MS = 1200;
  private static readonly DURACAO_PASSAGEM_MOTO_MS = 900;
  private static readonly DURACAO_ATORDOADO_MS = 800;
  private static readonly TEMPOS_MOTO_MS: readonly number[] = [7000, 15000, 23000];
  private static readonly ZONA_COLETA_MIN = 0.14;
  private static readonly ZONA_COLETA_MAX = 0.26;

  private _faixaAtual: 0 | 1 | 2 = 1;
  private _cargaArrancada: number = 0;
  private _arrancadaRestanteMs: number = 0;
  private _atordoadoMs: number = 0;
  private _faseMoto: "inativa" | "aviso" | "passagem" = "inativa";
  private _alertaMotoRestanteMs: number = 0;
  private _motoProgressoX: number = 1;
  private _proximoIndiceMoto: number = 0;
  private _acumuladorSpawnMs: number = 0;
  private _contadorItens: number = 0;
  private _itens: ItemCorridaInterno[] = [];
  private _latasColetadas: number = 0;
  private _tampinhasColetadas: number = 0;
  private _sustosLevados: number = 0;
  private _esquivasSeguras: number = 0;
  private _rivalProgressoX: number = 0.36;

  constructor(opcoes: OpcoesMinigame = {}) {
    super({
      id: "mini_corrida_latas",
      terreno: "rua_das_casas",
      duracaoTotalMs: CorridaLatasMinigame.DURACAO_MS,
      limiarRankA: CorridaLatasMinigame.LIMIAR_RANK_A,
      limiarRankS: CorridaLatasMinigame.LIMIAR_RANK_S,
      tituloRankS: CorridaLatasMinigame.TITULO_RANK_S,
      opcoes,
    });
  }

  protected override aoIniciar(): EventoMinigame[] {
    this._faixaAtual = 1;
    this._cargaArrancada = 0;
    this._arrancadaRestanteMs = 0;
    this._atordoadoMs = 0;
    this._faseMoto = "inativa";
    this._alertaMotoRestanteMs = 0;
    this._motoProgressoX = 1;
    this._proximoIndiceMoto = 0;
    this._acumuladorSpawnMs = 450;
    this._contadorItens = 0;
    this._itens = [];
    this._latasColetadas = 0;
    this._tampinhasColetadas = 0;
    this._sustosLevados = 0;
    this._esquivasSeguras = 0;
    this._rivalProgressoX = 0.36;
    return [];
  }

  protected override aoAvancarTempo(deltaMs: number): EventoMinigame[] {
    const eventos: EventoMinigame[] = [];

    if (this._atordoadoMs > 0) {
      this._atordoadoMs = Math.max(0, this._atordoadoMs - deltaMs);
    }

    if (this._arrancadaRestanteMs > 0) {
      this._arrancadaRestanteMs = Math.max(0, this._arrancadaRestanteMs - deltaMs);
      if (this._arrancadaRestanteMs === 0) {
        this.definirCamadaEspecial(false);
      }
    }

    // Rival Bolinha recua visualmente quando a Arrancada Felina está ligada
    const alvoRival = this._arrancadaRestanteMs > 0 ? 0.12 : 0.36;
    this._rivalProgressoX += (alvoRival - this._rivalProgressoX) * Math.min(1, deltaMs / 400);

    // 1) Verifica disparo de aviso de buzina de moto
    const proximoTempoMoto = CorridaLatasMinigame.TEMPOS_MOTO_MS[this._proximoIndiceMoto];
    if (
      this._faseMoto === "inativa" &&
      proximoTempoMoto !== undefined &&
      this.tempoDecorridoMs >= proximoTempoMoto
    ) {
      this._proximoIndiceMoto += 1;
      this._faseMoto = "aviso";
      this._alertaMotoRestanteMs = CorridaLatasMinigame.DURACAO_AVISO_MOTO_MS;
      this._motoProgressoX = 1;
      eventos.push(
        this.criarEvento(
          "aviso_perigo",
          0,
          "BIBI!! Monstro de Ferro se aproximando! Suba pro Muro Seguro AGORA!",
          "Buzina de moto ao longe! Suba para a faixa do muro!",
          "sfx_buzina_susto"
        )
      );
    } else if (this._faseMoto === "aviso") {
      this._alertaMotoRestanteMs = Math.max(0, this._alertaMotoRestanteMs - deltaMs);
      if (this._alertaMotoRestanteMs === 0) {
        this._faseMoto = "passagem";
        this._motoProgressoX = 1;
        if (this._faixaAtual !== 0) {
          eventos.push(this.reagirAoSusto());
        } else {
          this._esquivasSeguras += 1;
          const pts = this.registrarAcerto("perfeito", 100);
          eventos.push(
            this.criarEvento(
              "acerto_perfeito",
              pts,
              "Reflexo supremo no Muro Seguro! A moto passou longe lá embaixo!",
              "Boa! O gato já estava seguro em cima do muro quando a moto passou!",
              "sfx_mini_hit_perfeito"
            )
          );
        }
      }
    } else if (this._faseMoto === "passagem") {
      // Garantia adicional do invariante: durante passagem, gato SEMPRE no Muro Seguro (0)
      this._faixaAtual = 0;
      this._motoProgressoX = Math.max(
        0,
        this._motoProgressoX - deltaMs / CorridaLatasMinigame.DURACAO_PASSAGEM_MOTO_MS
      );
      if (this._motoProgressoX <= 0) {
        this._faseMoto = "inativa";
        this._motoProgressoX = 1;
      }
    }

    // 2) Spawn determinístico de latas e tampinhas douradas
    this._acumuladorSpawnMs += deltaMs;
    while (this._acumuladorSpawnMs >= CorridaLatasMinigame.INTERVALO_SPAWN_MS) {
      this._acumuladorSpawnMs -= CorridaLatasMinigame.INTERVALO_SPAWN_MS;
      this.gerarProximoItem();
    }

    // 3) Movimento e coleta de itens
    const velocidadeItem = (this._arrancadaRestanteMs > 0 ? 0.62 : 0.44) * (deltaMs / 1000);
    const restantes: ItemCorridaInterno[] = [];

    for (const item of this._itens) {
      item.progressoX -= velocidadeItem;

      const naZonaColeta =
        item.progressoX >= CorridaLatasMinigame.ZONA_COLETA_MIN &&
        item.progressoX <= CorridaLatasMinigame.ZONA_COLETA_MAX;

      if (naZonaColeta && item.faixa === this._faixaAtual && this._atordoadoMs === 0) {
        const multiplicador = this._arrancadaRestanteMs > 0 ? 2 : 1;
        const base = item.tipo === "tampinha_dourada" ? 250 : 100;
        const qualidade = item.tipo === "tampinha_dourada" ? "perfeito" : "bom";
        const deltaPts = this.registrarAcerto(qualidade, base * multiplicador);

        if (item.tipo === "tampinha_dourada") {
          this._tampinhasColetadas += 1;
        } else {
          this._latasColetadas += 1;
        }

        if (this._arrancadaRestanteMs === 0 && this._cargaArrancada < 4) {
          this._cargaArrancada += 1;
        }

        eventos.push(
          this.criarEvento(
            qualidade === "perfeito" ? "acerto_perfeito" : "acerto_bom",
            deltaPts,
            item.tipo === "tampinha_dourada"
              ? `Relíquia Dourada capturada! (+${deltaPts})`
              : `Lata metálica recolhida! (+${deltaPts})`,
            item.tipo === "tampinha_dourada"
              ? `Tampinha brilhante pega na calçada! (+${deltaPts})`
              : `Latinha coletada! (+${deltaPts})`,
            qualidade === "perfeito" ? "sfx_mini_hit_perfeito" : "sfx_mini_hit_bom"
          )
        );
        continue;
      }

      if (item.progressoX > -0.05) {
        restantes.push(item);
      }
    }

    this._itens = restantes;
    return eventos;
  }

  protected override aoProcessarComando(comando: ComandoMinigame): EventoMinigame[] {
    if (this._atordoadoMs > 0) {
      return [];
    }

    if (comando === "acao_principal" || comando === "especial") {
      if (this._cargaArrancada >= 4 && this._arrancadaRestanteMs === 0) {
        this._cargaArrancada = 0;
        this._arrancadaRestanteMs = CorridaLatasMinigame.DURACAO_ARRANCADA_MS;
        this.definirCamadaEspecial(true);
        return [
          this.criarEvento(
            "combo_especial",
            0,
            "ARRANCADA FELINA ATIVADA! Pontos em DOBRO e ultrapassagem sobre o rival!",
            "O gato deu aquela disparada maluca pela calçada! Pontos 2× por 3s!",
            "sfx_mini_combo_fever"
          ),
        ];
      }
      return [];
    }

    // Impede descer do muro no exato instante em que a moto está passando na rua inferior
    if (this._faseMoto === "passagem") {
      this._faixaAtual = 0;
      return [];
    }

    if (comando === "faixa_0") {
      this._faixaAtual = 0;
    } else if (comando === "faixa_1") {
      this._faixaAtual = 1;
    } else if (comando === "faixa_2") {
      this._faixaAtual = 2;
    } else if (comando === "direcao_cima" && this._faixaAtual > 0) {
      this._faixaAtual = (this._faixaAtual - 1) as 0 | 1 | 2;
    } else if (comando === "direcao_baixo" && this._faixaAtual < 2) {
      this._faixaAtual = (this._faixaAtual + 1) as 0 | 1 | 2;
    }

    return [];
  }

  protected override obterSnapshotEspecifico(): SnapshotCorridaLatas {
    const itens: ItemCorridaLatas[] = this._itens.map((item) => ({
      id: item.id,
      tipo: item.tipo,
      faixa: item.faixa,
      progressoX: Number(item.progressoX.toFixed(3)),
    }));

    return {
      minigameId: "mini_corrida_latas",
      faixaAtual: this._faixaAtual,
      cargaArrancada: this._cargaArrancada,
      arrancadaAtiva: this._arrancadaRestanteMs > 0,
      arrancadaRestanteMs: this._arrancadaRestanteMs,
      atordoadoMs: this._atordoadoMs,
      faseMoto: this._faseMoto,
      alertaMotoRestanteMs: this._alertaMotoRestanteMs,
      motoProgressoX: Number(this._motoProgressoX.toFixed(3)),
      rivalProgressoX: Number(this._rivalProgressoX.toFixed(3)),
      itens,
      latasColetadas: this._latasColetadas,
      tampinhasColetadas: this._tampinhasColetadas,
      sustosLevados: this._sustosLevados,
      esquivasSeguras: this._esquivasSeguras,
      houveAtropelamento: false,
    };
  }

  protected override criarBonusPreLuta(rank: RankMinigame): BonusPreLuta {
    if (rank === "S") {
      return {
        origemId: "mini_corrida_latas",
        rankOrigem: "S",
        nome: "Pata Ligeira (Rank S)",
        descricaoFelina: "+1 Ponto de Garra no Esquadrão inteiro + Pelo Blindado (1 turno) no Líder!",
        descricaoHumana: "Todo o grupo começa aquecido (+1 Garra) e o líder ganha proteção extra!",
        pontosGarraExtras: { escopo: "esquadrao", quantidade: 1 },
        escudoPeloTurnos: { escopo: "lider", turnosEfetivos: 1 },
      };
    }
    if (rank === "A") {
      return {
        origemId: "mini_corrida_latas",
        rankOrigem: "A",
        nome: "Pata Ligeira (Rank A)",
        descricaoFelina: "+1 Ponto de Garra inicial na Infantaria!",
        descricaoHumana: "A linha de frente começa animada com +1 Ponto de Garra.",
        pontosGarraExtras: { escopo: "infantaria", quantidade: 1 },
      };
    }
    return {
      origemId: "mini_corrida_latas",
      rankOrigem: "B",
      nome: "Pata Ligeira (Rank B)",
      descricaoFelina: "+1 Ponto de Garra inicial no Líder!",
      descricaoHumana: "O líder já entra na briga com +1 Ponto de Garra.",
      pontosGarraExtras: { escopo: "lider", quantidade: 1 },
    };
  }

  /**
   * Reação cômica 100% não-letal à buzina: arrepio + salto instantâneo pro Muro Seguro (`faixa 0`),
   * quebra de combo e `0,8s` de recuperação. Jamais há atropelamento ou perda de HP.
   */
  private reagirAoSusto(): EventoMinigame {
    this._faixaAtual = 0;
    this._atordoadoMs = CorridaLatasMinigame.DURACAO_ATORDOADO_MS;
    this._sustosLevados += 1;
    this.registrarErro(0);

    return this.criarEvento(
      "susto_buzina",
      0,
      "ARREPIO SUPREMO! A buzina do Monstro de Ferro fez o gato saltar de primeira pro Muro Seguro! Combo zerado!",
      "Susto com a buzina! O gato pulou pro muro todo arrepiado antes da moto sequer passar na rua.",
      "sfx_buzina_susto"
    );
  }

  private gerarProximoItem(): void {
    this._contadorItens += 1;
    const ehTampinha = this._contadorItens % 4 === 0;
    const padraoFaixas: readonly (0 | 1 | 2)[] = [1, 2, 0, 2, 1, 2, 1, 0];
    const indiceBase = (this._contadorItens - 1) % padraoFaixas.length;
    const jitter = this.gerarAleatorio() > 0.72 ? 1 : 0;
    const faixaBase = padraoFaixas[indiceBase] ?? 1;
    const faixa: 0 | 1 | 2 = ehTampinha
      ? ((this._contadorItens % 8 === 0 ? 2 : 1) as 1 | 2)
      : (((faixaBase + jitter) % 3) as 0 | 1 | 2);

    this._itens.push({
      id: this._contadorItens,
      tipo: ehTampinha ? "tampinha_dourada" : "lata",
      faixa,
      progressoX: 1.0,
    });
  }
}
