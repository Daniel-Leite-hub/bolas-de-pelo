import { ValidacaoDominioError } from "../exceptions";
import type { CodigoTerreno } from "../territories/TerrenoCidade";
import type { LentePercepcao } from "../types/CombateTypes";
import type { BarreiraProgressao } from "./BarreiraProgressao";
import type {
  AmostraTrilhaFilinha,
  DirecaoOverworld,
  EstadoBarreiraMapa,
  InteracaoDisponivel,
  PosicaoMembroFilinha,
  ProgressoMapaBairro,
  ResultadoMovimentoMapa,
  RetanguloColisao,
  SnapshotMapaBairro,
  Vetor2D,
} from "./MapaTypes";
import { PLANTA_BAIRRO_PADRAO, PlantaBairro } from "./PlantaBairro";
import type { PontoInteresseMapa } from "./PontoInteresseMapa";

export interface OpcoesExploracaoBairro {
  readonly planta?: PlantaBairro;
  readonly posicaoInicial?: Vetor2D;
  readonly direcaoInicial?: DirecaoOverworld;
  readonly tamanhoEsquadrao?: number;
}

/**
 * Motor POO puro de exploração top-down do Bairro (`2560×1440`, zero DOM/Canvas/Audio).
 * Encapsula posição do líder, direção 4-vias (`down/up/left/right`), histórico direcional
 * da filinha (*caterpillar* `1..4` gatos), resolução AABB contra muros e barreiras de Ato,
 * proximidade de interação, Viagem Rápida e *Fuga pra Varanda* (`R1`).
 */
export class ExploracaoBairro {
  public static readonly VELOCIDADE_CAMINHADA = 220;
  public static readonly MULTIPLICADOR_CORRIDA = 1.45;
  public static readonly MEIA_LARGURA_HITBOX = 16;
  public static readonly MEIA_ALTURA_HITBOX = 14;
  public static readonly ESPACAMENTO_FILINHA = 44;
  public static readonly PASSO_AMOSTRA_TRILHA = 4;
  public static readonly MAX_AMOSTRAS_TRILHA = 128;
  public static readonly DISTANCIA_CHEGADA_CLIQUE = 8;

  private readonly _planta: PlantaBairro;
  private _posicaoLider: Vetor2D;
  private _direcao: DirecaoOverworld;
  private _emMovimento: boolean = false;
  private _correndo: boolean = false;
  private _tamanhoEsquadrao: number;
  private _destinoClique: Vetor2D | null = null;
  private _trilhaFilinha: AmostraTrilhaFilinha[] = [];
  private _ultimoBloqueio: BarreiraProgressao | null = null;

  constructor(opcoes: OpcoesExploracaoBairro = {}) {
    this._planta = opcoes.planta ?? PLANTA_BAIRRO_PADRAO;
    this._posicaoLider = this.clampedAoMundo(
      opcoes.posicaoInicial ?? PlantaBairro.PONTO_SPAWN_VARANDA
    );
    this._direcao = opcoes.direcaoInicial ?? "down";
    this._tamanhoEsquadrao = this.clampedTamanhoEsquadrao(opcoes.tamanhoEsquadrao ?? 1);
    this.reiniciarTrilhaNaPosicaoAtual();
  }

  public get planta(): PlantaBairro {
    return this._planta;
  }

  public get posicaoLider(): Vetor2D {
    return { ...this._posicaoLider };
  }

  public get direcao(): DirecaoOverworld {
    return this._direcao;
  }

  public get emMovimento(): boolean {
    return this._emMovimento;
  }

  public get correndo(): boolean {
    return this._correndo;
  }

  public get tamanhoEsquadrao(): number {
    return this._tamanhoEsquadrao;
  }

  public get destinoClique(): Vetor2D | null {
    return this._destinoClique ? { ...this._destinoClique } : null;
  }

  public get trilhaFilinha(): readonly AmostraTrilhaFilinha[] {
    return this._trilhaFilinha.map((amostra) => ({ ...amostra }));
  }

  public get ultimoBloqueio(): BarreiraProgressao | null {
    return this._ultimoBloqueio;
  }

  public obterSetorAtual(): CodigoTerreno {
    return this._planta.identificarSetor(this._posicaoLider);
  }

  public definirTamanhoEsquadrao(quantidade: number): void {
    this._tamanhoEsquadrao = this.clampedTamanhoEsquadrao(quantidade);
  }

  public pararMovimento(): void {
    this._emMovimento = false;
    this._correndo = false;
  }

  public definirDestinoClique(destino: Vetor2D | null): void {
    this._destinoClique = destino ? this.clampedAoMundo(destino) : null;
    if (!this._destinoClique) {
      this._emMovimento = false;
    }
  }

  /**
   * Move o líder segundo um vetor direcional `(dx, dy)` com resolução AABB separada por eixo
   * (deslize suave em paredes), atualizando direção 4-vias e a trilha direcional da filinha.
   */
  public moverPorVetor(
    dx: number,
    dy: number,
    deltaSegundos: number,
    progresso: ProgressoMapaBairro,
    correndo = false
  ): ResultadoMovimentoMapa {
    if (!Number.isFinite(deltaSegundos) || deltaSegundos <= 0) {
      this._emMovimento = false;
      this._correndo = false;
      return {
        posicao: this.posicaoLider,
        direcao: this._direcao,
        moveu: false,
        setorAtual: this.obterSetorAtual(),
        mudouSetor: false,
      };
    }

    const magnitude = Math.hypot(dx, dy);
    if (magnitude <= 1e-6) {
      this._emMovimento = false;
      this._correndo = false;
      return {
        posicao: this.posicaoLider,
        direcao: this._direcao,
        moveu: false,
        setorAtual: this.obterSetorAtual(),
        mudouSetor: false,
      };
    }

    const nx = dx / magnitude;
    const ny = dy / magnitude;
    this._direcao = this.calcularDirecao(nx, ny);
    this._correndo = correndo;

    const velocidade =
      ExploracaoBairro.VELOCIDADE_CAMINHADA *
      (correndo ? ExploracaoBairro.MULTIPLICADOR_CORRIDA : 1);
    const passoX = nx * velocidade * deltaSegundos;
    const passoY = ny * velocidade * deltaSegundos;

    const setorAntes = this.obterSetorAtual();
    const posAntes = { ...this._posicaoLider };
    let barreiraHit: BarreiraProgressao | null = null;

    // Resolve X em subpassos curtos (<= 12px) para impedir tunneling em barreiras finas
    const distanciaTotal = Math.hypot(passoX, passoY);
    const subpassos = Math.max(1, Math.ceil(distanciaTotal / 12));
    const subX = passoX / subpassos;
    const subY = passoY / subpassos;

    for (let i = 0; i < subpassos; i++) {
      if (Math.abs(subX) > 1e-6) {
        const candidatoX = this.clampedAoMundo({
          x: this._posicaoLider.x + subX,
          y: this._posicaoLider.y,
        });
        const colisaoX = this.verificarColisao(candidatoX, progresso);
        if (!colisaoX.colidiu) {
          this._posicaoLider = candidatoX;
        } else if (colisaoX.barreira && !barreiraHit) {
          barreiraHit = colisaoX.barreira;
        }
      }

      if (Math.abs(subY) > 1e-6) {
        const candidatoY = this.clampedAoMundo({
          x: this._posicaoLider.x,
          y: this._posicaoLider.y + subY,
        });
        const colisaoY = this.verificarColisao(candidatoY, progresso);
        if (!colisaoY.colidiu) {
          this._posicaoLider = candidatoY;
        } else if (colisaoY.barreira && !barreiraHit) {
          barreiraHit = colisaoY.barreira;
        }
      }

      this.registrarAmostraTrilhaSeNecessario();
    }

    const moveu =
      Math.hypot(this._posicaoLider.x - posAntes.x, this._posicaoLider.y - posAntes.y) > 0.01;
    this._emMovimento = moveu;
    this._ultimoBloqueio = barreiraHit;

    const setorDepois = this.obterSetorAtual();
    const resultadoBase: ResultadoMovimentoMapa = {
      posicao: this.posicaoLider,
      direcao: this._direcao,
      moveu,
      setorAtual: setorDepois,
      mudouSetor: setorDepois !== setorAntes,
    };

    if (barreiraHit) {
      return {
        ...resultadoBase,
        barreiraBloqueadora: barreiraHit.obterEstado(progresso),
      };
    }

    return resultadoBase;
  }

  /**
   * Avança a navegação acessível de **clique-para-andar** rumo ao `_destinoClique` ativo.
   */
  public avancarCliqueParaAndar(
    deltaSegundos: number,
    progresso: ProgressoMapaBairro,
    correndo = false
  ): ResultadoMovimentoMapa {
    if (!this._destinoClique) {
      this._emMovimento = false;
      this._correndo = false;
      return {
        posicao: this.posicaoLider,
        direcao: this._direcao,
        moveu: false,
        setorAtual: this.obterSetorAtual(),
        mudouSetor: false,
      };
    }

    const dx = this._destinoClique.x - this._posicaoLider.x;
    const dy = this._destinoClique.y - this._posicaoLider.y;
    const distancia = Math.hypot(dx, dy);

    if (distancia <= ExploracaoBairro.DISTANCIA_CHEGADA_CLIQUE) {
      this._destinoClique = null;
      this._emMovimento = false;
      this._correndo = false;
      return {
        posicao: this.posicaoLider,
        direcao: this._direcao,
        moveu: false,
        setorAtual: this.obterSetorAtual(),
        mudouSetor: false,
      };
    }

    const resultado = this.moverPorVetor(dx, dy, deltaSegundos, progresso, correndo);
    const novaDist = this._destinoClique
      ? Math.hypot(
          this._destinoClique.x - this._posicaoLider.x,
          this._destinoClique.y - this._posicaoLider.y
        )
      : 0;

    if (!resultado.moveu || novaDist <= ExploracaoBairro.DISTANCIA_CHEGADA_CLIQUE) {
      this._destinoClique = null;
    }

    return resultado;
  }

  /**
   * Teletransporta a filinha para o ponto de chegada de Viagem Rápida (`Tab`) de um setor
   * **já desbloqueado** pelo progresso atual, lançando `ValidacaoDominioError` caso bloqueado.
   */
  public teletransportarViagemRapida(
    terreno: CodigoTerreno,
    progresso: ProgressoMapaBairro
  ): Vetor2D {
    if (!this._planta.setorEstaDesbloqueado(terreno, progresso)) {
      throw new ValidacaoDominioError(
        `O setor "${this._planta.obterNomeSetor(terreno, "humana")}" ainda não foi desbloqueado para Viagem Rápida.`
      );
    }

    this._posicaoLider = this.clampedAoMundo(this._planta.obterPontoViagemRapida(terreno));
    this._direcao = "down";
    this._emMovimento = false;
    this._correndo = false;
    this._destinoClique = null;
    this._ultimoBloqueio = null;
    this.reiniciarTrilhaNaPosicaoAtual();
    return this.posicaoLider;
  }

  /**
   * Executa a **Fuga pra Varanda** após derrota em qualquer Ato:
   * retorna a filinha instantaneamente para `R1` (*Varanda do Rei Ronrom I*).
   */
  public executarFugaParaVaranda(): Vetor2D {
    this._posicaoLider = { ...PlantaBairro.PONTO_SPAWN_VARANDA };
    this._direcao = "down";
    this._emMovimento = false;
    this._correndo = false;
    this._destinoClique = null;
    this._ultimoBloqueio = null;
    this.reiniciarTrilhaNaPosicaoAtual();
    return this.posicaoLider;
  }

  /**
   * Calcula as posições e direções 4-vias dos `1..4` gatos em filinha (*caterpillar*),
   * seguindo exatamente o histórico caminhável do Líder para virar nas esquinas sem enrosco.
   */
  public obterPosicoesFilinha(quantidadeMembros = this._tamanhoEsquadrao): readonly PosicaoMembroFilinha[] {
    const total = this.clampedTamanhoEsquadrao(quantidadeMembros);
    const resultado: PosicaoMembroFilinha[] = [
      {
        indice: 0,
        x: this._posicaoLider.x,
        y: this._posicaoLider.y,
        direcao: this._direcao,
        emMovimento: this._emMovimento,
      },
    ];

    for (let i = 1; i < total; i++) {
      const distanciaAlvo = i * ExploracaoBairro.ESPACAMENTO_FILINHA;
      const amostra = this.amostrarTrilhaPorDistancia(distanciaAlvo);
      resultado.push({
        indice: i,
        x: amostra.x,
        y: amostra.y,
        direcao: amostra.direcao,
        emMovimento: this._emMovimento,
      });
    }

    return resultado;
  }

  /**
   * Lista todas as interações ativas ao alcance do Líder, ordenadas da mais próxima à mais distante.
   */
  public listarInteracoesProximas(
    progresso: ProgressoMapaBairro,
    lente: LentePercepcao
  ): readonly InteracaoDisponivel[] {
    const proximas: InteracaoDisponivel[] = [];

    for (const ponto of this._planta.listarPontosAtivos(progresso)) {
      if (!ponto.estaAoAlcance(this._posicaoLider)) {
        continue;
      }
      proximas.push(this.montarInteracao(ponto, lente));
    }

    proximas.sort((a, b) => a.distancia - b.distancia);
    return proximas;
  }

  public obterInteracaoProxima(
    progresso: ProgressoMapaBairro,
    lente: LentePercepcao
  ): InteracaoDisponivel | null {
    return this.listarInteracoesProximas(progresso, lente)[0] ?? null;
  }

  public obterEstadoBarreiras(progresso: ProgressoMapaBairro): readonly EstadoBarreiraMapa[] {
    return this._planta.barreiras.map((barreira) => barreira.obterEstado(progresso));
  }

  public obterSnapshot(
    progresso: ProgressoMapaBairro,
    lente: LentePercepcao
  ): SnapshotMapaBairro {
    const setorAtual = this.obterSetorAtual();
    return {
      larguraMundo: PlantaBairro.LARGURA_MUNDO,
      alturaMundo: PlantaBairro.ALTURA_MUNDO,
      posicaoLider: this.posicaoLider,
      direcao: this._direcao,
      emMovimento: this._emMovimento,
      correndo: this._correndo,
      setorAtual,
      nomeSetorAtual: this._planta.obterNomeSetor(setorAtual, lente),
      lente,
      filinha: this.obterPosicoesFilinha(),
      destinoClique: this.destinoClique,
      interacaoProxima: this.obterInteracaoProxima(progresso, lente),
      barreiras: this.obterEstadoBarreiras(progresso),
      setoresDesbloqueados: this._planta.listarSetoresDesbloqueados(progresso),
    };
  }

  private montarInteracao(
    ponto: PontoInteresseMapa,
    lente: LentePercepcao
  ): InteracaoDisponivel {
    const base: InteracaoDisponivel = {
      pontoId: ponto.id,
      tipo: ponto.tipo,
      setor: ponto.setor,
      distancia: Number(ponto.calcularDistancia(this._posicaoLider).toFixed(2)),
      rotuloFelino: ponto.rotuloFelino,
      rotuloHumano: ponto.rotuloHumano,
      rotuloAtual: ponto.obterRotulo(lente),
      npcIds: ponto.npcIds,
    };

    return {
      ...base,
      ...(ponto.atoNumero !== undefined ? { atoNumero: ponto.atoNumero } : {}),
      ...(ponto.minigameId !== undefined ? { minigameId: ponto.minigameId } : {}),
      ...(ponto.missaoSecundariaId !== undefined
        ? { missaoSecundariaId: ponto.missaoSecundariaId }
        : {}),
    };
  }

  private verificarColisao(
    centro: Vetor2D,
    progresso: ProgressoMapaBairro
  ): { readonly colidiu: boolean; readonly barreira?: BarreiraProgressao } {
    const hitbox: RetanguloColisao = {
      x0: centro.x - ExploracaoBairro.MEIA_LARGURA_HITBOX,
      y0: centro.y - ExploracaoBairro.MEIA_ALTURA_HITBOX,
      x1: centro.x + ExploracaoBairro.MEIA_LARGURA_HITBOX,
      y1: centro.y + ExploracaoBairro.MEIA_ALTURA_HITBOX,
    };

    // Checa barreiras de progressão primeiro para reportar feedback cômico específico ao jogador
    for (const barreira of this._planta.barreiras) {
      if (barreira.estaBloqueada(progresso) && this.sobrepoeAABB(hitbox, barreira.retangulo)) {
        return { colidiu: true, barreira };
      }
    }

    for (const parede of this._planta.colisoesEstaticas) {
      if (this.sobrepoeAABB(hitbox, parede)) {
        return { colidiu: true };
      }
    }

    return { colidiu: false };
  }

  private sobrepoeAABB(a: RetanguloColisao, b: RetanguloColisao): boolean {
    return a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0;
  }

  private calcularDirecao(nx: number, ny: number): DirecaoOverworld {
    if (Math.abs(nx) >= Math.abs(ny)) {
      return nx >= 0 ? "right" : "left";
    }
    return ny >= 0 ? "down" : "up";
  }

  private registrarAmostraTrilhaSeNecessario(): void {
    const cabeca = this._trilhaFilinha[0];
    if (!cabeca) {
      this._trilhaFilinha.unshift({
        x: this._posicaoLider.x,
        y: this._posicaoLider.y,
        direcao: this._direcao,
      });
      return;
    }

    const dist = Math.hypot(this._posicaoLider.x - cabeca.x, this._posicaoLider.y - cabeca.y);
    if (dist >= ExploracaoBairro.PASSO_AMOSTRA_TRILHA) {
      this._trilhaFilinha.unshift({
        x: this._posicaoLider.x,
        y: this._posicaoLider.y,
        direcao: this._direcao,
      });
      if (this._trilhaFilinha.length > ExploracaoBairro.MAX_AMOSTRAS_TRILHA) {
        this._trilhaFilinha.length = ExploracaoBairro.MAX_AMOSTRAS_TRILHA;
      }
    }
  }

  private reiniciarTrilhaNaPosicaoAtual(): void {
    this._trilhaFilinha = [
      {
        x: this._posicaoLider.x,
        y: this._posicaoLider.y,
        direcao: this._direcao,
      },
    ];
  }

  private amostrarTrilhaPorDistancia(distanciaAlvo: number): AmostraTrilhaFilinha {
    let acumulada = 0;
    let anterior: AmostraTrilhaFilinha = {
      x: this._posicaoLider.x,
      y: this._posicaoLider.y,
      direcao: this._direcao,
    };

    for (let i = 0; i < this._trilhaFilinha.length; i++) {
      const atual = this._trilhaFilinha[i]!;
      const segmento = Math.hypot(atual.x - anterior.x, atual.y - anterior.y);
      if (acumulada + segmento >= distanciaAlvo && segmento > 1e-6) {
        const t = (distanciaAlvo - acumulada) / segmento;
        return {
          x: anterior.x + (atual.x - anterior.x) * t,
          y: anterior.y + (atual.y - anterior.y) * t,
          direcao: atual.direcao,
        };
      }
      acumulada += segmento;
      anterior = atual;
    }

    return anterior;
  }

  private clampedAoMundo(posicao: Vetor2D): Vetor2D {
    return {
      x: Math.max(
        ExploracaoBairro.MEIA_LARGURA_HITBOX,
        Math.min(PlantaBairro.LARGURA_MUNDO - ExploracaoBairro.MEIA_LARGURA_HITBOX, posicao.x)
      ),
      y: Math.max(
        ExploracaoBairro.MEIA_ALTURA_HITBOX,
        Math.min(PlantaBairro.ALTURA_MUNDO - ExploracaoBairro.MEIA_ALTURA_HITBOX, posicao.y)
      ),
    };
  }

  private clampedTamanhoEsquadrao(quantidade: number): number {
    if (!Number.isFinite(quantidade)) {
      return 1;
    }
    return Math.max(1, Math.min(4, Math.trunc(quantidade)));
  }
}
