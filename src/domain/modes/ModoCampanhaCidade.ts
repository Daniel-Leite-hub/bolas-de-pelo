import { Esquadrao } from "../battle/Esquadrao";
import type { Gato } from "../entities";
import { BatalhaInvalidaError, ValidacaoDominioError } from "../exceptions";
import type { CodigoPetiscoReliquia, PetiscoReliquia } from "../items";
import { ExploracaoBairro, type ProgressoMapaBairro } from "../map";
import type { BonusPreLuta, ResultadoMinigame } from "../minigames";
import {
  CENA_FUGA_PRA_VARANDA,
  CENA_PROLOGO_TAVERNA,
  CENA_PROLOGO_VARANDA,
  CENA_RETORNO_TAVERNA,
  EPILOGO_ONCINHA_CAMPANHA,
  type CenaNarrativa,
  type FalaDialogo,
} from "../narrative";
import {
  GerenciadorMissoes,
  type CodigoMissaoSecundaria,
  type MissaoSecundaria,
  type ResultadoAceiteMissao,
} from "../quests";
import { criarTerrenoPorCodigo } from "../territories";
import type { GeradorAleatorio, PosicaoFormacao } from "../types/CombateTypes";
import {
  ATOS_CAMPANHA,
  BatalhaCampanha,
  BatalhaMissaoSecundaria,
  CENA_AVISO_PRE_CHEFE,
  EPILOGO_DONO_CAMPANHA,
  type DefinicaoAtoCampanha,
  type NumeroAtoCampanha,
} from "./CatalogoAtosCampanha";
import {
  ControladorBonusPreLuta,
  type ResultadoOfertaBonusPreLuta,
} from "./ControladorBonusPreLuta";
import {
  ControladorMissoesCampanha,
  type ResultadoCombateDesforraVaral,
  type ResultadoEntregaMissaoCampanha,
  type ResultadoMinigameCampanha,
} from "./ControladorMissoesCampanha";
import { GerenciadorReliquiasCampanha } from "./GerenciadorReliquiasCampanha";

export {
  ATOS_CAMPANHA,
  BatalhaCampanha,
  BatalhaMissaoSecundaria,
  CENA_AVISO_PRE_CHEFE,
  EPILOGO_DONO_CAMPANHA,
  type CenaNarrativa,
  type DefinicaoAtoCampanha,
  type FalaDialogo,
  type NumeroAtoCampanha,
  type ResultadoCombateDesforraVaral,
  type ResultadoEntregaMissaoCampanha,
  type ResultadoMinigameCampanha,
  type ResultadoOfertaBonusPreLuta,
};

export type EstadoCampanha =
  | "prologo_varanda"
  | "prologo_taverna"
  | "exploracao_bairro"
  | "em_batalha"
  | "em_batalha_missao"
  | "pos_ato_recompensa"
  | "vitoria_campanha";

export interface OpcoesModoCampanha {
  readonly nomeEsquadrao?: string;
  readonly gatosIniciais: readonly Gato[];
  readonly geradorAleatorio?: GeradorAleatorio;
  readonly pularPrologo?: boolean;
}

export interface ResultadoConclusaoAto {
  readonly venceu: boolean;
  readonly fugiuParaVaranda: boolean;
  readonly ato: DefinicaoAtoCampanha;
  readonly cena: CenaNarrativa;
  readonly campanhaConcluida: boolean;
  readonly opcoesDraft: readonly PetiscoReliquia[];
}

export interface ResultadoRetornoMapaAto {
  readonly curaSonecaPorGato: ReadonlyMap<number, number>;
  readonly proximoAto: DefinicaoAtoCampanha;
  readonly missoesDesbloqueadas: readonly MissaoSecundaria[];
}

/**
 * Modo 2: **Campanha da Cidade — A Jornada do Herói Felino (Prólogo DQ3 + 5 Atos + Epílogo Oncinha)**.
 * Orquestra o ciclo da jornada (Prólogo, Exploração, Atos 1–5 e Epílogo),
 * compondo subcontroladores especializados: `ExploracaoBairro`, `GerenciadorMissoes`,
 * `GerenciadorReliquiasCampanha`, `ControladorBonusPreLuta` e `ControladorMissoesCampanha`.
 */
export class ModoCampanhaCidade {
  public static readonly RECUPERACAO_SONECA_NO_MURO = 0.5;

  private readonly _esquadraoJogador: Esquadrao;
  private readonly _geradorAleatorio: GeradorAleatorio;
  private readonly _exploracao: ExploracaoBairro;
  private readonly _missoes: GerenciadorMissoes;
  private readonly _reliquias: GerenciadorReliquiasCampanha = new GerenciadorReliquiasCampanha();
  private readonly _bonusPreLuta: ControladorBonusPreLuta = new ControladorBonusPreLuta();
  private readonly _controladorMissoes: ControladorMissoesCampanha;

  private _estado: EstadoCampanha;
  private _indiceAtoAtual: number = 0;
  private _atosConcluidos: number = 0;
  private _audienciaReiConcluida: boolean;
  private _temTampinhaBrilhante: boolean;
  private _fugasParaVaranda: number = 0;
  private _batalhaAtual: BatalhaCampanha | null = null;

  constructor(opcoes: OpcoesModoCampanha) {
    const qtd = opcoes.gatosIniciais.length;
    const iniciarComQuarteto = qtd === Esquadrao.LIMITE_TOTAL && opcoes.pularPrologo !== false;
    const iniciarPrologoDQ3 = qtd === 1;

    if (!iniciarPrologoDQ3 && !iniciarComQuarteto) {
      throw new ValidacaoDominioError(
        "A Campanha começa com 1 gato Líder (Prólogo na Varanda) ou com um quarteto completo de 4 gatos!"
      );
    }

    this._geradorAleatorio = opcoes.geradorAleatorio ?? Math.random;
    this._esquadraoJogador = new Esquadrao(
      opcoes.nomeEsquadrao?.trim() || "Irmandade da Luz de Poste",
      opcoes.gatosIniciais
    );

    for (const gato of this._esquadraoJogador.membros) {
      gato.restaurarParaNovaBatalha();
      this._reliquias.sincronizarNoGato(gato);
    }

    this._exploracao = new ExploracaoBairro({
      tamanhoEsquadrao: this._esquadraoJogador.membros.length,
    });
    this._missoes = new GerenciadorMissoes(0);
    this._controladorMissoes = new ControladorMissoesCampanha(
      this._esquadraoJogador,
      this._missoes,
      this._bonusPreLuta,
      this._geradorAleatorio
    );

    if (iniciarComQuarteto) {
      this._audienciaReiConcluida = true;
      this._temTampinhaBrilhante = true;
      this._estado = "exploracao_bairro";
    } else {
      this._audienciaReiConcluida = false;
      this._temTampinhaBrilhante = false;
      this._estado = "prologo_varanda";
    }
  }

  public get estado(): EstadoCampanha {
    return this._estado;
  }

  public get lider(): Gato {
    return this._esquadraoJogador.membros[0]!;
  }

  public get indiceAtoAtual(): number {
    return this._indiceAtoAtual;
  }

  public get atosConcluidos(): number {
    return this._atosConcluidos;
  }

  public get atoAtual(): DefinicaoAtoCampanha {
    return ATOS_CAMPANHA[this._indiceAtoAtual]!;
  }

  public get totalAtos(): number {
    return ATOS_CAMPANHA.length;
  }

  public get audienciaReiConcluida(): boolean {
    return this._audienciaReiConcluida;
  }

  public get temTampinhaBrilhante(): boolean {
    return this._temTampinhaBrilhante;
  }

  public get quartetoMontado(): boolean {
    return (
      this._audienciaReiConcluida &&
      this._esquadraoJogador.membros.length === Esquadrao.LIMITE_TOTAL
    );
  }

  public get fugasParaVaranda(): number {
    return this._fugasParaVaranda;
  }

  public get esquadraoJogador(): Esquadrao {
    return this._esquadraoJogador;
  }

  public get exploracao(): ExploracaoBairro {
    return this._exploracao;
  }

  public get missoes(): GerenciadorMissoes {
    return this._missoes;
  }

  public get batalhaAtual(): BatalhaCampanha | null {
    return this._batalhaAtual;
  }

  public get batalhaMissaoAtual(): BatalhaMissaoSecundaria | null {
    return this._controladorMissoes.batalhaMissaoAtual;
  }

  public get reliquiasAdquiridas(): readonly PetiscoReliquia[] {
    return this._reliquias.adquiridas;
  }

  public get reliquiasEquipadas(): readonly PetiscoReliquia[] {
    return this._reliquias.equipadas;
  }

  public estaReliquiaEquipada(codigo: CodigoPetiscoReliquia): boolean {
    return this._reliquias.estaEquipada(codigo);
  }

  public equiparReliquia(codigo: CodigoPetiscoReliquia): void {
    this.exigirForaDeCombate("equipar artefatos");
    this._reliquias.equipar(codigo, this._esquadraoJogador);
  }

  public desequiparReliquia(codigo: CodigoPetiscoReliquia): void {
    this.exigirForaDeCombate("desequipar artefatos");
    this._reliquias.desequipar(codigo, this._esquadraoJogador);
  }

  public alternarReliquiaEquipada(codigo: CodigoPetiscoReliquia): boolean {
    this.exigirForaDeCombate("alternar artefatos");
    return this._reliquias.alternar(codigo, this._esquadraoJogador);
  }

  public definirPosicaoMembro(
    gatoId: number,
    destino: PosicaoFormacao,
    idAliadoParaTroca?: number
  ): void {
    this.exigirForaDeCombate("ajustar a formação");
    this._esquadraoJogador.definirPosicaoMembro(gatoId, destino, idAliadoParaTroca);
  }

  public trocarMembrosFormacao(
    idA: number,
    idB: number,
    trocarLinhas: boolean = true
  ): void {
    this.exigirForaDeCombate("reorganizar a formação");
    this._esquadraoJogador.trocarOrdemMembros(idA, idB, trocarLinhas);
  }

  public definirLiderEsquadrao(gatoId: number): void {
    this.exigirForaDeCombate("trocar o líder do esquadrão");
    this._esquadraoJogador.definirLider(gatoId);
  }

  public inverterFormacaoEsquadrao(): void {
    this.exigirForaDeCombate("inverter a formação");
    this._esquadraoJogador.inverterFormacaoLivre();
  }

  public aplicarAutoFormacaoIdeal(): void {
    this.exigirForaDeCombate("ajustar a formação automática");
    this._esquadraoJogador.aplicarAutoFormacaoIdeal();
  }

  public get opcoesDraftAtual(): readonly PetiscoReliquia[] {
    return this._reliquias.opcoesDraftAtual;
  }

  public get precisaEscolherReliquia(): boolean {
    return this._estado === "pos_ato_recompensa" && !this._reliquias.reliquiaEscolhidaNoAto;
  }

  public get bonusPreLutaAtivo(): BonusPreLuta | null {
    return this._bonusPreLuta.ativo;
  }

  public get bonusPreLutaPendente(): BonusPreLuta | null {
    return this._bonusPreLuta.pendente;
  }

  public get cenaPrologoVaranda(): CenaNarrativa {
    return CENA_PROLOGO_VARANDA;
  }

  public get cenaPrologoTaverna(): CenaNarrativa {
    return CENA_PROLOGO_TAVERNA;
  }

  public get cenaRetornoTaverna(): CenaNarrativa {
    return CENA_RETORNO_TAVERNA;
  }

  public get epilogo(): CenaNarrativa | null {
    if (this._estado !== "vitoria_campanha") {
      return null;
    }
    return this.montarEpilogoCompleto();
  }

  public obterProgressoMapa(): ProgressoMapaBairro {
    return {
      quartetoMontado: this.quartetoMontado,
      atosConcluidos: this._atosConcluidos,
      campanhaConcluida: this._estado === "vitoria_campanha",
    };
  }

  public obterAvisoPreChefe(): CenaNarrativa | null {
    return this._estado === "exploracao_bairro" && this._atosConcluidos === 4
      ? CENA_AVISO_PRE_CHEFE
      : null;
  }

  /**
   * Conclui a audiência DQ3 com **Rei Ronrom I** (`R1`), recebe a tampinha brilhante simbólica
   * e libera a ida à **Taverna do Leite Morno** (`R2` · `npc_dona_mimi`).
   */
  public concluirAudienciaRei(): CenaNarrativa {
    if (this._estado !== "prologo_varanda") {
      throw new ValidacaoDominioError("A audiência inicial com Rei Ronrom I já foi concluída.");
    }
    this._audienciaReiConcluida = true;
    this._temTampinhaBrilhante = true;
    this._estado = "prologo_taverna";
    return CENA_PROLOGO_TAVERNA;
  }

  /**
   * Recruta 1 aliado na **Taverna do Leite Morno** (`npc_dona_mimi`) durante o Prólogo DQ3.
   */
  public recrutarNaTaverna(novoAliado: Gato): EstadoCampanha {
    if (this._estado !== "prologo_taverna") {
      throw new ValidacaoDominioError(
        "O recrutamento do quarteto inicial só ocorre na Taverna do Leite Morno durante o Prólogo."
      );
    }

    novoAliado.restaurarParaNovaBatalha();
    this._reliquias.sincronizarNoGato(novoAliado);
    this._esquadraoJogador.adicionarGato(novoAliado);
    this._exploracao.definirTamanhoEsquadrao(this._esquadraoJogador.membros.length);

    if (this._esquadraoJogador.membros.length === Esquadrao.LIMITE_TOTAL) {
      this._estado = "exploracao_bairro";
    }
    return this._estado;
  }

  public montarQuartetoNaTaverna(aliados: readonly Gato[]): EstadoCampanha {
    const faltantes = Esquadrao.LIMITE_TOTAL - this._esquadraoJogador.membros.length;
    if (aliados.length !== faltantes) {
      throw new ValidacaoDominioError(
        `Selecione exatamente ${faltantes} companheiro(s) para fechar o quarteto na Taverna.`
      );
    }
    for (const aliado of aliados) {
      this.recrutarNaTaverna(aliado);
    }
    return this._estado;
  }

  public trocarMembroNaTaverna(idSaindo: number, gatoEntrando: Gato): Gato {
    if (this._estado !== "exploracao_bairro" && this._estado !== "prologo_taverna") {
      throw new ValidacaoDominioError(
        "Só é possível reorganizar o esquadrão na Taverna durante a exploração ou o Prólogo."
      );
    }

    gatoEntrando.restaurarParaNovaBatalha();
    this._reliquias.sincronizarNoGato(gatoEntrando);
    return this._esquadraoJogador.substituirGato(idSaindo, gatoEntrando);
  }

  public iniciarProximoAto(): BatalhaCampanha {
    const proximoNumero = (this._atosConcluidos + 1) as NumeroAtoCampanha;
    if (proximoNumero > ATOS_CAMPANHA.length) {
      throw new BatalhaInvalidaError("Todos os 5 Atos da Campanha já foram concluídos!");
    }
    return this.iniciarAto(proximoNumero);
  }

  public iniciarAto(numeroAto: NumeroAtoCampanha): BatalhaCampanha {
    if (this._estado !== "exploracao_bairro") {
      throw new BatalhaInvalidaError(
        `Não é possível iniciar o Ato ${numeroAto} no estado atual (${this._estado}).`
      );
    }
    if (!this.quartetoMontado) {
      throw new BatalhaInvalidaError(
        "Complete o quarteto de 4 gatos na Taverna do Leite Morno antes de enfrentar o Ato I!"
      );
    }
    const esperado = this._atosConcluidos + 1;
    if (numeroAto !== esperado) {
      throw new BatalhaInvalidaError(
        numeroAto < esperado
          ? `O Ato ${numeroAto} já foi vencido! O próximo alvo é o Ato ${esperado}.`
          : `O Ato ${numeroAto} ainda está bloqueado! Vença o Ato ${esperado} primeiro.`
      );
    }

    this._indiceAtoAtual = numeroAto - 1;
    this._bonusPreLuta.limparPendente();
    this._estado = "em_batalha";
    this._batalhaAtual = this.criarBatalhaParaAto(this._indiceAtoAtual);
    return this._batalhaAtual;
  }

  public concluirAtoAtual(): ResultadoConclusaoAto {
    if (this._estado !== "em_batalha" || !this._batalhaAtual) {
      throw new BatalhaInvalidaError("Não há ato em andamento para concluir.");
    }
    if (!this._batalhaAtual.encerrada) {
      throw new BatalhaInvalidaError("A batalha do ato atual ainda não foi encerrada.");
    }

    const ato = this.atoAtual;
    const venceu = this._batalhaAtual.ladoVencedor === "A";
    this._batalhaAtual = null;

    if (!venceu) {
      this._fugasParaVaranda += 1;
      for (const gato of this._esquadraoJogador.membros) {
        gato.restaurarParaNovaBatalha();
      }
      this._exploracao.executarFugaParaVaranda();
      this._estado = "exploracao_bairro";
      return {
        venceu: false,
        fugiuParaVaranda: true,
        ato,
        cena: CENA_FUGA_PRA_VARANDA,
        campanhaConcluida: false,
        opcoesDraft: [],
      };
    }

    this._atosConcluidos = Math.max(this._atosConcluidos, ato.numero);

    if (this._indiceAtoAtual >= ATOS_CAMPANHA.length - 1) {
      this._estado = "vitoria_campanha";
      return {
        venceu: true,
        fugiuParaVaranda: false,
        ato,
        cena: this.montarEpilogoCompleto(),
        campanhaConcluida: true,
        opcoesDraft: [],
      };
    }

    this._estado = "pos_ato_recompensa";
    const opcoesDraft = this._reliquias.prepararDraft(this._geradorAleatorio);

    return {
      venceu: true,
      fugiuParaVaranda: false,
      ato,
      cena: ato.cenaVitoria,
      campanhaConcluida: false,
      opcoesDraft,
    };
  }

  public escolherReliquia(codigo: CodigoPetiscoReliquia): PetiscoReliquia {
    if (!this.precisaEscolherReliquia) {
      throw new ValidacaoDominioError("Não há Draft de Relíquia pendente neste momento.");
    }
    return this._reliquias.escolherDoDraft(codigo, this._esquadraoJogador);
  }

  public retornarAoMapaAposAto(): ResultadoRetornoMapaAto {
    if (this._estado !== "pos_ato_recompensa") {
      throw new ValidacaoDominioError("Finalize o ato atual antes de voltar ao Mapa-Múndi.");
    }
    if (this.precisaEscolherReliquia) {
      throw new ValidacaoDominioError("Escolha 1 Relíquia do Draft antes de sair da tela de recompensa.");
    }

    const curaSonecaPorGato = new Map<number, number>();
    for (const gato of this._esquadraoJogador.membros) {
      const recuperado = gato.descansarEntreAtos(ModoCampanhaCidade.RECUPERACAO_SONECA_NO_MURO);
      curaSonecaPorGato.set(gato.id, recuperado);
    }

    this._indiceAtoAtual += 1;
    this._reliquias.limparDraft();
    this._estado = "exploracao_bairro";
    const missoesDesbloqueadas = this._missoes.atualizarDesbloqueios(this._atosConcluidos);

    return {
      curaSonecaPorGato,
      proximoAto: this.atoAtual,
      missoesDesbloqueadas,
    };
  }

  public avancarParaProximoAto(): {
    readonly ato: DefinicaoAtoCampanha;
    readonly curaSonecaPorGato: ReadonlyMap<number, number>;
    readonly missoesDesbloqueadas: readonly MissaoSecundaria[];
    readonly batalha: BatalhaCampanha;
  } {
    const retorno = this.retornarAoMapaAposAto();
    const batalha = this.iniciarProximoAto();
    return {
      ato: this.atoAtual,
      curaSonecaPorGato: retorno.curaSonecaPorGato,
      missoesDesbloqueadas: retorno.missoesDesbloqueadas,
      batalha,
    };
  }

  public oferecerBonusPreLuta(
    novoBonus: BonusPreLuta,
    substituirSeOcupado?: boolean
  ): ResultadoOfertaBonusPreLuta {
    return this._bonusPreLuta.oferecer(novoBonus, substituirSeOcupado);
  }

  public resolverBonusPreLutaPendente(decisao: "substituir" | "manter"): BonusPreLuta | null {
    return this._bonusPreLuta.resolverPendente(decisao);
  }

  public aceitarMissaoSecundaria(id: CodigoMissaoSecundaria): ResultadoAceiteMissao {
    this.exigirExploracaoBairro("aceitar missões secundárias");
    return this._controladorMissoes.aceitar(id);
  }

  public entregarMissaoSecundaria(
    id: CodigoMissaoSecundaria,
    substituirBonusSeOcupado?: boolean,
    ignorarOfertaBonus: boolean = false
  ): ResultadoEntregaMissaoCampanha {
    this.exigirExploracaoBairro("entregar missões secundárias");
    return this._controladorMissoes.entregar(id, substituirBonusSeOcupado, ignorarOfertaBonus);
  }

  public registrarResultadoMinigameNaCampanha(
    resultado: ResultadoMinigame,
    opcoes: {
      readonly substituirBonusSeOcupado?: boolean;
      readonly entregarMissaoAutomaticamente?: boolean;
    } = {}
  ): ResultadoMinigameCampanha {
    this.exigirExploracaoBairro("registrar resultado de minigame da Campanha");
    return this._controladorMissoes.registrarResultadoMinigame(
      resultado,
      this._atosConcluidos,
      opcoes
    );
  }

  public iniciarCombateMissaoDesforraVaral(): BatalhaMissaoSecundaria {
    this.exigirExploracaoBairro("iniciar a Desforra Sagrada do Varal");
    const batalha = this._controladorMissoes.iniciarDesforraVaral(this.reliquiasEquipadas);
    this._estado = "em_batalha_missao";
    return batalha;
  }

  public concluirCombateMissaoDesforraVaral(
    opcoes: {
      readonly substituirBonusSeOcupado?: boolean;
      readonly entregarAutomaticamente?: boolean;
    } = {}
  ): ResultadoCombateDesforraVaral {
    if (this._estado !== "em_batalha_missao") {
      throw new BatalhaInvalidaError("Não há combate de missão secundária em andamento.");
    }
    const resultado = this._controladorMissoes.concluirDesforraVaral(opcoes);
    this._estado = "exploracao_bairro";
    return resultado;
  }

  public concluirInteracaoTreguaChrono(
    opcoes: { readonly entregarAutomaticamente?: boolean } = {}
  ): ResultadoEntregaMissaoCampanha | null {
    this.exigirExploracaoBairro("concluir a Trégua do Cérbero");
    return this._controladorMissoes.concluirTreguaChrono(opcoes);
  }

  private exigirExploracaoBairro(acao: string): void {
    if (this._estado !== "exploracao_bairro") {
      throw new ValidacaoDominioError(
        `Só é possível ${acao} durante a exploração do bairro (estado atual: ${this._estado}).`
      );
    }
  }

  private exigirForaDeCombate(acao: string): void {
    if (this._estado === "em_batalha" || this._estado === "em_batalha_missao") {
      throw new BatalhaInvalidaError(
        `Não é possível ${acao} durante um combate em andamento.`
      );
    }
  }

  private criarBatalhaParaAto(indice: number): BatalhaCampanha {
    const ato = ATOS_CAMPANHA[indice]!;
    const terreno = criarTerrenoPorCodigo(ato.codigoTerreno, {
      periodoInicial: ato.periodoInicial,
      geradorAleatorio: this._geradorAleatorio,
    });
    const inimigos = ato.criarInimigos(this._geradorAleatorio);

    for (const inimigo of inimigos.membros) {
      inimigo.restaurarParaNovaBatalha();
    }

    const eventosBonus = this._bonusPreLuta.consumirEAplicar(this._esquadraoJogador);

    return new BatalhaCampanha(ato, {
      esquadraoA: this._esquadraoJogador,
      esquadraoB: inimigos,
      terreno,
      reliquiasA: this.reliquiasEquipadas,
      restaurarGatosAoIniciar: false,
      rodadaInicioTensao: 8,
      ...(ato.numero === 5 ? { treguaChronoAtiva: this._missoes.treguaChronoAtiva } : {}),
      ...(eventosBonus.length > 0 ? { eventosIniciais: eventosBonus } : {}),
    });
  }

  private montarEpilogoCompleto(): CenaNarrativa {
    const bonus = this._missoes.obterFalasBonusEpilogo();
    if (bonus.length === 0) {
      return EPILOGO_ONCINHA_CAMPANHA;
    }
    return {
      titulo: EPILOGO_ONCINHA_CAMPANHA.titulo,
      subtitulo:
        bonus.length >= 2
          ? `${EPILOGO_ONCINHA_CAMPANHA.subtitulo} · Festa do Portão (5/5 Causos!)`
          : EPILOGO_ONCINHA_CAMPANHA.subtitulo,
      falas: [...EPILOGO_ONCINHA_CAMPANHA.falas, ...bonus],
    };
  }
}
