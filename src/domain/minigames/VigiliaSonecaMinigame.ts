import { AvaliadorJanelaTiming } from "./AvaliadorJanelaTiming";
import { MinigameBairro } from "./MinigameBairro";
import type {
  BonusPreLuta,
  ComandoMinigame,
  EventoMinigame,
  OndaSonoAtiva,
  OpcoesMinigame,
  RankMinigame,
  SnapshotVigiliaSoneca,
} from "./MinigameTypes";

interface OndaSonoInterna {
  readonly id: number;
  readonly faixa: 0 | 1 | 2;
  readonly tipo: "novelo" | "borboleta";
  progresso: number;
}

/**
 * Minigame 3 (`area_gramada`): **Vigília da Soneca** (*Luta Contra o Sono no Cinema* — *Like a Dragon*).
 * Barra de Alerta (`0–100%`, inicia em `80%`) drena continuamente; ondas do sono (ovelhinhas de novelo)
 * avançam em 3 faixas (`Esq / Centro / Dir`). Acertar recupera `+12%` Alerta; borboleta bônus dá `+150`
 * e `+10%` Alerta. Alerta `0%` encerra cedo (gato capota ronronando — sem Game Over punitivo).
 */
export class VigiliaSonecaMinigame extends MinigameBairro {
  public static readonly DURACAO_MS = 30_000;
  public static readonly LIMIAR_RANK_A = 1100;
  public static readonly LIMIAR_RANK_S = 1900;
  public static readonly TITULO_RANK_S = "Insoníaco Solar";

  private static readonly ALERTA_INICIAL = 80;
  private static readonly DRENO_ALERTA_POR_SEGUNDO = 3.2;
  private static readonly INTERVALO_ONDA_MS = 1400;
  private static readonly DURACAO_VIAGEM_ONDA_MS = 1800;
  private static readonly PONTO_IDEAL_REACAO = 0.8;

  private readonly _avaliador: AvaliadorJanelaTiming;
  private _alerta: number = VigiliaSonecaMinigame.ALERTA_INICIAL;
  private _capotou: boolean = false;
  private _acumuladorSpawnMs: number = 0;
  private _contadorOndas: number = 0;
  private _ondas: OndaSonoInterna[] = [];
  private _novelosEspantados: number = 0;
  private _borboletasCapturadas: number = 0;

  constructor(opcoes: OpcoesMinigame = {}) {
    super({
      id: "mini_vigilia_soneca",
      terreno: "area_gramada",
      duracaoTotalMs: VigiliaSonecaMinigame.DURACAO_MS,
      limiarRankA: VigiliaSonecaMinigame.LIMIAR_RANK_A,
      limiarRankS: VigiliaSonecaMinigame.LIMIAR_RANK_S,
      tituloRankS: VigiliaSonecaMinigame.TITULO_RANK_S,
      opcoes,
    });
    this._avaliador = new AvaliadorJanelaTiming(0.14, 0.36);
  }

  protected override aoIniciar(): EventoMinigame[] {
    this._alerta = VigiliaSonecaMinigame.ALERTA_INICIAL;
    this._capotou = false;
    this._acumuladorSpawnMs = 950;
    this._contadorOndas = 0;
    this._ondas = [];
    this._novelosEspantados = 0;
    this._borboletasCapturadas = 0;
    return [];
  }

  protected override aoAvancarTempo(deltaMs: number): EventoMinigame[] {
    const eventos: EventoMinigame[] = [];

    // 1) Dreno contínuo de Alerta no sol quentinho
    this._alerta = Math.max(
      0,
      this._alerta - VigiliaSonecaMinigame.DRENO_ALERTA_POR_SEGUNDO * (deltaMs / 1000)
    );

    // 2) Spawn determinístico de ondas de novelos e borboletas
    this._acumuladorSpawnMs += deltaMs;
    while (this._acumuladorSpawnMs >= VigiliaSonecaMinigame.INTERVALO_ONDA_MS) {
      this._acumuladorSpawnMs -= VigiliaSonecaMinigame.INTERVALO_ONDA_MS;
      this.gerarProximaOnda();
    }

    // 3) Avanço das ondas
    const passo = deltaMs / VigiliaSonecaMinigame.DURACAO_VIAGEM_ONDA_MS;
    const ativas: OndaSonoInterna[] = [];

    for (const onda of this._ondas) {
      onda.progresso += passo;
      if (onda.progresso >= 1) {
        if (onda.tipo === "novelo") {
          this._alerta = Math.max(0, this._alerta - 22);
          this.registrarErro(0);
          eventos.push(
            this.criarEvento(
              "erro",
              0,
              "Zzz... Um Demônio do Torpor acertou em cheio! (-22% Alerta)",
              "Um bocejo forte bateu no sol quentinho... (-22% Alerta)",
              "sfx_ronco_sono"
            )
          );
        }
        continue;
      }
      ativas.push(onda);
    }

    this._ondas = ativas;
    this.definirCamadaEspecial(this._alerta < 35);

    if (this._alerta <= 0) {
      this._capotou = true;
      this.concluirAntecipadamente();
      eventos.push(
        this.criarEvento(
          "erro",
          0,
          "As pálpebras venceram a vigília! O herói sucumbiu ao ronrono eterno!",
          "O gato enrolou num bolinho no banco e capotou ronronando no sol!",
          "sfx_ronco_sono"
        )
      );
    }

    return eventos;
  }

  protected override aoProcessarComando(comando: ComandoMinigame): EventoMinigame[] {
    let faixaAlvo: 0 | 1 | 2 | null = null;
    if (comando === "faixa_0") {
      faixaAlvo = 0;
    } else if (comando === "faixa_1") {
      faixaAlvo = 1;
    } else if (comando === "faixa_2") {
      faixaAlvo = 2;
    } else if (comando === "acao_principal") {
      const maisProxima = this.encontrarOndaMaisProxima(null);
      faixaAlvo = maisProxima ? maisProxima.faixa : null;
    }

    if (faixaAlvo === null) {
      return [];
    }

    const alvo = this.encontrarOndaMaisProxima(faixaAlvo);
    if (!alvo || !this._avaliador.estaNaJanela(alvo.progresso, VigiliaSonecaMinigame.PONTO_IDEAL_REACAO)) {
      this.registrarErro(0);
      this._alerta = Math.max(0, this._alerta - 5);
      return [
        this.criarEvento(
          "erro",
          0,
          "Patada no vento! Mantenha o foco contra o torpor!",
          "Piscou fora de hora olhando pro nada!",
          "sfx_mini_erro"
        ),
      ];
    }

    // Remove onda acertada
    this._ondas = this._ondas.filter((o) => o.id !== alvo.id);

    if (alvo.tipo === "borboleta") {
      this._borboletasCapturadas += 1;
      this._alerta = Math.min(100, this._alerta + 10);
      const pts = this.registrarAcerto("perfeito", 150 + Math.min(this.combo, 8) * 10);
      this.definirCamadaEspecial(this._alerta < 35);
      return [
        this.criarEvento(
          "acerto_perfeito",
          pts,
          `Borboleta Dourada avistada! Instinto despertado! (+${pts}, +10% Alerta)`,
          `Uma borboleta distraiu o sono na hora certa! (+${pts}, +10% Alerta)`,
          "sfx_mini_hit_perfeito"
        ),
      ];
    }

    const qualidade = this._avaliador.avaliarPosicao(
      alvo.progresso,
      VigiliaSonecaMinigame.PONTO_IDEAL_REACAO
    );
    const tipoAcerto = qualidade === "perfeito" ? "perfeito" : "bom";
    const base = tipoAcerto === "perfeito" ? 130 : 90;
    const bonusCombo = Math.min(this.combo, 8) * (tipoAcerto === "perfeito" ? 12 : 8);
    const pts = this.registrarAcerto(tipoAcerto, base + bonusCombo);

    this._novelosEspantados += 1;
    this._alerta = Math.min(100, this._alerta + 12);
    this.definirCamadaEspecial(this._alerta < 35);

    return [
      this.criarEvento(
        tipoAcerto === "perfeito" ? "acerto_perfeito" : "acerto_bom",
        pts,
        tipoAcerto === "perfeito"
          ? `DEMÔNIO DO SONO BANIDO! Olhos arregalados! (+${pts})`
          : `Ovelhinha espantada! Vigília mantida! (+${pts})`,
        tipoAcerto === "perfeito"
          ? `Sacudiu as orelhas e espantou o sono direitinho! (+${pts})`
          : `Segurou o bocejo no banco da praça! (+${pts})`,
        tipoAcerto === "perfeito" ? "sfx_mini_hit_perfeito" : "sfx_mini_hit_bom"
      ),
    ];
  }

  protected override aoConcluir(): EventoMinigame[] {
    if (!this._capotou && this._alerta > 0) {
      const bonus = this.adicionarPontos(200);
      return [
        this.criarEvento(
          "combo_especial",
          bonus,
          `VIGÍLIA SOLAR COMPLETA! Resistiu ao sol da tarde inteira! (+${bonus})`,
          `Ficou acordado até o final sem capotar no banco! (+${bonus})`,
          "sfx_mini_combo_fever"
        ),
      ];
    }
    return [];
  }

  protected override obterSnapshotEspecifico(): SnapshotVigiliaSoneca {
    const ondas: OndaSonoAtiva[] = this._ondas.map((o) => ({
      id: o.id,
      faixa: o.faixa,
      tipo: o.tipo,
      progresso: Number(o.progresso.toFixed(3)),
    }));

    return {
      minigameId: "mini_vigilia_soneca",
      alertaPercentual: Math.round(this._alerta),
      palpebrasFechamento: Number((1 - this._alerta / 100).toFixed(3)),
      capotou: this._capotou,
      ondas,
      novelosEspantados: this._novelosEspantados,
      borboletasCapturadas: this._borboletasCapturadas,
    };
  }

  protected override criarBonusPreLuta(rank: RankMinigame): BonusPreLuta {
    if (rank === "S") {
      return {
        origemId: "mini_vigilia_soneca",
        rankOrigem: "S",
        nome: "Olho Vivo (Rank S)",
        descricaoFelina: "Restaura 100% do HP do esquadrão antes da próxima batalha!",
        descricaoHumana: "Grupo inteirinho descansado com 100% de energia!",
        curaPercentualEsquadrao: 1.0,
      };
    }
    if (rank === "A") {
      return {
        origemId: "mini_vigilia_soneca",
        rankOrigem: "A",
        nome: "Olho Vivo (Rank A)",
        descricaoFelina: "Restaura +50% do HP do esquadrão antes da próxima batalha!",
        descricaoHumana: "Recupera 50% da energia do grupo antes da luta.",
        curaPercentualEsquadrao: 0.5,
      };
    }
    return {
      origemId: "mini_vigilia_soneca",
      rankOrigem: "B",
      nome: "Olho Vivo (Rank B)",
      descricaoFelina: "Restaura +25% do HP do esquadrão antes da próxima batalha!",
      descricaoHumana: "Recupera 25% da energia do grupo antes da luta.",
      curaPercentualEsquadrao: 0.25,
    };
  }

  private gerarProximaOnda(): void {
    this._contadorOndas += 1;
    const ehBorboleta = this._contadorOndas % 5 === 0;
    const padrao: readonly (0 | 1 | 2)[] = [1, 0, 2, 1, 2, 0];
    const base = padrao[(this._contadorOndas - 1) % padrao.length] ?? 1;
    const desvio = this.gerarAleatorio() > 0.78 ? 1 : 0;
    const faixa = ((base + desvio) % 3) as 0 | 1 | 2;

    this._ondas.push({
      id: this._contadorOndas,
      faixa,
      tipo: ehBorboleta ? "borboleta" : "novelo",
      progresso: 0,
    });
  }

  private encontrarOndaMaisProxima(faixa: 0 | 1 | 2 | null): OndaSonoInterna | undefined {
    const candidatas =
      faixa === null ? this._ondas : this._ondas.filter((onda) => onda.faixa === faixa);
    let melhor: OndaSonoInterna | undefined;
    let menorDist = Infinity;

    for (const onda of candidatas) {
      const dist = Math.abs(onda.progresso - VigiliaSonecaMinigame.PONTO_IDEAL_REACAO);
      if (dist < menorDist) {
        menorDist = dist;
        melhor = onda;
      }
    }

    return melhor;
  }
}
