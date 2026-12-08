import { describe, expect, it } from "vitest";
import {
  AlvoInvalidoError,
  BatalhaInvalidaError,
  CombinacaoRacaClasseError,
  DominioError,
  EnergiaInsuficienteError,
  JogadorDerrotadoError,
  JogadorDuplicadoError,
  JogadorNaoEncontradoError,
  ValidacaoDominioError,
} from "../src/domain/exceptions";

describe("Hierarquia de Excecoes Personalizadas (DominioError)", () => {
  it("deve instanciar JogadorDuplicadoError preservando heranca e encapsulamento", () => {
    const erro = new JogadorDuplicadoError(7);

    expect(erro).toBeInstanceOf(Error);
    expect(erro).toBeInstanceOf(DominioError);
    expect(erro).toBeInstanceOf(JogadorDuplicadoError);
    expect(erro.codigo).toBe("JOGADOR_DUPLICADO");
    expect(erro.idDuplicado).toBe(7);
    expect(erro.message).toContain("ID 7");
  });

  it("deve instanciar JogadorNaoEncontradoError com ID buscado", () => {
    const erro = new JogadorNaoEncontradoError(99);

    expect(erro).toBeInstanceOf(DominioError);
    expect(erro.codigo).toBe("JOGADOR_NAO_ENCONTRADO");
    expect(erro.idBuscado).toBe(99);
  });

  it("deve instanciar JogadorDerrotadoError descrevendo a acao bloqueada", () => {
    const erro = new JogadorDerrotadoError("Mingau", "atacar outro gato");

    expect(erro).toBeInstanceOf(DominioError);
    expect(erro.codigo).toBe("JOGADOR_DERROTADO");
    expect(erro.nomeGato).toBe("Mingau");
    expect(erro.message).toContain("Mingau");
    expect(erro.message).toContain("atacar outro gato");
  });

  it("deve instanciar EnergiaInsuficienteError expondo energia atual e necessaria", () => {
    const erro = new EnergiaInsuficienteError("Meia-Noite", 10, 25);

    expect(erro).toBeInstanceOf(DominioError);
    expect(erro.codigo).toBe("ENERGIA_INSUFICIENTE");
    expect(erro.nomeGato).toBe("Meia-Noite");
    expect(erro.energiaAtual).toBe(10);
    expect(erro.energiaNecessaria).toBe(25);
  });

  it("deve capturar BatalhaInvalidaError e AlvoInvalidoError polimorficamente via DominioError", () => {
    const disparar = (tipo: "batalha" | "alvo"): void => {
      if (tipo === "batalha") {
        throw new BatalhaInvalidaError("Um gato nao pode duelar consigo mesmo.");
      }
      throw new AlvoInvalidoError("Habilidade de cura exige um aliado vivo.");
    };

    try {
      disparar("batalha");
      expect.unreachable("Deveria ter lancado BatalhaInvalidaError");
    } catch (erro) {
      expect(erro).toBeInstanceOf(DominioError);
      expect(erro).toBeInstanceOf(BatalhaInvalidaError);
      expect((erro as BatalhaInvalidaError).motivo).toContain("duelar consigo mesmo");
    }

    try {
      disparar("alvo");
      expect.unreachable("Deveria ter lancado AlvoInvalidoError");
    } catch (erro) {
      expect(erro).toBeInstanceOf(DominioError);
      expect(erro).toBeInstanceOf(AlvoInvalidoError);
      expect((erro as AlvoInvalidoError).motivo).toContain("aliado vivo");
    }
  });

  it("deve instanciar CombinacaoRacaClasseError listando raca, classe bloqueada e classes permitidas", () => {
    const erro = new CombinacaoRacaClasseError(
      "persa",
      "Persa",
      "fortaleza_lata",
      "Fortaleza de Lata",
      ["sacerdote_sache", "mago_negro_caldeirao"],
      ["Sacerdote do Sachê", "Mago Negro de Caldeirão"]
    );

    expect(erro).toBeInstanceOf(DominioError);
    expect(erro).toBeInstanceOf(CombinacaoRacaClasseError);
    expect(erro.codigo).toBe("COMBINACAO_RACA_CLASSE_INVALIDA");
    expect(erro.codigoRaca).toBe("persa");
    expect(erro.codigoClasse).toBe("fortaleza_lata");
    expect(erro.classesPermitidas).toEqual(["sacerdote_sache", "mago_negro_caldeirao"]);
    expect(erro.message).toContain("Persa");
    expect(erro.message).toContain("Fortaleza de Lata");
    expect(erro.message).toContain("Sacerdote do Sachê");
  });

  it("deve instanciar ValidacaoDominioError para validações fora de combate preservando herança de DominioError", () => {
    const erro = new ValidacaoDominioError("O nome do gato não pode estar vazio.");

    expect(erro).toBeInstanceOf(Error);
    expect(erro).toBeInstanceOf(DominioError);
    expect(erro).toBeInstanceOf(ValidacaoDominioError);
    expect(erro).not.toBeInstanceOf(BatalhaInvalidaError);
    expect(erro.codigo).toBe("VALIDACAO_DOMINIO");
    expect(erro.titulo).toBe("Validação de domínio");
    expect(erro.motivo).toBe("O nome do gato não pode estar vazio.");
  });
});
