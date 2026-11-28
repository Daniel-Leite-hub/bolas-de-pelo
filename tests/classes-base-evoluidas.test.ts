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
  bonusAtaque: 0,
  bonusDefesa: 0,
  bonusVelocidade: 0,
});

describe("Passo 2B — Raca Laranja, Posicionamento 2x2, BriguentoDeBeco e GatoDeBruxa", () => {
  it("deve aplicar os bonus da raca Laranja (incluindo +1 Ponto de Garra inicial)", () => {
    const laranja = new BriguentoDeBeco({
      id: 1,
      nome: "Garfield do Beco",
      raca: RACAS_GATO.laranja,
    });

    expect(laranja.raca.nome).toBe("Laranja");
    expect(laranja.vidaMaxima).toBe(120); // 115 + 5
    expect(laranja.forcaAtaque).toBe(23); // 20 + 3
    expect(laranja.defesa).toBe(7); // 8 - 1
    expect(laranja.velocidade).toBe(12); // 10 + 2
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

    // Setter protegido nao aceita valor negativo
    briguento.bonusAtaque = -10;
    expect(briguento.bonusAtaque).toBe(6);

    // Ataque na Infantaria: forca 20 * 1.15 = 23 -> menos defesa*0.5 (4) = 19, mais bonus 6 = 25
    const ataqueFrente = briguento.atacar(alvo);
    expect(ataqueFrente.dano).toBe(25);
    expect(alvo.vida).toBe(90);

    // Movendo para Retaguarda, corpo a corpo sofre penalidade (0.85x -> 17 - 4 = 13, +6 = 19)
    briguento.posicao = "retaguarda";
    const ataqueAtras = briguento.atacar(alvo);
    expect(ataqueAtras.dano).toBe(19);

    // Pata Pesada na Infantaria consome 2 pontos e ativa Arrepiado (FuriaEffect)
    briguento.posicao = "infantaria";
    const pontosAntes = briguento.pontosHabilidade;
    const especial = briguento.usarHabilidadeEspecial(alvo);
    expect(especial.tipo).toBe("HABILIDADE");
    expect(briguento.pontosHabilidade).toBe(pontosAntes - 2);
    expect(briguento.efeitos.map((e) => e.id)).toEqual(["furia"]);
  });

  it("deve validar GatoDeBruxa: Retaguarda, afiarGarras (+3), Sexta-Feira 13 (Doente) e Mau-Olhado drenando ponto", () => {
    // RNG deterministico retornando 0.99 -> sem azar aleatorio puro no 1o golpe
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
    expect(bruxa.pontosHabilidade).toBe(3);
    expect(bruxa.pontosHabilidadeMaximos).toBe(6);

    // Sexta-Feira 13 na Retaguarda: round(16 * 1.15) = 18 + 8 * 1.5 (12) = 30 ignorando defesa!
    const especial = bruxa.usarHabilidadeEspecial(alvo);
    expect(especial.dano).toBe(30);
    expect(alvo.vida).toBe(85); // 115 - 30
    expect(alvo.efeitos.map((e) => e.id)).toEqual(["doente"]);
    expect(bruxa.pontosHabilidade).toBe(1);

    // Tentar usar novamente com apenas 1 ponto -> lanca EnergiaInsuficienteError
    expect(() => bruxa.usarHabilidadeEspecial(alvo)).toThrow(EnergiaInsuficienteError);

    // Como alvo agora esta Adoentado (debuff), ataque basico dispara Mau-Olhado garantido!
    // Dano base (18 * 1.15 por Adoentado = 20.7 -> -4 def = 17) + danoAgouro (8 * 1.15 = 9) = 26
    // e drena 1 Ponto de Garra do alvo (2 -> 1)
    const pontosAlvoAntes = alvo.pontosHabilidade;
    const golpeAzar = bruxa.atacar(alvo);
    expect(golpeAzar.dano).toBeGreaterThan(18);
    expect(alvo.pontosHabilidade).toBe(pontosAlvoAntes - 1);

    // Sobrescrita de afiarGarras recupera +3 pontos (2 -> 5) + Pelo Blindado
    const ritual = bruxa.afiarGarras();
    expect(ritual.pontosDelta).toBe(3);
    expect(bruxa.pontosHabilidade).toBe(5);
    expect(bruxa.efeitos.map((e) => e.id)).toEqual(["escudo_pelo"]);
  });
});
