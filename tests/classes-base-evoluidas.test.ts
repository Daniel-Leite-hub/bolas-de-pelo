import { describe, expect, it } from "vitest";
import { EscudoPeloEffect } from "../src/domain/effects";
import {
  Gato,
  GuerreiroDaLuzDePoste,
  MagoNegroDeCaldeirao,
  RACAS_GATO,
  RacaGato,
} from "../src/domain/entities";
import { EnergiaInsuficienteError } from "../src/domain/exceptions";

const RACA_BASE = new RacaGato({
  codigo: "vira_lata",
  nome: "Base de Teste",
  descricao: "Atributos base redondos e neutros para validar mecanicas das classes.",
  vidaBase: 100,
  forcaBase: 20,
  defesaBase: 10,
  velocidadeBase: 10,
  furtividadeBase: 10,
  inteligenciaBase: 18,
  pontosIniciais: 2,
  pontosMaximos: 5,
  peculiaridade: {
    titulo: "Neutra",
    descricaoBonus: "Nenhum.",
    descricaoFraqueza: "Nenhuma.",
  },
});

describe("Jobs Base Evoluidos — GuerreiroDaLuzDePoste e MagoNegroDeCaldeirao", () => {
  it("deve refletir os 7 atributos calibrados da raca Bombaim (Gato Preto)", () => {
    const bombaim = new GuerreiroDaLuzDePoste({
      id: 1,
      nome: "Pantera do Poste",
      raca: RACAS_GATO.bombaim,
    });

    expect(bombaim.raca.nome).toBe("Bombaim (Gato Preto)");
    expect(bombaim.vidaMaxima).toBe(74);
    expect(bombaim.forca).toBe(23);
    expect(bombaim.defesa).toBe(6);
    expect(bombaim.velocidade).toBe(15);
    expect(bombaim.furtividade).toBe(5);
    expect(bombaim.inteligencia).toBe(6);
    expect(bombaim.pontosHabilidade).toBe(3);
  });

  it("deve validar GuerreiroDaLuzDePoste: bonusAtaque, vantagem Infantaria e Corte da Espinha Sagrada quebrando escudo", () => {
    const guerreiro = new GuerreiroDaLuzDePoste({
      id: 2,
      nome: "Tigre",
      raca: RACA_BASE,
      bonusAtaque: 5,
    });
    const alvo = new GuerreiroDaLuzDePoste({
      id: 3,
      nome: "Bolinha",
      raca: RACA_BASE,
    });

    expect(guerreiro).toBeInstanceOf(Gato);
    expect(guerreiro.classeNome).toBe("Guerreiro da Luz de Poste");
    expect(guerreiro.alcance).toBe("corpo_a_corpo");
    expect(guerreiro.posicao).toBe("infantaria");

    guerreiro.bonusAtaque = -10;
    expect(guerreiro.bonusAtaque).toBe(5);

    // Infantaria: forca 20 * 1.15 = 23 -> menos defesa*0.35 (3.5) = round(19.5) = 20, mais bonus 5 = 25
    const ataqueFrente = guerreiro.atacar(alvo);
    expect(ataqueFrente.dano).toBe(25);
    expect(alvo.vida).toBe(75);

    // Retaguarda: 20 * 0.85 = 17 -> -3.5 = round(13.5) = 14, +5 = 19
    guerreiro.posicao = "retaguarda";
    expect(guerreiro.atacar(alvo).dano).toBe(19);

    // Identidade unica: Corte da Espinha Sagrada QUEBRA Pelo Blindado do alvo e ativa Arrepiado em si!
    guerreiro.posicao = "infantaria";
    alvo.aplicarEfeito(new EscudoPeloEffect(2, 0.35));
    expect(alvo.efeitos.map((e) => e.id)).toEqual(["escudo_pelo"]);

    const especial = guerreiro.usarHabilidadeEspecial(alvo);
    expect(especial.tipo).toBe("HABILIDADE");
    expect(alvo.efeitos).toHaveLength(0);
    expect(guerreiro.efeitos.map((e) => e.id)).toEqual(["furia"]);
  });

  it("deve validar MagoNegroDeCaldeirao: Sexta-Feira 13 ignorando Defesa, Adoentado, bonus Sphynx e Mau-Olhado", () => {
    const mago = new MagoNegroDeCaldeirao({
      id: 10,
      nome: "Salém",
      raca: RACA_BASE,
      nivelAzar: 7,
      geradorAleatorio: () => 0.99,
    });
    const alvo = new GuerreiroDaLuzDePoste({
      id: 11,
      nome: "Thor",
      raca: RACA_BASE,
    });

    expect(mago).toBeInstanceOf(Gato);
    expect(mago.classeNome).toBe("Mago Negro de Caldeirão");
    expect(mago.alcance).toBe("distancia");
    expect(mago.posicao).toBe("retaguarda");
    expect(mago.pontosHabilidade).toBe(3); // 2 raca + 1 vocacao
    expect(mago.pontosHabilidadeMaximos).toBe(6);

    // Sexta-Feira 13 na Retaguarda: 18 * 1.15 = 20.7 + 7 * 1.4 (9.8) = round(30.5) = 31 IGNORANDO Defesa!
    const especial = mago.usarHabilidadeEspecial(alvo);
    expect(especial.dano).toBe(31);
    expect(alvo.vida).toBe(69);
    expect(alvo.efeitos.map((e) => e.id)).toEqual(["doente"]);
    expect(mago.pontosHabilidade).toBe(1);

    expect(() => mago.usarHabilidadeEspecial(alvo)).toThrow(EnergiaInsuficienteError);

    // Alvo Adoentado dispara Mau-Olhado garantido drenando 1 ponto de garra do alvo
    const pontosAlvoAntes = alvo.pontosHabilidade;
    mago.atacar(alvo);
    expect(alvo.pontosHabilidade).toBe(pontosAlvoAntes - 1);

    const ritual = mago.afiarGarras();
    expect(ritual.pontosDelta).toBe(3);
    expect(mago.pontosHabilidade).toBe(5);

    // Peculiaridade Sphynx (+20% em habilidades de Inteligencia!)
    const magoSphynx = new MagoNegroDeCaldeirao({
      id: 12,
      nome: "Anúbis",
      raca: RACAS_GATO.sphynx, // Int 23, multInt 1.2
      nivelAzar: 7,
    });
    const alvoNovo = new GuerreiroDaLuzDePoste({ id: 13, nome: "Rival", raca: RACA_BASE });
    const especialSphynx = magoSphynx.usarHabilidadeEspecial(alvoNovo);
    // round(23 * 1.15 * 1.2 + 7 * 1.4) = round(31.74 + 9.8) = 42!
    expect(especialSphynx.dano).toBe(42);
    expect(especialSphynx.peculiaridadeAtivada).toBe("Mente Psiônica / Sem Pelo");
  });
});
