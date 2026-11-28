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

const RACA_TESTE = new RacaGato({
  codigo: "vira_lata",
  nome: "Raca de Teste",
  descricao: "Valores redondos para testar formulas exatas.",
  vidaBase: 100,
  forcaBase: 20,
  defesaBase: 10,
  velocidadeBase: 10,
  furtividadeBase: 10,
  inteligenciaBase: 10,
  pontosIniciais: 2,
  pontosMaximos: 5,
});

class GatoTeste extends Gato {
  constructor(props: PropsGato) {
    super({ raca: RACA_TESTE, alcance: "furtivo", ...props });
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

describe("Passo 2A/2E — Classe abstrata Gato (7 atributos vindos da Raca), Defesa, Pontos de Garra, Susto e EfeitoStatus", () => {
  it("deve herdar os 7 atributos iniciais diretamente da RacaGato e aplicar Defesa linear", () => {
    const maineCoon = new GatoTeste({
      id: 10,
      nome: "Thor Peludo",
      raca: RACAS_GATO.maine_coon,
    });
    expect(maineCoon.raca.nome).toBe("Maine Coon");
    expect(maineCoon.vidaMaxima).toBe(135);
    expect(maineCoon.forca).toBe(21);
    expect(maineCoon.defesa).toBe(13);
    expect(maineCoon.velocidade).toBe(7);
    expect(maineCoon.furtividade).toBe(5);
    expect(maineCoon.inteligencia).toBe(10);
    expect(maineCoon.pontosHabilidade).toBe(2);

    const sphynx = new GatoTeste({
      id: 11,
      nome: "Carequinha",
      raca: RACAS_GATO.sphynx,
    });
    expect(sphynx.vidaMaxima).toBe(85);
    expect(sphynx.defesa).toBe(5);
    expect(sphynx.inteligencia).toBe(21);
    expect(sphynx.pontosHabilidade).toBe(3);
    expect(sphynx.pontosHabilidadeMaximos).toBe(6);

    // Formula linear de Defesa: atacante forca 20 contra defesa 10 -> round(20 - 10 * 0.5) = 15
    const atacante = new GatoTeste({ id: 1, nome: "Frajola" });
    const defensor = new GatoTeste({ id: 2, nome: "Mingau" });
    const evento = atacante.atacar(defensor);
    expect(evento.dano).toBe(15);
    expect(defensor.vida).toBe(85);

    // Cura nunca ultrapassa vidaMaxima
    expect(defensor.recuperarVida(50)).toBe(15);
    expect(defensor.vida).toBe(100);
  });

  it("deve gerenciar Pontos de Garra (ataque +1, Afiar Garras +2 com escudo, Cochilo da Tarde +3 sem escudo)", () => {
    const gato = new GatoTeste({
      id: 1,
      nome: "Paçoca",
      ajustePontosIniciais: -2, // comeca com 0 para testar excecao
    });
    const alvo = new GatoTeste({ id: 2, nome: "Biscoito" });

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
      posicaoInicial: "infantaria",
      geradorAleatorio: () => 0.99,
    });

    const susto = assustado.reagirAoSusto("Moto barulhenta na rua");
    expect(susto.tipo).toBe("SUSTO");
    expect(susto.esquivou).toBeUndefined();
    expect(assustado.posicao).toBe("retaguarda");
    expect(assustado.pontosHabilidade).toBe(1);
    expect(assustado.vida).toBe(100);

    const furtivo = new GatoTeste({
      id: 21,
      nome: "Ligeiro",
      raca: RACAS_GATO.bengal,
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
      ajusteVidaMaxima: -85, // 15 vida
      ajusteDefesa: -10, // 0 defesa
    });
    const gatoB = new GatoTeste({
      id: 2,
      nome: "Garfield",
      ajusteVidaMaxima: -85,
      ajusteDefesa: -10,
    });

    expect(() => gatoA.atacar(gatoA)).toThrow(BatalhaInvalidaError);

    gatoA.atacar(gatoB);
    expect(gatoB.estaVivo()).toBe(false);
    expect(() => gatoB.atacar(gatoA)).toThrow(JogadorDerrotadoError);
    expect(() => gatoB.cochiloDaTarde()).toThrow(JogadorDerrotadoError);
    expect(() => gatoA.atacar(gatoB)).toThrow(JogadorDerrotadoError);
  });

  it("deve diferenciar Sangramento (dano direto ignorando Defesa) de Adoentado (debuff puro)", () => {
    const gato = new GatoTeste({ id: 1, nome: "Chico" });
    const inimigo = new GatoTeste({
      id: 2,
      nome: "Bento",
      ajusteDefesa: -10, // 0 defesa para checar ataque puro
    });

    // Furia (+30% ataque): 20 * 1.3 = 26
    gato.aplicarEfeito(new FuriaEffect(2, 0.3));
    expect(gato.atacar(inimigo).dano).toBe(26);

    // Escudo de Pelo (-35% dano recebido): 20 * 0.65 = 13 -> menos defesa*0.5 (5) = 8
    gato.aplicarEfeito(new EscudoPeloEffect(1, 0.35));
    expect(gato.receberDano(20).danoFinal).toBe(8);
    expect(gato.vida).toBe(92);

    // Sangramento (8 dano direto ignorando defesa/escudo) vs Adoentado (zero DoT, debuff puro)
    gato.aplicarEfeito(new SangramentoEffect(1, 8));
    gato.aplicarEfeito(new DoenteEffect(3, 0.2, 0.4, 0.15));

    const eventosTurno = gato.processarInicioTurno();
    expect(eventosTurno).toHaveLength(1);
    expect(eventosTurno[0]?.statusAplicado).toBe("Arranhado");
    expect(gato.vida).toBe(84); // 92 - 8

    // Adoentado reduz cura em 40%: round(20 * 0.60) = 12
    expect(gato.recuperarVida(20)).toBe(12);
    expect(gato.vida).toBe(96);

    // Adoentado aumenta dano sofrido em +15%: 20 * 1.15 = 23 -> menos defesa*0.5 (5) = 18
    expect(gato.receberDano(20).danoFinal).toBe(18);
    expect(gato.vida).toBe(78);

    // Limpar debuffs remove Adoentado e preserva Furia
    expect(gato.limparEfeitosNegativos()).toBe(1);
    expect(gato.efeitos.map((e) => e.id)).toEqual(["furia"]);

    // Adoentado reduz ataque em 20%: 20 * 0.8 = 16
    inimigo.aplicarEfeito(new DoenteEffect(2, 0.2, 0.4, 0.15));
    const alvoSemDefesa = new GatoTeste({ id: 3, nome: "Alvo", ajusteDefesa: -10 });
    expect(inimigo.atacar(alvoSemDefesa).dano).toBe(16);
  });
});
