import {
  sugerirEstrategiaParaGato,
  type EstrategiaIA,
} from "../ai";
import { CatalogoCombos } from "../battle/CatalogoCombos";
import { Esquadrao } from "../battle/Esquadrao";
import type { Gato } from "../entities/Gato";
import { GatoChefe } from "../entities/GatoChefe";
import {
  AlvoInvalidoError,
  BatalhaInvalidaError,
  JogadorDerrotadoError,
} from "../exceptions";
import type { PetiscoReliquia } from "../items/PetiscoReliquia";
import type {
  ContextoFimDeRodadaTerreno,
  TerrenoCidade,
} from "../territories/TerrenoCidade";
import type {
  AmeacaPublicaPvP,
  ComandoTurno,
  ContextoAtacanteTerritorio,
  ControladorGato,
  EventoCombate,
  ModificadorCombateTerritorio,
  PainelLenteHumana,
  PeriodoDia,
  PrevisaoAcaoIA,
  StatusElementoCenario,
} from "../types/CombateTypes";

export type LadoEsquadrao = "A" | "B";

export interface OpcoesModoBatalha {
  readonly esquadraoA: Esquadrao;
  readonly esquadraoB: Esquadrao;
  readonly terreno: TerrenoCidade;
  readonly reliquiasA?: readonly PetiscoReliquia[];
  readonly reliquiasB?: readonly PetiscoReliquia[];
  readonly controladoresPorGato?: ReadonlyMap<number, ControladorGato>;
  readonly estrategiasPorGato?: ReadonlyMap<number, EstrategiaIA>;
  readonly restaurarGatosAoIniciar?: boolean;
  readonly rodadaInicioTensao?: number;
  readonly treguaChronoAtiva?: boolean;
  readonly eventosIniciais?: readonly EventoCombate[];
}

export interface ResultadoAcaoTurno {
  readonly eventos: readonly EventoCombate[];
  readonly consumiuTurno: boolean;
  readonly batalhaEncerrada: boolean;
  readonly ladoVencedor: LadoEsquadrao | null;
  readonly esquadraoVencedor: Esquadrao | null;
}

/**
 * Decorator interno que combina o `TerrenoCidade` real com a tensão crescente
 * ("Hora da Ração") e os bônus passivos das Relíquias do esquadrão atacante.
 */
class ModificadorCombateComposto implements ModificadorCombateTerritorio {
  constructor(
    private readonly _terreno: TerrenoCidade,
    private readonly _nivelHoraDaRacao: number,
    private readonly _bonusCuraCochiloReliquias: number
  ) {}

  public get nome(): string {
    return this._terreno.nome;
  }

  public get periodoAtual(): PeriodoDia {
    return this._terreno.periodoAtual;
  }

  public get ehTerrenoFrio(): boolean {
    return this._terreno.ehTerrenoFrio;
  }

  public modificarDanoCausado(atacante: ContextoAtacanteTerritorio, danoBase: number): number {
    const aposTerreno = this._terreno.modificarDanoCausado(atacante, danoBase);
    if (this._nivelHoraDaRacao <= 0) {
      return aposTerreno;
    }
    const multiplicadorTensao = 1 + this._nivelHoraDaRacao * 0.25;
    return Math.max(1, Math.round(aposTerreno * multiplicadorTensao));
  }

  public calcularCuraExtraCochilo(): number {
    return this._terreno.calcularCuraExtraCochilo() + this._bonusCuraCochiloReliquias;
  }
}

/**
 * Superclasse abstrata de todos os Modos de Batalha do domínio.
 * Orquestra:
 * - Linha do tempo de turnos por Velocidade (estilo *Sora no Kiseki*).
 * - Formação 2×2 (`Esquadrao`), `TerrenoCidade` + `CicloDiaNoite` e Relíquias.
 * - **Pulo em Bando** (ataque de apoio automático na mesma fileira, 1x/rodada).
 * - **Hora da Ração** (tensão crescente que garante lutas rápidas sem empates).
 * - **Lente Humana** (previsão exata da IA no PvE + Radar/Ameaças Públicas no PvP).
 */
export abstract class ModoBatalha {
  public static readonly FATOR_APOIO_EM_BANDO_BASE = 0.35;

  private readonly _esquadraoA: Esquadrao;
  private readonly _esquadraoB: Esquadrao;
  private readonly _terreno: TerrenoCidade;
  private readonly _reliquiasA: readonly PetiscoReliquia[];
  private readonly _reliquiasB: readonly PetiscoReliquia[];
  private readonly _controladoresPorGato: Map<number, ControladorGato>;
  private readonly _estrategiasPorGato: Map<number, EstrategiaIA>;
  private readonly _rodadaInicioTensao: number;
  private readonly _treguaChronoAtiva: boolean;

  private _rodadaAtual: number = 0;
  private _filaTurnos: Gato[] = [];
  private _gatoDaVez: Gato | null = null;
  private _encerrada: boolean = false;
  private _ladoVencedor: LadoEsquadrao | null = null;
  private _motivoEncerramento: string | null = null;
  private _historico: EventoCombate[] = [];
  private _jaAjudouNaRodada: Set<number> = new Set();
  private _usouReposicionarGratisA: boolean = false;
  private _usouReposicionarGratisB: boolean = false;
  private readonly _elementosUsadosA: Set<string> = new Set();
  private readonly _elementosUsadosB: Set<string> = new Set();

  protected constructor(opcoes: OpcoesModoBatalha) {
    this._esquadraoA = opcoes.esquadraoA;
    this._esquadraoB = opcoes.esquadraoB;
    this._terreno = opcoes.terreno;
    this._reliquiasA = [...(opcoes.reliquiasA ?? [])];
    this._reliquiasB = [...(opcoes.reliquiasB ?? [])];
    this._controladoresPorGato = new Map(opcoes.controladoresPorGato ?? []);
    this._estrategiasPorGato = new Map(opcoes.estrategiasPorGato ?? []);
    this._rodadaInicioTensao = Math.max(2, Math.floor(opcoes.rodadaInicioTensao ?? 8));
    this._treguaChronoAtiva = opcoes.treguaChronoAtiva ?? false;

    this.validarEquipesIniciais();

    if (opcoes.restaurarGatosAoIniciar ?? true) {
      for (const gato of this.listarTodosOsGatos()) {
        gato.restaurarParaNovaBatalha();
      }
    }

    this.configurarControladoresEEstrategiasPadrao();

    // Aplica efeitos de início de batalha das relíquias (ex: Caixa de Papelão +1)
    for (const reliquia of this._reliquiasA) {
      this._historico.push(...reliquia.aplicarNoInicioDaBatalha(this._esquadraoA.membros));
    }
    for (const reliquia of this._reliquiasB) {
      this._historico.push(...reliquia.aplicarNoInicioDaBatalha(this._esquadraoB.membros));
    }
    if (opcoes.eventosIniciais && opcoes.eventosIniciais.length > 0) {
      this._historico.push(...opcoes.eventosIniciais);
    }

    this.iniciarNovaRodada();
  }

  public abstract get nomeModo(): string;
  public abstract get descricaoModo(): string;

  public get esquadraoA(): Esquadrao {
    return this._esquadraoA;
  }

  public get esquadraoB(): Esquadrao {
    return this._esquadraoB;
  }

  public get terreno(): TerrenoCidade {
    return this._terreno;
  }

  public get reliquiasA(): readonly PetiscoReliquia[] {
    return [...this._reliquiasA];
  }

  public get reliquiasB(): readonly PetiscoReliquia[] {
    return [...this._reliquiasB];
  }

  public get rodadaAtual(): number {
    return this._rodadaAtual;
  }

  public get gatoDaVez(): Gato | null {
    return this._gatoDaVez;
  }

  public get encerrada(): boolean {
    return this._encerrada;
  }

  public get ladoVencedor(): LadoEsquadrao | null {
    return this._ladoVencedor;
  }

  public get esquadraoVencedor(): Esquadrao | null {
    if (this._ladoVencedor === "A") {
      return this._esquadraoA;
    }
    if (this._ladoVencedor === "B") {
      return this._esquadraoB;
    }
    return null;
  }

  public get motivoEncerramento(): string | null {
    return this._motivoEncerramento;
  }

  public get historico(): readonly EventoCombate[] {
    return [...this._historico];
  }

  public get nivelHoraDaRacao(): number {
    if (this._rodadaAtual < this._rodadaInicioTensao) {
      return 0;
    }
    return this._rodadaAtual - this._rodadaInicioTensao + 1;
  }

  public get treguaChronoAtiva(): boolean {
    return this._treguaChronoAtiva;
  }

  /**
   * Lista os IDs únicos de `ElementoCenario` explorados com sucesso por cada lado nesta batalha.
   */
  public obterElementosUsados(lado: LadoEsquadrao): readonly string[] {
    const conjunto = lado === "A" ? this._elementosUsadosA : this._elementosUsadosB;
    return Array.from(conjunto);
  }

  /**
   * Informa se o próximo `REPOSICIONAR` do lado informado será gratuito nesta rodada
   * (Manual de Parkour do Telhado), preservando o encapsulamento dos flags privados.
   */
  public proximoReposicionarEhGratis(lado: LadoEsquadrao): boolean {
    const reliquias = lado === "A" ? this._reliquiasA : this._reliquiasB;
    const jaUsou = lado === "A" ? this._usouReposicionarGratisA : this._usouReposicionarGratisB;
    return reliquias.some((r) => r.primeiroReposicionarGratis) && !jaUsou;
  }

  public obterControladorDoGato(gatoId: number): ControladorGato {
    return this._controladoresPorGato.get(gatoId) ?? "jogador_1";
  }

  public ehTurnoDeIA(): boolean {
    if (!this._gatoDaVez || this._encerrada) {
      return false;
    }
    return this.obterControladorDoGato(this._gatoDaVez.id) === "ia";
  }

  public obterEstrategiaDoGato(gato: Gato): EstrategiaIA {
    return this._estrategiasPorGato.get(gato.id) ?? sugerirEstrategiaParaGato(gato);
  }

  public definirEstrategiaDoGato(gatoId: number, estrategia: EstrategiaIA): void {
    this._estrategiasPorGato.set(gatoId, estrategia);
  }

  public obterLadoDoGato(gatoId: number): LadoEsquadrao {
    if (this._esquadraoA.possuiGato(gatoId)) {
      return "A";
    }
    if (this._esquadraoB.possuiGato(gatoId)) {
      return "B";
    }
    throw new AlvoInvalidoError(`Gato #${gatoId} não participa desta batalha.`);
  }

  /**
   * Retorna a linha do tempo visível (estilo *Sora no Kiseki*) com o gato da vez
   * seguido pelos próximos gatos vivos da rodada atual.
   */
  public obterOrdemTurnosRestantes(): Gato[] {
    const ordem: Gato[] = [];
    if (this._gatoDaVez && this._gatoDaVez.estaVivo()) {
      ordem.push(this._gatoDaVez);
    }
    for (const gato of this._filaTurnos) {
      if (gato.estaVivo() && gato.id !== this._gatoDaVez?.id) {
        ordem.push(gato);
      }
    }
    return ordem;
  }

  /**
   * Previsão contínua da Timeline (estilo *Sora no Kiseki*) atravessando a virada de rodada,
   * retornando até `quantidade` próximos turnos sem mutar a fila real.
   */
  public obterPrevisaoTimeline(quantidade: number = 6): Gato[] {
    const alvo = Math.max(0, Math.floor(quantidade));
    if (alvo === 0 || this._encerrada) {
      return [];
    }

    const previsao = this.obterOrdemTurnosRestantes();
    if (previsao.length >= alvo) {
      return previsao.slice(0, alvo);
    }

    const proximaRodada = this.ordenarTurnosPorVelocidade();
    if (proximaRodada.length === 0) {
      return previsao;
    }

    while (previsao.length < alvo) {
      for (const gato of proximaRodada) {
        previsao.push(gato);
        if (previsao.length >= alvo) {
          break;
        }
      }
    }

    return previsao;
  }

  public listarTodosOsGatos(): Gato[] {
    return [...this._esquadraoA.membros, ...this._esquadraoB.membros];
  }

  /**
   * Executa um comando do jogador (ou da IA) para o `gatoDaVez`.
   * Ação `REPOSICIONAR` não consome o turno; todas as demais encerram a vez do gato.
   */
  public executarComando(comando: ComandoTurno): ResultadoAcaoTurno {
    if (this._encerrada) {
      throw new BatalhaInvalidaError("A batalha já foi encerrada.");
    }
    if (!this._gatoDaVez) {
      throw new BatalhaInvalidaError("Não há gato ativo na fila de turnos.");
    }
    if (comando.atorId !== this._gatoDaVez.id) {
      throw new BatalhaInvalidaError(
        `Não é o turno do gato #${comando.atorId}. Agora é a vez de ${this._gatoDaVez.nome} (#${this._gatoDaVez.id}).`
      );
    }

    const ator = this._gatoDaVez;
    const ladoAtor = this.obterLadoDoGato(ator.id);
    const esquadraoAtor = ladoAtor === "A" ? this._esquadraoA : this._esquadraoB;
    const esquadraoInimigo = ladoAtor === "A" ? this._esquadraoB : this._esquadraoA;
    const reliquiasAtor = ladoAtor === "A" ? this._reliquiasA : this._reliquiasB;

    const eventos: EventoCombate[] = [];

    if (comando.tipo === "REPOSICIONAR") {
      const aliadoTroca =
        comando.aliadoTrocaId !== undefined
          ? esquadraoAtor.membros.find((m) => m.id === comando.aliadoTrocaId)
          : undefined;

      const usarGratis = this.proximoReposicionarEhGratis(ladoAtor);

      const eventoReposicionar = esquadraoAtor.reposicionarGato(ator, aliadoTroca, usarGratis);
      if (usarGratis) {
        if (ladoAtor === "A") {
          this._usouReposicionarGratisA = true;
        } else {
          this._usouReposicionarGratisB = true;
        }
      }

      eventos.push(eventoReposicionar);
      this._historico.push(...eventos);

      return {
        eventos,
        consumiuTurno: false,
        batalhaEncerrada: this._encerrada,
        ladoVencedor: this._ladoVencedor,
        esquadraoVencedor: this.esquadraoVencedor,
      };
    }

    const modificador = this.criarModificadorCombate(reliquiasAtor);

    switch (comando.tipo) {
      case "ATACAR": {
        const alvo = this.resolverAlvoInimigo(ator, esquadraoInimigo, comando.alvoId);
        const eventoAtaque = ator.atacar(alvo, modificador);
        eventos.push(eventoAtaque);

        this.coletarTransicaoChefe(alvo, eventos);
        this.processarGanchoTerrenoAtaque(ator, alvo, eventos);

        if (eventoAtaque.critico && !eventoAtaque.esquivou && alvo.estaVivo()) {
          this.tentarPuloEmBando(ator, alvo, esquadraoAtor, reliquiasAtor, modificador, eventos);
        }
        break;
      }

      case "ESPECIAL": {
        const alvo = this.resolverAlvoEspecial(
          ator,
          esquadraoAtor,
          esquadraoInimigo,
          comando.alvoId
        );
        const alvoEhInimigo = esquadraoInimigo.possuiGato(alvo.id);
        const eventoEspecial = ator.usarHabilidadeEspecial(
          alvo,
          esquadraoAtor.listarVivos(),
          modificador
        );
        eventos.push(eventoEspecial);

        if (alvoEhInimigo) {
          this.coletarTransicaoChefe(alvo, eventos);
          if (ator.alcance === "corpo_a_corpo") {
            this.processarGanchoTerrenoAtaque(ator, alvo, eventos);
          }
          if (
            !eventoEspecial.esquivou &&
            (eventoEspecial.dano ?? 0) > 0 &&
            alvo.estaVivo()
          ) {
            this.tentarPuloEmBando(ator, alvo, esquadraoAtor, reliquiasAtor, modificador, eventos);
          }
        }
        break;
      }

      case "AFIAR_GARRAS": {
        eventos.push(ator.afiarGarras());
        break;
      }

      case "COCHILO_DA_TARDE": {
        eventos.push(ator.cochiloDaTarde(modificador));
        break;
      }

      case "EXPLORAR_CENARIO": {
        if (!comando.elementoId) {
          throw new BatalhaInvalidaError("É necessário informar o elemento do cenário a explorar.");
        }
        eventos.push(this._terreno.explorarElemento(ator, comando.elementoId));
        if (ladoAtor === "A") {
          this._elementosUsadosA.add(comando.elementoId);
        } else {
          this._elementosUsadosB.add(comando.elementoId);
        }
        break;
      }
    }

    this._historico.push(...eventos);

    if (!this.verificarEAtualizarEncerramento()) {
      const eventosAvanco = this.avancarParaProximoTurno();
      eventos.push(...eventosAvanco);
    }

    return {
      eventos,
      consumiuTurno: true,
      batalhaEncerrada: this._encerrada,
      ladoVencedor: this._ladoVencedor,
      esquadraoVencedor: this.esquadraoVencedor,
    };
  }

  /**
   * Executa automaticamente a ação escolhida pela `EstrategiaIA` do `gatoDaVez`.
   */
  public executarTurnoIA(): ResultadoAcaoTurno {
    if (this._encerrada || !this._gatoDaVez) {
      throw new BatalhaInvalidaError("Não há turno ativo para a IA executar.");
    }
    const ator = this._gatoDaVez;
    const comando = this.calcularComandoIA(ator);
    return this.executarComando(comando);
  }

  /**
   * Simula a batalha inteira via IA até a vitória de um esquadrão ou limite de segurança de rodadas.
   */
  public simularBatalhaCompleta(maxRodadas: number = 30): readonly EventoCombate[] {
    const limite = Math.max(1, Math.floor(maxRodadas));
    let passosSeguranca = limite * 16;

    while (!this._encerrada && this._rodadaAtual <= limite && passosSeguranca > 0) {
      passosSeguranca -= 1;
      this.executarTurnoIA();
    }

    if (!this._encerrada) {
      const vidaA = this._esquadraoA.listarVivos().reduce((acc, g) => acc + g.vida, 0);
      const vidaB = this._esquadraoB.listarVivos().reduce((acc, g) => acc + g.vida, 0);
      this.encerrarBatalha(
        vidaA >= vidaB ? "A" : "B",
        `Limite de ${limite} rodadas atingido — vitória por maior vida restante (${vidaA} vs ${vidaB}).`
      );
    }

    return this.historico;
  }

  /**
   * Compila todas as informações estratégicas exibidas na **Lente Humana**:
   * - Previsão de horário Dia ↔ Noite e perigos do terreno (ex: próximo latido do Chrono).
   * - Estado e cargas restantes de cada Elemento de Cenário.
   * - Previsão EXATA do próximo comando de cada gato inimigo controlado por IA (PvE).
   * - Alerta de Ameaças Públicas (quais Especiais cada rival humano já pode pagar) no PvP!
   */
  public obterPainelLenteHumana(ladoObservador: LadoEsquadrao = "A"): PainelLenteHumana {
    const elementosCenario: StatusElementoCenario[] = this._terreno.elementos.map((el) => ({
      id: el.id,
      nome: el.nome,
      disponivelAgora: el.estaDisponivel(this._terreno.periodoAtual),
      usosRestantes: el.usosRestantes,
      descricao: el.descricao,
    }));

    const esquadraoOponente = ladoObservador === "A" ? this._esquadraoB : this._esquadraoA;
    const esquadraoObservador = ladoObservador === "A" ? this._esquadraoA : this._esquadraoB;

    const previsoesIA: PrevisaoAcaoIA[] = [];
    const ameacasPublicasPvP: AmeacaPublicaPvP[] = [];

    for (const inimigo of esquadraoOponente.listarVivos()) {
      const controlador = this.obterControladorDoGato(inimigo.id);
      if (controlador === "ia") {
        const estrategia = this.obterEstrategiaDoGato(inimigo);
        const previsaoBase = estrategia.preverProximaAcao({
          ator: inimigo,
          aliados: esquadraoOponente,
          inimigos: esquadraoObservador,
          terreno: this._terreno,
          rodadaAtual: this._rodadaAtual,
        });
        const alertaEspecial = inimigo.obterAlertaEspecialTelegraph();
        previsoesIA.push(
          alertaEspecial ? { ...previsaoBase, alertaEspecial } : previsaoBase
        );
      } else {
        const pronto = inimigo.especialPronto;
        const alertaVip = inimigo.obterAlertaEspecialTelegraph();
        ameacasPublicasPvP.push({
          gatoId: inimigo.id,
          gatoNome: inimigo.nome,
          nomeEspecial: inimigo.nomeHabilidadeEspecial,
          pontosAtuais: inimigo.pontosHabilidade,
          custoEspecial: inimigo.custoPontosEspecial,
          prontoParaUsar: pronto,
          alerta:
            alertaVip ??
            (pronto
              ? `ALERTA: ${inimigo.nome} já tem ${inimigo.pontosHabilidade}/${inimigo.custoPontosEspecial} pts e pode usar ${inimigo.nomeHabilidadeEspecial}!`
              : `${inimigo.nome} precisa de mais ${inimigo.custoPontosEspecial - inimigo.pontosHabilidade} pt(s) para ${inimigo.nomeHabilidadeEspecial}.`),
        });
      }
    }

    return {
      rodadaAtual: this._rodadaAtual,
      periodoAtual: this._terreno.periodoAtual,
      nivelHoraDaRacao: this.nivelHoraDaRacao,
      previsaoTerreno: this._terreno.obterPrevisaoHumana(
        this._rodadaAtual,
        this.criarContextoTerreno()
      ),
      elementosCenario,
      previsoesIA,
      ameacasPublicasPvP,
    };
  }

  protected registrarEventoExterno(evento: EventoCombate): void {
    this._historico.push(evento);
    this.verificarEAtualizarEncerramento();
  }

  protected verificarEncerramentoPersonalizado(): {
    readonly ladoVencedor: LadoEsquadrao;
    readonly motivo: string;
  } | null {
    return null;
  }

  private validarEquipesIniciais(): void {
    if (this._esquadraoA.listarVivos().length === 0 || this._esquadraoB.listarVivos().length === 0) {
      throw new BatalhaInvalidaError(
        "Ambos os esquadrões precisam ter ao menos 1 gato vivo para iniciar a batalha."
      );
    }
    const idsA = new Set(this._esquadraoA.membros.map((g) => g.id));
    for (const gatoB of this._esquadraoB.membros) {
      if (idsA.has(gatoB.id)) {
        throw new BatalhaInvalidaError(
          `O gato ${gatoB.nome} (#${gatoB.id}) não pode participar nos dois esquadrões ao mesmo tempo.`
        );
      }
    }
  }

  private configurarControladoresEEstrategiasPadrao(): void {
    for (const gato of this._esquadraoA.membros) {
      if (!this._controladoresPorGato.has(gato.id)) {
        this._controladoresPorGato.set(gato.id, "jogador_1");
      }
      if (!this._estrategiasPorGato.has(gato.id)) {
        this._estrategiasPorGato.set(gato.id, sugerirEstrategiaParaGato(gato));
      }
    }
    for (const gato of this._esquadraoB.membros) {
      if (!this._controladoresPorGato.has(gato.id)) {
        this._controladoresPorGato.set(gato.id, "ia");
      }
      if (!this._estrategiasPorGato.has(gato.id)) {
        this._estrategiasPorGato.set(gato.id, sugerirEstrategiaParaGato(gato));
      }
    }
  }

  private criarModificadorCombate(
    reliquiasAtor: readonly PetiscoReliquia[]
  ): ModificadorCombateComposto {
    const bonusCochilo = reliquiasAtor.reduce((acc, rel) => acc + rel.curaExtraCochilo, 0);
    return new ModificadorCombateComposto(this._terreno, this.nivelHoraDaRacao, bonusCochilo);
  }

  private calcularComandoIA(ator: Gato): ComandoTurno {
    const lado = this.obterLadoDoGato(ator.id);
    const aliados = lado === "A" ? this._esquadraoA : this._esquadraoB;
    const inimigos = lado === "A" ? this._esquadraoB : this._esquadraoA;
    const estrategia = this.obterEstrategiaDoGato(ator);

    return estrategia.escolherAcao({
      ator,
      aliados,
      inimigos,
      terreno: this._terreno,
      rodadaAtual: this._rodadaAtual,
    });
  }

  private resolverAlvoInimigo(
    ator: Gato,
    esquadraoInimigo: Esquadrao,
    alvoId: number | undefined
  ): Gato {
    if (alvoId === undefined) {
      throw new AlvoInvalidoError(`É obrigatório informar o alvo de ${ator.nome}.`);
    }
    const alvo = esquadraoInimigo.membros.find((m) => m.id === alvoId);
    if (!alvo) {
      throw new AlvoInvalidoError(
        `O alvo #${alvoId} não pertence ao esquadrão inimigo ${esquadraoInimigo.nome}.`
      );
    }
    esquadraoInimigo.validarAlvoParaAtacante(ator, alvo);
    return alvo;
  }

  private resolverAlvoEspecial(
    ator: Gato,
    esquadraoAtor: Esquadrao,
    esquadraoInimigo: Esquadrao,
    alvoId: number | undefined
  ): Gato {
    if (alvoId === undefined) {
      throw new AlvoInvalidoError(
        `É obrigatório informar o alvo para ${ator.nomeHabilidadeEspecial}.`
      );
    }

    if (ator.especialAceitaAliado) {
      const aliado = esquadraoAtor.membros.find((m) => m.id === alvoId);
      if (aliado) {
        if (!aliado.estaVivo()) {
          throw new JogadorDerrotadoError(aliado.nome, "receber a Bênção do Sachê");
        }
        return aliado;
      }
    }

    return this.resolverAlvoInimigo(ator, esquadraoInimigo, alvoId);
  }

  private coletarTransicaoChefe(alvo: Gato, eventos: EventoCombate[]): void {
    if (alvo instanceof GatoChefe) {
      const transicao = alvo.consumirEventoTransicaoFase();
      if (transicao) {
        eventos.push(transicao);
      }
    }
  }

  private processarGanchoTerrenoAtaque(
    ator: Gato,
    alvo: Gato,
    eventos: EventoCombate[]
  ): void {
    const eventoTerreno = this._terreno.aoRealizarAtaque(ator, alvo);
    if (eventoTerreno) {
      eventos.push(eventoTerreno);
    }
  }

  private tentarPuloEmBando(
    ator: Gato,
    alvo: Gato,
    esquadraoAtor: Esquadrao,
    reliquiasAtor: readonly PetiscoReliquia[],
    modificador: ModificadorCombateTerritorio,
    eventos: EventoCombate[]
  ): void {
    const parceiro = esquadraoAtor.obterParceiroDeLinha(ator.id);
    if (!parceiro || this._jaAjudouNaRodada.has(parceiro.id) || !alvo.estaVivo()) {
      return;
    }

    this._jaAjudouNaRodada.add(parceiro.id);
    const bonusReliquia = reliquiasAtor.reduce(
      (acc, rel) => acc + rel.bonusFatorApoioEmBando,
      0
    );
    const fator = ModoBatalha.FATOR_APOIO_EM_BANDO_BASE + bonusReliquia;

    const eventoBase = parceiro.executarApoioEmBando(alvo, modificador, fator);
    const combo = CatalogoCombos.resolverCombo(ator.codigoJob, parceiro.codigoJob);

    const eventoApoio: EventoCombate = combo
      ? {
          ...eventoBase,
          iniciadorComboId: ator.id,
          comboId: combo.id,
          comboNome: combo.nomeFelino,
          ...(!eventoBase.esquivou
            ? {
                mensagem: combo.gerarMensagemFelina(
                  ator.nome,
                  parceiro.nome,
                  alvo.nome,
                  eventoBase.dano ?? 0
                ),
                mensagemHumana: combo.gerarMensagemHumana(ator.nome, parceiro.nome, alvo.nome),
              }
            : {}),
        }
      : {
          ...eventoBase,
          iniciadorComboId: ator.id,
        };

    eventos.push(eventoApoio);
    this.coletarTransicaoChefe(alvo, eventos);
  }

  private criarContextoTerreno(): ContextoFimDeRodadaTerreno | undefined {
    if (!this._treguaChronoAtiva) {
      return undefined;
    }
    return {
      treguaChronoAtiva: true,
      idsAliadosProtegidos: new Set(this._esquadraoA.membros.map((g) => g.id)),
    };
  }

  private iniciarNovaRodada(): EventoCombate[] {
    const eventos: EventoCombate[] = [];
    this._rodadaAtual += 1;
    this._jaAjudouNaRodada.clear();
    this._usouReposicionarGratisA = false;
    this._usouReposicionarGratisB = false;

    if (this.verificarEAtualizarEncerramento()) {
      return eventos;
    }

    if (this.nivelHoraDaRacao > 0) {
      const bonusPercentual = this.nivelHoraDaRacao * 25;
      const eventoTensao: EventoCombate = {
        tipo: "HORA_DA_RACAO",
        atorId: 0,
        atorNome: "Hora da Ração",
        mensagem: `HORA DA RAÇÃO (Nível ${this.nivelHoraDaRacao})! A fome aperta e todos os ataques causam +${bonusPercentual}% de dano nesta rodada!`,
        mensagemHumana: `Os gatos estão ficando impacientes porque está chegando a hora da ração (+${bonusPercentual}% dano)!`,
      };
      eventos.push(eventoTensao);
      this._historico.push(eventoTensao);
    }

    this._filaTurnos = this.ordenarTurnosPorVelocidade();
    const eventosProximo = this.avancarParaProximoTurno(false);
    eventos.push(...eventosProximo);
    return eventos;
  }

  private ordenarTurnosPorVelocidade(): Gato[] {
    const vivos = [...this._esquadraoA.listarVivos(), ...this._esquadraoB.listarVivos()];
    return vivos.sort((a, b) => {
      const velA = this._terreno.modificarVelocidadeTurno(a);
      const velB = this._terreno.modificarVelocidadeTurno(b);
      if (velB !== velA) {
        return velB - velA;
      }
      if (b.velocidade !== a.velocidade) {
        return b.velocidade - a.velocidade;
      }
      return a.id - b.id;
    });
  }

  private avancarParaProximoTurno(permitirFimDeRodada: boolean = true): EventoCombate[] {
    const eventos: EventoCombate[] = [];

    while (!this._encerrada) {
      const proximo = this._filaTurnos.shift();

      if (!proximo) {
        if (!permitirFimDeRodada) {
          this._gatoDaVez = null;
          this.verificarEAtualizarEncerramento();
          return eventos;
        }

        const eventosFim = this._terreno.processarFimDeRodada(
          this.listarTodosOsGatos(),
          this._rodadaAtual,
          this.criarContextoTerreno()
        );
        if (eventosFim.length > 0) {
          eventos.push(...eventosFim);
          this._historico.push(...eventosFim);
        }

        if (this.verificarEAtualizarEncerramento()) {
          return eventos;
        }

        const eventosNovaRodada = this.iniciarNovaRodada();
        eventos.push(...eventosNovaRodada);
        return eventos;
      }

      if (!proximo.estaVivo()) {
        continue;
      }

      const eventosInicio = proximo.processarInicioTurno();
      if (eventosInicio.length > 0) {
        eventos.push(...eventosInicio);
        this._historico.push(...eventosInicio);
      }

      if (this.verificarEAtualizarEncerramento()) {
        return eventos;
      }

      if (!proximo.estaVivo()) {
        continue;
      }

      this._gatoDaVez = proximo;
      return eventos;
    }

    return eventos;
  }

  private verificarEAtualizarEncerramento(): boolean {
    if (this._encerrada) {
      return true;
    }

    const aDerrotado = this._esquadraoA.estaDerrotado();
    const bDerrotado = this._esquadraoB.estaDerrotado();

    if (bDerrotado && !aDerrotado) {
      this.encerrarBatalha("A", `${this._esquadraoA.nome} venceu a batalha!`);
      return true;
    }
    if (aDerrotado && !bDerrotado) {
      this.encerrarBatalha("B", `${this._esquadraoB.nome} venceu a batalha!`);
      return true;
    }
    if (aDerrotado && bDerrotado) {
      this.encerrarBatalha("B", "Empate simultâneo — vitória concedida aos defensores do terreno.");
      return true;
    }

    const extra = this.verificarEncerramentoPersonalizado();
    if (extra) {
      this.encerrarBatalha(extra.ladoVencedor, extra.motivo);
      return true;
    }

    return false;
  }

  private encerrarBatalha(ladoVencedor: LadoEsquadrao, motivo: string): void {
    this._encerrada = true;
    this._ladoVencedor = ladoVencedor;
    this._motivoEncerramento = motivo;
    this._gatoDaVez = null;

    const vencedores = ladoVencedor === "A" ? this._esquadraoA : this._esquadraoB;
    for (const gato of vencedores.membros) {
      gato.registrarVitoria();
    }
  }
}
