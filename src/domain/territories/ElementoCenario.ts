import { DoenteEffect, EscudoPeloEffect, FuriaEffect } from "../effects";
import type { Gato } from "../entities/Gato";
import { BatalhaInvalidaError, JogadorDerrotadoError } from "../exceptions";
import type { EventoCombate, GeradorAleatorio, PeriodoDia } from "../types/CombateTypes";

/**
 * Superclasse abstrata para objetos interativos do cenário disputados pelos gatos no turno
 * (Template Method: valida estado/disponibilidade, consome uso e delega o efeito específico).
 */
export abstract class ElementoCenario {
  private readonly _id: string;
  private readonly _nome: string;
  private readonly _descricao: string;
  private readonly _usosMaximos: number | null;
  private readonly _somenteDeDia: boolean;
  private _usosRestantes: number | null;

  protected constructor(
    id: string,
    nome: string,
    descricao: string,
    usosMaximos: number | null,
    somenteDeDia: boolean = false
  ) {
    this._id = id;
    this._nome = nome;
    this._descricao = descricao;
    this._usosMaximos = usosMaximos === null ? null : Math.max(1, Math.floor(usosMaximos));
    this._usosRestantes = this._usosMaximos;
    this._somenteDeDia = somenteDeDia;
  }

  public get id(): string {
    return this._id;
  }

  public get nome(): string {
    return this._nome;
  }

  public get descricao(): string {
    return this._descricao;
  }

  public get usosMaximos(): number | null {
    return this._usosMaximos;
  }

  public get usosRestantes(): number | null {
    return this._usosRestantes;
  }

  public get somenteDeDia(): boolean {
    return this._somenteDeDia;
  }

  public estaDisponivel(periodo: PeriodoDia): boolean {
    if (this._somenteDeDia && periodo !== "dia") {
      return false;
    }
    return this._usosRestantes === null || this._usosRestantes > 0;
  }

  public reiniciar(): void {
    this._usosRestantes = this._usosMaximos;
  }

  public interagir(
    gato: Gato,
    periodo: PeriodoDia,
    geradorAleatorio: GeradorAleatorio = Math.random
  ): EventoCombate {
    if (!gato.estaVivo()) {
      throw new JogadorDerrotadoError(gato.nome, `explorar ${this._nome}`);
    }
    if (this._somenteDeDia && periodo !== "dia") {
      throw new BatalhaInvalidaError(
        `${this._nome} só está disponível durante o Dia (à noite a vizinha já fechou a janela!).`
      );
    }
    if (this._usosRestantes !== null && this._usosRestantes <= 0) {
      throw new BatalhaInvalidaError(`${this._nome} já foi esgotado nesta batalha!`);
    }

    if (this._usosRestantes !== null) {
      this._usosRestantes -= 1;
    }

    return this.executarEfeito(gato, periodo, geradorAleatorio);
  }

  protected abstract executarEfeito(
    gato: Gato,
    periodo: PeriodoDia,
    geradorAleatorio: GeradorAleatorio
  ): EventoCombate;
}

/**
 * Carne no Varal (1 uso disputado por batalha):
 * Escala com Velocidade + Furtividade; cura +18..24 HP, ativa Arrepiado (Fúria 2 turnos) e +1 Ponto de Garra!
 */
export class CarneNoVaral extends ElementoCenario {
  constructor() {
    super(
      "carne_no_varal",
      "Carne no Varal",
      "Disputa única na batalha: pula no varal (Velocidade/Furtividade), cura ~20 HP, ganha Arrepiado (2 turnos) e +1 pt!",
      1,
      false
    );
  }

  protected executarEfeito(gato: Gato): EventoCombate {
    const bonusAgilidade = Math.round((gato.velocidade + gato.furtividade) * 0.15);
    const curaReal = gato.recuperarVida(18 + bonusAgilidade);
    const furia = new FuriaEffect(2, 0.3);
    gato.aplicarEfeito(furia);
    const pontos = gato.ganharPontosHabilidade(1);

    return {
      tipo: "CENARIO",
      atorId: gato.id,
      atorNome: gato.nome,
      alvoId: gato.id,
      alvoNome: gato.nome,
      cura: curaReal,
      pontosDelta: pontos,
      statusAplicado: furia.nome,
      mensagem: `${gato.nome} deu um salto e abocanhou a Carne no Varal! (+${curaReal} vida, ${furia.nome} 2 turnos e +${pontos} pt)`,
      mensagemHumana: `"EI! Larga essa carne de sol do varal, gato danado!" — ${gato.nome} saiu correndo cheio de energia!`,
    };
  }
}

/**
 * Lixeira do Beco (2 usos por batalha):
 * Escala com Inteligência (+1 pt bônus para Fortaleza de Lata!).
 * Risco/Recompensa: se acertar, cura +15 HP e +1 pt; se errar, fica Adoentado (1 turno) mas ganha +2 pts!
 */
export class LixeiraDoBeco extends ElementoCenario {
  constructor(nomeCustomizado: string = "Lixeira do Beco") {
    super(
      "lixeira_do_beco",
      nomeCustomizado,
      "2 usos: fuça com Inteligência (bônus para Fortaleza de Lata). Boa sorte dá +15 HP e +1 pt; azar aplica Adoentado (1 turno) mas dá +2 pts!",
      2,
      false
    );
  }

  protected executarEfeito(
    gato: Gato,
    _periodo: PeriodoDia,
    geradorAleatorio: GeradorAleatorio
  ): EventoCombate {
    const bonusFortaleza = gato.classeNome === "Fortaleza de Lata" ? 1 : 0;
    const chanceBoaComida = Math.min(0.95, 0.35 + gato.inteligencia * 0.04);
    const achouComidaBoa = geradorAleatorio() < chanceBoaComida;

    if (achouComidaBoa) {
      const curaReal = gato.recuperarVida(15);
      const pontos = gato.ganharPontosHabilidade(1 + bonusFortaleza);
      return {
        tipo: "CENARIO",
        atorId: gato.id,
        atorNome: gato.nome,
        alvoId: gato.id,
        alvoNome: gato.nome,
        cura: curaReal,
        pontosDelta: pontos,
        mensagem: `${gato.nome} fuçou ${this.nome} com esperteza e achou sobra de peixe! (+${curaReal} vida e +${pontos} pt${pontos === 1 ? "" : "s"})`,
        mensagemHumana: `${gato.nome} revirou a sacola da lixeira e tirou uma espinha de peixe inteira.`,
      };
    }

    const doente = new DoenteEffect(1);
    gato.aplicarEfeito(doente);
    const pontos = gato.ganharPontosHabilidade(2 + bonusFortaleza);
    return {
      tipo: "CENARIO",
      atorId: gato.id,
      atorNome: gato.nome,
      alvoId: gato.id,
      alvoNome: gato.nome,
      pontosDelta: pontos,
      statusAplicado: doente.nome,
      mensagem: `${gato.nome} comeu algo suspeito em ${this.nome}: ficou ${doente.nome} (1 turno), mas ficou agitado com +${pontos} pts!`,
      mensagemHumana: `${gato.nome} mastigou algo azedo na lixeira e fez careta balançando a cabeça!`,
    };
  }
}

/**
 * Árvore da Praça (reutilizável):
 * Escala com Furtividade — sobe para a Retaguarda (respeitando Peso Pesado do Maine Coon),
 * ativa Pelo Blindado (1 turno) e recupera +1 pt (+2 se Furtividade >= 15)!
 */
export class ArvoreDaPraca extends ElementoCenario {
  constructor(nomeCustomizado: string = "Árvore da Praça") {
    super(
      "arvore_da_praca",
      nomeCustomizado,
      "Reutilizável: escala com Furtividade — sobe nos galhos (Retaguarda), ativa Pelo Blindado (1 turno) e gera +1 pt (+2 se Furt >= 15).",
      null,
      false
    );
  }

  protected executarEfeito(gato: Gato): EventoCombate {
    const subiuRetaguarda = gato.moverPosicaoForcada("retaguarda");
    const escudo = new EscudoPeloEffect(1, 0.35);
    gato.aplicarEfeito(escudo);
    const ganhoBase = gato.furtividade >= 15 ? 2 : 1;
    const pontos = gato.ganharPontosHabilidade(ganhoBase);

    return {
      tipo: "CENARIO",
      atorId: gato.id,
      atorNome: gato.nome,
      alvoId: gato.id,
      alvoNome: gato.nome,
      pontosDelta: pontos,
      statusAplicado: escudo.nome,
      mensagem: `${gato.nome} escalou ${this.nome}${
        subiuRetaguarda ? " (recuou para a Retaguarda)" : " (se protegeu no tronco)"
      }, ganhou ${escudo.nome} e +${pontos} pt${pontos === 1 ? "" : "s"}!`,
      mensagemHumana: `${gato.nome} subiu nos galhos da árvore e ficou observando tudo lá de cima.`,
    };
  }
}

/**
 * Mulher que Alimenta Gatos — Dona Lurdes (2 usos, SOMENTE DE DIA!):
 * Escala com Inteligência (charme pidão): cura +16..22 HP, purifica debuffs e concede +1 pt!
 */
export class MulherQueAlimentaGatos extends ElementoCenario {
  constructor() {
    super(
      "mulher_alimenta_gatos",
      "Dona Lurdes (Tia dos Gatos)",
      "Apenas de Dia (2 usos): charme com Inteligência rende potinho de ração (+16 HP+, limpa debuffs e +1 pt)!",
      2,
      true
    );
  }

  protected executarEfeito(gato: Gato): EventoCombate {
    const debuffsLimpos = gato.limparEfeitosNegativos();
    const curaReal = gato.recuperarVida(16 + Math.round(gato.inteligencia * 0.25));
    const pontos = gato.ganharPontosHabilidade(1);

    return {
      tipo: "CENARIO",
      atorId: gato.id,
      atorNome: gato.nome,
      alvoId: gato.id,
      alvoNome: gato.nome,
      cura: curaReal,
      pontosDelta: pontos,
      mensagem: `Dona Lurdes serviu potinho fresquinho para ${gato.nome}: +${curaReal} vida${
        debuffsLimpos > 0 ? `, purificou ${debuffsLimpos} debuff(s)` : ""
      } e +${pontos} pt!`,
      mensagemHumana: `"Vem cá, bichinho lindo!" — Dona Lurdes colocou ração fresquinha no portão para ${gato.nome}.`,
    };
  }
}
