import { describe, expect, it } from "vitest";
import {
  AlvoInvalidoError,
  BatalhaInvalidaError,
  CombinacaoRacaClasseError,
  EnergiaInsuficienteError,
  JogadorDerrotadoError,
  JogadorDuplicadoError,
  JogadorNaoEncontradoError,
  ValidacaoDominioError,
  type DominioError,
} from "../src/domain/exceptions";
import {
  MAPA_TOAST_DOMINIO,
  montarPayloadToastErro,
  obterConfigToastDominio,
  TODOS_CODIGOS_ERRO_DOMINIO,
} from "../src/ui/components/ToastService";

describe("ToastService — mapeamento exaustivo 8/8 de DominioError (sem DOM)", () => {
  const instancias: readonly {
    readonly erro: DominioError;
    readonly classeEsperada: string;
    readonly varianteEsperada: string;
  }[] = [
    {
      erro: new JogadorDuplicadoError(101),
      classeEsperada: "JogadorDuplicadoError",
      varianteEsperada: "fury",
    },
    {
      erro: new JogadorNaoEncontradoError(999),
      classeEsperada: "JogadorNaoEncontradoError",
      varianteEsperada: "fury",
    },
    {
      erro: new JogadorDerrotadoError("Arthur", "atacar"),
      classeEsperada: "JogadorDerrotadoError",
      varianteEsperada: "danger",
    },
    {
      erro: new EnergiaInsuficienteError("Arthur", 1, 2),
      classeEsperada: "EnergiaInsuficienteError",
      varianteEsperada: "claw",
    },
    {
      erro: new BatalhaInvalidaError("Ação fora de hora."),
      classeEsperada: "BatalhaInvalidaError",
      varianteEsperada: "danger",
    },
    {
      erro: new ValidacaoDominioError("O nome do gato não pode estar vazio."),
      classeEsperada: "ValidacaoDominioError",
      varianteEsperada: "fury",
    },
    {
      erro: new AlvoInvalidoError("Retaguarda coberta pela Infantaria."),
      classeEsperada: "AlvoInvalidoError",
      varianteEsperada: "shield",
    },
    {
      erro: new CombinacaoRacaClasseError(
        "sphynx",
        "Sphynx",
        "fortaleza_lata",
        "Fortaleza de Lata",
        ["mago_negro_caldeirao", "sacerdote_sache"],
        ["Mago Negro de Caldeirão", "Sacerdote do Sachê"]
      ),
      classeEsperada: "CombinacaoRacaClasseError",
      varianteEsperada: "debuff",
    },
  ];

  it("cobre exatamente os 8 códigos oficiais de DominioError sem omissões", () => {
    expect(TODOS_CODIGOS_ERRO_DOMINIO).toHaveLength(8);
    const codigosInstanciados = new Set(instancias.map((i) => i.erro.codigo));
    expect(codigosInstanciados.size).toBe(8);

    for (const codigo of TODOS_CODIGOS_ERRO_DOMINIO) {
      expect(codigosInstanciados.has(codigo)).toBe(true);
      expect(MAPA_TOAST_DOMINIO[codigo]).toBeDefined();
    }
  });

  it("gera variante visual e tag POO discreta corretas para cada uma das 8 exceções", () => {
    for (const item of instancias) {
      const cfg = obterConfigToastDominio(item.erro);
      expect(cfg.variante).toBe(item.varianteEsperada);
      expect(cfg.classeErro).toBe(item.classeEsperada);

      const payload = montarPayloadToastErro(item.erro);
      expect(payload.variante).toBe(item.varianteEsperada);
      expect(payload.mensagem).toBe(item.erro.message);
      expect(payload.tagPoo).toContain(item.classeEsperada);
      expect(payload.tagPoo).toContain(item.erro.codigo);
    }
  });

  it("converte erros genéricos sem tag POO e sem lançar exceções", () => {
    const payload = montarPayloadToastErro(new Error("Falha genérica"));
    expect(payload.variante).toBe("danger");
    expect(payload.mensagem).toBe("Falha genérica");
    expect(payload.tagPoo).toBeUndefined();
  });
});
