import { FuriaEffect } from "../effects";
import type { CodigoNpc } from "../narrative/DialogoTypes";
import type {
  EventoCombate,
  GeradorAleatorio,
  ModificadorCombateTerritorio,
  PosicaoFormacao,
} from "../types/CombateTypes";
import { Gato } from "./Gato";
import { RACAS_GATO, type RacaGato } from "./RacaGato";

export interface OpcoesGuerreiroDaLuzDePoste {
  readonly id: number;
  readonly nome: string;
  readonly raca?: RacaGato;
  readonly bonusAtaque?: number;
  readonly apelidoGangue?: string;
  readonly posicaoInicial?: PosicaoFormacao;
  readonly npcId?: CodigoNpc;
  readonly geradorAleatorio?: GeradorAleatorio;
}

/**
 * Evolução direta do `Guerreiro` do baseline (paródia de *Warrior of Light / Hero* de JRPG).
 * Identidade única: Quebra-Guarda de Infantaria — soma `_bonusAtaque` via `super.atacar()`,
 * e **Corte da Espinha Sagrada** despedaça `Pelo Blindado` do alvo antes de atingir e ativa `Arrepiado`.
 */
export class GuerreiroDaLuzDePoste extends Gato {
  public static readonly CUSTO_ESPECIAL = 2;

  private _bonusAtaque: number;

  constructor(opcoes: OpcoesGuerreiroDaLuzDePoste) {
    super({
      id: opcoes.id,
      nome: opcoes.nome,
      codigoJob: "guerreiro_luz_poste",
      raca: opcoes.raca ?? RACAS_GATO.vira_lata,
      alcance: "corpo_a_corpo",
      spriteId: "guerreiro-poste",
      ...(opcoes.apelidoGangue ? { apelidoGangue: opcoes.apelidoGangue } : {}),
      ...(opcoes.posicaoInicial ? { posicaoInicial: opcoes.posicaoInicial } : {}),
      ...(opcoes.npcId ? { npcId: opcoes.npcId } : {}),
      ...(opcoes.geradorAleatorio ? { geradorAleatorio: opcoes.geradorAleatorio } : {}),
    });
    const bonus = opcoes.bonusAtaque ?? 5;
    this._bonusAtaque = bonus >= 0 ? Math.round(bonus) : 0;
  }

  public get bonusAtaque(): number {
    return this._bonusAtaque;
  }

  public set bonusAtaque(valor: number) {
    if (valor >= 0) {
      this._bonusAtaque = Math.round(valor);
    }
  }

  public get classeNome(): string {
    return "Guerreiro da Luz de Poste";
  }

  public get nomeHabilidadeEspecial(): string {
    return "Corte da Espinha Sagrada";
  }

  public get descricaoHabilidadeEspecial(): string {
    return "Brande uma espinha de peixe gigante, quebra Pelo Blindado do alvo, causa golpe bruto com 2x o bônus de ataque e ativa Arrepiado (+30% ataque) em si.";
  }

  public get custoPontosEspecial(): number {
    return GuerreiroDaLuzDePoste.CUSTO_ESPECIAL;
  }

  public override selecionarAlvoPreferencialEspecial(alvosValidos: readonly Gato[]): Gato | undefined {
    return alvosValidos.find((alvo) => alvo.efeitos.some((efeito) => efeito.id === "escudo_pelo"));
  }

  public override atacar(
    adversario: Gato,
    territorio?: ModificadorCombateTerritorio
  ): EventoCombate {
    const eventoBase = super.atacar(adversario, territorio);

    if (eventoBase.esquivou || this._bonusAtaque <= 0 || !adversario.estaVivo()) {
      return eventoBase;
    }

    const extra = adversario.receberDano(this._bonusAtaque, {
      ignorarDefesa: true,
      ataqueCorpoACorpo: true,
      ...(territorio?.ehTerrenoFrio ? { terrenoFrio: true } : {}),
    });
    const danoTotal = (eventoBase.dano ?? 0) + extra.danoFinal;
    const absorvido = Boolean(eventoBase.absorvidoPorTampa || extra.absorvidoPorTampa);

    return {
      ...eventoBase,
      dano: danoTotal,
      ...(absorvido ? { absorvidoPorTampa: true } : {}),
      mensagem: `${this.nome} golpeou ${adversario.nome} sob a luz do poste causando ${danoTotal} de dano (inclui +${extra.danoFinal} de bônus heroico)! (+${eventoBase.pontosDelta ?? 0} pt)`,
      mensagemHumana: `${this.nome} deu uma patada exagerada em ${adversario.nome} bem embaixo do poste da esquina.`,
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

    // Identidade única: quebra Pelo Blindado do inimigo antes do impacto!
    const quebrouEscudo = alvo.removerEfeitoPorId("escudo_pelo");
    const multPrimeiro = this.consumirBonusPrimeiroAtaque();

    const danoBruto = this.aplicarTerritorioNoDano(
      Math.round((this.calcularAtaqueEfetivo() + this._bonusAtaque * 2) * multPrimeiro),
      territorio
    );
    const resultado = alvo.receberDano(danoBruto, {
      ataqueCorpoACorpo: true,
      ...(territorio?.ehTerrenoFrio ? { terrenoFrio: true } : {}),
    });
    const furia = new FuriaEffect(2, 0.3);
    this.aplicarEfeito(furia);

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
        statusAplicado: furia.nome,
        ...(quebrouEscudo ? { quebrouEscudo: true } : {}),
        mensagem: `${this.nome} brandiu ${this.nomeHabilidadeEspecial}, mas ${alvo.nome} escapou! Ainda assim ${this.nome} ficou ${furia.nome}!`,
      };
    }

    return {
      tipo: "HABILIDADE",
      atorId: this.id,
      atorNome: this.nome,
      alvoId: alvo.id,
      alvoNome: alvo.nome,
      dano: resultado.danoFinal,
      pontosDelta: -this.custoPontosEspecial,
      statusAplicado: furia.nome,
      ...(resultado.absorvidoPorTampa ? { absorvidoPorTampa: true } : {}),
      ...(quebrouEscudo ? { quebrouEscudo: true } : {}),
      mensagem: `${this.nome} acertou ${alvo.nome} com ${this.nomeHabilidadeEspecial} (${resultado.danoFinal} de dano)${
        quebrouEscudo ? " despedaçando o Pelo Blindado do alvo" : ""
      } e ficou ${furia.nome} por 2 turnos!`,
      mensagemHumana: `${this.nome} abriu a guarda de ${alvo.nome} com um tapão dramático embaixo do poste!`,
    };
  }
}
