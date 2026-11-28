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
  readonly forca: number;
  readonly velocidade: number;
  readonly furtividade: number;
  readonly inteligencia: number;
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
  readonly forca?: number;
  readonly velocidade?: number;
  readonly furtividade?: number;
  readonly inteligencia?: number;
  readonly pontosHabilidadeMaximos?: number;
}

/**
 * Superclasse abstrata que evolui o `Jogador` do baseline para o universo
 * de gatos de rua disputando territórios em uma cidade pequena.
 *
 * Os 6 atributos de combate:
 * 1. Vida (`_vida` / `_vidaMaxima`) — sem `set vida`, alterada apenas por `receberDano`/`recuperarVida`;
 * 2. Pontos de Habilidade / Pontos de Garra (`_pontosHabilidade` / `_pontosHabilidadeMaximos`);
 * 3. Força (`_forca`);
 * 4. Velocidade (`_velocidade`);
 * 5. Furtividade (`_furtividade`);
 * 6. Inteligência (`_inteligencia`).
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
  private _forca: number;
  private _velocidade: number;
  private _furtividade: number;
  private _inteligencia: number;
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
    this._forca = Math.max(1, Math.round(props.forca + this._raca.bonusForca));
    this._velocidade = Math.max(1, Math.round(props.velocidade + this._raca.bonusVelocidade));
    this._furtividade = Math.max(1, Math.round(props.furtividade + this._raca.bonusFurtividade));
    this._inteligencia = Math.max(
      1,
      Math.round(props.inteligencia + this._raca.bonusInteligencia)
    );
    this._alcance = props.alcance ?? "corpo_a_corpo";
    this._posicao =
      props.posicaoInicial ?? (this._alcance === "distancia" ? "retaguarda" : "infantaria");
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

  public get forca(): number {
    return this._forca;
  }

  /** Alias de compatibilidade conceitual com o atributo `forcaAtaque` do baseline. */
  public get forcaAtaque(): number {
    return this._forca;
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
    if (bonus.forca && bonus.forca > 0) {
      this._forca += Math.round(bonus.forca);
    }
    if (bonus.velocidade && bonus.velocidade > 0) {
      this._velocidade += Math.round(bonus.velocidade);
    }
    if (bonus.furtividade && bonus.furtividade > 0) {
      this._furtividade += Math.round(bonus.furtividade);
    }
    if (bonus.inteligencia && bonus.inteligencia > 0) {
      this._inteligencia += Math.round(bonus.inteligencia);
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
   * e gera +1 Ponto de Garra.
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
   * Ação temática de recuperação segura: afia as garras no muro,
   * ganhando +2 Pontos de Garra e 1 turno de Pelo Blindado.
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
   * Cochilo da Tarde: recupera +3 Pontos de Garra de uma vez, porém sem escudo defensivo.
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
      mensagemHumana: `${this._nome} deitou no sol da calçada para tirar um cochilo tranquilo.`,
    };
  }

  /**
   * Gancho polimórfico para perigos ambientais da cidade (buzina de carro/moto, latido de cachorro).
   * Jamais representa atropelamento — apenas o susto! Gatos com alta Furtividade têm chance maior
   * de escapar ilesos; subclasses como `GatoViraLixo` sobrescrevem fechando a tampa da lixeira.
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
    this._posicao = "retaguarda";

    return {
      tipo: "SUSTO",
      atorId: this._id,
      atorNome: this._nome,
      alvoId: this._id,
      alvoNome: this._nome,
      pontosDelta: -pontosPerdidos,
      mensagem: `SUSTO! ${origem} assustou ${this._nome}, que recuou para a Retaguarda e perdeu ${pontosPerdidos} pt de habilidade!`,
      mensagemHumana: `${origem} deu um baita susto em ${this._nome}, que correu se esconder atrás do portão!`,
    };
  }

  /**
   * Recebe dano aplicando efeitos de status (como Pelo Blindado ou vulnerabilidade de Adoentado).
   * Como não há atributo Defesa genérico, a mitigação física fica a cargo de efeitos e
   * sobrescritas polimórficas em classes tanques (`GatoGorducho`, `GatoViraLixo`).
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

    const danoCalculado = Math.max(1, Math.round(valorAposStatus));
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
