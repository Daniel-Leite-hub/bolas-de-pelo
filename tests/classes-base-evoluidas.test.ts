import { describe, expect, it } from "vitest";
import { EscudoPeloEffect } from "../src/domain/effects";
import {
  BriguentoDeBeco,
  Gato,
  GatoDeBruxa,
  RACAS_GATO,
  RacaGato,
} from "../src/domain/entities";
import { EnergiaInsuficienteError } from "../src/domain/exceptions";

const RACA_BASE = new RacaGato({
  codigo: "vira_lata",
  nome: "Base de Teste",
  descricao: "Atributos base redondos para validar mecanicas das classes.",
  vidaBase: 100,
  forcaBase: 20,
  defesaBase: 10,
  velocidadeBase: 10,
  furtividadeBase: 10,
  inteligenciaBase: 18,
  pontosIniciais: 2,
  pontosMaximos: 5,
});

describe("Passo 2B/2E — Raca Laranja, BriguentoDeBeco (Quebra-Guarda) e GatoDeBruxa (Azar/Adoentado)", () => {
  it("deve refletir exatamente os 7 atributos da raca Laranja no gato criado", () => {
    const laranja = new BriguentoDeBeco({
      id: 1,
      nome: "Garfield do Beco",
      raca: RACAS_GATO.laranja,
    });

    expect(laranja.raca.nome).toBe("Laranja");
    expect(laranja.vidaMaxima).toBe(110);
    expect(laranja.forca).toBe(20);
    expect(laranja.defesa).toBe(7);
    expect(laranja.velocidade).toBe(14);
    expect(laranja.furtividade).toBe(6);
    expect(laranja.inteligencia).toBe(7);
    expect(laranja.pontosHabilidade).toBe(3);
  });

  it("deve validar BriguentoDeBeco: bonusAtaque, vantagem Infantaria e Pata Pesada quebrando Pelo Blindado", () => {
    const briguento = new BriguentoDeBeco({
      id: 2,
      nome: "Tigre",
      raca: RACA_BASE,
      bonusAtaque: 6,
    });
    const alvo = new BriguentoDeBeco({
      id: 3,
      nome: "Bolinha",
      raca: RACA_BASE,
    });

    expect(briguento).toBeInstanceOf(Gato);
    expect(briguento.alcance).toBe("corpo_a_corpo");
    expect(briguento.posicao).toBe("infantaria");

    briguento.bonusAtaque = -10;
    expect(briguento.bonusAtaque).toBe(6);

    // Infantaria: forca 20 * 1.15 = 23 -> menos defesa*0.5 (5) = 18, mais bonus 6 = 24
    const ataqueFrente = briguento.atacar(alvo);
    expect(ataqueFrente.dano).toBe(24);
    expect(alvo.vida).toBe(76);

    // Retaguarda: 20 * 0.85 = 17 -> -5 = 12, +6 = 18
    briguento.posicao = "retaguarda";
    expect(briguento.atacar(alvo).dano).toBe(18);

    // Identidade unica: Pata Pesada QUEBRA Pelo Blindado do alvo e ativa Arrepiado em si!
    briguento.posicao = "infantaria";
    alvo.aplicarEfeito(new EscudoPeloEffect(2, 0.35));
    expect(alvo.efeitos.map((e) => e.id)).toEqual(["escudo_pelo"]);

    const especial = briguento.usarHabilidadeEspecial(alvo);
    expect(especial.tipo).toBe("HABILIDADE");
    expect(alvo.efeitos).toHaveLength(0); // escudo quebrado!
    expect(briguento.efeitos.map((e) => e.id)).toEqual(["furia"]);
  });

  it("deve validar GatoDeBruxa: unico com Adoentado, Sexta-Feira 13 ignorando Defesa e Mau-Olhado", () => {
    const bruxa = new GatoDeBruxa({
      id: 10,
      nome: "Salém",
      raca: RACA_BASE,
      nivelAzar: 8,
      geradorAleatorio: () => 0.99,
    });
    const alvo = new BriguentoDeBeco({
      id: 11,
      nome: "Thor",
      raca: RACA_BASE,
    });

    expect(bruxa).toBeInstanceOf(Gato);
    expect(bruxa.alcance).toBe("distancia");
    expect(bruxa.posicao).toBe("retaguarda");
    expect(bruxa.pontosHabilidade).toBe(3); // 2 raca + 1 vocacao
    expect(bruxa.pontosHabilidadeMaximos).toBe(6);

    // Sexta-Feira 13 na Retaguarda: round(18 * 1.15) = 21 + 8*1.5 (12) = 33 IGNORANDO Defesa (10)!
    const especial = bruxa.usarHabilidadeEspecial(alvo);
    expect(especial.dano).toBe(33);
    expect(alvo.vida).toBe(67);
    expect(alvo.efeitos.map((e) => e.id)).toEqual(["doente"]);
    expect(bruxa.pontosHabilidade).toBe(1);

    expect(() => bruxa.usarHabilidadeEspecial(alvo)).toThrow(EnergiaInsuficienteError);

    // Alvo Adoentado dispara Mau-Olhado garantido drenando 1 ponto de garra do alvo
    const pontosAlvoAntes = alvo.pontosHabilidade;
    bruxa.atacar(alvo);
    expect(alvo.pontosHabilidade).toBe(pontosAlvoAntes - 1);

    const ritual = bruxa.afiarGarras();
    expect(ritual.pontosDelta).toBe(3);
    expect(bruxa.pontosHabilidade).toBe(5);
  });
});
