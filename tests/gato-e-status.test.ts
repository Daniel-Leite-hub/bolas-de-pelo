import { describe, expect, it } from "vitest";
import {
  EscudoPeloEffect,
  FuriaEffect,
  SangramentoEffect,
  VenenoEffect,
} from "../src/domain/effects";
import { Gato, type PropsGato } from "../src/domain/entities/Gato";
import {
  BatalhaInvalidaError,
  EnergiaInsuficienteError,
  JogadorDerrotadoError,
} from "../src/domain/exceptions";
import type { EventoCombate } from "../src/domain/types/CombateTypes";

class GatoTeste extends Gato {
  constructor(props: PropsGato) {
    super(props);
  }
  public get classeNome(): string {
    return "Gato de Teste";
  }

  public get nomeHabilidadeEspecial(): string {
    return "Miau Especial";
  }

  public get descricaoHabilidadeEspecial(): string {
    return "Causa 30 de dano consumindo 2 pontos de habilidade.";
  }

  public get custoPontosEspecial(): number {
    return 2;
  }

  public usarHabilidadeEspecial(alvo: Gato): EventoCombate {
    this.validarPodeAgir("usar habilidade especial");
    this.validarAlvoOfensivo(alvo);
    this.consumirPontosHabilidade(this.custoPontosEspecial);

    const resultado = alvo.receberDano(30);
    return {
      tipo: "HABILIDADE",
      atorId: this.id,
      atorNome: this.nome,
      alvoId: alvo.id,
      alvoNome: alvo.nome,
      dano: resultado.danoFinal,
      pontosDelta: -this.custoPontosEspecial,
      mensagem: `${this.nome} usou ${this.nomeHabilidadeEspecial} em ${alvo.nome}!`,
    };
  }
}

describe("Passo 2A — Classe abstrata Gato, Pontos de Habilidade e EfeitoStatus", () => {
  it("deve preservar encapsulamento, limites e formula linear de defesa", () => {
    const atacante = new GatoTeste({
      id: 1,
      nome: "Frajola",
      vidaMaxima: 100,
      forcaAtaque: 20,
      defesa: 6,
      velocidade: 10,
    });
    const defensor = new GatoTeste({
      id: 2,
      nome: "Mingau",
      vidaMaxima: 100,
      forcaAtaque: 10,
      defesa: 10,
      velocidade: 8,
    });

    // Dano esperado: round(20 - 10 * 0.5) = 15
    const evento = atacante.atacar(defensor);
    expect(evento.dano).toBe(15);
    expect(defensor.vida).toBe(85);

    // Defesa muito alta ainda garante dano minimo de 1
    const tanqueExtremo = new GatoTeste({
      id: 3,
      nome: "Muralha",
      vidaMaxima: 100,
      forcaAtaque: 5,
      defesa: 100,
      velocidade: 5,
    });
    const resultadoMinimo = tanqueExtremo.receberDano(10);
    expect(resultadoMinimo.danoFinal).toBe(1);
    expect(tanqueExtremo.vida).toBe(99);

    // Cura nunca ultrapassa vidaMaxima
    expect(defensor.recuperarVida(50)).toBe(15);
    expect(defensor.vida).toBe(100);
  });

  it("deve gerenciar Pontos de Habilidade (escala 0..5), Afiar Garras e EnergiaInsuficienteError", () => {
    const gato = new GatoTeste({
      id: 1,
      nome: "Paçoca",
      vidaMaxima: 100,
      forcaAtaque: 18,
      defesa: 6,
      velocidade: 12,
      pontosHabilidadeIniciais: 1,
      pontosHabilidadeMaximos: 5,
    });
    const alvo = new GatoTeste({
      id: 2,
      nome: "Biscoito",
      vidaMaxima: 100,
      forcaAtaque: 14,
      defesa: 4,
      velocidade: 10,
    });

    // Tenta usar habilidade de custo 2 tendo apenas 1 ponto -> lanca EnergiaInsuficienteError
    expect(() => gato.usarHabilidadeEspecial(alvo)).toThrow(EnergiaInsuficienteError);

    // Ataque basico gera +1 ponto (1 -> 2)
    gato.atacar(alvo);
    expect(gato.pontosHabilidade).toBe(2);

    // Afiar Garras gera +2 pontos (2 -> 4) e aplica EscudoPeloEffect por 1 turno
    const eventoAfiar = gato.afiarGarras();
    expect(eventoAfiar.tipo).toBe("AFIAR_GARRAS");
    expect(eventoAfiar.pontosDelta).toBe(2);
    expect(gato.pontosHabilidade).toBe(4);
    expect(gato.efeitos).toHaveLength(1);
    expect(gato.efeitos[0]?.id).toBe("escudo_pelo");

    // Outro Afiar Garras respeita o teto de 5 pontos (+1 efetivo)
    const eventoTeto = gato.afiarGarras();
    expect(eventoTeto.pontosDelta).toBe(1);
    expect(gato.pontosHabilidade).toBe(5);

    // Agora habilidade especial funciona e consome 2 pontos (5 -> 3)
    gato.usarHabilidadeEspecial(alvo);
    expect(gato.pontosHabilidade).toBe(3);
  });

  it("deve lancar BatalhaInvalidaError e JogadorDerrotadoError em acoes ilegais", () => {
    const gatoA = new GatoTeste({
      id: 1,
      nome: "Tom",
      vidaMaxima: 20,
      forcaAtaque: 25,
      defesa: 0,
      velocidade: 10,
    });
    const gatoB = new GatoTeste({
      id: 2,
      nome: "Garfield",
      vidaMaxima: 20,
      forcaAtaque: 25,
      defesa: 0,
      velocidade: 10,
    });

    expect(() => gatoA.atacar(gatoA)).toThrow(BatalhaInvalidaError);

    gatoA.atacar(gatoB);
    expect(gatoB.estaVivo()).toBe(false);
    expect(() => gatoB.atacar(gatoA)).toThrow(JogadorDerrotadoError);
    expect(() => gatoA.atacar(gatoB)).toThrow(JogadorDerrotadoError);
  });

  it("deve aplicar corretamente os 4 EfeitoStatus polimorficos, duracao e limpeza de debuffs", () => {
    const gato = new GatoTeste({
      id: 1,
      nome: "Chico",
      vidaMaxima: 100,
      forcaAtaque: 20,
      defesa: 10,
      velocidade: 10,
    });
    const inimigo = new GatoTeste({
      id: 2,
      nome: "Bento",
      vidaMaxima: 100,
      forcaAtaque: 20,
      defesa: 0,
      velocidade: 10,
    });

    // Furia (+30% ataque): 20 * 1.3 = 26
    gato.aplicarEfeito(new FuriaEffect(2, 0.3));
    const golpeFurioso = gato.atacar(inimigo);
    expect(golpeFurioso.dano).toBe(26);

    // Escudo de Pelo (-35% dano recebido): 20 * 0.65 = 13 -> menos defesa*0.5 (5) = 8
    gato.aplicarEfeito(new EscudoPeloEffect(1, 0.35));
    const danoReduzido = gato.receberDano(20);
    expect(danoReduzido.danoFinal).toBe(8);
    expect(gato.vida).toBe(92);

    // Sangramento (8 dano direto ignorando defesa) + Veneno (6 dano direto e -35% cura)
    gato.aplicarEfeito(new SangramentoEffect(1, 8));
    gato.aplicarEfeito(new VenenoEffect(2, 6, 0.35));

    const eventosTurno = gato.processarInicioTurno();
    expect(eventosTurno).toHaveLength(2);
    // 92 - 8 (sangramento) - 6 (veneno) = 78
    expect(gato.vida).toBe(78);

    // Veneno ainda ativo reduz cura de 20 para round(20 * 0.65) = 13
    const curaEnvenenada = gato.recuperarVida(20);
    expect(curaEnvenenada).toBe(13);
    expect(gato.vida).toBe(91);

    // Limpar debuffs remove Veneno, mas mantem Furia (buff)
    const removidos = gato.limparEfeitosNegativos();
    expect(removidos).toBe(1);
    expect(gato.efeitos.map((e) => e.id)).toEqual(["furia"]);
  });
});
