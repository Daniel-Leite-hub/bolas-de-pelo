import { describe, expect, it } from "vitest";
import { DoenteEffect } from "../src/domain/effects";
import {
  BriguentoDeBeco,
  GatoChefe,
  GatoDaVovo,
  GatoFeral,
  GatoGorducho,
  GatoSombra,
  GatoViraLixo,
  RacaGato,
} from "../src/domain/entities";

const RACA_NEUTRA = new RacaGato({
  codigo: "vira_lata",
  nome: "Neutra de Teste",
  descricao: "Sem bonus para validacao deterministica.",
  bonusVidaMaxima: 0,
  bonusForca: 0,
  bonusVelocidade: 0,
  bonusFurtividade: 0,
  bonusInteligencia: 0,
});

describe("Passo 2C/2D — Novas Classes Felinas (incluindo GatoViraLixo) e Chefao Don Bigode", () => {
  it("deve validar GatoSombra: esquiva, critico com ponto bonus e inversao de flanco", () => {
    const sombra = new GatoSombra({
      id: 1,
      nome: "Neko",
      raca: RACA_NEUTRA,
      chanceEsquiva: 0.25,
      chanceCritico: 0.25,
      geradorAleatorio: () => 0.0,
    });
    const alvo = new BriguentoDeBeco({
      id: 2,
      nome: "Brutus",
      raca: RACA_NEUTRA,
      posicaoInicial: "retaguarda",
    });

    const tentativa = sombra.receberDano(30);
    expect(tentativa.esquivou).toBe(true);
    expect(tentativa.danoFinal).toBe(0);

    const danoInterno = sombra.receberDano(8, { ignorarDefesa: true, ignorarEscudo: true });
    expect(danoInterno.esquivou).toBe(false);
    expect(danoInterno.danoFinal).toBe(8);

    const pontosAntes = sombra.pontosHabilidade;
    const critico = sombra.atacar(alvo);
    expect(critico.tipo).toBe("CRITICO");
    expect(sombra.pontosHabilidade).toBe(pontosAntes + 2);

    const emboscada = sombra.usarHabilidadeEspecial(alvo);
    expect(emboscada.inverterFlancoAlvo).toBe(true);
    expect(alvo.posicao).toBe("infantaria");
    expect(alvo.efeitos.map((e) => e.id)).toEqual(["sangramento"]);
  });

  it("deve validar GatoGorducho: reducao percentual de dano e Pelo Blindado em equipe", () => {
    const gorducho = new GatoGorducho({
      id: 3,
      nome: "Bolinha",
      raca: RACA_NEUTRA,
      reducaoDano: 0.25,
    });
    const aliado = new BriguentoDeBeco({
      id: 4,
      nome: "Frajola",
      raca: RACA_NEUTRA,
    });
    const inimigo = new BriguentoDeBeco({
      id: 5,
      nome: "Rival",
      raca: RACA_NEUTRA,
    });

    // Dano bruto 40 -> reduzido em 25% = 30
    const resultado = gorducho.receberDano(40);
    expect(resultado.danoFinal).toBe(30);
    expect(gorducho.vida).toBe(120); // 150 - 30

    const especial = gorducho.usarHabilidadeEspecial(inimigo, [aliado]);
    expect(especial.tipo).toBe("HABILIDADE");
    expect(gorducho.efeitos.map((e) => e.id)).toEqual(["escudo_pelo"]);
    expect(aliado.efeitos.map((e) => e.id)).toEqual(["escudo_pelo"]);
  });

  it("deve validar GatoFeral: aumento de forca ao perder vida e dreno sem ultrapassar vidaMaxima", () => {
    const feral = new GatoFeral({
      id: 6,
      nome: "Garra",
      raca: RACA_NEUTRA,
      taxaDreno: 0.3,
    });
    const sacoDePancada = new GatoGorducho({
      id: 7,
      nome: "Alvo",
      raca: RACA_NEUTRA,
      reducaoDano: 0,
    });

    const golpeCheio = feral.atacar(sacoDePancada);
    expect(feral.vida).toBe(105);
    expect(golpeCheio.cura).toBe(0);

    feral.receberDano(52, { ignorarEscudo: true });
    expect(feral.vida).toBe(53);

    const golpeFerido = feral.atacar(sacoDePancada);
    expect(golpeFerido.dano).toBeGreaterThan(golpeCheio.dano ?? 0);
    expect(golpeFerido.cura).toBeGreaterThan(0);
    expect(feral.vida).toBeLessThanOrEqual(feral.vidaMaxima);

    feral.cochiloDaTarde();
    feral.usarHabilidadeEspecial(sacoDePancada);
    expect(sacoDePancada.efeitos.map((e) => e.id)).toEqual(["sangramento"]);
  });

  it("deve validar GatoDaVovo: cura escalando com Inteligencia removendo debuffs e ataque com Adoentado", () => {
    const vovo = new GatoDaVovo({
      id: 8,
      nome: "Mingau",
      raca: RACA_NEUTRA,
      estoquePetiscos: 1,
    });
    const aliado = new BriguentoDeBeco({
      id: 9,
      nome: "Paçoca",
      raca: RACA_NEUTRA,
    });
    const inimigo = new BriguentoDeBeco({
      id: 10,
      nome: "Bandido",
      raca: RACA_NEUTRA,
    });

    aliado.receberDano(60, { ignorarEscudo: true });
    aliado.aplicarEfeito(new DoenteEffect(3));

    // Cura base: 35 + round(16 * 0.5) = 43 -> Retaguarda * 1.15 = round(49.45) = 49
    const curaEvento = vovo.usarHabilidadeEspecial(aliado, [aliado]);
    expect(curaEvento.tipo).toBe("CURA");
    expect(vovo.estoquePetiscos).toBe(0);
    expect(aliado.efeitos).toHaveLength(0);
    expect(curaEvento.cura).toBe(49);

    vovo.cochiloDaTarde();
    aliado.receberDano(30, { ignorarEscudo: true });
    const curaLeve = vovo.usarHabilidadeEspecial(aliado, [aliado]);
    expect(curaLeve.cura).toBe(17);

    vovo.cochiloDaTarde();
    const ataqueDebuff = vovo.usarHabilidadeEspecial(inimigo, [aliado]);
    expect(ataqueDebuff.tipo).toBe("HABILIDADE");
    expect(inimigo.efeitos.map((e) => e.id)).toEqual(["doente"]);
  });

  it("deve validar GatoViraLixo: armadura de lata, imunidade total a sustos e Revirar a Lixeira", () => {
    const viraLixo = new GatoViraLixo({
      id: 15,
      nome: "Lata-Velha",
      raca: RACA_NEUTRA,
      armaduraLata: 0.3,
      geradorAleatorio: () => 0.2, // ativa Espinha Duvidosa quando saudavel
    });
    const rival = new BriguentoDeBeco({
      id: 16,
      nome: "Rival",
      raca: RACA_NEUTRA,
    });

    // Armadura de lata reduz 30% do dano direto: round(40 * 0.7) = 28
    const impacto = viraLixo.receberDano(40);
    expect(impacto.danoFinal).toBe(28);
    expect(viraLixo.vida).toBe(102); // 130 - 28

    // Imunidade a sustos: fecha a tampa da lixeira, mantem posicao e pontos!
    const susto = viraLixo.reagirAoSusto("Moto barulhenta na esquina");
    expect(susto.esquivou).toBe(true);
    expect(viraLixo.posicao).toBe("infantaria");
    expect(viraLixo.pontosHabilidade).toBe(2);

    // Saudavel + RNG 0.2 -> joga Espinha Duvidosa aplicando Adoentado
    const espinha = viraLixo.usarHabilidadeEspecial(rival);
    expect(espinha.tipo).toBe("HABILIDADE");
    expect(rival.efeitos.map((e) => e.id)).toEqual(["doente"]);

    // Ferido (< 50% vida = <= 65) -> Revirar a Lixeira acha comida (cura) + bate com a tampa
    viraLixo.receberDano(60, { ignorarEscudo: true }); // 102 -> 42
    viraLixo.cochiloDaTarde();
    const recuperacao = viraLixo.usarHabilidadeEspecial(rival);
    expect(recuperacao.cura).toBeGreaterThan(20);
    expect(viraLixo.vida).toBeGreaterThan(42);
  });

  it("deve validar GatoChefe (Don Bigode): transicao automatica para Fase 2 aos 50% de vida", () => {
    const chefe = new GatoChefe({
      id: 99,
      raca: RACA_NEUTRA,
    });
    const desafiante = new BriguentoDeBeco({
      id: 12,
      nome: "Corajoso",
      raca: RACA_NEUTRA,
      posicaoInicial: "infantaria",
    });

    expect(chefe.faseAtual).toBe(1);
    expect(chefe.vidaMaxima).toBe(230);

    chefe.receberDano(120, { ignorarEscudo: true });
    expect(chefe.vida).toBe(110);
    expect(chefe.faseAtual).toBe(2);
    expect(chefe.efeitos.map((e) => e.id)).toEqual(["furia"]);

    const transicao = chefe.consumirEventoTransicaoFase();
    expect(transicao?.tipo).toBe("MUDANCA_FASE");
    expect(transicao?.faseDespertada).toBe(2);

    const golpeRei = chefe.usarHabilidadeEspecial(desafiante);
    expect(golpeRei.inverterFlancoAlvo).toBe(true);
    expect(desafiante.posicao).toBe("retaguarda");
    expect(desafiante.efeitos.map((e) => e.id)).toEqual(["sangramento"]);
  });
});
