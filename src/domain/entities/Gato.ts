import { EfeitoStatus, EscudoPeloEffect } from "../effects";
import {
  BatalhaInvalidaError,
  EnergiaInsuficienteError,
  JogadorDerrotadoError,
} from "../exceptions";
import type {
  AlcanceAtaque,
  EventoCombate,
  GeradorAleatorio,
  ModificadorCombateTerritorio,
  OpcoesDano,
  PosicaoFormacao,
  ResultadoDano,
} from "../types/CombateTypes";
import { RACAS_GATO, RacaGato } from "./RacaGato";

export interface PropsGato {
  readonly id: number;
  readonly nome: string;
  readonly vidaMaxima: number;
  readonly forcaAtaque: number;
  readonly defesa: number;
  readonly velocidade: number;
  readonly raca?: RacaGato;
  readonly alcance?: AlcanceAtaque;
  readonly posicaoInicial?: PosicaoFormacao;
  readonly pontosHabilidadeIniciais?: number;
  readonly pontosHabilidadeMaximos?: number;
  readonly apelidoGangue?: string;
  readonly spriteId?: string;
  readonly geradorAleatorio?: GeradorAleatorio;
}

export interface BonusReliquia {
  readonly vidaMaxima?: number;
  readonly forcaAtaque?: number;
  readonly defesa?: number;
  readonly velocidade?: number;
  readonly pontosHabilidadeMaximos?: number;
}

/**
 * Superclasse abstrata que evolui o `Jogador` do baseline para o universo
 * de gatos de rua disputando territórios no bairro.
 *
 * Regras de encapsulamento preservadas:
 * - Todos os atributos privados seguem o padrão `_nomeAtributo`;
 * - Não existe `set vida`: alterações ocorrem apenas via `receberDano` e `recuperarVida`.
 */
export abstract class Gato {
  public static readonly PONTOS_INICIAIS_PADRAO = 2;
  public static readonly PONTOS_MAXIMOS_PADRAO = 5;
  public static readonly GANHO_PONTOS_ATAQUE = 1;
  public static readonly GANHO_PONTOS_AFIAR_GARRAS = 2;
  public static readonly GANHO_PONTOS_COCHILO_DA_TARDE = 3;

  private readonly _id: number;
  private _nome: string;
  private _apelidoGangue: string;
  private readonly _raca: RacaGato;
  private _vidaMaxima: number;
  private _vida: number;
  private _pontosHabilidadeIniciais: number;
  private _pontosHabilidadeMaximos: number;
  private _pontosHabilidade: number;
  private _forcaAtaque: number;
  private _defesa: number;
  private _velocidade: number;
  private _efeitos: EfeitoStatus[] = [];
  private _vitorias: number = 0;
  private readonly _alcance: AlcanceAtaque;
  private _posicao: PosicaoFormacao;
  private readonly _spriteId: string;
  private readonly _geradorAleatorio: GeradorAleatorio;

  protected constructor(props: PropsGato) {
    this._id = props.id;
    this._nome = props.nome.trim() || `Gato #${props.id}`;
    this._apelidoGangue = props.apelidoGangue?.trim() || "Gatos Sem Coleira";
    this._raca = props.raca ?? RACAS_GATO.vira_lata;
    this._vidaMaxima = Math.max(1, Math.round(props.vidaMaxima + this._raca.bonusVidaMaxima));
    this._vida = this._vidaMaxima;
    const pontosMaxBase = Math.floor(props.pontosHabilidadeMaximos ?? Gato.PONTOS_MAXIMOS_PADRAO);
    this._pontosHabilidadeMaximos = Math.max(1, pontosMaxBase + this._raca.bonusPontosMaximos);
    const pontosIniciaisBase = Math.floor(
      props.pontosHabilidadeIniciais ?? Gato.PONTOS_INICIAIS_PADRAO
    );
    this._pontosHabilidadeIniciais = Math.min(
      this._pontosHabilidadeMaximos,
      Math.max(0, pontosIniciaisBase + this._raca.bonusPontosIniciais)
    );
    this._pontosHabilidade = this._pontosHabilidadeIniciais;
    this._forcaAtaque = Math.max(1, Math.round(props.forcaAtaque + this._raca.bonusAtaque));
    this._defesa = Math.max(0, Math.round(props.defesa + this._raca.bonusDefesa));
    this._velocidade = Math.max(1, Math.round(props.velocidade + this._raca.bonusVelocidade));
    this._alcance = props.alcance ?? "corpo_a_corpo";
    this._posicao = props.posicaoInicial ?? (this._alcance === "distancia" ? "retaguarda" : "infantaria");
    this._spriteId = props.spriteId ?? "padrao";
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

  public get forcaAtaque(): number {
    return this._forcaAtaque;
  }

  public get defesa(): number {
    return this._defesa;
  }

  public get velocidade(): number {
    return this._velocidade;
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

  public estaVivo(): boolean {
    return this._vida > 0;
  }

  public registrarVitoria(): void {
    this._vitorias += 1;
  }

  public restaurarParaNovaBatalha(): void {
    this._vida = this._vidaMaxima;
    this._pontosHabilidade = this._pontosHabilidadeIniciais;
    this._efeitos = [];
  }

  public aplicarBonusReliquia(bonus: BonusReliquia): void {
    if (bonus.vidaMaxima && bonus.vidaMaxima > 0) {
      const incremento = Math.round(bonus.vidaMaxima);
      this._vidaMaxima += incremento;
      this._vida = Math.min(this._vidaMaxima, this._vida + incremento);
    }
    if (bonus.forcaAtaque && bonus.forcaAtaque > 0) {
      this._forcaAtaque += Math.round(bonus.forcaAtaque);
    }
    if (bonus.defesa && bonus.defesa > 0) {
      this._defesa += Math.round(bonus.defesa);
    }
    if (bonus.velocidade && bonus.velocidade > 0) {
      this._velocidade += Math.round(bonus.velocidade);
    }
    if (bonus.pontosHabilidadeMaximos && bonus.pontosHabilidadeMaximos > 0) {
      this._pontosHabilidadeMaximos += Math.floor(bonus.pontosHabilidadeMaximos);
    }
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

  protected calcularAtaqueEfetivo(): number {
    let poder = this._forcaAtaque * this.calcularMultiplicadorPosicao();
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
   * Ataque básico (Arranhão): causa dano baseado em `_forcaAtaque` + efeitos ativos
   * e gera +1 Ponto de Garra (ponto de habilidade).
   */
  public atacar(
    adversario: Gato,
    territorio?: ModificadorCombateTerritorio
  ): EventoCombate {
    this.validarPodeAgir("atacar");
    this.validarAlvoOfensivo(adversario);

    const danoBruto = this.aplicarTerritorioNoDano(this.calcularAtaqueEfetivo(), territorio);
    const resultado = adversario.receberDano(danoBruto);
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

    return {
      tipo: "ATAQUE",
      atorId: this._id,
      atorNome: this._nome,
      alvoId: adversario.id,
      alvoNome: adversario.nome,
      dano: resultado.danoFinal,
      pontosDelta: ganhoPontos,
      mensagem: `${this._nome} arranhou ${adversario.nome} causando ${resultado.danoFinal} de dano! (+${ganhoPontos} pt de habilidade)`,
    };
  }

  /**
   * Ação temática de recuperação: o gato afia as garras e eriça o pelo,
   * ganhando +2 pontos de habilidade e 1 turno de Pelo Blindado.
   */
  public afiarGarras(): EventoCombate {
    this.validarPodeAgir("afiar as garras");

    const ganhoPontos = this.ganharPontosHabilidade(Gato.GANHO_PONTOS_AFIAR_GARRAS);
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
   * Cochilo da Tarde: recupera +3 Pontos de Garra de uma vez, porém sem escudo defensivo
   * (alta recompensa de energia com guarda aberta).
   */
  public cochiloDaTarde(): EventoCombate {
    this.validarPodeAgir("tirar um cochilo da tarde");

    const ganhoPontos = this.ganharPontosHabilidade(Gato.GANHO_PONTOS_COCHILO_DA_TARDE);

    return {
      tipo: "COCHILO_DA_TARDE",
      atorId: this._id,
      atorNome: this._nome,
      alvoId: this._id,
      alvoNome: this._nome,
      pontosDelta: ganhoPontos,
      mensagem: `${this._nome} se esticou ao sol no Cochilo da Tarde e recuperou +${ganhoPontos} pts de habilidade (guarda aberta)!`,
    };
  }

  /**
   * Recebe dano aplicando efeitos defensivos ativos e a fórmula linear de defesa:
   * `Math.max(1, Math.round(valorAposStatus - _defesa * 0.5))`.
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

    let valorAposStatus = valorBruto;
    if (!opcoes?.ignorarEscudo) {
      for (const efeito of this._efeitos) {
        valorAposStatus = efeito.modificarDanoRecebido(valorAposStatus);
      }
    }

    const danoCalculado = opcoes?.ignorarDefesa
      ? Math.max(1, Math.round(valorAposStatus))
      : Math.max(1, Math.round(valorAposStatus - this._defesa * 0.5));

    this._vida = Math.max(0, this._vida - danoCalculado);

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

    let curaModificada = valor;
    for (const efeito of this._efeitos) {
      curaModificada = efeito.modificarCuraRecebida(curaModificada);
    }

    const curaAplicavel = Math.max(1, Math.round(curaModificada));
    const vidaAntes = this._vida;
    this._vida = Math.min(this._vidaMaxima, this._vida + curaAplicavel);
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

  /**
   * Reduz pontos de habilidade por efeito adverso (ex.: azar de GatoDeBruxa ou latido de cachorro),
   * sem lançar exceção e limitando em zero.
   */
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
