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
  bonusForca: 0,
  bonusVelocidade: 0,
  bonusFurtividade: 0,
  bonusInteligencia: 0,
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

describe("Passo 2A/2D — Classe abstrata Gato (6 atributos), Racas, Pontos de Garra, Susto e EfeitoStatus", () => {
  it("deve preservar encapsulamento dos 6 atributos e limites de vida", () => {
    const atacante = new GatoTeste({
      id: 1,
      nome: "Frajola",
      vidaMaxima: 100,
      forca: 20,
      velocidade: 10,
      furtividade: 12,
      inteligencia: 8,
    });
    const defensor = new GatoTeste({
      id: 2,
      nome: "Mingau",
      vidaMaxima: 100,
      forca: 10,
      velocidade: 8,
      furtividade: 10,
      inteligencia: 14,
    });

    expect(atacante.forca).toBe(20);
    expect(atacante.velocidade).toBe(10);
    expect(atacante.furtividade).toBe(12);
    expect(atacante.inteligencia).toBe(8);

    const evento = atacante.atacar(defensor);
    expect(evento.dano).toBe(20);
    expect(defensor.vida).toBe(80);

    // Cura nunca ultrapassa vidaMaxima
    expect(defensor.recuperarVida(50)).toBe(20);
    expect(defensor.vida).toBe(100);
  });

  it("deve aplicar modificadores de RacaGato nos 6 atributos iniciais respeitando limites", () => {
    const maineCoon = new GatoTeste({
      id: 10,
      nome: "Thor Peludo",
      vidaMaxima: 100,
      forca: 18,
      velocidade: 10,
      furtividade: 8,
      inteligencia: 8,
      raca: RACAS_GATO.maine_coon,
    });
    expect(maineCoon.raca.nome).toBe("Maine Coon");
    expect(maineCoon.vidaMaxima).toBe(120);
    expect(maineCoon.forca).toBe(22);
    expect(maineCoon.velocidade).toBe(8);
    expect(maineCoon.furtividade).toBe(6);
    expect(maineCoon.inteligencia).toBe(9);

    const sphynx = new GatoTeste({
      id: 11,
      nome: "Carequinha",
      vidaMaxima: 100,
      forca: 15,
      velocidade: 10,
      furtividade: 10,
      inteligencia: 12,
      raca: RACAS_GATO.sphynx,
    });
    expect(sphynx.vidaMaxima).toBe(90);
    expect(sphynx.inteligencia).toBe(17);
    expect(sphynx.pontosHabilidade).toBe(3);
    expect(sphynx.pontosHabilidadeMaximos).toBe(6);

    // Garante limite minimo de 1 em furtividade/inteligencia para Laranja com base baixa
    const laranjaBaseBaixa = new GatoTeste({
      id: 12,
      nome: "Tangerina",
      vidaMaxima: 100,
      forca: 10,
      velocidade: 10,
      furtividade: 1,
      inteligencia: 1,
      raca: RACAS_GATO.laranja,
    });
    expect(laranjaBaseBaixa.furtividade).toBe(1);
    expect(laranjaBaseBaixa.inteligencia).toBe(1);
    expect(laranjaBaseBaixa.pontosHabilidade).toBe(3);
  });

  it("deve gerenciar Pontos de Garra (ataque +1, Afiar Garras +2 com escudo, Cochilo da Tarde +3 sem escudo)", () => {
    const gato = new GatoTeste({
      id: 1,
      nome: "Paçoca",
      vidaMaxima: 100,
      forca: 18,
      velocidade: 12,
      furtividade: 10,
      inteligencia: 10,
      pontosHabilidadeIniciais: 0,
      pontosHabilidadeMaximos: 5,
    });
    const alvo = new GatoTeste({
      id: 2,
      nome: "Biscoito",
      vidaMaxima: 100,
      forca: 14,
      velocidade: 10,
      furtividade: 8,
      inteligencia: 8,
    });

    expect(() => gato.usarHabilidadeEspecial(alvo)).toThrow(EnergiaInsuficienteError);

    const eventoCochilo = gato.cochiloDaTarde();
    expect(eventoCochilo.tipo).toBe("COCHILO_DA_TARDE");
    expect(eventoCochilo.pontosDelta).toBe(3);
    expect(gato.pontosHabilidade).toBe(3);
    expect(gato.efeitos).toHaveLength(0);

    gato.usarHabilidadeEspecial(alvo);
    expect(gato.pontosHabilidade).toBe(1);

    gato.atacar(alvo);
    expect(gato.pontosHabilidade).toBe(2);

    const eventoAfiar = gato.afiarGarras();
    expect(eventoAfiar.tipo).toBe("AFIAR_GARRAS");
    expect(eventoAfiar.pontosDelta).toBe(2);
    expect(gato.pontosHabilidade).toBe(4);
    expect(gato.efeitos.map((e) => e.id)).toEqual(["escudo_pelo"]);

    const eventoTeto = gato.cochiloDaTarde();
    expect(eventoTeto.pontosDelta).toBe(1);
    expect(gato.pontosHabilidade).toBe(5);
  });

  it("deve reagir a sustos de carros/motos sem dano letal, recuando ou escapando com furtividade", () => {
    const assustado = new GatoTeste({
      id: 20,
      nome: "Pipoca",
      vidaMaxima: 100,
      forca: 12,
      velocidade: 10,
      furtividade: 5,
      inteligencia: 10,
      posicaoInicial: "infantaria",
      geradorAleatorio: () => 0.99,
    });

    const susto = assustado.reagirAoSusto("Moto barulhenta na rua");
    expect(susto.tipo).toBe("SUSTO");
    expect(susto.esquivou).toBeUndefined();
    expect(assustado.posicao).toBe("retaguarda");
    expect(assustado.pontosHabilidade).toBe(1);
    expect(assustado.vida).toBe(100); // somente o susto, nunca atropelamento!

    const furtivo = new GatoTeste({
      id: 21,
      nome: "Ligeiro",
      vidaMaxima: 100,
      forca: 12,
      velocidade: 14,
      furtividade: 18,
      inteligencia: 10,
      posicaoInicial: "infantaria",
      geradorAleatorio: () => 0.1,
    });

    const escapou = furtivo.reagirAoSusto("Buzina de carro");
    expect(escapou.esquivou).toBe(true);
    expect(furtivo.posicao).toBe("infantaria");
    expect(furtivo.pontosHabilidade).toBe(2);
  });

  it("deve lancar BatalhaInvalidaError e JogadorDerrotadoError em acoes ilegais", () => {
    const gatoA = new GatoTeste({
      id: 1,
      nome: "Tom",
      vidaMaxima: 20,
      forca: 25,
      velocidade: 10,
      furtividade: 8,
      inteligencia: 8,
    });
    const gatoB = new GatoTeste({
      id: 2,
      nome: "Garfield",
      vidaMaxima: 20,
      forca: 25,
      velocidade: 10,
      furtividade: 8,
      inteligencia: 8,
    });

    expect(() => gatoA.atacar(gatoA)).toThrow(BatalhaInvalidaError);

    gatoA.atacar(gatoB);
    expect(gatoB.estaVivo()).toBe(false);
    expect(() => gatoB.atacar(gatoA)).toThrow(JogadorDerrotadoError);
    expect(() => gatoB.cochiloDaTarde()).toThrow(JogadorDerrotadoError);
    expect(() => gatoA.atacar(gatoB)).toThrow(JogadorDerrotadoError);
  });

  it("deve diferenciar Sangramento (dano direto) de Adoentado (debuff puro)", () => {
    const gato = new GatoTeste({
      id: 1,
      nome: "Chico",
      vidaMaxima: 100,
      forca: 20,
      velocidade: 10,
      furtividade: 10,
      inteligencia: 10,
    });
    const inimigo = new GatoTeste({
      id: 2,
      nome: "Bento",
      vidaMaxima: 100,
      forca: 20,
      velocidade: 10,
      furtividade: 10,
      inteligencia: 10,
    });

    // Furia (+30% ataque): 20 * 1.3 = 26
    gato.aplicarEfeito(new FuriaEffect(2, 0.3));
    expect(gato.atacar(inimigo).dano).toBe(26);

    // Escudo de Pelo (-35% dano recebido): round(20 * 0.65) = 13
    gato.aplicarEfeito(new EscudoPeloEffect(1, 0.35));
    expect(gato.receberDano(20).danoFinal).toBe(13);
    expect(gato.vida).toBe(87);

    // Sangramento (8 dano direto) vs Adoentado (zero DoT, debuff puro)
    gato.aplicarEfeito(new SangramentoEffect(1, 8));
    gato.aplicarEfeito(new DoenteEffect(3, 0.2, 0.4, 0.15));

    const eventosTurno = gato.processarInicioTurno();
    expect(eventosTurno).toHaveLength(1);
    expect(eventosTurno[0]?.statusAplicado).toBe("Arranhado");
    expect(gato.vida).toBe(79); // 87 - 8

    // Adoentado reduz cura em 40%: round(20 * 0.60) = 12
    expect(gato.recuperarVida(20)).toBe(12);
    expect(gato.vida).toBe(91);

    // Adoentado aumenta dano sofrido em +15%: round(20 * 1.15) = 23
    expect(gato.receberDano(20).danoFinal).toBe(23);
    expect(gato.vida).toBe(68);

    // Limpar debuffs remove Adoentado e preserva Furia
    expect(gato.limparEfeitosNegativos()).toBe(1);
    expect(gato.efeitos.map((e) => e.id)).toEqual(["furia"]);

    // Adoentado reduz ataque em 20%: 20 * 0.8 = 16
    inimigo.aplicarEfeito(new DoenteEffect(2, 0.2, 0.4, 0.15));
    const alvo = new GatoTeste({
      id: 3,
      nome: "Alvo",
      vidaMaxima: 100,
      forca: 10,
      velocidade: 5,
      furtividade: 5,
      inteligencia: 5,
    });
    expect(inimigo.atacar(alvo).dano).toBe(16);
  });
});
