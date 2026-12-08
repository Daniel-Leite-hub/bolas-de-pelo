import { DoenteEffect, FuriaEffect, SangramentoEffect } from "../effects";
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

export interface OpcoesGatoChefe {
  readonly id: number;
  readonly nome?: string;
  readonly raca?: RacaGato;
  readonly apelidoGangue?: string;
  readonly posicaoInicial?: PosicaoFormacao;
  readonly iniciarEmFase2?: boolean;
  readonly npcId?: CodigoNpc;
  readonly geradorAleatorio?: GeradorAleatorio;
}

/**
 * Chefão Final da Campanha — Don Bigode, O Rei Demônio do Quarteirão (paródia de Final Boss de JRPG!).
 * Calibrado para 6-8 rodadas (165 HP base com Maine Coon).
 * Transição automática para Fase 2 ao cair para <= 50% de vida em `override receberDano()`.
 */
export class GatoChefe extends Gato {
  public static readonly CUSTO_MIADO_CHEFAO = 3;

  private readonly _iniciarEmFase2: boolean;
  private _faseAtual: 1 | 2 = 1;
  private _eventoTransicaoPendente: EventoCombate | null = null;

  constructor(opcoes: OpcoesGatoChefe) {
    super({
      id: opcoes.id,
      nome: opcoes.nome ?? "Don Bigode",
      alcance: "corpo_a_corpo",
      raca: opcoes.raca ?? RACAS_GATO.maine_coon,
      ajusteVidaMaxima: 70, // 95 (Maine Coon) + 70 = 165 HP para ritmo ágil de 6-8 rodadas
      ajusteForca: 3,
      ajusteInteligencia: 4,
      ajustePontosIniciais: 1,
      ajustePontosMaximos: 1,
      apelidoGangue: opcoes.apelidoGangue ?? "Império do Quarteirão",
      spriteId: "don-bigode",
      npcId: opcoes.npcId ?? "npc_don_bigode",
      ...(opcoes.posicaoInicial ? { posicaoInicial: opcoes.posicaoInicial } : {}),
      ...(opcoes.geradorAleatorio ? { geradorAleatorio: opcoes.geradorAleatorio } : {}),
    });
    this._iniciarEmFase2 = opcoes.iniciarEmFase2 ?? false;
    if (this._iniciarEmFase2) {
      this.ativarFase2Imediatamente();
    }
  }

  private ativarFase2Imediatamente(): void {
    this._faseAtual = 2;
    this.aplicarEfeito(new FuriaEffect(4, 0.35));
    this.ganharPontosHabilidade(2);
  }

  public get faseAtual(): 1 | 2 {
    return this._faseAtual;
  }

  public override get spriteVarianteId(): string {
    return this._faseAtual === 2 ? "don-bigode-fase2" : "don-bigode";
  }

  public override obterAlertaEspecialTelegraph(): string | null {
    if (!this.especialPronto) {
      return null;
    }
    return this._faseAtual === 2
      ? "ALERTA: Miado do Rei Furioso (+Arranhado + Inversão de Flanco!)"
      : "PRÓXIMO: Miado do Chefão (+Adoentado)";
  }

  public override get estrategiaIASugerida() {
    return "agressiva" as const;
  }

  public override consumirEventoPosDano(): EventoCombate | null {
    return this.consumirEventoTransicaoFase();
  }

  public consumirEventoTransicaoFase(): EventoCombate | null {
    const evento = this._eventoTransicaoPendente;
    this._eventoTransicaoPendente = null;
    return evento;
  }

  public get classeNome(): string {
    return "Rei Demônio do Quarteirão";
  }

  public get nomeHabilidadeEspecial(): string {
    return this._faseAtual === 2 ? "Miado do Rei Furioso" : "Miado do Chefão";
  }

  public get descricaoHabilidadeEspecial(): string {
    return "Chefão de 2 fases: Fase 1 causa dano alto e Adoentado. Fase 2 (<=50% vida) desperta Fúria do Rei, aplica Arranhado (10/turno) e arremessa o alvo para a outra linha!";
  }

  public get custoPontosEspecial(): number {
    return GatoChefe.CUSTO_MIADO_CHEFAO;
  }

  public override restaurarParaNovaBatalha(): void {
    super.restaurarParaNovaBatalha();
    this._faseAtual = 1;
    this._eventoTransicaoPendente = null;
    if (this._iniciarEmFase2) {
      this.ativarFase2Imediatamente();
    }
  }

  public override receberDano(valorBruto: number, opcoes?: OpcoesDano): ResultadoDano {
    const resultado = super.receberDano(valorBruto, opcoes);

    if (
      this._faseAtual === 1 &&
      this.estaVivo() &&
      this.vida <= Math.floor(this.vidaMaxima * 0.5)
    ) {
      this._faseAtual = 2;
      this.aplicarEfeito(new FuriaEffect(4, 0.35));
      const pontosGanhos = this.ganharPontosHabilidade(2);
      this._eventoTransicaoPendente = {
        tipo: "MUDANCA_FASE",
        atorId: this.id,
        atorNome: this.nome,
        pontosDelta: pontosGanhos,
        faseDespertada: 2,
        statusAplicado: "Arrepiado",
        mensagem: `FASE 2! ${this.nome} eriçou todo o pelo em Fúria do Rei (+35% ataque por 4 turnos e +${pontosGanhos} pts de garra)!`,
        mensagemHumana: `${this.nome} subiu no muro arqueando as costas e soltou um miado dramático que acordou a rua inteira!`,
      };
    }

    return resultado;
  }

  public usarHabilidadeEspecial(
    alvo: Gato,
    _aliados?: Gato[],
    territorio?: ModificadorCombateTerritorio
  ): EventoCombate {
    this.validarPodeAgir(`usar ${this.nomeHabilidadeEspecial}`);
    this.validarAlvoOfensivo(alvo);
    this.consumirPontosHabilidade(this.custoPontosEspecial);

    const multiplicadorFase = this._faseAtual === 2 ? 1.55 : 1.25;
    const danoBruto = this.aplicarTerritorioNoDano(
      Math.round(this.calcularAtaqueEfetivo() * multiplicadorFase),
      territorio
    );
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
        mensagem: `${this.nome} rugiu com ${this.nomeHabilidadeEspecial}, mas ${alvo.nome} escapou do impacto!`,
      };
    }

    if (this._faseAtual === 2) {
      const sangramento = new SangramentoEffect(2, 10);
      alvo.aplicarEfeito(sangramento);
      const novaPosicao = alvo.posicao === "infantaria" ? "retaguarda" : "infantaria";
      const moveu = alvo.moverPosicaoForcada(novaPosicao);

      return {
        tipo: "HABILIDADE",
        atorId: this.id,
        atorNome: this.nome,
        alvoId: alvo.id,
        alvoNome: alvo.nome,
        dano: resultado.danoFinal,
        pontosDelta: -this.custoPontosEspecial,
        inverterFlancoAlvo: moveu,
        statusAplicado: sangramento.nome,
        ...(resultado.absorvidoPorTampa ? { absorvidoPorTampa: true } : {}),
        mensagem: `${this.nome} devastou ${alvo.nome} com ${this.nomeHabilidadeEspecial} (${resultado.danoFinal} de dano), aplicou ${sangramento.nome}${
          moveu
            ? ` e arremessou o alvo para a ${alvo.posicao}!`
            : ` (mas ${alvo.nome} segurou firme na ${alvo.posicao}!)`
        }`,
        mensagemHumana: `${this.nome} deu uma corrida feroz espantando ${alvo.nome} pelo quintal inteiro!`,
      };
    }

    const doente = new DoenteEffect(2);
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
      mensagem: `${this.nome} intimidou ${alvo.nome} com ${this.nomeHabilidadeEspecial} (${resultado.danoFinal} de dano) deixando o alvo ${doente.nome}!`,
      mensagemHumana: `${this.nome} encarou ${alvo.nome} com um miado grave que deixou o rival todo encolhido.`,
    };
  }
}
