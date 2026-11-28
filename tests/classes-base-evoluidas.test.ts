import { describe, expect, it } from "vitest";
import {
  BriguentoDeBeco,
  Gato,
  GatoDeBruxa,
  RACAS_GATO,
  RacaGato,
} from "../src/domain/entities";
import { EnergiaInsuficienteError } from "../src/domain/exceptions";

const RACA_NEUTRA = new RacaGato({
  codigo: "vira_lata",
  nome: "Neutra de Teste",
  descricao: "Sem modificadores para validar formulas base.",
  bonusVidaMaxima: 0,
  bonusForca: 0,
  bonusVelocidade: 0,
  bonusFurtividade: 0,
  bonusInteligencia: 0,
});

describe("Passo 2B/2D — Raca Laranja, Posicionamento 2x2, BriguentoDeBeco e GatoDeBruxa", () => {
  it("deve aplicar os bonus da raca Laranja nos 6 atributos (incluindo +1 Ponto de Garra inicial)", () => {
    const laranja = new BriguentoDeBeco({
      id: 1,
      nome: "Garfield do Beco",
      raca: RACAS_GATO.laranja,
    });

    expect(laranja.raca.nome).toBe("Laranja");
    expect(laranja.vidaMaxima).toBe(120); // 115 + 5
    expect(laranja.forca).toBe(23); // 20 + 3
    expect(laranja.velocidade).toBe(12); // 10 + 2
    expect(laranja.furtividade).toBe(4); // 6 - 2
    expect(laranja.inteligencia).toBe(5); // 6 - 1
    expect(laranja.pontosHabilidade).toBe(3); // 2 padrao + 1 bonus inicial
  });

  it("deve validar heranca, bonusAtaque, vantagem de Infantaria e Pata Pesada no BriguentoDeBeco", () => {
    const briguento = new BriguentoDeBeco({
      id: 2,
      nome: "Tigre",
      raca: RACA_NEUTRA,
      bonusAtaque: 6,
    });
    const alvo = new BriguentoDeBeco({
      id: 3,
      nome: "Bolinha",
      raca: RACA_NEUTRA,
    });

    expect(briguento).toBeInstanceOf(Gato);
    expect(briguento.alcance).toBe("corpo_a_corpo");
    expect(briguento.posicao).toBe("infantaria");

    briguento.bonusAtaque = -10;
    expect(briguento.bonusAtaque).toBe(6);

    // Infantaria: forca 20 * 1.15 = 23 + bonus 6 = 29
    const ataqueFrente = briguento.atacar(alvo);
    expect(ataqueFrente.dano).toBe(29);
    expect(alvo.vida).toBe(86);

    // Retaguarda: corpo a corpo sofre penalidade (20 * 0.85 = 17 + 6 = 23)
    briguento.posicao = "retaguarda";
    const ataqueAtras = briguento.atacar(alvo);
    expect(ataqueAtras.dano).toBe(23);

    // Pata Pesada consome 2 pontos e ativa Arrepiado (FuriaEffect)
    briguento.posicao = "infantaria";
    const pontosAntes = briguento.pontosHabilidade;
    const especial = briguento.usarHabilidadeEspecial(alvo);
    expect(especial.tipo).toBe("HABILIDADE");
    expect(briguento.pontosHabilidade).toBe(pontosAntes - 2);
    expect(briguento.efeitos.map((e) => e.id)).toEqual(["furia"]);
  });

  it("deve validar GatoDeBruxa escalando com Inteligencia, Sexta-Feira 13 e Mau-Olhado drenando ponto", () => {
    const bruxa = new GatoDeBruxa({
      id: 10,
      nome: "Salém",
      raca: RACA_NEUTRA,
      nivelAzar: 8,
      geradorAleatorio: () => 0.99,
    });
    const alvo = new BriguentoDeBeco({
      id: 11,
      nome: "Thor",
      raca: RACA_NEUTRA,
    });

    expect(bruxa).toBeInstanceOf(Gato);
    expect(bruxa.alcance).toBe("distancia");
    expect(bruxa.posicao).toBe("retaguarda");
    expect(bruxa.inteligencia).toBe(18);
    expect(bruxa.pontosHabilidade).toBe(3);

    // Sexta-Feira 13 na Retaguarda: round(18 * 1.15) = 21 + 8 * 1.5 (12) = 33!
    const especial = bruxa.usarHabilidadeEspecial(alvo);
    expect(especial.dano).toBe(33);
    expect(alvo.vida).toBe(82); // 115 - 33
    expect(alvo.efeitos.map((e) => e.id)).toEqual(["doente"]);
    expect(bruxa.pontosHabilidade).toBe(1);

    expect(() => bruxa.usarHabilidadeEspecial(alvo)).toThrow(EnergiaInsuficienteError);

    // Alvo Adoentado dispara Mau-Olhado garantido drenando 1 ponto de garra do alvo
    const pontosAlvoAntes = alvo.pontosHabilidade;
    const golpeAzar = bruxa.atacar(alvo);
    expect(golpeAzar.dano).toBeGreaterThan(15);
    expect(alvo.pontosHabilidade).toBe(pontosAlvoAntes - 1);

    const ritual = bruxa.afiarGarras();
    expect(ritual.pontosDelta).toBe(3);
    expect(bruxa.pontosHabilidade).toBe(5);
    expect(bruxa.efeitos.map((e) => e.id)).toEqual(["escudo_pelo"]);
  });
});
