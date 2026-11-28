import { describe, expect, it } from "vitest";
import {
  DoenteEffect,
  EscudoPeloEffect,
  FuriaEffect,
  SangramentoEffect,
} from "../src/domain/effects";
import { Gato, type PropsGato } from "../src/domain/entities/Gato";
import { RACAS_GATO, RacaGato } from "../src/domain/entities/RacaGato";
import {
  BatalhaInvalidaError,
  EnergiaInsuficienteError,
  JogadorDerrotadoError,
} from "../src/domain/exceptions";
import type { EventoCombate } from "../src/domain/types/CombateTypes";

const RACA_NEUTRA = new RacaGato({
  codigo: "vira_lata",
  nome: "Neutra de Teste",
  descricao: "Sem modificadores para testar formulas exatas.",
  bonusVidaMaxima: 0,
  bonusAtaque: 0,
  bonusDefesa: 0,
  bonusVelocidade: 0,
});

class GatoTeste extends Gato {
  constructor(props: PropsGato) {
    super({ raca: RACA_NEUTRA, alcance: "furtivo", ...props });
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

describe("Passo 2A — Classe abstrata Gato, Racas, Pontos de Garra e EfeitoStatus", () => {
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

  it("deve aplicar modificadores de RacaGato nos atributos iniciais respeitando limites", () => {
    const maineCoon = new GatoTeste({
      id: 10,
      nome: "Thor Peludo",
      vidaMaxima: 100,
      forcaAtaque: 18,
      defesa: 6,
      velocidade: 10,
      raca: RACAS_GATO.maine_coon,
    });
    expect(maineCoon.raca.nome).toBe("Maine Coon");
    expect(maineCoon.vidaMaxima).toBe(120);
    expect(maineCoon.forcaAtaque).toBe(21);
    expect(maineCoon.defesa).toBe(8);
    expect(maineCoon.velocidade).toBe(8);

    const sphynx = new GatoTeste({
      id: 11,
      nome: "Carequinha",
      vidaMaxima: 100,
      forcaAtaque: 15,
      defesa: 1, // 1 + (-2) deve limitar em 0
      velocidade: 10,
      raca: RACAS_GATO.sphynx,
    });
    expect(sphynx.vidaMaxima).toBe(90);
    expect(sphynx.defesa).toBe(0);
    expect(sphynx.pontosHabilidade).toBe(3); // 2 padrao + 1 bonus inicial
    expect(sphynx.pontosHabilidadeMaximos).toBe(6); // 5 padrao + 1 bonus maximo
  });

  it("deve gerenciar Pontos de Garra (ataque +1, Afiar Garras +2 com escudo, Cochilo da Tarde +3 sem escudo)", () => {
    const gato = new GatoTeste({
      id: 1,
      nome: "Paçoca",
      vidaMaxima: 100,
      forcaAtaque: 18,
      defesa: 6,
      velocidade: 12,
      pontosHabilidadeIniciais: 0,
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

    // Sem pontos -> habilidade de custo 2 lanca EnergiaInsuficienteError
    expect(() => gato.usarHabilidadeEspecial(alvo)).toThrow(EnergiaInsuficienteError);

    // Cochilo da Tarde recupera +3 pontos sem ativar escudo
    const eventoCochilo = gato.cochiloDaTarde();
    expect(eventoCochilo.tipo).toBe("COCHILO_DA_TARDE");
    expect(eventoCochilo.pontosDelta).toBe(3);
    expect(gato.pontosHabilidade).toBe(3);
    expect(gato.efeitos).toHaveLength(0);

    // Habilidade especial consome 2 pontos (3 -> 1)
    gato.usarHabilidadeEspecial(alvo);
    expect(gato.pontosHabilidade).toBe(1);

    // Ataque basico gera +1 ponto (1 -> 2)
    gato.atacar(alvo);
    expect(gato.pontosHabilidade).toBe(2);

    // Afiar Garras gera +2 pontos (2 -> 4) e ativa EscudoPeloEffect
    const eventoAfiar = gato.afiarGarras();
    expect(eventoAfiar.tipo).toBe("AFIAR_GARRAS");
    expect(eventoAfiar.pontosDelta).toBe(2);
    expect(gato.pontosHabilidade).toBe(4);
    expect(gato.efeitos.map((e) => e.id)).toEqual(["escudo_pelo"]);

    // Novo Cochilo da Tarde respeita o teto de 5 (+1 efetivo)
    const eventoTeto = gato.cochiloDaTarde();
    expect(eventoTeto.pontosDelta).toBe(1);
    expect(gato.pontosHabilidade).toBe(5);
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
    expect(() => gatoB.cochiloDaTarde()).toThrow(JogadorDerrotadoError);
    expect(() => gatoA.atacar(gatoB)).toThrow(JogadorDerrotadoError);
  });

  it("deve diferenciar Sangramento (dano direto por turno) de Adoentado (debuff de ataque, cura e vulnerabilidade)", () => {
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
    expect(gato.atacar(inimigo).dano).toBe(26);

    // Escudo de Pelo (-35% dano recebido): 20 * 0.65 = 13 -> menos defesa*0.5 (5) = 8
    gato.aplicarEfeito(new EscudoPeloEffect(1, 0.35));
    expect(gato.receberDano(20).danoFinal).toBe(8);
    expect(gato.vida).toBe(92);

    // Adoentado (debuff puro: sem dano por turno, -20% ataque, -40% cura, +15% dano sofrido)
    // Sangramento (DoT puro: 8 dano direto ignorando defesa/escudo)
    gato.aplicarEfeito(new SangramentoEffect(1, 8));
    gato.aplicarEfeito(new DoenteEffect(3, 0.2, 0.4, 0.15));

    const eventosTurno = gato.processarInicioTurno();
    // Apenas Sangramento gera evento de dano por turno; Doente nao causa DoT!
    expect(eventosTurno).toHaveLength(1);
    expect(eventosTurno[0]?.statusAplicado).toBe("Arranhado");
    expect(gato.vida).toBe(84); // 92 - 8

    // Adoentado reduz cura em 40%: round(20 * 0.60) = 12
    expect(gato.recuperarVida(20)).toBe(12);
    expect(gato.vida).toBe(96);

    // Adoentado aumenta dano sofrido em +15%: 20 * 1.15 = 23 -> menos defesa*0.5 (5) = 18
    expect(gato.receberDano(20).danoFinal).toBe(18);
    expect(gato.vida).toBe(78);

    // Limpar debuffs remove Adoentado, mas mantem Furia (buff)
    expect(gato.limparEfeitosNegativos()).toBe(1);
    expect(gato.efeitos.map((e) => e.id)).toEqual(["furia"]);

    // Confirmando penalidade de ataque de Adoentado isolado em inimigo (20 * 0.8 = 16)
    inimigo.aplicarEfeito(new DoenteEffect(2, 0.2, 0.4, 0.15));
    const alvoSemDefesa = new GatoTeste({
      id: 3,
      nome: "Alvo",
      vidaMaxima: 100,
      forcaAtaque: 10,
      defesa: 0,
      velocidade: 5,
    });
    expect(inimigo.atacar(alvoSemDefesa).dano).toBe(16);
  });
});
