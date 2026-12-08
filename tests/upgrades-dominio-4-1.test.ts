import { describe, expect, it } from "vitest";
import manifestJson from "../public/assets/manifest.json";
import { CatalogoCombos, COMBO_FINAL_QUARTEIRAO } from "../src/domain/battle/CatalogoCombos";
import { Esquadrao } from "../src/domain/battle/Esquadrao";
import { EscudoPeloEffect } from "../src/domain/effects";
import {
  FortalezaDeLata,
  GatoChefe,
  GuerreiroDaLuzDePoste,
  MagoNegroDeCaldeirao,
  NinjaDoTelhado,
  RACAS_GATO,
  SacerdoteDoSache,
} from "../src/domain/entities";
import { BatalhaInvalidaError, ValidacaoDominioError } from "../src/domain/exceptions";
import { obterPetiscoReliquiaPorCodigo } from "../src/domain/items";
import {
  ATOS_CAMPANHA,
  ModoBatalha,
  ModoDesafiosTaticos,
  ModoMultiplayer,
  type OpcoesModoBatalha,
} from "../src/domain/modes";
import {
  BARK_LINES_COMBATE,
  BancoDialogos,
  CATALOGO_NPCS,
  CENA_PROLOGO_VARANDA,
  CENAS_ATOS_CAMPANHA,
  EPILOGO_ONCINHA_CAMPANHA,
  FALAS_MAPA_NPCS,
  LISTA_NPCS,
  SessaoDialogo,
  listarNpcsPorCategoria,
  obterNpcPorId,
} from "../src/domain/narrative";
import { QuintalDoCachorro } from "../src/domain/territories";

class BatalhaTeste extends ModoBatalha {
  constructor(opcoes: OpcoesModoBatalha) {
    super(opcoes);
  }
  public get nomeModo(): string {
    return "Batalha de Teste";
  }
  public get descricaoModo(): string {
    return "Arena de teste para validar contratos do Passo 4.1.";
  }
}

function avancarRodadas(batalha: ModoBatalha, rodadaAlvo: number): void {
  let guarda = 200;
  while (!batalha.encerrada && batalha.rodadaAtual < rodadaAlvo && guarda > 0) {
    guarda -= 1;
    const ativo = batalha.gatoDaVez;
    if (!ativo) break;
    batalha.executarComando({ tipo: "AFIAR_GARRAS", atorId: ativo.id });
  }
}

describe("Passo 4.1 — Narrativa (19 NPCs), Combos (10), Polimorfismo (09/11), Chrono e Vizinhança (ADR-017)", () => {
  it("valida 19 NPCs, 29 chaves de retrato 1:1 com manifest.json, anti-spoiler de Oncinha e zero DOM em narrative/", () => {
    expect(LISTA_NPCS).toHaveLength(19);
    expect(listarNpcsPorCategoria("historia_mecanica")).toHaveLength(11);
    expect(listarNpcsPorCategoria("morador_homenagem")).toHaveLength(7);
    expect(listarNpcsPorCategoria("easter_egg_dq")).toHaveLength(1);

    // 29 chaves de retrato 1:1 contra public/assets/manifest.json["retratos"]
    const retratosManifest = manifestJson.retratos as Record<
      string,
      { readonly npcId?: string; readonly expressao?: string }
    >;
    const chavesManifestNpcs = new Set(
      Object.entries(retratosManifest)
        .filter(([, meta]) => Boolean(meta.npcId))
        .map(([chave]) => chave)
    );
    const chavesCatalogo = new Set<string>();
    for (const npc of LISTA_NPCS) {
      for (const expr of npc.expressoesDisponiveis) {
        chavesCatalogo.add(npc.obterChaveRetrato(expr));
      }
      // Fallback seguro quando expressão não pertence ao NPC
      expect(npc.resolverExpressao("sardinha")).toBe(
        npc.id === "npc_don_bigode" ? "sardinha" : npc.expressaoPadrao
      );
    }
    expect(chavesCatalogo.size).toBe(29);
    expect(chavesCatalogo).toEqual(chavesManifestNpcs);

    // Trava anti-spoiler de Oncinha
    const donBigode = obterNpcPorId("npc_don_bigode");
    expect(donBigode.obterTitulo("felina")).toBe("Rei Demônio do Quarteirão");
    expect(donBigode.obterTitulo("humana")).toBe("Gato Fofão da Casa do Fundo");
    expect(donBigode.obterTitulo("humana", { oncinhaRevelado: false })).not.toContain("Oncinha");
    expect(donBigode.obterNomeExibicao("humana", { oncinhaRevelado: false })).toBe("Don Bigode");
    expect(donBigode.obterTitulo("humana", { oncinhaRevelado: true })).toContain("Oncinha");
    expect(donBigode.obterNomeExibicao("humana", { oncinhaRevelado: true })).toBe("Oncinha");

    // Nenhuma fala de mapa vaza "Oncinha" antes do Epílogo
    for (const falaMapa of FALAS_MAPA_NPCS) {
      expect(falaMapa.textoFelino.toLowerCase()).not.toContain("oncinha");
      expect(falaMapa.textoHumano.toLowerCase()).not.toContain("oncinha");
    }

    // 19 bark lines + Slime Peludo clássico DQ5
    expect(BARK_LINES_COMBATE).toHaveLength(19);
    expect(BancoDialogos.obterBarkLine("npc_don_bigode", "mudanca_fase")?.expressao).toBe("furia");
    expect(BancoDialogos.obterBarkLine("npc_chrono", "tregua_chrono")?.expressao).toBe("feliz");
    const slimeFala = BancoDialogos.obterFalaMapaRotativa("npc_slime_felino", 7);
    expect(slimeFala?.textoFelino).toContain("Eu não sou um slime mau!");

    expect(CATALOGO_NPCS.npc_dona_mimi.nome).toBe("Dona Mimi");
    expect(EPILOGO_ONCINHA_CAMPANHA.falas).toHaveLength(3);
  });

  it("valida SessaoDialogo com interpolação {nomeLider}, loop 'Mas tu deves!' e oferta 'Metade do Quarteirão'", () => {
    const sessaoPrologo = new SessaoDialogo(CENA_PROLOGO_VARANDA, {
      nomeLider: "Arthur de Poste",
    });

    expect(sessaoPrologo.obterFalaAtual()?.textoFelino).toContain("Arthur de Poste");
    expect(sessaoPrologo.temOpcoesPendentes()).toBe(true);

    // Escolher opção inválida lança ValidacaoDominioError
    expect(() => sessaoPrologo.escolherOpcao("inexistente")).toThrow(ValidacaoDominioError);

    // Loop "Não..." -> "Mas tu deves!!" -> avancar() volta às opções da mesma fala!
    const resRecusa = sessaoPrologo.escolherOpcao("recusar_profecia");
    expect(resRecusa.efeito).toBe("loop_fala");
    expect(sessaoPrologo.exibindoReacao).toBe(true);
    expect(sessaoPrologo.obterFalaAtual()?.textoFelino).toContain("Mas tu deves!!");
    expect(sessaoPrologo.obterFalaAtual()?.textoHumano).toContain("Arthur de Poste");

    sessaoPrologo.avancar();
    expect(sessaoPrologo.exibindoReacao).toBe(false);
    expect(sessaoPrologo.indiceAtual).toBe(0);
    expect(sessaoPrologo.temOpcoesPendentes()).toBe(true);

    // Agora aceita "Sim!" -> avança para fala 2 -> conclui
    sessaoPrologo.escolherOpcao("aceitar_profecia");
    expect(sessaoPrologo.indiceAtual).toBe(1);
    expect(sessaoPrologo.estaConcluida).toBe(false);
    sessaoPrologo.avancar();
    expect(sessaoPrologo.estaConcluida).toBe(true);

    // Ato V — "Metade do quarteirão?!" dispara reação cômica e avança ao fim da cena
    const sessaoAto5 = BancoDialogos.criarSessao(CENAS_ATOS_CAMPANHA[5].abertura, {
      nomeLider: "Arthur de Poste",
    });
    const resMetade = sessaoAto5.escolherOpcao("aceitar_metade");
    expect(resMetade.falaAtual?.textoFelino).toContain("Meu território não se divide!");
    sessaoAto5.avancar();
    expect(sessaoAto5.estaConcluida).toBe(true);
  });

  it("valida CatalogoCombos simétrico (6 combos + fallback) e metadados opcionais em EventoCombate (combo, tampa, escudo)", () => {
    expect(CatalogoCombos.listarTodos()).toHaveLength(6);
    expect(COMBO_FINAL_QUARTEIRAO.id).toBe("combo_final_quarteirao");

    const gn1 = CatalogoCombos.resolverCombo("guerreiro_luz_poste", "ninja_telhado");
    const gn2 = CatalogoCombos.resolverCombo("ninja_telhado", "guerreiro_luz_poste");
    expect(gn1).not.toBeNull();
    expect(gn1?.id).toBe("combo_guerreiro_ninja");
    expect(gn2?.id).toBe(gn1?.id);

    // Fallback para par igual, null ou não catalogado
    expect(CatalogoCombos.resolverCombo("guerreiro_luz_poste", "guerreiro_luz_poste")).toBeNull();
    expect(CatalogoCombos.resolverCombo("guerreiro_luz_poste", "cavaleiro_sombrio_beco")).toBeNull();
    expect(CatalogoCombos.resolverCombo(null, "ninja_telhado")).toBeNull();

    // Em batalha real: Guerreiro (Especial quebrando escudo) + Ninja na Infantaria contra Fortaleza com Tampa!
    const guerreiro = new GuerreiroDaLuzDePoste({
      id: 1,
      nome: "Arthur",
      raca: RACAS_GATO.vira_lata,
      posicaoInicial: "infantaria",
      geradorAleatorio: () => 0.99,
    });
    const ninja = new NinjaDoTelhado({
      id: 2,
      nome: "Kuro",
      raca: RACAS_GATO.siames,
      posicaoInicial: "infantaria",
      geradorAleatorio: () => 0.99,
    });
    const alvoFortaleza = new FortalezaDeLata({
      id: 3,
      nome: "Latão",
      raca: RACAS_GATO.maine_coon,
      posicaoInicial: "infantaria",
      cargasTampaIniciais: 3,
    });
    alvoFortaleza.aplicarEfeito(new EscudoPeloEffect(2, 0.35));

    const batalha = new BatalhaTeste({
      esquadraoA: new Esquadrao("Heróis", [guerreiro, ninja]),
      esquadraoB: new Esquadrao("Rivais", [alvoFortaleza]),
      terreno: new QuintalDoCachorro({ periodoInicial: "noite" }),
      restaurarGatosAoIniciar: false,
    });
    // Avança se Kuro (mais rápido) agir primeiro
    if (batalha.gatoDaVez?.id === ninja.id) {
      batalha.executarComando({ tipo: "AFIAR_GARRAS", atorId: ninja.id });
    }
    expect(batalha.gatoDaVez?.id).toBe(guerreiro.id);

    const res = batalha.executarComando({
      tipo: "ESPECIAL",
      atorId: guerreiro.id,
      alvoId: alvoFortaleza.id,
    });

    const evEspecial = res.eventos.find((e) => e.tipo === "HABILIDADE");
    expect(evEspecial?.quebrouEscudo).toBe(true);
    expect(evEspecial?.absorvidoPorTampa).toBe(true);

    const evCombo = res.eventos.find((e) => e.tipo === "PULO_EM_BANDO");
    expect(evCombo?.iniciadorComboId).toBe(guerreiro.id);
    expect(evCombo?.comboId).toBe("combo_guerreiro_ninja");
    expect(evCombo?.comboNome).toBe("Corte Sombra do Poste");
    expect(evCombo?.absorvidoPorTampa).toBe(true);
    expect(evCombo?.mensagem).toContain("Corte Sombra do Poste");
  });

  it("valida getters polimórficos (indicadorCargas, especialAceitaAliado, especialPronto), GatoChefe VIP e Mecha de Lata", () => {
    const fortaleza = new FortalezaDeLata({ id: 1, nome: "Sir Latão", cargasTampaIniciais: 2 });
    const sacerdote = new SacerdoteDoSache({ id: 2, nome: "Frei Mingau", estoquePetiscos: 3 });
    const guerreiro = new GuerreiroDaLuzDePoste({ id: 3, nome: "Arthur" });
    const chefeF1 = new GatoChefe({ id: 90, nome: "Don Bigode" });
    const chefeF2 = new GatoChefe({ id: 91, nome: "Don Bigode", iniciarEmFase2: true });

    expect(fortaleza.indicadorCargas).toEqual({ tipo: "tampa", atual: 2, maximo: 3 });
    expect(sacerdote.indicadorCargas).toEqual({ tipo: "sache", atual: 3, maximo: 3 });
    expect(guerreiro.indicadorCargas).toBeNull();
    expect(chefeF1.indicadorCargas).toBeNull();

    expect(sacerdote.especialAceitaAliado).toBe(true);
    expect(guerreiro.especialAceitaAliado).toBe(false);
    expect(fortaleza.especialAceitaAliado).toBe(false);

    // Mecha de Lata dual Felina x Humana
    const sustoMecha = fortaleza.reagirAoSusto("Buzina");
    expect(sustoMecha.mensagem).toContain("Colosso Hidráulico");
    expect(sustoMecha.mensagemHumana).toContain("entalado");

    // GatoChefe VIP: spriteVarianteId + especialPronto + Telegraphing Carga do Rei
    expect(chefeF1.spriteVarianteId).toBe("don-bigode");
    expect(chefeF1.especialPronto).toBe(true); // Maine Coon (2) + ajusteChefe (1) = 3 >= 3!
    expect(chefeF1.obterAlertaEspecialTelegraph()).toContain("Miado do Chefão");

    chefeF1.perderPontosHabilidade(3);
    expect(chefeF1.especialPronto).toBe(false);
    expect(chefeF1.obterAlertaEspecialTelegraph()).toBeNull();

    chefeF1.receberDano(90, { ignorarDefesa: true, ignorarEscudo: true });
    expect(chefeF1.faseAtual).toBe(2);
    expect(chefeF1.spriteVarianteId).toBe("don-bigode-fase2");
    expect(chefeF2.spriteVarianteId).toBe("don-bigode-fase2");
    expect(chefeF2.obterAlertaEspecialTelegraph()).toContain("Miado do Rei Furioso");

    // Polimorfismo puro: SacerdoteDoSache cura aliado via ModoBatalha usando `especialAceitaAliado`
    const aliadoFerido = new GuerreiroDaLuzDePoste({ id: 92, nome: "Arthur" });
    aliadoFerido.receberDano(30, { ignorarDefesa: true, ignorarEscudo: true });
    const sacerdoteTeste = new SacerdoteDoSache({ id: 93, nome: "Frei Mingau" });
    const rivalTeste = new FortalezaDeLata({ id: 94, nome: "Rival" });
    const batalhaCura = new BatalhaTeste({
      esquadraoA: new Esquadrao("Heróis", [aliadoFerido, sacerdoteTeste]),
      esquadraoB: new Esquadrao("Rivais", [rivalTeste]),
      terreno: new QuintalDoCachorro({ periodoInicial: "dia" }),
      restaurarGatosAoIniciar: false,
    });
    // Garante vez do sacerdote
    while (batalhaCura.gatoDaVez && batalhaCura.gatoDaVez.id !== sacerdoteTeste.id) {
      batalhaCura.executarComando({ tipo: "AFIAR_GARRAS", atorId: batalhaCura.gatoDaVez.id });
    }
    const resCura = batalhaCura.executarComando({
      tipo: "ESPECIAL",
      atorId: sacerdoteTeste.id,
      alvoId: aliadoFerido.id,
    });
    expect(resCura.eventos.some((e) => e.tipo === "CURA" && e.alvoId === aliadoFerido.id)).toBe(
      true
    );
  });

  it("valida obterPrevisaoTimeline(), proximoReposicionarEhGratis(), Trégua com Chrono exclusiva da Rodada 2 e limite de Desafios", () => {
    const aliadoFrente = new GuerreiroDaLuzDePoste({
      id: 1,
      nome: "Arthur",
      raca: RACAS_GATO.vira_lata,
      posicaoInicial: "infantaria",
      geradorAleatorio: () => 0.99,
    });
    const aliadoFundo = new SacerdoteDoSache({
      id: 2,
      nome: "Mingau",
      raca: RACAS_GATO.persa,
      posicaoInicial: "retaguarda",
    });
    const inimigoFrente = new GuerreiroDaLuzDePoste({
      id: 3,
      nome: "Guarda Imperial",
      raca: RACAS_GATO.vira_lata,
      posicaoInicial: "infantaria",
      geradorAleatorio: () => 0.99,
    });

    const parkour = obterPetiscoReliquiaPorCodigo("manual_parkour_telhado");
    const batalha = new BatalhaTeste({
      esquadraoA: new Esquadrao("Heróis", [aliadoFrente, aliadoFundo]),
      esquadraoB: new Esquadrao("Império", [inimigoFrente]),
      terreno: new QuintalDoCachorro({ periodoInicial: "dia" }),
      reliquiasA: [parkour],
      treguaChronoAtiva: true,
    });

    // Timeline atravessa virada de rodada retornando 6 turnos
    const timeline = batalha.obterPrevisaoTimeline(6);
    expect(timeline).toHaveLength(6);
    expect(timeline[0]?.id).toBe(batalha.gatoDaVez?.id);

    // Parkour grátis exposto via proximoReposicionarEhGratis()
    expect(batalha.proximoReposicionarEhGratis("A")).toBe(true);
    expect(batalha.proximoReposicionarEhGratis("B")).toBe(false);

    // Alerta da Lente Humana mostra Trégua do Graveto na Rodada 1
    expect(batalha.obterPainelLenteHumana("A").previsaoTerreno).toContain("Trégua do Graveto");

    // Executa reposicionar grátis quando aliado estiver na vez
    const primeiro = batalha.gatoDaVez!;
    if (batalha.obterLadoDoGato(primeiro.id) === "A") {
      batalha.executarComando({ tipo: "REPOSICIONAR", atorId: primeiro.id });
      expect(batalha.proximoReposicionarEhGratis("A")).toBe(false);
      // volta pra infantaria se foi o guerreiro
      if (primeiro.id === aliadoFrente.id) {
        aliadoFrente.posicao = "infantaria";
      }
    }

    // Avança até o início da Rodada 3 (passando pelo fim da Rodada 2, quando Chrono late!)
    avancarRodadas(batalha, 3);
    // Na Rodada 2, Trégua protegeu SOMENTE o aliadoFrente (continua na infantaria!),
    // enquanto o inimigoFrente recebeu o latido do Chrono e recuou para a retaguarda!
    expect(aliadoFrente.posicao).toBe("infantaria");
    expect(inimigoFrente.posicao).toBe("retaguarda");
    expect(batalha.historico.some((e) => e.mensagem.includes("PACTO DO CETRO DE MADEIRA"))).toBe(
      true
    );

    // Prova 1 (tamanhoEsquadraoJogador: 2) rejeita 3 gatos
    expect(
      () =>
        new ModoDesafiosTaticos({
          codigoDesafio: "quebra_lata",
          gatosJogador: [
            new GuerreiroDaLuzDePoste({ id: 51, nome: "A" }),
            new MagoNegroDeCaldeirao({ id: 52, nome: "B" }),
            new NinjaDoTelhado({ id: 53, nome: "C" }),
          ],
        })
    ).toThrow(BatalhaInvalidaError);
  });

  it("valida travas da Vizinhança Interativa (ADR-017) em ModoMultiplayer: opt-in, Rodada 2, cooldown 2r, anti-repetição e teto 3/3", () => {
    const criarPares = () => ({
      a: new Esquadrao("Time A", [
        new GuerreiroDaLuzDePoste({ id: 1, nome: "A1", raca: RACAS_GATO.vira_lata }),
      ]),
      b: new Esquadrao("Time B", [
        new FortalezaDeLata({ id: 2, nome: "B1", raca: RACAS_GATO.maine_coon }),
      ]),
    });

    // 1. Padrão desligado (ativa: false)
    const desativada = criarPares();
    const mpOff = new ModoMultiplayer({
      subformato: "pvp_solo",
      esquadraoA: desativada.a,
      esquadraoB: desativada.b,
    });
    expect(mpOff.obterStatusVizinhanca()).toMatchObject({
      ativa: false,
      disponivelAgora: false,
      motivoIndisponivel: "desativada",
      eventosUsados: 0,
      limiteEventos: 3,
    });
    expect(() => mpOff.aplicarEventoVizinhanca("jogar_sardinha")).toThrow(BatalhaInvalidaError);

    // 2. Modo Festa ativo (padrões ADR-017: rodadaInicial 2, cooldown 2, limite 3, anti-repetição)
    const ativa = criarPares();
    const mpOn = new ModoMultiplayer({
      subformato: "pvp_solo",
      esquadraoA: ativa.a,
      esquadraoB: ativa.b,
      vizinhanca: { ativa: true },
    });

    // Rodada 1: bloqueada
    expect(mpOn.obterStatusVizinhanca()).toMatchObject({
      ativa: true,
      disponivelAgora: false,
      motivoIndisponivel: "rodada_inicial",
      rodadasRestantes: 1,
    });
    expect(() => mpOn.aplicarEventoVizinhanca("jogar_sardinha")).toThrow(BatalhaInvalidaError);

    // Rodada 2: 1º disparo válido!
    avancarRodadas(mpOn, 2);
    expect(mpOn.obterStatusVizinhanca().disponivelAgora).toBe(true);
    mpOn.aplicarEventoVizinhanca("jogar_sardinha");
    expect(mpOn.obterStatusVizinhanca()).toMatchObject({
      disponivelAgora: false,
      motivoIndisponivel: "cooldown",
      rodadasRestantes: 2,
      eventosUsados: 1,
      ultimoEvento: "jogar_sardinha",
    });

    // Rodada 3: ainda em cooldown (falta 1 rodada)
    avancarRodadas(mpOn, 3);
    expect(mpOn.obterStatusVizinhanca().rodadasRestantes).toBe(1);
    expect(() => mpOn.aplicarEventoVizinhanca("pancada_chuva")).toThrow(BatalhaInvalidaError);

    // Rodada 4: cooldown zerado, mas repetição consecutiva de "jogar_sardinha" bloqueada!
    avancarRodadas(mpOn, 4);
    expect(mpOn.obterStatusVizinhanca().disponivelAgora).toBe(true);
    expect(() => mpOn.aplicarEventoVizinhanca("jogar_sardinha")).toThrow(BatalhaInvalidaError);

    // 2º disparo válido com outro evento!
    mpOn.aplicarEventoVizinhanca("pancada_chuva");
    expect(mpOn.obterStatusVizinhanca().eventosUsados).toBe(2);

    // Rodada 6: 3º disparo válido -> atinge teto 3/3!
    avancarRodadas(mpOn, 6);
    mpOn.aplicarEventoVizinhanca("virar_horario");
    expect(mpOn.obterStatusVizinhanca()).toMatchObject({
      disponivelAgora: false,
      motivoIndisponivel: "limite_atingido",
      eventosUsados: 3,
      limiteEventos: 3,
      ultimoEvento: "virar_horario",
    });

    // Rodada 8: 4º disparo permanece bloqueado pelo teto 3/3
    avancarRodadas(mpOn, 8);
    expect(() => mpOn.aplicarEventoVizinhanca("soltar_cachorro")).toThrow(BatalhaInvalidaError);
  });

  it("expõe npcId opcional no domínio e ganchos polimórficos de IA/pós-dano sem instanceof", () => {
    const esperadoPorAto = [
      "npc_bolinha",
      "npc_capitao_lata",
      "npc_sombra_veludo",
      "npc_general_pacoca",
      "npc_don_bigode",
    ];
    for (let i = 0; i < ATOS_CAMPANHA.length; i++) {
      const esq = ATOS_CAMPANHA[i]!.criarInimigos(() => 0.5);
      expect(esq.membros[0]?.npcId).toBe(esperadoPorAto[i]);
      expect(esq.membros[1]?.npcId).toBeNull();
    }

    const chefe = new GatoChefe({ id: 9900, geradorAleatorio: () => 0.5 });
    expect(chefe.npcId).toBe("npc_don_bigode");
    expect(chefe.estrategiaIASugerida).toBe("agressiva");

    const sacerdote = new SacerdoteDoSache({ id: 9901, nome: "Frei Teste" });
    expect(sacerdote.npcId).toBeNull();
    expect(sacerdote.prioridadeAlvoIA).toBeGreaterThan(0);
    expect(sacerdote.estrategiaIASugerida).toBe("suporte");

    const fortaleza = new FortalezaDeLata({
      id: 9902,
      nome: "Lata Teste",
      cargasTampaIniciais: 1,
    });
    expect(fortaleza.estrategiaIASugerida).toBe("suporte");
    expect(fortaleza.precisaReforcarDefesa(1)).toBe(true);
    expect(fortaleza.precisaReforcarDefesa(0)).toBe(false);

    // GatoChefe expõe transição via gancho polimórfico consumirEventoPosDano()
    chefe.receberDano(120, { ignorarDefesa: true });
    const transicao = chefe.consumirEventoPosDano();
    expect(transicao?.tipo).toBe("MUDANCA_FASE");
    expect(chefe.consumirEventoPosDano()).toBeNull();
  });
});
