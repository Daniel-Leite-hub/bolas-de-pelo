import { DoenteEffect } from "../effects";
import type { CodigoNpc } from "../narrative/DialogoTypes";
import type {
  EventoCombate,
  GeradorAleatorio,
  ModificadorCombateTerritorio,
  PosicaoFormacao,
} from "../types/CombateTypes";
import { Gato } from "./Gato";
import { RACAS_GATO, type RacaGato } from "./RacaGato";

export interface OpcoesMagoNegroDeCaldeirao {
  readonly id: number;
  readonly nome: string;
  readonly raca?: RacaGato;
  readonly nivelAzar?: number;
  readonly apelidoGangue?: string;
  readonly posicaoInicial?: PosicaoFormacao;
  readonly npcId?: CodigoNpc;
  readonly geradorAleatorio?: GeradorAleatorio;
}

/**
 * Evolução direta do `Mago` do baseline (paródia de *Black Mage* / *Hexer* de SMT
 * misturada com a superstição do gato preto de bruxa).
 * Identidade única: Único especialista jogável em `Adoentado` (debuff) e drenagem de Pontos (`Mau-Olhado`),
 * escalando com Inteligência e ignorando a Defesa física do alvo!
 */
export class MagoNegroDeCaldeirao extends Gato {
  public static readonly CUSTO_SEXTA_FEIRA_13 = 2;
  public static readonly CHANCE_MAU_OLHADO = 0.3;

  private _nivelAzar: number;

  constructor(opcoes: OpcoesMagoNegroDeCaldeirao) {
    super({
      id: opcoes.id,
      nome: opcoes.nome,
      codigoJob: "mago_negro_caldeirao",
      raca: opcoes.raca ?? RACAS_GATO.sphynx,
      alcance: "distancia",
      ajustePontosIniciais: 1,
      ajustePontosMaximos: 1,
      spriteId: "mago-caldeirao",
      ...(opcoes.apelidoGangue ? { apelidoGangue: opcoes.apelidoGangue } : {}),
      ...(opcoes.posicaoInicial ? { posicaoInicial: opcoes.posicaoInicial } : {}),
      ...(opcoes.npcId ? { npcId: opcoes.npcId } : {}),
      ...(opcoes.geradorAleatorio ? { geradorAleatorio: opcoes.geradorAleatorio } : {}),
    });
    const azar = opcoes.nivelAzar ?? 7;
    this._nivelAzar = azar >= 0 ? Math.round(azar) : 0;
  }

  public get nivelAzar(): number {
    return this._nivelAzar;
  }

  public set nivelAzar(valor: number) {
    if (valor >= 0) {
      this._nivelAzar = Math.round(valor);
    }
  }

  public get classeNome(): string {
    return "Mago Negro de Caldeirão";
  }

  public get nomeHabilidadeEspecial(): string {
    return "Sexta-Feira 13";
  }

  public get descricaoHabilidadeEspecial(): string {
    return "Lança agouro à distância escalando com Inteligência, ignora Defesa física e cobertura de Infantaria e aplica Adoentado por 3 turnos.";
  }

  public get custoPontosEspecial(): number {
    return MagoNegroDeCaldeirao.CUSTO_SEXTA_FEIRA_13;
  }

  public override selecionarAlvoPreferencialEspecial(alvosValidos: readonly Gato[]): Gato | undefined {
    return alvosValidos.find((inimigo) => !inimigo.efeitos.some((efeito) => efeito.id === "doente"));
  }

  public override afiarGarras(): EventoCombate {
    const eventoBase = super.afiarGarras();
    const extra = this.ganharPontosHabilidade(1);
    const totalGanho = (eventoBase.pontosDelta ?? 0) + extra;

    return {
      ...eventoBase,
      pontosDelta: totalGanho,
      mensagem: `${this.nome} conjurou garras no caldeirão (+${totalGanho} pts de habilidade)${
        eventoBase.statusAplicado ? ` e ativou ${eventoBase.statusAplicado}` : " (sem escudo pela distração!)"
      }!`,
    };
  }

  public override atacar(
    adversario: Gato,
    territorio?: ModificadorCombateTerritorio
  ): EventoCombate {
    const eventoBase = super.atacar(adversario, territorio);

    if (eventoBase.esquivou || !adversario.estaVivo()) {
      return eventoBase;
    }

    const alvoComDebuff = adversario.efeitos.some((efeito) => efeito.tipo === "debuff");
    const disparouAzar =
      alvoComDebuff || this.gerarAleatorio() < MagoNegroDeCaldeirao.CHANCE_MAU_OLHADO;

    if (!disparouAzar) {
      return eventoBase;
    }

    const resAgouro =
      this._nivelAzar > 0
        ? adversario.receberDano(this._nivelAzar, {
            ignorarDefesa: true,
            ataqueDistancia: true,
            ...(territorio?.ehTerrenoFrio ? { terrenoFrio: true } : {}),
          })
        : null;
    const danoAgouro = resAgouro?.danoFinal ?? 0;
    const pontosPerdidos = adversario.perderPontosHabilidade(1);
    const danoTotal = (eventoBase.dano ?? 0) + danoAgouro;
    const absorvido = Boolean(eventoBase.absorvidoPorTampa || resAgouro?.absorvidoPorTampa);

    return {
      ...eventoBase,
      dano: danoTotal,
      ...(absorvido ? { absorvidoPorTampa: true } : {}),
      mensagem: `${this.nome} cruzou o caminho de ${adversario.nome} com Mau-Olhado! Causou ${danoTotal} de dano${
        pontosPerdidos > 0 ? ` e drenou ${pontosPerdidos} pt de habilidade do alvo` : ""
      }!`,
      mensagemHumana: `${this.nome} passou bem na frente de ${adversario.nome}, que travou supersticioso na calçada!`,
    };
  }

  public usarHabilidadeEspecial(
    alvo: Gato,
    _aliados?: Gato[],
    territorio?: ModificadorCombateTerritorio
  ): EventoCombate {
    this.validarPodeAgir(`lançar ${this.nomeHabilidadeEspecial}`);
    this.validarAlvoOfensivo(alvo);
    this.consumirPontosHabilidade(this.custoPontosEspecial);

    const multInt = this.calcularMultiplicadorInteligencia();
    const multPrimeiro = this.consumirBonusPrimeiroAtaque();
    const poderMistico = this.inteligencia * this.calcularMultiplicadorPosicao() * multInt;
    const danoBruto = this.aplicarTerritorioNoDano(
      Math.round((poderMistico + this._nivelAzar * 1.4) * multPrimeiro),
      territorio
    );
    const resultado = alvo.receberDano(danoBruto, {
      ignorarDefesa: true,
      ataqueDistancia: true,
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
        mensagem: `${this.nome} conjurou ${this.nomeHabilidadeEspecial}, mas ${alvo.nome} escapou do agouro!`,
      };
    }

    const doente = new DoenteEffect(3);
    alvo.aplicarEfeito(doente);

    return {
      tipo: "HABILIDADE",
      atorId: this.id,
      atorNome: this.nome,
      alvoId: alvo.id,
      alvoNome: alvo.nome,
      dano: resultado.danoFinal,
      pontosDelta: -this.custoPontosEspecial,
      statusAplicado: doente.nome,
      ...(resultado.absorvidoPorTampa ? { absorvidoPorTampa: true } : {}),
      ...(multInt > 1 ? { peculiaridadeAtivada: this.raca.peculiaridade.titulo } : {}),
      mensagem: `${this.nome} lançou ${this.nomeHabilidadeEspecial} em ${alvo.nome}: ${resultado.danoFinal} de dano mágico (ignorou Defesa!) e deixou o alvo ${doente.nome} por 3 turnos!`,
      mensagemHumana: `${this.nome} encarou ${alvo.nome} de cima do telhado com um olhar sinistro de gato preto.`,
    };
  }
}
