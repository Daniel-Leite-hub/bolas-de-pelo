import { describe, expect, it } from "vitest";
import { DoenteEffect } from "../src/domain/effects";
import {
  BriguentoDeBeco,
  GatoChefe,
  GatoDaVovo,
  GatoFeral,
  GatoGorducho,
  GatoSombra,
  RacaGato,
} from "../src/domain/entities";

const RACA_NEUTRA = new RacaGato({
  codigo: "vira_lata",
  nome: "Neutra de Teste",
  descricao: "Sem bonus para validacao deterministica.",
  bonusVidaMaxima: 0,
  bonusAtaque: 0,
  bonusDefesa: 0,
  bonusVelocidade: 0,
});

describe("Passo 2C — Novas Classes Felinas e Chefao Don Bigode", () => {
  it("deve validar GatoSombra: esquiva deterministica, critico com ponto bonus e inversao de flanco", () => {
    // RNG retorna 0.0 -> sempre ativa esquiva (quando defendendo) e critico (quando atacando)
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

    // Esquiva de ataque direto
    const tentativa = sombra.receberDano(30);
    expect(tentativa.esquivou).toBe(true);
    expect(tentativa.danoFinal).toBe(0);
    expect(sombra.vida).toBe(90);

    // Dano interno de status (ignorarEscudo) NAO e esquivado
    const danoInterno = sombra.receberDano(8, { ignorarDefesa: true, ignorarEscudo: true });
    expect(danoInterno.esquivou).toBe(false);
    expect(danoInterno.danoFinal).toBe(8);

    // Ataque basico critico gera +2 pontos de garra (+1 ataque + 1 ritmo Press Turn)
    const pontosAntes = sombra.pontosHabilidade;
    const critico = sombra.atacar(alvo);
    expect(critico.tipo).toBe("CRITICO");
    expect(critico.critico).toBe(true);
    expect(sombra.pontosHabilidade).toBe(pontosAntes + 2);

    // Emboscada do Telhado aplica Sangramento e inverte posicao do alvo (retaguarda -> infantaria)
    const emboscada = sombra.usarHabilidadeEspecial(alvo);
    expect(emboscada.inverterFlancoAlvo).toBe(true);
    expect(alvo.posicao).toBe("infantaria");
    expect(alvo.efeitos.map((e) => e.id)).toEqual(["sangramento"]);
  });

  it("deve validar GatoGorducho: reducao percentual de dano e Pelo Blindado para toda a equipe", () => {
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

    // Dano bruto 40 -> reduzido em 25% = 30 -> menos defesa*0.5 (6) = 24
    const resultado = gorducho.receberDano(40);
    expect(resultado.danoFinal).toBe(24);
    expect(gorducho.vida).toBe(116);

    // Pulo de Panca protege a si e ao aliado com EscudoPeloEffect
    const especial = gorducho.usarHabilidadeEspecial(inimigo, [aliado]);
    expect(especial.tipo).toBe("HABILIDADE");
    expect(gorducho.efeitos.map((e) => e.id)).toEqual(["escudo_pelo"]);
    expect(aliado.efeitos.map((e) => e.id)).toEqual(["escudo_pelo"]);
  });

  it("deve validar GatoFeral: aumento de ataque ao perder vida e dreno sem ultrapassar vidaMaxima", () => {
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

    // Com vida cheia, dreno nao pode ultrapassar vidaMaxima (105)
    const golpeCheio = feral.atacar(sacoDePancada);
    expect(feral.vida).toBe(105);
    expect(golpeCheio.cura).toBe(0);

    // Apos perder metade da vida (~52 HP), ataque escala e dreno cura vida perdida
    feral.receberDano(52, { ignorarDefesa: true });
    expect(feral.vida).toBe(53);

    const golpeFerido = feral.atacar(sacoDePancada);
    expect(golpeFerido.dano).toBeGreaterThan(golpeCheio.dano ?? 0);
    expect(golpeFerido.cura).toBeGreaterThan(0);
    expect(feral.vida).toBeGreaterThan(53);
    expect(feral.vida).toBeLessThanOrEqual(feral.vidaMaxima);

    // Mordida Selvagem (custo 3) aplica Sangramento e drena 55%
    feral.cochiloDaTarde();
    const mordida = feral.usarHabilidadeEspecial(sacoDePancada);
    expect(mordida.tipo).toBe("HABILIDADE");
    expect(sacoDePancada.efeitos.map((e) => e.id)).toEqual(["sangramento"]);
  });

  it("deve validar GatoDaVovo: cura aliado removendo debuffs com petisco e aplica Adoentado em inimigo", () => {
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

    aliado.receberDano(50, { ignorarDefesa: true });
    aliado.aplicarEfeito(new DoenteEffect(3));
    expect(aliado.efeitos).toHaveLength(1);

    // Usa unico petisco: remove Adoentado ANTES de curar (recebe cura cheia com bonus de Retaguarda!)
    const curaEvento = vovo.usarHabilidadeEspecial(aliado, [aliado]);
    expect(curaEvento.tipo).toBe("CURA");
    expect(vovo.estoquePetiscos).toBe(0);
    expect(aliado.efeitos).toHaveLength(0);
    expect(curaEvento.cura).toBe(40); // round(35 * 1.15)

    // Sem petiscos, ainda consegue dar cura leve ao aliado sem travar
    vovo.cochiloDaTarde();
    aliado.receberDano(30, { ignorarDefesa: true });
    const curaLeve = vovo.usarHabilidadeEspecial(aliado, [aliado]);
    expect(curaLeve.cura).toBe(17); // round(15 * 1.15)

    // Contra inimigo (ex.: Duelo 1v1), causa dano e deixa Adoentado
    vovo.cochiloDaTarde();
    const ataqueDebuff = vovo.usarHabilidadeEspecial(inimigo, [aliado]);
    expect(ataqueDebuff.tipo).toBe("HABILIDADE");
    expect(inimigo.efeitos.map((e) => e.id)).toEqual(["doente"]);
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
    expect(chefe.vidaMaxima).toBe(220);

    // Cai abaixo de 50% (<= 110) -> ativa Fase 2 + FuriaEffect + evento pendente
    chefe.receberDano(120, { ignorarDefesa: true });
    expect(chefe.vida).toBe(100);
    expect(chefe.faseAtual).toBe(2);
    expect(chefe.efeitos.map((e) => e.id)).toEqual(["furia"]);

    const transicao = chefe.consumirEventoTransicaoFase();
    expect(transicao?.tipo).toBe("MUDANCA_FASE");
    expect(transicao?.faseDespertada).toBe(2);

    // Especial na Fase 2 aplica Sangramento e inverte a posicao do desafiante
    const golpeRei = chefe.usarHabilidadeEspecial(desafiante);
    expect(golpeRei.inverterFlancoAlvo).toBe(true);
    expect(desafiante.posicao).toBe("retaguarda");
    expect(desafiante.efeitos.map((e) => e.id)).toEqual(["sangramento"]);
  });
});
