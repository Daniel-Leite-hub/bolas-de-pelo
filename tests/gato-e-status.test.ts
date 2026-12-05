import { describe, expect, it } from "vitest";
import {
  DoenteEffect,
  EscudoPeloEffect,
  FuriaEffect,
  SangramentoEffect,
} from "../src/domain/effects";
import { Gato, type PropsGato } from "../src/domain/entities/Gato";
import { LISTA_RACAS_GATO, RACAS_GATO, RacaGato } from "../src/domain/entities/RacaGato";
import {
  BatalhaInvalidaError,
  EnergiaInsuficienteError,
  JogadorDerrotadoError,
} from "../src/domain/exceptions";
import type { EventoCombate } from "../src/domain/types/CombateTypes";

const RACA_NEUTRA_TESTE = new RacaGato({
  codigo: "vira_lata",
  nome: "Raca Neutra de Teste",
  descricao: "Valores redondos e sem peculiaridade para testar formulas base.",
  vidaBase: 100,
  forcaBase: 20,
  defesaBase: 10,
  velocidadeBase: 10,
  furtividadeBase: 10,
  inteligenciaBase: 10,
  pontosIniciais: 2,
  pontosMaximos: 5,
  peculiaridade: {
    titulo: "Neutra",
    descricaoBonus: "Nenhum.",
    descricaoFraqueza: "Nenhuma.",
  },
});

class GatoTeste extends Gato {
  constructor(props: PropsGato) {
    super({ raca: RACA_NEUTRA_TESTE, alcance: "furtivo", ...props });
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

describe("Classe abstrata Gato (6 Racas Reimaginadas, Defesa 0.35x, Pontos de Garra, Susto e Status)", () => {
  it("deve expor exatamente 6 racas com 7 atributos calibrados para ritmo rapido e Defesa 0.35x", () => {
    expect(LISTA_RACAS_GATO).toHaveLength(6);

    const maineCoon = new GatoTeste({
      id: 10,
      nome: "Thor Peludo",
      raca: RACAS_GATO.maine_coon,
    });
    expect(maineCoon.raca.nome).toBe("Maine Coon");
    expect(maineCoon.vidaMaxima).toBe(95);
    expect(maineCoon.forca).toBe(22);
    expect(maineCoon.defesa).toBe(14);
    expect(maineCoon.velocidade).toBe(7);
    expect(maineCoon.furtividade).toBe(4);
    expect(maineCoon.inteligencia).toBe(10);
    expect(maineCoon.pontosHabilidade).toBe(2);

    const sphynx = new GatoTeste({
      id: 11,
      nome: "Carequinha",
      raca: RACAS_GATO.sphynx,
    });
    expect(sphynx.vidaMaxima).toBe(55);
    expect(sphynx.defesa).toBe(4);
    expect(sphynx.inteligencia).toBe(23);
    expect(sphynx.pontosHabilidade).toBe(3);
    expect(sphynx.pontosHabilidadeMaximos).toBe(6);

    // Formula linear de Defesa (0.35x): atacante forca 20 contra defesa 10 -> round(20 - 10 * 0.35) = 17
    const atacante = new GatoTeste({ id: 1, nome: "Frajola" });
    const defensor = new GatoTeste({ id: 2, nome: "Mingau" });
    const evento = atacante.atacar(defensor);
    expect(evento.dano).toBe(17);
    expect(defensor.vida).toBe(83);

    // Cura nunca ultrapassa vidaMaxima
    expect(defensor.recuperarVida(50)).toBe(17);
    expect(defensor.vida).toBe(100);
  });

  it("deve validar os 6 pares de Bonus + Fraqueza Comica (estilo Sakurai) das 6 racas", () => {
    // 1. Vira-Lata: +20% cura recebida / Cochilo da Tarde da +2 pts (dorme de olho aberto)
    const viraLata = new GatoTeste({
      id: 101,
      nome: "Caramelo",
      raca: RACAS_GATO.vira_lata,
      ajustePontosIniciais: -2,
    });
    viraLata.receberDano(30, { ignorarDefesa: true, ignorarEscudo: true });
    expect(viraLata.recuperarVida(20)).toBe(24); // 20 * 1.2
    const cochiloViraLata = viraLata.cochiloDaTarde();
    expect(cochiloViraLata.pontosDelta).toBe(2);
    expect(viraLata.pontosHabilidade).toBe(2);

    // 2. Bombaim (Gato Preto): no susto nao perde pontos e ganha Furia / Afiar Garras nao gera Escudo
    const bombaim = new GatoTeste({
      id: 102,
      nome: "Pantera",
      raca: RACAS_GATO.bombaim,
      posicaoInicial: "infantaria",
      geradorAleatorio: () => 0.99,
    });
    const sustoBombaim = bombaim.reagirAoSusto("Buzina de moto");
    expect(bombaim.pontosHabilidade).toBe(3); // 0 perda!
    expect(bombaim.posicao).toBe("infantaria");
    expect(sustoBombaim.statusAplicado).toBe("Arrepiado");
    expect(bombaim.efeitos.map((e) => e.id)).toEqual(["furia"]);

    bombaim.afiarGarras();
    expect(bombaim.efeitos.some((e) => e.id === "escudo_pelo")).toBe(false);

    // 3. Maine Coon: imune a empurrao de linha / sofre +15% dano a distancia
    const maineCoon = new GatoTeste({
      id: 103,
      nome: "Colosso",
      raca: RACAS_GATO.maine_coon,
      posicaoInicial: "infantaria",
    });
    expect(maineCoon.moverPosicaoForcada("retaguarda")).toBe(false);
    expect(maineCoon.posicao).toBe("infantaria");
    const danoDist = maineCoon.receberDano(20, { ignorarDefesa: true, ataqueDistancia: true });
    expect(danoDist.danoFinal).toBe(23); // 20 * 1.15

    // 4. Persa: Cochilo cura +12 HP / ataque basico causa -10% dano
    const persa = new GatoTeste({
      id: 104,
      nome: "Duque",
      raca: RACAS_GATO.persa,
      ajustePontosIniciais: -2,
    });
    persa.receberDano(20, { ignorarDefesa: true, ignorarEscudo: true });
    const cochiloPersa = persa.cochiloDaTarde();
    expect(cochiloPersa.pontosDelta).toBe(3);
    expect(cochiloPersa.cura).toBe(12);
    const sacoSemDef = new GatoTeste({ id: 199, nome: "Boneco", ajusteDefesa: -10 });
    expect(persa.atacar(sacoSemDef).dano).toBe(12); // round(13 * 0.9) = 12

    // 5. Siames: 1o ataque +25% dano / sofre +15% dano corpo a corpo
    const siames = new GatoTeste({
      id: 105,
      nome: "Nino",
      raca: RACAS_GATO.siames,
    });
    expect(siames.atacar(sacoSemDef).dano).toBe(20); // 16 * 1.25 = 20 no 1o golpe!
    expect(siames.atacar(sacoSemDef).dano).toBe(16); // normal nos seguintes!
    const danoMeleSiames = siames.receberDano(20, {
      ignorarDefesa: true,
      ataqueCorpoACorpo: true,
    });
    expect(danoMeleSiames.danoFinal).toBe(23); // 20 * 1.15

    // 6. Sphynx: sofre +25% dano de Sangramento e +15% em terreno frio
    const sphynx = new GatoTeste({
      id: 106,
      nome: "Farao",
      raca: RACAS_GATO.sphynx,
    });
    sphynx.aplicarEfeito(new SangramentoEffect(1, 10));
    const ticks = sphynx.processarInicioTurno();
    expect(ticks[0]?.dano).toBe(13); // round(10 * 1.25) = 13!
    const danoFrio = sphynx.receberDano(20, { ignorarDefesa: true, terrenoFrio: true });
    expect(danoFrio.danoFinal).toBe(23); // 20 * 1.15
  });

  it("deve gerenciar Pontos de Garra (ataque +1, Afiar Garras +2 com escudo, Cochilo da Tarde +3 sem escudo)", () => {
    const gato = new GatoTeste({
      id: 1,
      nome: "Paçoca",
      ajustePontosIniciais: -2,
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
      raca: RACAS_GATO.siames,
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
      ajusteVidaMaxima: -85,
      ajusteDefesa: -10,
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
      ajusteDefesa: -10,
    });

    // Furia (+30% ataque): 20 * 1.3 = 26
    gato.aplicarEfeito(new FuriaEffect(2, 0.3));
    expect(gato.atacar(inimigo).dano).toBe(26);

    // Escudo de Pelo (-35% dano recebido): 20 * 0.65 = 13 -> menos defesa*0.35 (3.5) = round(9.5) = 10
    gato.aplicarEfeito(new EscudoPeloEffect(1, 0.35));
    expect(gato.receberDano(20).danoFinal).toBe(10);
    expect(gato.vida).toBe(90);

    // Sangramento (10 dano direto ignorando defesa/escudo) vs Adoentado (zero DoT, debuff puro)
    gato.aplicarEfeito(new SangramentoEffect(1, 10));
    gato.aplicarEfeito(new DoenteEffect(3, 0.2, 0.4, 0.15));

    const eventosTurno = gato.processarInicioTurno();
    expect(eventosTurno).toHaveLength(1);
    expect(eventosTurno[0]?.statusAplicado).toBe("Arranhado");
    expect(gato.vida).toBe(80); // 90 - 10

    // Adoentado reduz cura em 40%: round(20 * 0.60) = 12
    expect(gato.recuperarVida(20)).toBe(12);
    expect(gato.vida).toBe(92);

    // Adoentado aumenta dano sofrido em +15%: 20 * 1.15 = 23 -> menos 3.5 = round(19.5) = 20
    expect(gato.receberDano(20).danoFinal).toBe(20);
    expect(gato.vida).toBe(72);

    // Limpar debuffs remove Adoentado e preserva Furia
    expect(gato.limparEfeitosNegativos()).toBe(1);
    expect(gato.efeitos.map((e) => e.id)).toEqual(["furia"]);

    // Adoentado reduz ataque em 20%: 20 * 0.8 = 16
    inimigo.aplicarEfeito(new DoenteEffect(2, 0.2, 0.4, 0.15));
    const alvoSemDefesa = new GatoTeste({ id: 3, nome: "Alvo", ajusteDefesa: -10 });
    expect(inimigo.atacar(alvoSemDefesa).dano).toBe(16);
  });
});
