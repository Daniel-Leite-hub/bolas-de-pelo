import { EfeitoStatus, EscudoPeloEffect, FuriaEffect } from "../effects";
import {
  BatalhaInvalidaError,
  EnergiaInsuficienteError,
  JogadorDerrotadoError,
} from "../exceptions";
import type { CodigoNpc } from "../narrative/DialogoTypes";
import type {
  AlcanceAtaque,
  CodigoEstrategiaIA,
  CodigoJobGato,
  EventoCombate,
  GeradorAleatorio,
  IndicadorCargasGato,
  ModificadorCombateTerritorio,
  OpcoesDano,
  PosicaoFormacao,
  ResultadoDano,
} from "../types/CombateTypes";
import { RACAS_GATO, RacaGato } from "./RacaGato";

export interface PropsGato {
  readonly id: number;
  readonly nome: string;
  readonly raca?: RacaGato;
  readonly codigoJob?: CodigoJobGato;
  readonly alcance?: AlcanceAtaque;
  readonly posicaoInicial?: PosicaoFormacao;
  readonly ajusteVidaMaxima?: number;
  readonly ajusteForca?: number;
  readonly ajusteDefesa?: number;
  readonly ajusteVelocidade?: number;
  readonly ajusteFurtividade?: number;
  readonly ajusteInteligencia?: number;
  readonly ajustePontosIniciais?: number;
  readonly ajustePontosMaximos?: number;
  readonly apelidoGangue?: string;
  readonly spriteId?: string;
  readonly npcId?: CodigoNpc;
  readonly geradorAleatorio?: GeradorAleatorio;
}

export interface BonusReliquia {
  readonly vidaMaxima?: number;
  readonly forca?: number;
  readonly defesa?: number;
  readonly velocidade?: number;
  readonly furtividade?: number;
  readonly inteligencia?: number;
  readonly pontosHabilidadeIniciais?: number;
  readonly pontosHabilidadeMaximos?: number;
}

/**
 * Memento imutável usado para restaurar o estado pré-treino do esquadrão em combates
 * opcionais amigáveis (ex.: `side_grama_desforra_varal`) sem expor `set vida`.
 */
export interface SnapshotEstadoTreinoGato {
  readonly vida: number;
  readonly pontosHabilidade: number;
  readonly posicao: PosicaoFormacao;
}

/**
 * Superclasse abstrata que evolui o `Jogador` do baseline para uma paródia/homenagem
 * aos JRPGs estrelada por gatos de bairro.
 *
 * Os 7 atributos iniciais e a peculiaridade racial (bônus + fraqueza cômica estilo Sakurai)
 * vêm da `RacaGato` composta, enquanto cada um dos 6 Jobs (subclasses) define uma
 * mecânica exclusiva sem sobreposição.
 */
export abstract class Gato {
  public static readonly GANHO_PONTOS_ATAQUE = 1;
  public static readonly GANHO_PONTOS_AFIAR_GARRAS = 2;
  public static readonly GANHO_PONTOS_COCHILO_DA_TARDE = 3;
  public static readonly FATOR_DEFESA_LINEAR = 0.35;

  private readonly _id: number;
  private _nome: string;
  private _apelidoGangue: string;
  private readonly _raca: RacaGato;
  private readonly _codigoJob: CodigoJobGato | null;
  private readonly _atributosBase: Required<BonusReliquia>;
  private _bonusReliquiasAplicados: BonusReliquia[] = [];
  private _excessoDanoReliquia: number = 0;
  private _vidaMaxima: number;
  private _vida: number;
  private _pontosHabilidadeIniciais: number;
  private _pontosHabilidadeMaximos: number;
  private _pontosHabilidade: number;
  private _forca: number;
  private _defesa: number;
  private _velocidade: number;
  private _furtividade: number;
  private _inteligencia: number;
  private _efeitos: EfeitoStatus[] = [];
  private _vitorias: number = 0;
  private readonly _alcance: AlcanceAtaque;
  private _posicao: PosicaoFormacao;
  private readonly _spriteId: string;
  private readonly _npcId: CodigoNpc | null;
  private readonly _geradorAleatorio: GeradorAleatorio;
  private _jaAtacouNaBatalha: boolean = false;

  protected constructor(props: PropsGato) {
    this._id = props.id;
    this._nome = props.nome.trim() || `Gato #${props.id}`;
    this._apelidoGangue = props.apelidoGangue?.trim() || "Gatos Sem Coleira";
    this._raca = props.raca ?? RACAS_GATO.vira_lata;
    this._codigoJob = props.codigoJob ?? null;

    // Blindagem de domínio: impede instanciar qualquer combinação Raça × Classe proibida
    if (this._codigoJob !== null) {
      this._raca.validarClassePermitida(this._codigoJob);
    }

    this._vidaMaxima = Math.max(1, Math.round(this._raca.vidaBase + (props.ajusteVidaMaxima ?? 0)));
    this._vida = this._vidaMaxima;
    this._pontosHabilidadeMaximos = Math.max(
      1,
      Math.floor(this._raca.pontosMaximos + (props.ajustePontosMaximos ?? 0))
    );
    this._pontosHabilidadeIniciais = Math.min(
      this._pontosHabilidadeMaximos,
      Math.max(0, Math.floor(this._raca.pontosIniciais + (props.ajustePontosIniciais ?? 0)))
    );
    this._pontosHabilidade = this._pontosHabilidadeIniciais;

    this._forca = Math.max(1, Math.round(this._raca.forcaBase + (props.ajusteForca ?? 0)));
    this._defesa = Math.max(0, Math.round(this._raca.defesaBase + (props.ajusteDefesa ?? 0)));
    this._velocidade = Math.max(
      1,
      Math.round(this._raca.velocidadeBase + (props.ajusteVelocidade ?? 0))
    );
    this._furtividade = Math.max(
      1,
      Math.round(this._raca.furtividadeBase + (props.ajusteFurtividade ?? 0))
    );
    this._inteligencia = Math.max(
      1,
      Math.round(this._raca.inteligenciaBase + (props.ajusteInteligencia ?? 0))
    );

    this._atributosBase = {
      vidaMaxima: this._vidaMaxima,
      forca: this._forca,
      defesa: this._defesa,
      velocidade: this._velocidade,
      furtividade: this._furtividade,
      inteligencia: this._inteligencia,
      pontosHabilidadeIniciais: this._pontosHabilidadeIniciais,
      pontosHabilidadeMaximos: this._pontosHabilidadeMaximos,
    };

    this._alcance = props.alcance ?? "corpo_a_corpo";
    this._posicao =
      props.posicaoInicial ?? (this._alcance === "distancia" ? "retaguarda" : "infantaria");
    this._spriteId = props.spriteId ?? "padrao";
    this._npcId = props.npcId ?? null;
    this._geradorAleatorio = props.geradorAleatorio ?? Math.random;
  }

  public get id(): number {
    return this._id;
  }

  public get raca(): RacaGato {
    return this._raca;
  }

  public get nome(): string {
    return this._nome;
  }

  public set nome(novoNome: string) {
    const limpo = novoNome.trim();
    if (limpo.length > 0) {
      this._nome = limpo;
    }
  }

  public get apelidoGangue(): string {
    return this._apelidoGangue;
  }

  public set apelidoGangue(novoApelido: string) {
    const limpo = novoApelido.trim();
    if (limpo.length > 0) {
      this._apelidoGangue = limpo;
    }
  }

  public get vida(): number {
    return this._vida;
  }

  public get vidaMaxima(): number {
    return this._vidaMaxima;
  }

  public get pontosHabilidade(): number {
    return this._pontosHabilidade;
  }

  public get pontosHabilidadeMaximos(): number {
    return this._pontosHabilidadeMaximos;
  }

  public get forca(): number {
    return this._forca;
  }

  /** Alias de compatibilidade conceitual com o atributo `forcaAtaque` do baseline. */
  public get forcaAtaque(): number {
    return this._forca;
  }

  public get defesa(): number {
    return this._defesa;
  }

  public get velocidade(): number {
    return this._velocidade;
  }

  public get furtividade(): number {
    return this._furtividade;
  }

  public get inteligencia(): number {
    return this._inteligencia;
  }

  public get pontosHabilidadeIniciais(): number {
    return this._pontosHabilidadeIniciais;
  }

  public get atributosBase(): Readonly<Required<BonusReliquia>> {
    return { ...this._atributosBase };
  }

  public get efeitos(): readonly EfeitoStatus[] {
    return [...this._efeitos];
  }

  public get vitorias(): number {
    return this._vitorias;
  }

  public get alcance(): AlcanceAtaque {
    return this._alcance;
  }

  public get posicao(): PosicaoFormacao {
    return this._posicao;
  }

  public set posicao(novaPosicao: PosicaoFormacao) {
    this._posicao = novaPosicao;
  }

  public get posicaoPreferida(): PosicaoFormacao {
    return this._alcance === "distancia" ? "retaguarda" : "infantaria";
  }

  public get spriteId(): string {
    return this._spriteId;
  }

  /**
   * Identificador canônico opcional de NPC narrativo (ex.: `"npc_bolinha"`, `"npc_don_bigode"`),
   * permitindo que a UI resolva bark lines sem heurísticas frágeis sobre `gato.nome`.
   */
  public get npcId(): CodigoNpc | null {
    return this._npcId;
  }

  public get codigoJob(): CodigoJobGato | null {
    return this._codigoJob;
  }

  /**
   * Identificador visual único combinando Raça + Classe (ex.: `"vira-lata-guerreiro-poste"`),
   * cobrindo exatamente as 13 combinações válidas + `"don-bigode"` para o Chefão.
   */
  public get spriteVarianteId(): string {
    if (this._codigoJob === null) {
      return this._spriteId;
    }
    return `${this._raca.codigo.replace(/_/g, "-")}-${this._spriteId}`;
  }

  /**
   * Getter polimórfico de cargas especiais (ex.: Tampa de Lata / Sachês de Atum),
   * eliminando a necessidade de `instanceof` na UI de batalha (`09`).
   */
  public get indicadorCargas(): IndicadorCargasGato | null {
    return null;
  }

  /**
   * Indica polimorficamente se a Habilidade Especial aceita aliados como alvo (ex.: `SacerdoteDoSache`).
   */
  public get especialAceitaAliado(): boolean {
    return false;
  }

  /**
   * Indica se o gato já possui Pontos de Garra suficientes para acionar sua Habilidade Especial.
   */
  public get especialPronto(): boolean {
    return this._pontosHabilidade >= this.custoPontosEspecial;
  }

  /**
   * Gancho polimórfico para Telegraphing especial na Lente Humana (ex.: *Carga do Rei* em `GatoChefe`).
   */
  public obterAlertaEspecialTelegraph(): string | null {
    return null;
  }

  /**
   * Peso de ameaça polimórfico consultado pela IA ao priorizar alvos (ex.: curandeiros),
   * eliminando checagens `instanceof` em `EstrategiaIA` (Open/Closed Principle).
   */
  public get prioridadeAlvoIA(): number {
    return 0;
  }

  /**
   * Estratégia de IA padrão recomendada para esta classe de gato (Open/Closed Principle).
   */
  public get estrategiaIASugerida(): CodigoEstrategiaIA {
    return "tatica";
  }

  /**
   * Indica polimorficamente se este gato deve priorizar `Afiar Garras` para recarregar
   * cargas defensivas próprias (ex.: `FortalezaDeLata` com Tampa de Lata baixa).
   */
  public precisaReforcarDefesa(_limiarCargas: number = 0): boolean {
    return false;
  }

  /**
   * Seleciona polimorficamente um alvo preferencial para a Habilidade Especial na IA Tática
   * (ex.: quebra-escudo, caça à retaguarda, aplicação de debuff), sem `instanceof`.
   */
  public selecionarAlvoPreferencialEspecial(_alvosValidos: readonly Gato[]): Gato | undefined {
    return undefined;
  }

  /**
   * Gancho polimórfico consumido pela batalha após um golpe causar dano
   * (ex.: transição para Fase 2 em `GatoChefe`), eliminando `instanceof` em `ModoBatalha`.
   */
  public consumirEventoPosDano(): EventoCombate | null {
    return null;
  }

  public estaVivo(): boolean {
    return this._vida > 0;
  }

  public registrarVitoria(): void {
    this._vitorias += 1;
  }

  public restaurarParaNovaBatalha(): void {
    this._vida = this._vidaMaxima;
    this._excessoDanoReliquia = 0;
    this._pontosHabilidade = this._pontosHabilidadeIniciais;
    this._efeitos = [];
    this._jaAtacouNaBatalha = false;
  }

  /**
   * Captura um checkpoint pré-treino (Padrão Memento) para lutas amigáveis sem punição.
   */
  public criarSnapshotTreino(): SnapshotEstadoTreinoGato {
    return {
      vida: this._vida,
      pontosHabilidade: this._pontosHabilidade,
      posicao: this._posicao,
    };
  }

  /**
   * Restaura o gato exatamente ao checkpoint pré-treino, limpando status e recarregando cargas
   * de subclasse via `restaurarParaNovaBatalha()`, mantendo `_vida` estritamente encapsulado.
   */
  public restaurarSnapshotTreino(snapshot: SnapshotEstadoTreinoGato): void {
    this.restaurarParaNovaBatalha();
    this._vida = Math.max(0, Math.min(this._vidaMaxima, Math.floor(snapshot.vida)));
    this._pontosHabilidade = Math.max(
      0,
      Math.min(this._pontosHabilidadeMaximos, Math.floor(snapshot.pontosHabilidade))
    );
    this._posicao = snapshot.posicao;
  }

  /**
   * "Soneca no Muro" entre atos da Campanha:
   * - Gato vivo recupera `percentual` (padrão 50%) da vida perdida.
   * - Gato derrotado revive com `percentual` (padrão 50%) da vida máxima.
   * - Limpa status e recarrega Pontos de Garra iniciais.
   */
  public descansarEntreAtos(percentual: number = 0.5): number {
    const taxa = Math.min(1, Math.max(0.1, percentual));
    const vidaAntes = this._vida;

    if (this._vida <= 0) {
      this._vida = Math.max(1, Math.round(this._vidaMaxima * taxa));
    } else {
      const vidaPerdida = this._vidaMaxima - this._vida;
      this._vida = Math.min(this._vidaMaxima, this._vida + Math.round(vidaPerdida * taxa));
    }

    this._excessoDanoReliquia = 0;
    this._pontosHabilidade = this._pontosHabilidadeIniciais;
    this._efeitos = [];
    this._jaAtacouNaBatalha = false;
    return this._vida - vidaAntes;
  }

  /**
   * Tenta mover a posição do gato de forma forçada (empurrão, emboscada, susto).
   * Respeita a peculiaridade racial `imuneEmpurraoLinha` (ex: Maine Coon).
   */
  public moverPosicaoForcada(novaPosicao: PosicaoFormacao): boolean {
    if (this._posicao === novaPosicao) {
      return false;
    }
    if (this._raca.peculiaridade.imuneEmpurraoLinha) {
      return false;
    }
    this._posicao = novaPosicao;
    return true;
  }

  public aplicarBonusReliquia(bonus: BonusReliquia): void {
    this._bonusReliquiasAplicados.push({ ...bonus });
    this.recalcularAtributosComReliquias();
  }

  /**
   * Substitui o conjunto ativo de bônus de relíquias e recalcula todos os atributos
   * a partir de `_atributosBase` (100% reversível, sem drift de clamp nem cura gratuita).
   */
  public definirBonusReliquias(lista: readonly BonusReliquia[]): void {
    this._bonusReliquiasAplicados = lista.map((item) => ({ ...item }));
    this.recalcularAtributosComReliquias();
  }

  private recalcularAtributosComReliquias(): void {
    let totalVidaMax = 0;
    let totalForca = 0;
    let totalDefesa = 0;
    let totalVelocidade = 0;
    let totalFurtividade = 0;
    let totalInteligencia = 0;
    let totalPtsMax = 0;
    let totalPtsIni = 0;

    for (const bonus of this._bonusReliquiasAplicados) {
      if (bonus.vidaMaxima) totalVidaMax += Math.round(bonus.vidaMaxima);
      if (bonus.forca) totalForca += Math.round(bonus.forca);
      if (bonus.defesa) totalDefesa += Math.round(bonus.defesa);
      if (bonus.velocidade) totalVelocidade += Math.round(bonus.velocidade);
      if (bonus.furtividade) totalFurtividade += Math.round(bonus.furtividade);
      if (bonus.inteligencia) totalInteligencia += Math.round(bonus.inteligencia);
      if (bonus.pontosHabilidadeMaximos) totalPtsMax += Math.floor(bonus.pontosHabilidadeMaximos);
      if (bonus.pontosHabilidadeIniciais) totalPtsIni += Math.floor(bonus.pontosHabilidadeIniciais);
    }

    const vidaMaxAntes = this._vidaMaxima;
    const novoVidaMax = Math.max(10, this._atributosBase.vidaMaxima + totalVidaMax);
    this._vidaMaxima = novoVidaMax;
    if (this._vida > 0 && novoVidaMax !== vidaMaxAntes) {
      const danoTotal = vidaMaxAntes - this._vida + this._excessoDanoReliquia;
      const vidaAlvo = novoVidaMax - danoTotal;
      if (vidaAlvo < 1) {
        this._vida = 1;
        this._excessoDanoReliquia = 1 - vidaAlvo;
      } else {
        this._vida = Math.min(novoVidaMax, vidaAlvo);
        this._excessoDanoReliquia = 0;
      }
    }

    this._forca = Math.max(1, this._atributosBase.forca + totalForca);
    this._defesa = Math.max(0, this._atributosBase.defesa + totalDefesa);
    this._velocidade = Math.max(1, this._atributosBase.velocidade + totalVelocidade);
    this._furtividade = Math.max(1, this._atributosBase.furtividade + totalFurtividade);
    this._inteligencia = Math.max(1, this._atributosBase.inteligencia + totalInteligencia);

    const ptsIniAntes = this._pontosHabilidadeIniciais;
    this._pontosHabilidadeMaximos = Math.max(
      1,
      this._atributosBase.pontosHabilidadeMaximos + totalPtsMax
    );
    this._pontosHabilidadeIniciais = Math.min(
      this._pontosHabilidadeMaximos,
      Math.max(0, this._atributosBase.pontosHabilidadeIniciais + totalPtsIni)
    );
    const deltaPtsIni = this._pontosHabilidadeIniciais - ptsIniAntes;
    this._pontosHabilidade = Math.min(
      this._pontosHabilidadeMaximos,
      Math.max(0, this._pontosHabilidade + deltaPtsIni)
    );
  }

  protected gerarAleatorio(): number {
    return this._geradorAleatorio();
  }

  protected validarPodeAgir(acao: string): void {
    if (!this.estaVivo()) {
      throw new JogadorDerrotadoError(this._nome, acao);
    }
  }

  protected validarAlvoOfensivo(adversario: Gato): void {
    if (adversario.id === this._id) {
      throw new BatalhaInvalidaError(`${this._nome} não pode atacar a si mesmo.`);
    }
    if (!adversario.estaVivo()) {
      throw new JogadorDerrotadoError(adversario.nome, "receber ataques");
    }
  }

  protected calcularMultiplicadorPosicao(): number {
    if (this._alcance === "corpo_a_corpo") {
      return this._posicao === "infantaria" ? 1.15 : 0.85;
    }
    if (this._alcance === "distancia") {
      return this._posicao === "retaguarda" ? 1.15 : 0.9;
    }
    return 1;
  }

  protected calcularMultiplicadorInteligencia(): number {
    return this._raca.peculiaridade.multiplicadorHabilidadeInteligencia ?? 1;
  }

  /**
   * Consome o bônus do 1º ataque da batalha (ex: Siamês +25%).
   */
  protected consumirBonusPrimeiroAtaque(): number {
    if (this._jaAtacouNaBatalha) {
      return 1;
    }
    this._jaAtacouNaBatalha = true;
    return this._raca.peculiaridade.multiplicadorPrimeiroAtaque ?? 1;
  }

  protected calcularAtaqueEfetivo(): number {
    let poder = this._forca * this.calcularMultiplicadorPosicao();
    for (const efeito of this._efeitos) {
      poder = efeito.modificarAtaque(poder);
    }
    return Math.max(1, Math.round(poder));
  }

  protected aplicarTerritorioNoDano(
    danoBase: number,
    territorio?: ModificadorCombateTerritorio
  ): number {
    if (!territorio) {
      return danoBase;
    }
    return Math.max(1, Math.round(territorio.modificarDanoCausado(this, danoBase)));
  }

  /**
   * Ataque básico (Arranhão): causa dano baseado em `_forca` + posição + efeitos ativos
   * + modificadores raciais (Persa -10% básico; Siamês +25% no 1º ataque) e gera +1 Ponto de Garra.
   */
  public atacar(
    adversario: Gato,
    territorio?: ModificadorCombateTerritorio
  ): EventoCombate {
    this.validarPodeAgir("atacar");
    this.validarAlvoOfensivo(adversario);

    const multBasico = this._raca.peculiaridade.multiplicadorAtaqueBasico ?? 1;
    const multPrimeiro = this.consumirBonusPrimeiroAtaque();
    const poder = Math.max(1, Math.round(this.calcularAtaqueEfetivo() * multBasico * multPrimeiro));
    const danoBruto = this.aplicarTerritorioNoDano(poder, territorio);

    const opcoesDano: OpcoesDano = {
      ataqueCorpoACorpo: this._alcance !== "distancia",
      ataqueDistancia: this._alcance === "distancia",
      ...(territorio?.ehTerrenoFrio ? { terrenoFrio: true } : {}),
    };
    const resultado = adversario.receberDano(danoBruto, opcoesDano);
    const ganhoPontos = this.ganharPontosHabilidade(Gato.GANHO_PONTOS_ATAQUE);

    if (resultado.esquivou) {
      return {
        tipo: "ESQUIVA",
        atorId: this._id,
        atorNome: this._nome,
        alvoId: adversario.id,
        alvoNome: adversario.nome,
        dano: 0,
        pontosDelta: ganhoPontos,
        esquivou: true,
        mensagem: `${this._nome} atacou ${adversario.nome}, mas o alvo esquivou com agilidade! (+${ganhoPontos} pt de habilidade)`,
      };
    }

    const textoTampa = resultado.absorvidoPorTampa ? " [amortecido pela Tampa de Lata!]" : "";
    const textoPrimeiro = multPrimeiro > 1 ? " [Bote Acrobático +25%!]" : "";

    return {
      tipo: "ATAQUE",
      atorId: this._id,
      atorNome: this._nome,
      alvoId: adversario.id,
      alvoNome: adversario.nome,
      dano: resultado.danoFinal,
      pontosDelta: ganhoPontos,
      ...(resultado.absorvidoPorTampa ? { absorvidoPorTampa: true } : {}),
      ...(multPrimeiro > 1 ? { peculiaridadeAtivada: this._raca.peculiaridade.titulo } : {}),
      mensagem: `${this._nome} arranhou ${adversario.nome} causando ${resultado.danoFinal} de dano${textoPrimeiro}${textoTampa}! (+${ganhoPontos} pt de habilidade)`,
    };
  }

  /**
   * Golpe automático de sinergia (**Pulo em Bando**, paródia de Dual Tech / Pair Up):
   * disparado pelo parceiro vivo na mesma fileira (`1x` por rodada) quando um aliado
   * executa uma Habilidade Especial ofensiva ou um Crítico.
   */
  public executarApoioEmBando(
    adversario: Gato,
    territorio?: ModificadorCombateTerritorio,
    fatorDano: number = 0.35
  ): EventoCombate {
    this.validarPodeAgir("executar Pulo em Bando");
    this.validarAlvoOfensivo(adversario);

    const poderApoio = Math.max(1, Math.round(this.calcularAtaqueEfetivo() * fatorDano));
    const danoBruto = this.aplicarTerritorioNoDano(poderApoio, territorio);
    const resultado = adversario.receberDano(danoBruto, {
      ataqueCorpoACorpo: this._alcance !== "distancia",
      ataqueDistancia: this._alcance === "distancia",
      ...(territorio?.ehTerrenoFrio ? { terrenoFrio: true } : {}),
    });

    if (resultado.esquivou) {
      return {
        tipo: "PULO_EM_BANDO",
        atorId: this._id,
        atorNome: this._nome,
        alvoId: adversario.id,
        alvoNome: adversario.nome,
        dano: 0,
        esquivou: true,
        mensagem: `PULO EM BANDO! ${this._nome} saltou junto na fileira, mas ${adversario.nome} esquivou do golpe combinado!`,
        mensagemHumana: `${this._nome} tentou ajudar o amigo no bolo, mas ${adversario.nome} saiu correndo pro lado!`,
      };
    }

    return {
      tipo: "PULO_EM_BANDO",
      atorId: this._id,
      atorNome: this._nome,
      alvoId: adversario.id,
      alvoNome: adversario.nome,
      dano: resultado.danoFinal,
      ...(resultado.absorvidoPorTampa ? { absorvidoPorTampa: true } : {}),
      mensagem: `PULO EM BANDO! ${this._nome} combinou o ataque da mesma fileira acertando ${adversario.nome} por +${resultado.danoFinal} de dano extra!`,
      mensagemHumana: `${this._nome} aproveitou a bagunça e deu um tapinha extra em ${adversario.nome}!`,
    };
  }

  /**
   * Ação temática de recuperação segura: afia as garras no muro,
   * ganhando +2 Pontos de Garra e 1 turno de Pelo Blindado
   * (exceto raças orgulhosas como Bombaim, que não geram escudo!).
   */
  public afiarGarras(): EventoCombate {
    this.validarPodeAgir("afiar as garras");

    const ganhoPontos = this.ganharPontosHabilidade(Gato.GANHO_PONTOS_AFIAR_GARRAS);

    if (this._raca.peculiaridade.afiarGarrasSemEscudo) {
      return {
        tipo: "AFIAR_GARRAS",
        atorId: this._id,
        atorNome: this._nome,
        alvoId: this._id,
        alvoNome: this._nome,
        pontosDelta: ganhoPontos,
        peculiaridadeAtivada: this._raca.peculiaridade.titulo,
        mensagem: `${this._nome} afiou as garras (+${ganhoPontos} pts), mas por puro orgulho de pantera ignorou o Pelo Blindado!`,
        mensagemHumana: `${this._nome} arranhou o muro fazendo pose destemida e nem pensou em se proteger.`,
      };
    }

    const escudo = new EscudoPeloEffect(1);
    this.aplicarEfeito(escudo);

    return {
      tipo: "AFIAR_GARRAS",
      atorId: this._id,
      atorNome: this._nome,
      alvoId: this._id,
      alvoNome: this._nome,
      pontosDelta: ganhoPontos,
      statusAplicado: escudo.nome,
      mensagem: `${this._nome} afiou as garras no muro (+${ganhoPontos} pts de habilidade) e ativou ${escudo.nome} por 1 turno!`,
    };
  }

  /**
   * Cochilo da Tarde: recupera +3 Pontos de Garra (+2 no Vira-Lata que dorme de olho aberto),
   * sem escudo defensivo. Persa também recupera +12 de Vida (Soneca Real), e o horário/terreno
   * (sol do Dia ou sombra da Área Gramada) pode somar cura extra.
   */
  public cochiloDaTarde(territorio?: ModificadorCombateTerritorio): EventoCombate {
    this.validarPodeAgir("tirar um cochilo da tarde");

    const ganhoEsperado =
      this._raca.peculiaridade.pontosCochiloDaTarde ?? Gato.GANHO_PONTOS_COCHILO_DA_TARDE;
    const ganhoPontos = this.ganharPontosHabilidade(ganhoEsperado);

    const curaRacial = this._raca.peculiaridade.curaExtraCochilo ?? 0;
    const curaTerritorio = territorio?.calcularCuraExtraCochilo?.() ?? 0;
    const curaPlanejada = curaRacial + curaTerritorio;
    const curaReal = curaPlanejada > 0 ? this.recuperarVida(curaPlanejada) : 0;

    return {
      tipo: "COCHILO_DA_TARDE",
      atorId: this._id,
      atorNome: this._nome,
      alvoId: this._id,
      alvoNome: this._nome,
      pontosDelta: ganhoPontos,
      ...(curaReal > 0 ? { cura: curaReal } : {}),
      ...(curaRacial > 0 || ganhoEsperado !== Gato.GANHO_PONTOS_COCHILO_DA_TARDE
        ? { peculiaridadeAtivada: this._raca.peculiaridade.titulo }
        : {}),
      mensagem: `${this._nome} se esticou no Cochilo da Tarde e recuperou +${ganhoPontos} pts de habilidade${
        curaReal > 0 ? ` e +${curaReal} de vida` : " (guarda aberta)"
      }!`,
      mensagemHumana: `${this._nome} deitou confortável para tirar um cochilo no meio da briga.`,
    };
  }

  /**
   * Gancho polimórfico para perigos ambientais da cidade (buzina de carro/moto, latido de cachorro)
   * ou lata barulhenta da Fortaleza de Lata. Jamais representa atropelamento — apenas o susto!
   */
  public reagirAoSusto(origem: string, penalidadePontos: number = 1): EventoCombate {
    if (!this.estaVivo()) {
      return {
        tipo: "SUSTO",
        atorId: this._id,
        atorNome: this._nome,
        mensagem: `${this._nome} já estava fora de combate durante ${origem}.`,
      };
    }

    // Bombaim ("Coragem de Pantera"): não perde pontos nem recua — entra em Fúria!
    if (this._raca.peculiaridade.furiaNoSustoSemPerda) {
      const furia = new FuriaEffect(1, 0.3);
      this.aplicarEfeito(furia);
      return {
        tipo: "SUSTO",
        atorId: this._id,
        atorNome: this._nome,
        alvoId: this._id,
        alvoNome: this._nome,
        statusAplicado: furia.nome,
        peculiaridadeAtivada: this._raca.peculiaridade.titulo,
        mensagem: `${origem}! Mas ${this._nome} encarou como uma mini-pantera destemida: não perdeu pontos e ficou ${furia.nome} por 1 turno!`,
        mensagemHumana: `${origem} — em vez de fugir, ${this._nome} arrepiou o pelo preto e encarou o barulho na coragem!`,
      };
    }

    const temEscudo = this._efeitos.some((efeito) => efeito.id === "escudo_pelo");
    const chanceEscapar = Math.min(0.75, this._furtividade * 0.03 + (temEscudo ? 0.25 : 0));

    if (this.gerarAleatorio() < chanceEscapar) {
      return {
        tipo: "SUSTO",
        atorId: this._id,
        atorNome: this._nome,
        esquivou: true,
        mensagem: `${origem}! Mas ${this._nome} usou sua furtividade (Furt ${this._furtividade}) para pular no muro sem se assustar!`,
        mensagemHumana: `${origem} — ${this._nome} subiu rapidinho na mureta e ficou só olhando.`,
      };
    }

    const pontosPerdidos = this.perderPontosHabilidade(penalidadePontos);
    const recuou = this.moverPosicaoForcada("retaguarda");

    return {
      tipo: "SUSTO",
      atorId: this._id,
      atorNome: this._nome,
      alvoId: this._id,
      alvoNome: this._nome,
      pontosDelta: -pontosPerdidos,
      ...(recuou ? { inverterFlancoAlvo: true } : {}),
      mensagem: `SUSTO! ${origem} assustou ${this._nome}, que ${
        recuou ? "recuou para a Retaguarda e " : "fincou as patas no chão mas "
      }perdeu ${pontosPerdidos} pt de habilidade!`,
      mensagemHumana: `${origem} deu um baita susto em ${this._nome}, que deu um pulo no meio da calçada!`,
    };
  }

  /**
   * Recebe dano aplicando fraquezas raciais cômicas, efeitos de status e a fórmula linear
   * calibrada para lutas rápidas: `Math.max(1, Math.round(valorAposStatus - _defesa * 0.35))`.
   */
  public receberDano(valorBruto: number, opcoes?: OpcoesDano): ResultadoDano {
    if (valorBruto <= 0 || !this.estaVivo()) {
      return {
        danoBruto: Math.max(0, valorBruto),
        danoFinal: 0,
        esquivou: false,
        vidaRestante: this._vida,
        derrotado: !this.estaVivo(),
      };
    }

    let valorModificado = valorBruto;
    const pec = this._raca.peculiaridade;

    if (opcoes?.ehSangramento && pec.multiplicadorSangramentoRecebido) {
      valorModificado *= pec.multiplicadorSangramentoRecebido;
    }
    if (opcoes?.ataqueDistancia && pec.multiplicadorDanoDistanciaRecebido) {
      valorModificado *= pec.multiplicadorDanoDistanciaRecebido;
    }
    if (opcoes?.ataqueCorpoACorpo && pec.multiplicadorDanoCorpoACorpoRecebido) {
      valorModificado *= pec.multiplicadorDanoCorpoACorpoRecebido;
    }
    if (opcoes?.terrenoFrio && pec.multiplicadorTerrenoFrioRecebido) {
      valorModificado *= pec.multiplicadorTerrenoFrioRecebido;
    }

    let valorAposStatus = valorModificado;
    if (!opcoes?.ignorarEscudo) {
      for (const efeito of this._efeitos) {
        valorAposStatus = efeito.modificarDanoRecebido(valorAposStatus);
      }
    }

    const danoCalculado = opcoes?.ignorarDefesa
      ? Math.max(1, Math.round(valorAposStatus))
      : Math.max(1, Math.round(valorAposStatus - this._defesa * Gato.FATOR_DEFESA_LINEAR));

    this._vida = Math.max(0, this._vida - danoCalculado);
    this._excessoDanoReliquia = 0;

    return {
      danoBruto: valorBruto,
      danoFinal: danoCalculado,
      esquivou: false,
      vidaRestante: this._vida,
      derrotado: !this.estaVivo(),
    };
  }

  public recuperarVida(valor: number): number {
    if (valor <= 0 || !this.estaVivo()) {
      return 0;
    }

    let curaModificada = valor * (this._raca.peculiaridade.multiplicadorCuraRecebida ?? 1);
    for (const efeito of this._efeitos) {
      curaModificada = efeito.modificarCuraRecebida(curaModificada);
    }

    const curaAplicavel = Math.max(1, Math.round(curaModificada));
    const vidaAntes = this._vida;
    this._vida = Math.min(this._vidaMaxima, this._vida + curaAplicavel);
    this._excessoDanoReliquia = 0;
    return this._vida - vidaAntes;
  }

  public ganharPontosHabilidade(quantidade: number): number {
    if (quantidade <= 0) {
      return 0;
    }

    const antes = this._pontosHabilidade;
    this._pontosHabilidade = Math.min(
      this._pontosHabilidadeMaximos,
      this._pontosHabilidade + Math.floor(quantidade)
    );
    return this._pontosHabilidade - antes;
  }

  public consumirPontosHabilidade(custo: number): void {
    const custoValidado = Math.max(0, Math.floor(custo));
    if (this._pontosHabilidade < custoValidado) {
      throw new EnergiaInsuficienteError(this._nome, this._pontosHabilidade, custoValidado);
    }
    this._pontosHabilidade -= custoValidado;
  }

  public perderPontosHabilidade(quantidade: number): number {
    if (quantidade <= 0) {
      return 0;
    }
    const antes = this._pontosHabilidade;
    this._pontosHabilidade = Math.max(0, this._pontosHabilidade - Math.floor(quantidade));
    return antes - this._pontosHabilidade;
  }

  public aplicarEfeito(efeito: EfeitoStatus): void {
    const existente = this._efeitos.find((atual) => atual.id === efeito.id);
    if (existente) {
      existente.renovar(efeito.turnosRestantes);
      return;
    }
    this._efeitos.push(efeito);
  }

  public removerEfeitoPorId(id: string): boolean {
    const antes = this._efeitos.length;
    this._efeitos = this._efeitos.filter((efeito) => efeito.id !== id);
    return this._efeitos.length < antes;
  }

  public limparEfeitosNegativos(): number {
    const antes = this._efeitos.length;
    this._efeitos = this._efeitos.filter((efeito) => efeito.tipo !== "debuff");
    return antes - this._efeitos.length;
  }

  public processarInicioTurno(): EventoCombate[] {
    const eventos: EventoCombate[] = [];

    for (const efeito of [...this._efeitos]) {
      const evento = efeito.aoIniciarTurno(this);
      if (evento) {
        eventos.push(evento);
      }
      efeito.consumirTurno();
    }

    this._efeitos = this._efeitos.filter((efeito) => !efeito.estaExpirado());
    return eventos;
  }

  public abstract get classeNome(): string;
  public abstract get nomeHabilidadeEspecial(): string;
  public abstract get descricaoHabilidadeEspecial(): string;
  public abstract get custoPontosEspecial(): number;

  public abstract usarHabilidadeEspecial(
    alvo: Gato,
    aliados?: Gato[],
    territorio?: ModificadorCombateTerritorio
  ): EventoCombate;
}
