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
  RACAS_GATO,
  RacaGato,
} from "../src/domain/entities";

const RACA_TESTE = new RacaGato({
  codigo: "vira_lata",
  nome: "Base de Teste",
  descricao: "Atributos redondos para validar mecanicas exclusivas.",
  vidaBase: 100,
  forcaBase: 20,
  defesaBase: 10,
  velocidadeBase: 12,
  furtividadeBase: 12,
  inteligenciaBase: 16,
  pontosIniciais: 2,
  pontosMaximos: 5,
});

describe("Passo 2E — 7 Classes Unicas (Zero Sobreposicao) e Chefao Don Bigode", () => {
  it("deve validar GatoSombra: esquiva, critico com ponto bonus e inversao de flanco com bonus em Retaguarda", () => {
    const sombra = new GatoSombra({
      id: 1,
      nome: "Neko",
      raca: RACA_TESTE,
      chanceEsquiva: 0.25,
      chanceCritico: 0.25,
      geradorAleatorio: () => 0.0,
    });
    const alvo = new BriguentoDeBeco({
      id: 2,
      nome: "Brutus",
      raca: RACA_TESTE,
      posicaoInicial: "retaguarda",
    });

    expect(sombra.receberDano(30).esquivou).toBe(true);
    expect(sombra.receberDano(8, { ignorarDefesa: true, ignorarEscudo: true }).danoFinal).toBe(8);

    const pontosAntes = sombra.pontosHabilidade;
    const critico = sombra.atacar(alvo);
    expect(critico.tipo).toBe("CRITICO");
    expect(sombra.pontosHabilidade).toBe(pontosAntes + 2);

    // Emboscada inverte flanco (retaguarda -> infantaria) sem duplicar Sangramento do GatoFeral
    const emboscada = sombra.usarHabilidadeEspecial(alvo);
    expect(emboscada.inverterFlancoAlvo).toBe(true);
    expect(alvo.posicao).toBe("infantaria");
    expect(alvo.efeitos).toHaveLength(0);
  });

  it("deve validar GatoGorducho: contra-ataque elastico em golpes corpo a corpo e Pelo Blindado em equipe", () => {
    const gorducho = new GatoGorducho({
      id: 3,
      nome: "Bolinha",
      raca: RACAS_GATO.maine_coon, // Defesa 13
      fatorRebote: 0.6,
    });
    const atacante = new BriguentoDeBeco({
      id: 4,
      nome: "Frajola",
      raca: RACA_TESTE,
    });
    const aliado = new BriguentoDeBeco({
      id: 5,
      nome: "Amigo",
      raca: RACA_TESTE,
    });

    // Atacante bate corpo a corpo em Gorducho -> recebe contra-ataque elastico de round(13 * 0.6) = 8!
    const vidaAtacanteAntes = atacante.vida;
    atacante.atacar(gorducho);
    expect(atacante.vida).toBe(vidaAtacanteAntes - 8);

    // Pulo de Panca protege a si e ao aliado com EscudoPeloEffect
    const especial = gorducho.usarHabilidadeEspecial(atacante, [aliado]);
    expect(especial.tipo).toBe("HABILIDADE");
    expect(gorducho.efeitos.map((e) => e.id)).toEqual(["escudo_pelo"]);
    expect(aliado.efeitos.map((e) => e.id)).toEqual(["escudo_pelo"]);
  });

  it("deve validar GatoFeral: unico especialista em Sangramento + furia por vida perdida + roubo de vida", () => {
    const feral = new GatoFeral({
      id: 6,
      nome: "Garra",
      raca: RACA_TESTE,
      taxaDreno: 0.3,
    });
    const alvo = new BriguentoDeBeco({
      id: 7,
      nome: "Alvo",
      raca: RACAS_GATO.maine_coon,
    });

    const golpeCheio = feral.atacar(alvo);
    expect(feral.vida).toBe(100);
    expect(golpeCheio.cura).toBe(0);

    feral.receberDano(50, { ignorarDefesa: true, ignorarEscudo: true });
    expect(feral.vida).toBe(50);

    const golpeFerido = feral.atacar(alvo);
    expect(golpeFerido.dano).toBeGreaterThan(golpeCheio.dano ?? 0);
    expect(golpeFerido.cura).toBeGreaterThan(0);
    expect(feral.vida).toBeLessThanOrEqual(feral.vidaMaxima);

    feral.cochiloDaTarde();
    feral.usarHabilidadeEspecial(alvo);
    expect(alvo.efeitos.map((e) => e.id)).toEqual(["sangramento"]);
  });

  it("deve validar GatoDaVovo: cura/purifica aliado e usa Miar Fofo (auto-cura + retorno de ponto) contra inimigo", () => {
    const vovo = new GatoDaVovo({
      id: 8,
      nome: "Mingau",
      raca: RACA_TESTE,
      estoquePetiscos: 1,
    });
    const aliado = new BriguentoDeBeco({
      id: 9,
      nome: "Paçoca",
      raca: RACA_TESTE,
    });
    const inimigo = new BriguentoDeBeco({
      id: 10,
      nome: "Bandido",
      raca: RACA_TESTE,
    });

    aliado.receberDano(60, { ignorarDefesa: true, ignorarEscudo: true });
    aliado.aplicarEfeito(new DoenteEffect(3));

    const curaEvento = vovo.usarHabilidadeEspecial(aliado, [aliado]);
    expect(curaEvento.tipo).toBe("CURA");
    expect(vovo.estoquePetiscos).toBe(0);
    expect(aliado.efeitos).toHaveLength(0);
    expect(curaEvento.cura).toBe(49); // round((35 + 8) * 1.15)

    // Contra inimigo (1v1): Miar Fofo causa dano, cura a si mesmo e devolve 1 pt (sem aplicar Adoentado)
    vovo.receberDano(30, { ignorarDefesa: true, ignorarEscudo: true });
    vovo.cochiloDaTarde();
    const pontosAntes = vovo.pontosHabilidade;
    const miarFofo = vovo.usarHabilidadeEspecial(inimigo, [aliado]);
    expect(miarFofo.tipo).toBe("HABILIDADE");
    expect(miarFofo.cura).toBeGreaterThan(0);
    expect(vovo.pontosHabilidade).toBe(pontosAntes - 1); // gastou 2, ganhou 1 de retorno
    expect(inimigo.efeitos).toHaveLength(0);
  });

  it("deve validar GatoViraLixo: Tampa de Lata por cargas, imunidade a sustos e Lata Barulhenta causando susto", () => {
    const viraLixo = new GatoViraLixo({
      id: 15,
      nome: "Lata-Velha",
      raca: RACA_TESTE,
      cargasTampaIniciais: 2,
    });
    const rival = new BriguentoDeBeco({
      id: 16,
      nome: "Rival",
      raca: RACA_TESTE,
      posicaoInicial: "infantaria",
      geradorAleatorio: () => 0.99, // garante que o rival se assuste com a lata
    });

    // Com carga de tampa: 40 * 0.5 = 20 -> menos defesa*0.5 (5) = 15! Consome 1 carga (2 -> 1)
    const impacto = viraLixo.receberDano(40);
    expect(impacto.absorvidoPorTampa).toBe(true);
    expect(impacto.danoFinal).toBe(15);
    expect(viraLixo.cargasTampa).toBe(1);

    // Afiar garras conserta +1 carga da tampa (1 -> 2)
    viraLixo.afiarGarras();
    expect(viraLixo.cargasTampa).toBe(2);

    // Imunidade a sustos fechando a tampa
    const susto = viraLixo.reagirAoSusto("Moto barulhenta na esquina");
    expect(susto.esquivou).toBe(true);
    expect(viraLixo.posicao).toBe("infantaria");

    // Saudavel -> arremessa Lata Barulhenta causando SUSTO no rival (empurra para retaguarda e drena 1 pt!)
    const pontosRivalAntes = rival.pontosHabilidade;
    const lata = viraLixo.usarHabilidadeEspecial(rival);
    expect(lata.inverterFlancoAlvo).toBe(true);
    expect(rival.posicao).toBe("retaguarda");
    expect(rival.pontosHabilidade).toBe(pontosRivalAntes - 1);

    // Ferido (<= 50% HP) -> acha sardinha (cura) e reforca a tampa
    viraLixo.receberDano(50, { ignorarDefesa: true, ignorarEscudo: true }); // 85 -> 35
    const recuperacao = viraLixo.usarHabilidadeEspecial(rival);
    expect(recuperacao.cura).toBeGreaterThan(20);
    expect(viraLixo.cargasTampa).toBe(3);
  });

  it("deve validar GatoChefe (Don Bigode): transicao automatica para Fase 2 aos 50% de vida", () => {
    const chefe = new GatoChefe({
      id: 99,
      raca: RACAS_GATO.maine_coon, // 135 + 95 ajuste chefe = 230
    });
    const desafiante = new BriguentoDeBeco({
      id: 12,
      nome: "Corajoso",
      raca: RACA_TESTE,
      posicaoInicial: "infantaria",
    });

    expect(chefe.faseAtual).toBe(1);
    expect(chefe.vidaMaxima).toBe(230);

    chefe.receberDano(120, { ignorarDefesa: true, ignorarEscudo: true });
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
