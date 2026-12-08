import type { CodigoNpc } from "../narrative/DialogoTypes";
import type {
  EventoCombate,
  GeradorAleatorio,
  ModificadorCombateTerritorio,
  OpcoesDano,
  PosicaoFormacao,
  ResultadoDano,
} from "../types/CombateTypes";
import { Gato } from "./Gato";
import { RACAS_GATO, type RacaGato } from "./RacaGato";

export interface OpcoesNinjaDoTelhado {
  readonly id: number;
  readonly nome: string;
  readonly raca?: RacaGato;
  readonly chanceEsquiva?: number;
  readonly chanceCritico?: number;
  readonly apelidoGangue?: string;
  readonly posicaoInicial?: PosicaoFormacao;
  readonly npcId?: CodigoNpc;
  readonly geradorAleatorio?: GeradorAleatorio;
}

/**
 * Paródia do *Ninja / Thief* de JRPG (alcance furtivo).
 * Identidade única: Único especialista em Esquiva, Crítico com ponto bônus de ritmo (Press Turn)
 * e Inversão de Flanco 180° (`Emboscada do Telhado`, respeitando a imunidade do Maine Coon!).
 */
export class NinjaDoTelhado extends Gato {
  public static readonly CUSTO_EMBOSCADA = 2;
  public static readonly MULTIPLICADOR_CRITICO = 1.75;

  private _chanceEsquiva: number;
  private _chanceCritico: number;

  constructor(opcoes: OpcoesNinjaDoTelhado) {
    super({
      id: opcoes.id,
      nome: opcoes.nome,
      codigoJob: "ninja_telhado",
      raca: opcoes.raca ?? RACAS_GATO.siames,
      alcance: "furtivo",
      spriteId: "ninja-telhado",
      ...(opcoes.apelidoGangue ? { apelidoGangue: opcoes.apelidoGangue } : {}),
      ...(opcoes.posicaoInicial ? { posicaoInicial: opcoes.posicaoInicial } : {}),
      ...(opcoes.npcId ? { npcId: opcoes.npcId } : {}),
      ...(opcoes.geradorAleatorio ? { geradorAleatorio: opcoes.geradorAleatorio } : {}),
    });
    this._chanceEsquiva = this.limitarChance(
      opcoes.chanceEsquiva ?? 0.12 + this.furtividade * 0.01
    );
    this._chanceCritico = this.limitarChance(
      opcoes.chanceCritico ?? 0.12 + this.furtividade * 0.01
    );
  }

  private limitarChance(valor: number): number {
    return Math.min(0.65, Math.max(0, valor));
  }

  public get chanceEsquiva(): number {
    return this._chanceEsquiva;
  }

  public set chanceEsquiva(valor: number) {
    this._chanceEsquiva = this.limitarChance(valor);
  }

  public get chanceCritico(): number {
    return this._chanceCritico;
  }

  public set chanceCritico(valor: number) {
    this._chanceCritico = this.limitarChance(valor);
  }

  public get classeNome(): string {
    return "Ninja do Telhado";
  }

  public get nomeHabilidadeEspecial(): string {
    return "Emboscada do Telhado";
  }

  public get descricaoHabilidadeEspecial(): string {
    return "Atravessa cobertura com crítico garantido (+25% se o alvo estiver na Retaguarda) e inverte a linha do alvo (Infantaria ↔ Retaguarda)!";
  }

  public get custoPontosEspecial(): number {
    return NinjaDoTelhado.CUSTO_EMBOSCADA;
  }

  public override selecionarAlvoPreferencialEspecial(alvosValidos: readonly Gato[]): Gato | undefined {
    return alvosValidos.find((inimigo) => inimigo.posicao === "retaguarda");
  }

  public override receberDano(valorBruto: number, opcoes?: OpcoesDano): ResultadoDano {
    if (
      valorBruto > 0 &&
      this.estaVivo() &&
      !opcoes?.ignorarEscudo &&
      this.gerarAleatorio() < this._chanceEsquiva
    ) {
      return {
        danoBruto: valorBruto,
        danoFinal: 0,
        esquivou: true,
        vidaRestante: this.vida,
        derrotado: false,
      };
    }

    return super.receberDano(valorBruto, opcoes);
  }

  public override atacar(
    adversario: Gato,
    territorio?: ModificadorCombateTerritorio
  ): EventoCombate {
    this.validarPodeAgir("atacar");
    this.validarAlvoOfensivo(adversario);

    const bonusNoite = territorio?.periodoAtual === "noite" ? 0.1 : 0;
    const ehCritico = this.gerarAleatorio() < this.limitarChance(this._chanceCritico + bonusNoite);

    if (!ehCritico) {
      return super.atacar(adversario, territorio);
    }

    const multBasico = this.raca.peculiaridade.multiplicadorAtaqueBasico ?? 1;
    const multPrimeiro = this.consumirBonusPrimeiroAtaque();
    const danoBase = Math.round(
      this.calcularAtaqueEfetivo() * NinjaDoTelhado.MULTIPLICADOR_CRITICO * multBasico * multPrimeiro
    );
    const danoBruto = this.aplicarTerritorioNoDano(danoBase, territorio);
    const resultado = adversario.receberDano(danoBruto, {
      ataqueCorpoACorpo: true,
      ...(territorio?.ehTerrenoFrio ? { terrenoFrio: true } : {}),
    });
    const ganhoPontos = this.ganharPontosHabilidade(Gato.GANHO_PONTOS_ATAQUE + 1);

    if (resultado.esquivou) {
      return {
        tipo: "ESQUIVA",
        atorId: this.id,
        atorNome: this.nome,
        alvoId: adversario.id,
        alvoNome: adversario.nome,
        dano: 0,
        pontosDelta: ganhoPontos,
        esquivou: true,
        mensagem: `${this.nome} tentou um golpe shinobi cirúrgico, mas ${adversario.nome} esquivou!`,
      };
    }

    return {
      tipo: "CRITICO",
      atorId: this.id,
      atorNome: this.nome,
      alvoId: adversario.id,
      alvoNome: adversario.nome,
      dano: resultado.danoFinal,
      pontosDelta: ganhoPontos,
      critico: true,
      ...(resultado.absorvidoPorTampa ? { absorvidoPorTampa: true } : {}),
      ...(multPrimeiro > 1 ? { peculiaridadeAtivada: this.raca.peculiaridade.titulo } : {}),
      mensagem: `CRÍTICO SHINOBI! ${this.nome} acertou um ponto vital de ${adversario.nome} causando ${resultado.danoFinal} de dano! (+${ganhoPontos} pts de ritmo)`,
      mensagemHumana: `${this.nome} pulou silencioso da telha bem nas costas de ${adversario.nome}!`,
    };
  }

  public usarHabilidadeEspecial(
    alvo: Gato,
    _aliados?: Gato[],
    territorio?: ModificadorCombateTerritorio
  ): EventoCombate {
    this.validarPodeAgir(`usar ${this.nomeHabilidadeEspecial}`);
    this.validarAlvoOfensivo(alvo);
    this.consumirPontosHabilidade(this.custoPontosEspecial);

    const estavaNaRetaguarda = alvo.posicao === "retaguarda";
    const bonusRetaguarda = estavaNaRetaguarda ? 1.25 : 1;
    const bonusNoite = territorio?.periodoAtual === "noite" ? 1.15 : 1;
    const multPrimeiro = this.consumirBonusPrimeiroAtaque();
    const danoBase =
      (this.calcularAtaqueEfetivo() + Math.round(this.furtividade * 0.4)) *
      NinjaDoTelhado.MULTIPLICADOR_CRITICO *
      bonusRetaguarda *
      bonusNoite *
      multPrimeiro;

    const danoBruto = this.aplicarTerritorioNoDano(Math.round(danoBase), territorio);
    const resultado = alvo.receberDano(danoBruto, {
      ataqueCorpoACorpo: true,
      ...(territorio?.ehTerrenoFrio ? { terrenoFrio: true } : {}),
    });

    if (resultado.esquivou) {
      return {
        tipo: "ESQUIVA",
        atorId: this.id,
        atorNome: this.nome,
        alvoId: alvo.id,
        alvoNome: alvo.nome,
        dano: 0,
        pontosDelta: -this.custoPontosEspecial,
        esquivou: true,
        mensagem: `${this.nome} mergulhou em ${this.nomeHabilidadeEspecial}, mas ${alvo.nome} escapou das sombras!`,
      };
    }

    const novaPosicao = estavaNaRetaguarda ? "infantaria" : "retaguarda";
    const inverteuFlanco = alvo.moverPosicaoForcada(novaPosicao);

    return {
      tipo: "HABILIDADE",
      atorId: this.id,
      atorNome: this.nome,
      alvoId: alvo.id,
      alvoNome: alvo.nome,
      dano: resultado.danoFinal,
      pontosDelta: -this.custoPontosEspecial,
      critico: true,
      inverterFlancoAlvo: inverteuFlanco,
      ...(resultado.absorvidoPorTampa ? { absorvidoPorTampa: true } : {}),
      mensagem: `${this.nome} executou ${this.nomeHabilidadeEspecial} em ${alvo.nome} (${resultado.danoFinal} de dano crítico${
        estavaNaRetaguarda ? " com bônus na Retaguarda" : ""
      })${
        inverteuFlanco
          ? ` e jogou o alvo para a ${alvo.posicao}!`
          : ` — mas ${alvo.nome} é pesado demais para sair da ${alvo.posicao}!`
      }`,
      mensagemHumana: `${this.nome} surpreendeu ${alvo.nome} por trás do muro numa pirueta digna de filme!`,
    };
  }
}
