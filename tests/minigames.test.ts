import { describe, expect, it } from "vitest";
import manifestJson from "../public/assets/manifest.json";
import { ValidacaoDominioError } from "../src/domain/exceptions";
import {
  AvaliadorJanelaTiming,
  CATALOGO_MINIGAMES,
  CODIGOS_MINIGAMES,
  CorridaLatasMinigame,
  FabricaMinigames,
  META_TITULO_MINIGAMES,
  MinigameBairro,
  PescaCorregoMinigame,
  RebatidaBecoMinigame,
  SerenataTelhadoMinigame,
  TreinoMalhadoMinigame,
  VigiliaSonecaMinigame,
  type CodigoMinigame,
  type RecordeMinigame,
  type SnapshotCorridaLatas,
  type SnapshotPescaCorrego,
  type SnapshotRebatidaBeco,
  type SnapshotSerenataTelhado,
  type SnapshotTreinoMalhado,
  type SnapshotVigiliaSoneca,
} from "../src/domain/minigames";

const rngFixo = () => 0.25;

function rodarPassivoAteConcluir(minigame: MinigameBairro, passoMs = 100): void {
  minigame.iniciar();
  let guarda = 0;
  while (minigame.status !== "concluido" && guarda < 1000) {
    minigame.avancarTempo(passoMs);
    guarda += 1;
  }
}

describe("Domínio dos 6 Minigames — POO, Ranks B/A/S, Títulos & Segurança (Passo 4.2)", () => {
  it("valida AvaliadorJanelaTiming e integridade de catálogo/títulos/assets com manifest.json", () => {
    const avaliador = new AvaliadorJanelaTiming(0.08, 0.2);
    expect(avaliador.avaliar(0.05)).toBe("perfeito");
    expect(avaliador.avaliar(0.15)).toBe("bom");
    expect(avaliador.avaliar(0.25)).toBe("erro");
    expect(avaliador.estaNaJanela(0.55, 0.5)).toBe(true);
    expect(() => new AvaliadorJanelaTiming(0.3, 0.1)).toThrow(ValidacaoDominioError);

    expect(CODIGOS_MINIGAMES).toHaveLength(6);
    const titulosManifest = manifestJson.icones.titulosMapa;
    const bgsManifest = manifestJson.minigames.backgrounds;

    for (const id of CODIGOS_MINIGAMES) {
      const def = CATALOGO_MINIGAMES[id];
      const instancia = FabricaMinigames.criar(id, { geradorAleatorio: rngFixo });
      expect(instancia).toBeInstanceOf(MinigameBairro);
      expect(instancia.id).toBe(id);

      // Background e Título Rank S sincronizados com manifest.json
      expect(bgsManifest[def.backgroundKey as keyof typeof bgsManifest]).toBeDefined();
      expect(titulosManifest[def.tituloRankS as keyof typeof titulosManifest]).toBe("minigame");
    }

    // Meta-título supremo Lenda de Kamurobeco
    expect(titulosManifest[META_TITULO_MINIGAMES as keyof typeof titulosManifest]).toBe(
      "lenda_kamurobeco"
    );

    const recordesTodosS: Partial<Record<CodigoMinigame, RecordeMinigame>> = {};
    for (const id of CODIGOS_MINIGAMES) {
      recordesTodosS[id] = { melhorPontuacao: 9999, melhorRank: "S", vezesJogadas: 1 };
    }
    const titulos = FabricaMinigames.obterTitulosDesbloqueados(recordesTodosS);
    expect(titulos).toHaveLength(7);
    expect(titulos).toContain(META_TITULO_MINIGAMES);
  });

  it("impõe validações de ciclo de vida com ValidacaoDominioError", () => {
    const mini = FabricaMinigames.criar("mini_corrida_latas", { geradorAleatorio: rngFixo });
    expect(() => mini.obterResultado()).toThrow(ValidacaoDominioError);
    mini.iniciar();
    expect(() => mini.iniciar()).toThrow(ValidacaoDominioError);
    expect(() => mini.avancarTempo(-10)).toThrow(ValidacaoDominioError);
  });

  it("1) CorridaLatasMinigame: invariante zero atropelamento (reagirAoSusto -> Muro Seguro) + Ranks B, A e S", () => {
    // A) Invariante de segurança: ficar na faixa 2 ao soar buzina dispara susto e salta pro Muro (faixa 0)
    const miniSusto = new CorridaLatasMinigame({ geradorAleatorio: rngFixo });
    miniSusto.iniciar();
    miniSusto.processarComando("faixa_2");

    let viuAviso = false;
    let viuSusto = false;
    let viuPassagem = false;

    for (let t = 0; t < 110; t++) {
      const eventos = miniSusto.avancarTempo(100);
      const snap = miniSusto.obterEstado().especifico as SnapshotCorridaLatas;
      expect(snap.houveAtropelamento).toBe(false);

      if (eventos.some((e) => e.tipo === "aviso_perigo")) {
        viuAviso = true;
      }
      if (eventos.some((e) => e.tipo === "susto_buzina")) {
        viuSusto = true;
        expect(snap.faixaAtual).toBe(0);
        expect(snap.atordoadoMs).toBeGreaterThan(0);
      }
      if (snap.faseMoto === "passagem") {
        viuPassagem = true;
        // Mesmo tentando descer para a pista durante passagem da moto, gato permanece seguro no Muro (0)
        miniSusto.processarComando("faixa_2");
        expect((miniSusto.obterEstado().especifico as SnapshotCorridaLatas).faixaAtual).toBe(0);
      }
    }

    expect(viuAviso).toBe(true);
    expect(viuSusto).toBe(true);
    expect(viuPassagem).toBe(true);

    // B) Passivo -> Rank B
    const passivo = new CorridaLatasMinigame({ geradorAleatorio: rngFixo });
    rodarPassivoAteConcluir(passivo);
    const resB = passivo.obterResultado();
    expect(resB.rank).toBe("B");
    expect(resB.bonusPreLuta).toEqual(FabricaMinigames.obterBonusPreLuta("mini_corrida_latas", "B"));

    // C) Jogo habilidoso -> Rank S (coletando itens, ativando Arrancada Felina e subindo pro muro no aviso)
    const habilidoso = new CorridaLatasMinigame({ geradorAleatorio: rngFixo });
    habilidoso.iniciar();
    let ativouCamadaEspecial = false;

    while (habilidoso.status !== "concluido") {
      const estado = habilidoso.obterEstado();
      const snap = estado.especifico as SnapshotCorridaLatas;
      if (estado.camadaEspecialAtiva) {
        ativouCamadaEspecial = true;
      }

      if (snap.faseMoto === "aviso" || snap.faseMoto === "passagem") {
        habilidoso.processarComando("faixa_0");
      } else {
        if (snap.cargaArrancada >= 4 && !snap.arrancadaAtiva) {
          habilidoso.processarComando("especial");
        }
        const proximoItem = snap.itens
          .filter((i) => i.progressoX >= 0.14)
          .sort((a, b) => a.progressoX - b.progressoX)[0];
        if (proximoItem) {
          habilidoso.processarComando(`faixa_${proximoItem.faixa}`);
        }
      }

      habilidoso.avancarTempo(50);
    }

    const resS = habilidoso.obterResultado();
    expect(ativouCamadaEspecial).toBe(true);
    expect(resS.rank).toBe("S");
    expect(resS.tituloDesbloqueado).toBe("Rei das Latinhas");
    expect(resS.bonusPreLuta).toEqual(FabricaMinigames.obterBonusPreLuta("mini_corrida_latas", "S"));

    // D) Jogo moderado -> Rank A (coleta sem usar Arrancada até cruzar 1200..2199)
    const moderado = new CorridaLatasMinigame({ geradorAleatorio: rngFixo });
    moderado.iniciar();
    while (moderado.status !== "concluido") {
      const snap = moderado.obterEstado().especifico as SnapshotCorridaLatas;
      if (moderado.pontuacao < 1400) {
        const proximoItem = snap.itens
          .filter((i) => i.progressoX >= 0.14)
          .sort((a, b) => a.progressoX - b.progressoX)[0];
        if (proximoItem) {
          moderado.processarComando(`faixa_${proximoItem.faixa}`);
        }
      } else {
        moderado.processarComando("faixa_0");
      }
      moderado.avancarTempo(50);
    }
    expect(moderado.obterResultado().rank).toBe("A");
  });

  it("2) TreinoMalhadoMinigame: 3 séries + clímax NO PAIN, NO SACHÊ e Ranks B, A e S", () => {
    // Passivo -> Rank B
    const passivo = new TreinoMalhadoMinigame({ geradorAleatorio: rngFixo });
    rodarPassivoAteConcluir(passivo);
    expect(passivo.obterResultado().rank).toBe("B");

    // Perfeito -> Rank S + Pose de Fisiculturismo
    const perfeito = new TreinoMalhadoMinigame({ geradorAleatorio: rngFixo });
    perfeito.iniciar();
    let ativouClimax = false;

    while (perfeito.status !== "concluido") {
      const estado = perfeito.obterEstado();
      const snap = estado.especifico as SnapshotTreinoMalhado;
      if (snap.fase === "serie") {
        if (Math.abs(snap.cursorPosicao - snap.alvoCentro) <= 0.04) {
          perfeito.processarComando("acao_principal");
        }
      } else {
        ativouClimax = true;
        if (!snap.poseFinalAlcancada) {
          perfeito.processarComando("acao_principal");
        }
      }
      perfeito.avancarTempo(20);
    }

    const resS = perfeito.obterResultado();
    expect(ativouClimax).toBe(true);
    expect((perfeito.obterEstado().especifico as SnapshotTreinoMalhado).poseFinalAlcancada).toBe(true);
    expect(resS.rank).toBe("S");
    expect(resS.tituloDesbloqueado).toBe("Gato Maromba");

    // Moderado -> Rank A (acerta ~9 repetições e para antes do Rank S)
    const moderado = new TreinoMalhadoMinigame({ geradorAleatorio: rngFixo });
    moderado.iniciar();
    while (moderado.status !== "concluido") {
      const snap = moderado.obterEstado().especifico as SnapshotTreinoMalhado;
      if (snap.fase === "serie" && moderado.pontuacao < 1500) {
        if (Math.abs(snap.cursorPosicao - snap.alvoCentro) <= 0.04) {
          moderado.processarComando("acao_principal");
        }
      }
      moderado.avancarTempo(20);
    }
    expect(moderado.obterResultado().rank).toBe("A");
  });

  it("3) VigiliaSonecaMinigame: capotar encerra sem Game Over punitivo (Rank B) + Ranks A e S", () => {
    // Passivo -> capota ronronando em Rank B
    const passivo = new VigiliaSonecaMinigame({ geradorAleatorio: rngFixo });
    rodarPassivoAteConcluir(passivo);
    const snapPassivo = passivo.obterEstado().especifico as SnapshotVigiliaSoneca;
    expect(snapPassivo.capotou).toBe(true);
    expect(passivo.obterResultado().rank).toBe("B");

    // Perfeito -> Rank S (espanta todos os novelos e borboletas)
    const perfeito = new VigiliaSonecaMinigame({ geradorAleatorio: rngFixo });
    perfeito.iniciar();
    while (perfeito.status !== "concluido") {
      const snap = perfeito.obterEstado().especifico as SnapshotVigiliaSoneca;
      const pronta = snap.ondas.find((o) => Math.abs(o.progresso - 0.8) <= 0.06);
      if (pronta) {
        perfeito.processarComando(`faixa_${pronta.faixa}`);
      }
      perfeito.avancarTempo(40);
    }
    const resS = perfeito.obterResultado();
    expect(resS.rank).toBe("S");
    expect(resS.tituloDesbloqueado).toBe("Insoníaco Solar");

    // Moderado -> Rank A (mantém alerta vivo mas para perto de 1250 pts)
    const moderado = new VigiliaSonecaMinigame({ geradorAleatorio: rngFixo });
    moderado.iniciar();
    while (moderado.status !== "concluido") {
      const snap = moderado.obterEstado().especifico as SnapshotVigiliaSoneca;
      const pronta = snap.ondas.find((o) => Math.abs(o.progresso - 0.62) <= 0.06);
      if (pronta && moderado.pontuacao < 1300) {
        moderado.processarComando(`faixa_${pronta.faixa}`);
      }
      moderado.avancarTempo(40);
    }
    expect(moderado.obterResultado().rank).toBe("A");
  });

  it("4) RebatidaBecoMinigame: 8 arremessos (reta/folha_seca/curva_vento) + Ranks B, A e S", () => {
    // Passivo -> Rank B
    const passivo = new RebatidaBecoMinigame({ geradorAleatorio: rngFixo });
    rodarPassivoAteConcluir(passivo);
    expect(passivo.obterResultado().rank).toBe("B");

    // Perfeito -> 8/8 HOME RUNs, Combo Fever ativo, Rank S
    const perfeito = new RebatidaBecoMinigame({ geradorAleatorio: rngFixo });
    perfeito.iniciar();
    let viuFever = false;
    while (perfeito.status !== "concluido") {
      const estado = perfeito.obterEstado();
      const snap = estado.especifico as SnapshotRebatidaBeco;
      if (estado.camadaEspecialAtiva) {
        viuFever = true;
      }
      if (snap.faseArremesso === "voo" && !snap.jaRebateuArremessoAtual) {
        perfeito.processarComando(`faixa_${snap.zonaFinalBola}`);
        if (Math.abs(snap.progressoVoo - RebatidaBecoMinigame.SWEET_SPOT_VOO) <= 0.04) {
          perfeito.processarComando("acao_principal");
        }
      }
      perfeito.avancarTempo(20);
    }
    const resS = perfeito.obterResultado();
    expect(viuFever).toBe(true);
    expect((perfeito.obterEstado().especifico as SnapshotRebatidaBeco).homeRuns).toBe(8);
    expect(resS.rank).toBe("S");
    expect(resS.tituloDesbloqueado).toBe("Batedor do Beco");

    // Moderado -> Rank A (acerta 4 HOME RUNs e deixa os outros passarem)
    const moderado = new RebatidaBecoMinigame({ geradorAleatorio: rngFixo });
    moderado.iniciar();
    while (moderado.status !== "concluido") {
      const snap = moderado.obterEstado().especifico as SnapshotRebatidaBeco;
      if (
        snap.faseArremesso === "voo" &&
        !snap.jaRebateuArremessoAtual &&
        snap.arremessoNumero <= 4
      ) {
        moderado.processarComando(`faixa_${snap.zonaFinalBola}`);
        if (Math.abs(snap.progressoVoo - RebatidaBecoMinigame.SWEET_SPOT_VOO) <= 0.04) {
          moderado.processarComando("acao_principal");
        }
      }
      moderado.avancarTempo(20);
    }
    expect(moderado.obterResultado().rank).toBe("A");
  });

  it('5) SerenataTelhadoMinigame: Modo Paixão Felina (1,5×), vizinho "XÔ, GATO!" em 4 erros + Ranks B, A e S', () => {
    // Passivo -> Vizinho grita várias vezes sem encerrar a música, termina em Rank B
    const passivo = new SerenataTelhadoMinigame({ geradorAleatorio: rngFixo });
    rodarPassivoAteConcluir(passivo, 50);
    const snapPassivo = passivo.obterEstado().especifico as SnapshotSerenataTelhado;
    expect(snapPassivo.vezesVizinhoGritou).toBeGreaterThanOrEqual(4);
    expect(passivo.obterResultado().rank).toBe("B");

    // Perfeito -> acerta todas as 26 notas, liga Modo Paixão na 2ª metade -> Rank S
    const perfeito = new SerenataTelhadoMinigame({ geradorAleatorio: rngFixo });
    perfeito.iniciar();
    let ativouModoPaixao = false;

    while (perfeito.status !== "concluido") {
      const estado = perfeito.obterEstado();
      const snap = estado.especifico as SnapshotSerenataTelhado;
      if (snap.modoPaixaoAtivo && estado.camadaEspecialAtiva) {
        ativouModoPaixao = true;
      }
      for (const nota of snap.notasVisiveis) {
        if (nota.estado === "pendente" && Math.abs(nota.distanciaMs) <= 25) {
          perfeito.processarComando(`faixa_${nota.faixa}`);
        }
      }
      perfeito.avancarTempo(20);
    }
    const resS = perfeito.obterResultado();
    expect(ativouModoPaixao).toBe(true);
    expect(resS.rank).toBe("S");
    expect(resS.tituloDesbloqueado).toBe("Pavarotti de Telhado");

    // Moderado -> Rank A (acerta ~15 notas no timing perfeito/bom)
    const moderado = new SerenataTelhadoMinigame({ geradorAleatorio: rngFixo });
    moderado.iniciar();
    while (moderado.status !== "concluido") {
      const snap = moderado.obterEstado().especifico as SnapshotSerenataTelhado;
      if (moderado.pontuacao < 1800) {
        for (const nota of snap.notasVisiveis) {
          if (nota.estado === "pendente" && Math.abs(nota.distanciaMs) <= 25) {
            moderado.processarComando(`faixa_${nota.faixa}`);
          }
        }
      }
      moderado.avancarTempo(20);
    }
    expect(moderado.obterResultado().rank).toBe("A");
  });

  it("6) PescaCorregoMinigame: fintas descontam -2s, cabo-de-guerra pesca até o Leviatã Dourado + Ranks B, A e S", () => {
    // Passivo -> Rank B
    const passivo = new PescaCorregoMinigame({ geradorAleatorio: rngFixo });
    rodarPassivoAteConcluir(passivo);
    expect(passivo.obterResultado().rank).toBe("B");

    // Finta penaliza -2s
    const testeFinta = new PescaCorregoMinigame({ geradorAleatorio: rngFixo });
    testeFinta.iniciar();
    testeFinta.avancarTempo(1100);
    const snapFinta = testeFinta.obterEstado().especifico as SnapshotPescaCorrego;
    expect(snapFinta.ondulacaoAtual).toBe("finta_folha");
    const tempoAntes = testeFinta.tempoRestanteMs;
    const evFinta = testeFinta.processarComando("acao_principal");
    expect(evFinta[0]?.sfxId).toBe("sfx_respingo_agua");
    expect(testeFinta.tempoRestanteMs).toBe(tempoAntes - 2000);

    // Perfeito -> captura os 4 peixes (incluindo Leviatã Dourado) -> Rank S
    const perfeito = new PescaCorregoMinigame({ geradorAleatorio: rngFixo });
    perfeito.iniciar();
    let entrouCaboDeGuerra = false;

    while (perfeito.status !== "concluido") {
      const estado = perfeito.obterEstado();
      const snap = estado.especifico as SnapshotPescaCorrego;

      if (snap.fase === "espreita" && snap.ondulacaoAtual === "fisgada_real") {
        perfeito.processarComando("acao_principal");
      } else if (snap.fase === "cabo_de_guerra") {
        entrouCaboDeGuerra = estado.camadaEspecialAtiva;
        if (snap.cursorEquilibrio < 0.48) {
          perfeito.processarComando("segurar_inicio");
        } else if (snap.cursorEquilibrio > 0.54) {
          perfeito.processarComando("segurar_fim");
        }
      }

      perfeito.avancarTempo(50);
    }

    const snapFinalS = perfeito.obterEstado().especifico as SnapshotPescaCorrego;
    const resS = perfeito.obterResultado();
    expect(entrouCaboDeGuerra).toBe(true);
    expect(snapFinalS.peixesCapturados).toHaveLength(4);
    expect(snapFinalS.peixesCapturados).toContain("leviata_dourado");
    expect(resS.rank).toBe("S");
    expect(resS.tituloDesbloqueado).toBe("Caçador de Leviatã");

    // Moderado -> captura 2 peixes (Lambari + Sardinha) -> Rank A
    const moderado = new PescaCorregoMinigame({ geradorAleatorio: rngFixo });
    moderado.iniciar();
    while (moderado.status !== "concluido") {
      const snap = moderado.obterEstado().especifico as SnapshotPescaCorrego;
      if (snap.peixesCapturados.length < 2) {
        if (snap.fase === "espreita" && snap.ondulacaoAtual === "fisgada_real") {
          moderado.processarComando("acao_principal");
        } else if (snap.fase === "cabo_de_guerra") {
          if (snap.cursorEquilibrio < 0.48) {
            moderado.processarComando("segurar_inicio");
          } else if (snap.cursorEquilibrio > 0.54) {
            moderado.processarComando("segurar_fim");
          }
        }
      }
      moderado.avancarTempo(50);
    }
    expect(moderado.obterResultado().rank).toBe("A");
  });
});
