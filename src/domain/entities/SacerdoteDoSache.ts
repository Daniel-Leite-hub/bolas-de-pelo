import { JogadorDerrotadoError } from "../exceptions";
import type { CodigoNpc } from "../narrative/DialogoTypes";
import type {
  EventoCombate,
  GeradorAleatorio,
  IndicadorCargasGato,
  ModificadorCombateTerritorio,
  PosicaoFormacao,
} from "../types/CombateTypes";
import { Gato } from "./Gato";
import { RACAS_GATO, type RacaGato } from "./RacaGato";

export interface OpcoesSacerdoteDoSache {
  readonly id: number;
  readonly nome: string;
  readonly raca?: RacaGato;
  readonly estoquePetiscos?: number;
  readonly apelidoGangue?: string;
  readonly posicaoInicial?: PosicaoFormacao;
  readonly npcId?: CodigoNpc;
  readonly geradorAleatorio?: GeradorAleatorio;
}

/**
 * Paródia do *White Mage / Cleric* de JRPG (o gato mimado da vovó tratando sachê de atum como relíquia!).
 * Identidade única: Único especialista em curar aliados e purificar debuffs com `_estoquePetiscos` (3 cargas)
 * escalando com Inteligência; contra inimigos (1v1), lança *Miar Sagrado* (dano mágico + auto-cura + 1 pt de retorno).
 */
export class SacerdoteDoSache extends Gato {
  public static readonly CUSTO_SACHE = 2;
  public static readonly CURA_COM_PETISCO = 24;
  public static readonly CURA_SEM_PETISCO = 12;

  private readonly _estoqueInicial: number;
  private _estoquePetiscos: number;

  constructor(opcoes: OpcoesSacerdoteDoSache) {
    super({
      id: opcoes.id,
      nome: opcoes.nome,
      codigoJob: "sacerdote_sache",
      raca: opcoes.raca ?? RACAS_GATO.persa,
      alcance: "distancia",
      ajustePontosIniciais: 1,
      ajustePontosMaximos: 1,
      spriteId: "sacerdote-sache",
      ...(opcoes.apelidoGangue ? { apelidoGangue: opcoes.apelidoGangue } : {}),
      ...(opcoes.posicaoInicial ? { posicaoInicial: opcoes.posicaoInicial } : {}),
      ...(opcoes.npcId ? { npcId: opcoes.npcId } : {}),
      ...(opcoes.geradorAleatorio ? { geradorAleatorio: opcoes.geradorAleatorio } : {}),
    });
    const estoque = Math.max(1, Math.floor(opcoes.estoquePetiscos ?? 3));
    this._estoqueInicial = estoque;
    this._estoquePetiscos = estoque;
  }

  public get estoquePetiscos(): number {
    return this._estoquePetiscos;
  }

  public override get indicadorCargas(): IndicadorCargasGato {
    return {
      tipo: "sache",
      atual: this._estoquePetiscos,
      maximo: this._estoqueInicial,
    };
  }

  public override get especialAceitaAliado(): boolean {
    return true;
  }

  public override get prioridadeAlvoIA(): number {
    return 30;
  }

  public override get estrategiaIASugerida() {
    return "suporte" as const;
  }

  public get classeNome(): string {
    return "Sacerdote do Sachê";
  }

  public get nomeHabilidadeEspecial(): string {
    return "Bênção do Sachê";
  }

  public get descricaoHabilidadeEspecial(): string {
    return "Em aliados (ou em si) abre 1 dos 3 sachês da vovó para curar (escala com Inteligência) e limpar debuffs; contra inimigos usa Miar Sagrado (dano + auto-cura + 1 pt de retorno).";
  }

  public get custoPontosEspecial(): number {
    return SacerdoteDoSache.CUSTO_SACHE;
  }

  public override restaurarParaNovaBatalha(): void {
    super.restaurarParaNovaBatalha();
    this._estoquePetiscos = this._estoqueInicial;
  }

  public override descansarEntreAtos(percentual: number = 0.5): number {
    const recuperado = super.descansarEntreAtos(percentual);
    this._estoquePetiscos = this._estoqueInicial;
    return recuperado;
  }

  public usarHabilidadeEspecial(
    alvo: Gato,
    aliados?: Gato[],
    territorio?: ModificadorCombateTerritorio
  ): EventoCombate {
    this.validarPodeAgir(`usar ${this.nomeHabilidadeEspecial}`);
    if (!alvo.estaVivo()) {
      throw new JogadorDerrotadoError(alvo.nome, "receber a habilidade");
    }

    const ehAliado =
      alvo.id === this.id || (aliados?.some((aliado) => aliado.id === alvo.id) ?? false);

    this.consumirPontosHabilidade(this.custoPontosEspecial);
    const multInt = this.calcularMultiplicadorInteligencia();

    if (ehAliado) {
      const multiplicadorPosicao = this.posicao === "retaguarda" ? 1.15 : 1;
      const bonusDia = territorio?.periodoAtual === "dia" ? 1.1 : 1;

      if (this._estoquePetiscos > 0) {
        this._estoquePetiscos -= 1;
        const debuffsRemovidos = alvo.limparEfeitosNegativos();
        const curaBase =
          (SacerdoteDoSache.CURA_COM_PETISCO + Math.round(this.inteligencia * 0.5)) * multInt;
        const curaPlanejada = Math.round(curaBase * multiplicadorPosicao * bonusDia);
        const curaReal = alvo.recuperarVida(curaPlanejada);

        return {
          tipo: "CURA",
          atorId: this.id,
          atorNome: this.nome,
          alvoId: alvo.id,
          alvoNome: alvo.nome,
          cura: curaReal,
          pontosDelta: -this.custoPontosEspecial,
          ...(multInt > 1 ? { peculiaridadeAtivada: this.raca.peculiaridade.titulo } : {}),
          mensagem: `${this.nome} abençoou ${alvo.nome} com ${this.nomeHabilidadeEspecial}: +${curaReal} de vida${
            debuffsRemovidos > 0 ? ` e purificou ${debuffsRemovidos} debuff(s)` : ""
          }! (Restam ${this._estoquePetiscos} sachês)`,
          mensagemHumana: `${this.nome} dividiu um sachê fresquinho da cozinha da vovó com ${alvo.nome}.`,
        };
      }

      const curaLeve = alvo.recuperarVida(
        Math.round(SacerdoteDoSache.CURA_SEM_PETISCO * multiplicadorPosicao)
      );
      return {
        tipo: "CURA",
        atorId: this.id,
        atorNome: this.nome,
        alvoId: alvo.id,
        alvoNome: alvo.nome,
        cura: curaLeve,
        pontosDelta: -this.custoPontosEspecial,
        mensagem: `${this.nome} ficou sem sachês, mas deu uma lambida abençoada em ${alvo.nome} (+${curaLeve} de vida)!`,
        mensagemHumana: `${this.nome} lambeu a orelha de ${alvo.nome} para acalmar os ânimos.`,
      };
    }

    // Contra inimigo (Duelo 1v1): Miar Sagrado (paródia de Holy!) — dano + auto-cura + 1 pt de retorno
    const multPrimeiro = this.consumirBonusPrimeiroAtaque();
    const danoBruto = this.aplicarTerritorioNoDano(
      Math.round((this.inteligencia * 0.95 * multInt + this.forca * 0.4) * multPrimeiro),
      territorio
    );
    const resultado = alvo.receberDano(danoBruto, {
      ataqueDistancia: true,
      ...(territorio?.ehTerrenoFrio ? { terrenoFrio: true } : {}),
    });
    const autoCura = this.recuperarVida(Math.round((10 + this.inteligencia * 0.35) * multInt));
    const retornoPt = this.ganharPontosHabilidade(1);

    return {
      tipo: resultado.esquivou ? "ESQUIVA" : "HABILIDADE",
      atorId: this.id,
      atorNome: this.nome,
      alvoId: alvo.id,
      alvoNome: alvo.nome,
      dano: resultado.danoFinal,
      cura: autoCura,
      pontosDelta: -this.custoPontosEspecial + retornoPt,
      esquivou: resultado.esquivou,
      ...(resultado.absorvidoPorTampa ? { absorvidoPorTampa: true } : {}),
      mensagem: `${this.nome} entoou Miar Sagrado contra ${alvo.nome} (${resultado.danoFinal} de dano), recuperou +${autoCura} de vida e reaveu +${retornoPt} pt!`,
      mensagemHumana: `${this.nome} fez olhinhos pidões brilhantes para desconcentrar ${alvo.nome} enquanto beliscava um petisco.`,
    };
  }
}
