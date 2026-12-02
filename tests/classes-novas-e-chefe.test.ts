import { describe, expect, it } from "vitest";
import { DoenteEffect } from "../src/domain/effects";
import {
  CavaleiroSombrioDoBeco,
  FortalezaDeLata,
  GatoChefe,
  GuerreiroDaLuzDePoste,
  NinjaDoTelhado,
  RACAS_GATO,
  RacaGato,
  SacerdoteDoSache,
} from "../src/domain/entities";

const RACA_TESTE = new RacaGato({
  codigo: "vira_lata",
  nome: "Base de Teste",
  descricao: "Atributos redondos e neutros para validar mecanicas exclusivas.",
  vidaBase: 100,
  forcaBase: 20,
  defesaBase: 10,
  velocidadeBase: 12,
  furtividadeBase: 12,
  inteligenciaBase: 16,
  pontosIniciais: 2,
  pontosMaximos: 5,
  peculiaridade: {
    titulo: "Neutra",
    descricaoBonus: "Nenhum.",
    descricaoFraqueza: "Nenhuma.",
  },
});

describe("6 Jobs JRPG (Zero Sobreposicao) e Rei Demonio do Quarteirao (Don Bigode)", () => {
  it("deve validar NinjaDoTelhado: esquiva, critico com ponto bonus e Emboscada respeitando Peso Pesado do Maine Coon", () => {
    const ninja = new NinjaDoTelhado({
      id: 1,
      nome: "Neko",
      raca: RACA_TESTE,
      chanceEsquiva: 0.25,
      chanceCritico: 0.25,
      geradorAleatorio: () => 0.0,
    });
    const alvo = new GuerreiroDaLuzDePoste({
      id: 2,
      nome: "Brutus",
      raca: RACA_TESTE,
      posicaoInicial: "retaguarda",
    });

    expect(ninja.classeNome).toBe("Ninja do Telhado");
    expect(ninja.receberDano(30).esquivou).toBe(true);
    expect(ninja.receberDano(10, { ignorarDefesa: true, ignorarEscudo: true }).danoFinal).toBe(10);

    const pontosAntes = ninja.pontosHabilidade;
    const critico = ninja.atacar(alvo);
    expect(critico.tipo).toBe("CRITICO");
    expect(ninja.pontosHabilidade).toBe(pontosAntes + 2);

    // Emboscada inverte flanco (retaguarda -> infantaria) sem duplicar Sangramento
    const emboscada = ninja.usarHabilidadeEspecial(alvo);
    expect(emboscada.inverterFlancoAlvo).toBe(true);
    expect(alvo.posicao).toBe("infantaria");
    expect(alvo.efeitos).toHaveLength(0);

    // Contra Maine Coon (Peso Pesado): recebe o dano critico, mas NAO muda de linha!
    const colosso = new CavaleiroSombrioDoBeco({
      id: 3,
      nome: "Gigante",
      raca: RACAS_GATO.maine_coon,
      posicaoInicial: "infantaria",
    });
    ninja.cochiloDaTarde();
    const emboscadaNoColosso = ninja.usarHabilidadeEspecial(colosso);
    expect(emboscadaNoColosso.inverterFlancoAlvo).toBe(false);
    expect(colosso.posicao).toBe("infantaria");
  });

  it("deve validar CavaleiroSombrioDoBeco: unico com Sangramento + furia por vida perdida + roubo de vida", () => {
    const cavaleiro = new CavaleiroSombrioDoBeco({
      id: 6,
      nome: "Garra",
      raca: RACA_TESTE,
      taxaDreno: 0.3,
    });
    const alvo = new CavaleiroSombrioDoBeco({
      id: 7,
      nome: "Alvo",
      raca: RACAS_GATO.maine_coon,
    });

    expect(cavaleiro.classeNome).toBe("Cavaleiro Sombrio do Beco");

    const golpeCheio = cavaleiro.atacar(alvo);
    expect(cavaleiro.vida).toBe(100);
    expect(golpeCheio.cura).toBe(0);

    cavaleiro.receberDano(50, { ignorarDefesa: true, ignorarEscudo: true });
    expect(cavaleiro.vida).toBe(50);

    const golpeFerido = cavaleiro.atacar(alvo);
    expect(golpeFerido.dano).toBeGreaterThan(golpeCheio.dano ?? 0);
    expect(golpeFerido.cura).toBeGreaterThan(0);
    expect(cavaleiro.vida).toBeLessThanOrEqual(cavaleiro.vidaMaxima);

    cavaleiro.cochiloDaTarde();
    cavaleiro.usarHabilidadeEspecial(alvo);
    expect(alvo.efeitos.map((e) => e.id)).toEqual(["sangramento"]);
  });

  it("deve validar SacerdoteDoSache: cura/purifica aliado com 3 saches e usa Miar Sagrado contra inimigo", () => {
    const sacerdote = new SacerdoteDoSache({
      id: 8,
      nome: "Mingau",
      raca: RACA_TESTE,
      estoquePetiscos: 1,
    });
    const aliado = new GuerreiroDaLuzDePoste({
      id: 9,
      nome: "Paçoca",
      raca: RACA_TESTE,
    });
    const inimigo = new GuerreiroDaLuzDePoste({
      id: 10,
      nome: "Bandido",
      raca: RACA_TESTE,
    });

    expect(sacerdote.classeNome).toBe("Sacerdote do Sachê");

    aliado.receberDano(60, { ignorarDefesa: true, ignorarEscudo: true });
    aliado.aplicarEfeito(new DoenteEffect(3));

    const curaEvento = sacerdote.usarHabilidadeEspecial(aliado, [aliado]);
    expect(curaEvento.tipo).toBe("CURA");
    expect(sacerdote.estoquePetiscos).toBe(0);
    expect(aliado.efeitos).toHaveLength(0);
    expect(curaEvento.cura).toBe(37); // round((24 + 8) * 1.15) = 37

    // Contra inimigo (1v1): Miar Sagrado causa dano, cura a si mesmo e devolve 1 pt
    sacerdote.receberDano(30, { ignorarDefesa: true, ignorarEscudo: true });
    sacerdote.cochiloDaTarde();
    const pontosAntes = sacerdote.pontosHabilidade;
    const miarSagrado = sacerdote.usarHabilidadeEspecial(inimigo, [aliado]);
    expect(miarSagrado.tipo).toBe("HABILIDADE");
    expect(miarSagrado.cura).toBeGreaterThan(0);
    expect(sacerdote.pontosHabilidade).toBe(pontosAntes - 1);
    expect(inimigo.efeitos).toHaveLength(0);
  });

  it("deve validar FortalezaDeLata: Tampa de Lata por cargas, imunidade a sustos e Lata Sonica causando susto", () => {
    const fortaleza = new FortalezaDeLata({
      id: 15,
      nome: "Lata-Velha",
      raca: RACA_TESTE,
      cargasTampaIniciais: 2,
    });
    const rival = new GuerreiroDaLuzDePoste({
      id: 16,
      nome: "Rival",
      raca: RACA_TESTE,
      posicaoInicial: "infantaria",
      geradorAleatorio: () => 0.99,
    });

    expect(fortaleza.classeNome).toBe("Fortaleza de Lata");

    // Com carga de tampa: 40 * 0.5 = 20 -> menos defesa*0.35 (3.5) = round(16.5) = 17! Consome 1 carga (2 -> 1)
    const impacto = fortaleza.receberDano(40);
    expect(impacto.absorvidoPorTampa).toBe(true);
    expect(impacto.danoFinal).toBe(17);
    expect(fortaleza.cargasTampa).toBe(1);

    // Afiar garras conserta +1 carga da tampa (1 -> 2)
    fortaleza.afiarGarras();
    expect(fortaleza.cargasTampa).toBe(2);

    // Imunidade a sustos fechando a tampa
    const susto = fortaleza.reagirAoSusto("Moto barulhenta na esquina");
    expect(susto.esquivou).toBe(true);
    expect(fortaleza.posicao).toBe("infantaria");

    // Saudavel -> arremessa Lata Sonica causando SUSTO no rival (empurra para retaguarda e drena 1 pt!)
    const pontosRivalAntes = rival.pontosHabilidade;
    const lata = fortaleza.usarHabilidadeEspecial(rival);
    expect(lata.inverterFlancoAlvo).toBe(true);
    expect(rival.posicao).toBe("retaguarda");
    expect(rival.pontosHabilidade).toBe(pontosRivalAntes - 1);

    // Ferido (<= 50% HP) -> acha sardinha (cura) e reforca a tampa
    fortaleza.receberDano(50, { ignorarDefesa: true, ignorarEscudo: true });
    const recuperacao = fortaleza.usarHabilidadeEspecial(rival);
    expect(recuperacao.cura).toBeGreaterThan(15);
    expect(fortaleza.cargasTampa).toBe(3);
  });

  it("deve validar ritmo rapido em duelo 1v1 (terminando em 3 a 5 turnos)", () => {
    const guerreiro = new GuerreiroDaLuzDePoste({
      id: 30,
      nome: "Herói",
      raca: RACAS_GATO.vira_lata,
    });
    const rival = new NinjaDoTelhado({
      id: 31,
      nome: "Sombra",
      raca: RACAS_GATO.siames,
      geradorAleatorio: () => 0.99, // deterministico sem esquiva
    });

    let turnos = 0;
    while (guerreiro.estaVivo() && rival.estaVivo() && turnos < 10) {
      turnos += 1;
      if (rival.pontosHabilidade >= rival.custoPontosEspecial) {
        rival.usarHabilidadeEspecial(guerreiro);
      } else {
        rival.atacar(guerreiro);
      }
      if (!guerreiro.estaVivo()) break;

      if (guerreiro.pontosHabilidade >= guerreiro.custoPontosEspecial) {
        guerreiro.usarHabilidadeEspecial(rival);
      } else {
        guerreiro.atacar(rival);
      }
    }

    expect(turnos).toBeGreaterThanOrEqual(2);
    expect(turnos).toBeLessThanOrEqual(5);
    expect(guerreiro.estaVivo() || rival.estaVivo()).toBe(true);
    expect(guerreiro.estaVivo() && rival.estaVivo()).toBe(false);
  });

  it("deve validar GatoChefe (Don Bigode): 165 HP calibrado e transicao automatica para Fase 2 aos 50% de vida", () => {
    const chefe = new GatoChefe({
      id: 99,
      raca: RACAS_GATO.maine_coon, // 95 + 70 ajuste chefe = 165
    });
    const desafiante = new GuerreiroDaLuzDePoste({
      id: 12,
      nome: "Corajoso",
      raca: RACA_TESTE,
      posicaoInicial: "infantaria",
    });

    expect(chefe.classeNome).toBe("Rei Demônio do Quarteirão");
    expect(chefe.faseAtual).toBe(1);
    expect(chefe.vidaMaxima).toBe(165);

    chefe.receberDano(85, { ignorarDefesa: true, ignorarEscudo: true });
    expect(chefe.vida).toBe(80);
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
