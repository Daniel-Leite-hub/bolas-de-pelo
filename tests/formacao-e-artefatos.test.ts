import { describe, expect, it } from "vitest";
import { ArmazenamentoMemoria, GerenciadorJogo, PersistenciaService } from "../src/application";
import { Esquadrao } from "../src/domain/battle/Esquadrao";
import {
  FortalezaDeLata,
  GuerreiroDaLuzDePoste,
  MagoNegroDeCaldeirao,
  NinjaDoTelhado,
  RACAS_GATO,
  SacerdoteDoSache,
} from "../src/domain/entities";
import {
  AlvoInvalidoError,
  BatalhaInvalidaError,
  ValidacaoDominioError,
} from "../src/domain/exceptions";
import { PETISCOS_RELIQUIA } from "../src/domain/items";
import { ModoCampanhaCidade } from "../src/domain/modes";

function criarQuartetoPadrao() {
  const rng = () => 0.99;
  return [
    new GuerreiroDaLuzDePoste({ id: 1, nome: "Arthur", raca: RACAS_GATO.vira_lata, geradorAleatorio: rng }),
    new FortalezaDeLata({ id: 2, nome: "Latão", raca: RACAS_GATO.maine_coon, geradorAleatorio: rng }),
    new MagoNegroDeCaldeirao({ id: 3, nome: "Morgana", raca: RACAS_GATO.sphynx, geradorAleatorio: rng }),
    new SacerdoteDoSache({ id: 4, nome: "Mingau", raca: RACAS_GATO.persa, geradorAleatorio: rng }),
  ];
}

describe("Formação 2×2 & Equipamento de Artefatos", () => {
  it("recalcula atributos de Gato de forma 100% reversível sem drift de clamp nem cura gratuita", () => {
    const ninja = new NinjaDoTelhado({
      id: 10,
      nome: "Kuro",
      raca: RACAS_GATO.siames,
      geradorAleatorio: () => 0.99,
    });
    const base = ninja.atributosBase;

    // 1) Vida cheia permanece cheia ao equipar e desequipar Caixa (+10 VID, +3 DEF)
    ninja.definirBonusReliquias([PETISCOS_RELIQUIA.caixa_papelao_mais_um.bonusAtributos]);
    expect(ninja.vidaMaxima).toBe(base.vidaMaxima + 10);
    expect(ninja.vida).toBe(base.vidaMaxima + 10);
    expect(ninja.defesa).toBe(base.defesa + 3);

    ninja.definirBonusReliquias([]);
    expect(ninja.vidaMaxima).toBe(base.vidaMaxima);
    expect(ninja.vida).toBe(base.vidaMaxima);
    expect(ninja.defesa).toBe(base.defesa);

    // 2) Sem exploit de HP quando criticamente ferido (4 HP -> unequip -> 1 HP -> re-equip -> 4 HP)
    ninja.definirBonusReliquias([PETISCOS_RELIQUIA.caixa_papelao_mais_um.bonusAtributos]);
    const danoCritico = ninja.vida - 4;
    ninja.receberDano(danoCritico, { ignorarDefesa: true, ignorarEscudo: true });
    expect(ninja.vida).toBe(4);

    ninja.definirBonusReliquias([]);
    expect(ninja.vida).toBe(1);

    ninja.definirBonusReliquias([PETISCOS_RELIQUIA.caixa_papelao_mais_um.bonusAtributos]);
    expect(ninja.vida).toBe(4);

    // 3) Sem drift ao zerar defesa com penalidades negativas
    ninja.definirBonusReliquias([{ defesa: -99 }]);
    expect(ninja.defesa).toBe(0);
    ninja.definirBonusReliquias([]);
    expect(ninja.defesa).toBe(base.defesa);

    // 4) Pontos de Garra iniciais/máximos reversíveis (Erva-de-Gato Proibida)
    ninja.restaurarParaNovaBatalha();
    ninja.definirBonusReliquias([PETISCOS_RELIQUIA.erva_gato_proibida.bonusAtributos]);
    expect(ninja.pontosHabilidadeMaximos).toBe(base.pontosHabilidadeMaximos + 1);
    expect(ninja.pontosHabilidade).toBe(base.pontosHabilidadeIniciais + 1);
    ninja.definirBonusReliquias([]);
    expect(ninja.pontosHabilidadeMaximos).toBe(base.pontosHabilidadeMaximos);
    expect(ninja.pontosHabilidade).toBe(base.pontosHabilidadeIniciais);
  });

  it("reorganiza Esquadrao fora de combate (mover, trocar slot, líder, inverter inclusive Maine Coon e auto-ideal)", () => {
    const [arthur, latao, morgana, mingau] = criarQuartetoPadrao();
    const esq = new Esquadrao("Bando do Poste", [arthur!, latao!, morgana!, mingau!]);

    expect(arthur!.posicao).toBe("infantaria");
    expect(latao!.posicao).toBe("infantaria");
    expect(morgana!.posicao).toBe("retaguarda");
    expect(mingau!.posicao).toBe("retaguarda");

    // Promover Morgana a líder (índice 0)
    esq.definirLider(morgana!.id);
    expect(esq.membros[0]?.id).toBe(morgana!.id);

    // Mover Arthur para Retaguarda (cheia) -> troca com aliado da Retaguarda
    esq.definirPosicaoMembro(arthur!.id, "retaguarda", morgana!.id);
    expect(arthur!.posicao).toBe("retaguarda");
    expect(morgana!.posicao).toBe("infantaria");

    // Inversão livre voluntária move inclusive Maine Coon (que é imune a empurrão em combate)
    esq.inverterFormacaoLivre();
    expect(latao!.posicao).toBe("retaguarda");
    expect(arthur!.posicao).toBe("infantaria");

    // Auto-formação ideal devolve corpo a corpo à frente e distância ao fundo
    esq.aplicarAutoFormacaoIdeal();
    expect(arthur!.posicao).toBe("infantaria");
    expect(latao!.posicao).toBe("infantaria");
    expect(morgana!.posicao).toBe("retaguarda");
    expect(mingau!.posicao).toBe("retaguarda");

    // Troca de slots inválida lança AlvoInvalidoError
    expect(() => esq.trocarOrdemMembros(arthur!.id, 999)).toThrow(AlvoInvalidoError);
  });

  it("permite equipar/desequipar artefatos e ajustar formação na Campanha bloqueando durante combate", () => {
    const membros = criarQuartetoPadrao();
    const campanha = new ModoCampanhaCidade({
      gatosIniciais: membros,
      pularPrologo: true,
      geradorAleatorio: () => 0.1,
    });

    // Não pode equipar relíquia ainda não conquistada
    expect(() => campanha.equiparReliquia("sardinha_excalibur")).toThrow(ValidacaoDominioError);

    // Vence Ato I e escolhe 1ª relíquia do Draft (auto-equipada)
    const b1 = campanha.iniciarAto(1);
    expect(() => campanha.definirLiderEsquadrao(3)).toThrow(BatalhaInvalidaError);
    b1.simularBatalhaCompleta(30);
    campanha.concluirAtoAtual();

    const escolhida = campanha.opcoesDraftAtual[0]!;
    campanha.escolherReliquia(escolhida.codigo);
    campanha.retornarAoMapaAposAto();

    expect(campanha.reliquiasAdquiridas.map((r) => r.codigo)).toContain(escolhida.codigo);
    expect(campanha.estaReliquiaEquipada(escolhida.codigo)).toBe(true);

    const lider = campanha.lider;
    const forcaBase = lider.atributosBase.forca;
    const bonusForca = escolhida.bonusAtributos.forca ?? 0;
    expect(lider.forca).toBe(forcaBase + bonusForca);

    // Desequipar remove o bônus e não repassa à próxima batalha
    expect(campanha.alternarReliquiaEquipada(escolhida.codigo)).toBe(false);
    expect(campanha.reliquiasEquipadas).toHaveLength(0);
    expect(lider.forca).toBe(forcaBase);

    // Troca de líder e formação durante exploração
    campanha.definirLiderEsquadrao(3);
    expect(campanha.lider.id).toBe(3);

    // Ao iniciar Ato II com relíquia desequipada, reliquiasA fica vazia
    const b2 = campanha.iniciarAto(2);
    expect(b2.reliquiasA).toHaveLength(0);
    expect(() => campanha.equiparReliquia(escolhida.codigo)).toThrow(BatalhaInvalidaError);
  });

  it("aplica formação customizada e artefatos nos modos livres (Desafios e Multiplayer) sem mutar elenco base", () => {
    const jogo = new GerenciadorJogo({
      persistencia: new PersistenciaService(new ArmazenamentoMemoria()),
      geradorAleatorio: () => 0.5,
    });
    jogo.carregarElencoDemo();
    const elenco = jogo.listarGatos();
    const g1 = elenco[0]!;
    const g2 = elenco[1]!;
    const g3 = elenco[2]!;
    const g4 = elenco[3]!;
    const forcaOriginalG1 = g1.forca;
    const posOriginalG1 = g1.posicao;

    // Desafio Tático com formação customizada + artefatos (deduplicando código repetido)
    const desafio = jogo.iniciarDesafioTatico(
      "despertar_rei_demonio",
      [g1.id, g2.id, g3.id, g4.id],
      undefined,
      {
        posicoesPorGato: new Map([
          [g1.id, "retaguarda"],
          [g2.id, "retaguarda"],
          [g3.id, "infantaria"],
          [g4.id, "infantaria"],
        ]),
        reliquiasCodigos: ["sardinha_excalibur", "sardinha_excalibur", "caixa_papelao_mais_um"],
      }
    );
    expect(desafio.reliquiasA).toHaveLength(2);
    const cloneG1Desafio = desafio.esquadraoA.membros.find((m) => m.id === g1.id)!;
    expect(cloneG1Desafio.posicao).toBe("retaguarda");
    expect(cloneG1Desafio.forca).toBe(forcaOriginalG1 + 3);
    expect(cloneG1Desafio.efeitos.some((e) => e.id === "escudo_pelo")).toBe(true);

    // Multiplayer com artefatos independentes para Time A e Time B (preset)
    const multi = jogo.iniciarMultiplayer("coop_equipe", [g1.id, g2.id], [], {
      presetTimeB: "gangue_beco",
      posicoesTimeA: new Map([
        [g1.id, "retaguarda"],
        [g2.id, "infantaria"],
      ]),
      reliquiasTimeA: ["manual_parkour_telhado"],
      reliquiasTimeB: ["sardinha_excalibur"],
    });
    expect(multi.reliquiasA.map((r) => r.codigo)).toEqual(["manual_parkour_telhado"]);
    expect(multi.reliquiasB.map((r) => r.codigo)).toEqual(["sardinha_excalibur"]);
    expect(multi.esquadraoA.membros.find((m) => m.id === g1.id)?.posicao).toBe("retaguarda");
    expect(multi.esquadraoA.membros.find((m) => m.id === g1.id)?.velocidade).toBe(g1.velocidade + 2);

    // Elenco persistido permanece intacto
    expect(jogo.consultarGato(g1.id).forca).toBe(forcaOriginalG1);
    expect(jogo.consultarGato(g1.id).posicao).toBe(posOriginalG1);
  });
});
