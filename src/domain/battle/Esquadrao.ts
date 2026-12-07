import type { Gato } from "../entities/Gato";
import {
  AlvoInvalidoError,
  BatalhaInvalidaError,
  JogadorDerrotadoError,
  JogadorDuplicadoError,
} from "../exceptions";
import type { EventoCombate, PosicaoFormacao } from "../types/CombateTypes";

/**
 * Representa uma gangue / esquadrão em formação tática 2×2 (até 4 gatos:
 * no máximo 2 na Infantaria e 2 na Retaguarda), inspirada em *Unicorn Overlord*.
 */
export class Esquadrao {
  public static readonly LIMITE_TOTAL = 4;
  public static readonly LIMITE_POR_LINHA = 2;
  public static readonly CUSTO_REPOSICIONAR = 1;

  private readonly _nome: string;
  private readonly _membros: Gato[] = [];

  constructor(nome: string, membrosIniciais: readonly Gato[] = []) {
    this._nome = nome.trim() || "Gangue do Bairro";
    for (const gato of membrosIniciais) {
      this.adicionarGato(gato);
    }
  }

  public get nome(): string {
    return this._nome;
  }

  public get membros(): readonly Gato[] {
    return [...this._membros];
  }

  public adicionarGato(gato: Gato): void {
    if (this._membros.some((atual) => atual.id === gato.id)) {
      throw new JogadorDuplicadoError(gato.id);
    }
    if (this._membros.length >= Esquadrao.LIMITE_TOTAL) {
      throw new BatalhaInvalidaError(
        `O esquadrão ${this._nome} atingiu o limite máximo de ${Esquadrao.LIMITE_TOTAL} gatos.`
      );
    }

    const linhaPreferida = gato.posicao;
    const linhaAlternativa: PosicaoFormacao =
      linhaPreferida === "infantaria" ? "retaguarda" : "infantaria";

    if (this.contarMembrosNaLinha(linhaPreferida) >= Esquadrao.LIMITE_POR_LINHA) {
      gato.posicao = linhaAlternativa;
    }

    this._membros.push(gato);
  }

  /**
   * Substitui um integrante existente por outro (ex.: troca na *Taverna do Leite Morno*),
   * preservando o slot/ordem na filinha e respeitando o limite de 2 gatos por fileira.
   */
  public substituirGato(idSaindo: number, gatoEntrando: Gato): Gato {
    const indice = this._membros.findIndex((atual) => atual.id === idSaindo);
    if (indice < 0) {
      throw new AlvoInvalidoError(
        `O gato #${idSaindo} não faz parte do esquadrão ${this._nome} para substituição.`
      );
    }
    if (
      gatoEntrando.id !== idSaindo &&
      this._membros.some((atual) => atual.id === gatoEntrando.id)
    ) {
      throw new JogadorDuplicadoError(gatoEntrando.id);
    }

    const saindo = this._membros[indice]!;
    const linhaPreferida = gatoEntrando.posicao;
    const ocupadosNaPreferida = this._membros.filter(
      (membro, idx) => idx !== indice && membro.posicao === linhaPreferida
    ).length;

    if (ocupadosNaPreferida >= Esquadrao.LIMITE_POR_LINHA) {
      gatoEntrando.posicao =
        linhaPreferida === "infantaria" ? "retaguarda" : "infantaria";
    }

    this._membros[indice] = gatoEntrando;
    return saindo;
  }

  private contarMembrosNaLinha(posicao: PosicaoFormacao): number {
    return this._membros.filter((membro) => membro.posicao === posicao).length;
  }

  public listarVivos(): Gato[] {
    return this._membros.filter((membro) => membro.estaVivo());
  }

  public listarLinha(posicao: PosicaoFormacao, somenteVivos: boolean = true): Gato[] {
    return this._membros.filter(
      (membro) => membro.posicao === posicao && (!somenteVivos || membro.estaVivo())
    );
  }

  public temInfantariaViva(): boolean {
    return this.listarLinha("infantaria", true).length > 0;
  }

  public estaDerrotado(): boolean {
    return this.listarVivos().length === 0;
  }

  public possuiGato(gatoId: number): boolean {
    return this._membros.some((membro) => membro.id === gatoId);
  }

  public listarAliadosVivos(gatoId: number): Gato[] {
    return this._membros.filter((membro) => membro.id !== gatoId && membro.estaVivo());
  }

  /**
   * Retorna o parceiro vivo na mesma fileira (`Infantaria` ou `Retaguarda`)
   * para disparar a sinergia automática **Pulo em Bando**.
   */
  public obterParceiroDeLinha(gatoId: number): Gato | undefined {
    const gato = this._membros.find((membro) => membro.id === gatoId);
    if (!gato) {
      return undefined;
    }
    return this._membros.find(
      (membro) => membro.id !== gatoId && membro.estaVivo() && membro.posicao === gato.posicao
    );
  }

  /**
   * Valida se `alvo` (membro deste esquadrão) pode ser atingido por `atacante`,
   * aplicando a regra de cobertura da Infantaria sobre a Retaguarda.
   */
  public validarAlvoParaAtacante(atacante: Gato, alvo: Gato): void {
    if (!this.possuiGato(alvo.id)) {
      throw new AlvoInvalidoError(
        `${alvo.nome} não pertence ao esquadrão inimigo ${this._nome}.`
      );
    }
    if (!alvo.estaVivo()) {
      throw new JogadorDerrotadoError(alvo.nome, "ser escolhido como alvo");
    }

    if (
      atacante.alcance === "corpo_a_corpo" &&
      alvo.posicao === "retaguarda" &&
      this.temInfantariaViva()
    ) {
      throw new AlvoInvalidoError(
        `${atacante.nome} (${atacante.classeNome}) é corpo a corpo e não pode atingir ${alvo.nome} na Retaguarda enquanto houver Infantaria viva em ${this._nome}!`
      );
    }
  }

  public listarAlvosValidos(atacante: Gato): Gato[] {
    const vivos = this.listarVivos();
    if (atacante.alcance === "corpo_a_corpo" && this.temInfantariaViva()) {
      return vivos.filter((membro) => membro.posicao === "infantaria");
    }
    return vivos;
  }

  /**
   * Ação tática rápida: custa 1 Ponto de Garra (`EnergiaInsuficienteError` se zerado)
   * e NÃO consome o turno principal do gato (ou custa 0 se `custoZero = true`, via relíquia).
   * Se a outra linha já tiver 2 vivos, realiza troca de lugar com `aliadoParaTroca`
   * (ou com o primeiro aliado vivo da linha destino).
   */
  public reposicionarGato(
    gato: Gato,
    aliadoParaTroca?: Gato,
    custoZero: boolean = false
  ): EventoCombate {
    if (!this.possuiGato(gato.id)) {
      throw new AlvoInvalidoError(`${gato.nome} não faz parte do esquadrão ${this._nome}.`);
    }
    if (!gato.estaVivo()) {
      throw new JogadorDerrotadoError(gato.nome, "se reposicionar");
    }

    const origem = gato.posicao;
    const destino: PosicaoFormacao = origem === "infantaria" ? "retaguarda" : "infantaria";
    const vivosNoDestino = this.listarLinha(destino, true);

    let aliadoEscolhido: Gato | undefined;
    if (vivosNoDestino.length >= Esquadrao.LIMITE_POR_LINHA) {
      if (aliadoParaTroca) {
        if (
          !this.possuiGato(aliadoParaTroca.id) ||
          !aliadoParaTroca.estaVivo() ||
          aliadoParaTroca.posicao !== destino
        ) {
          throw new AlvoInvalidoError(
            `${aliadoParaTroca.nome} não está disponível na ${destino} para trocar de posição com ${gato.nome}.`
          );
        }
        aliadoEscolhido = aliadoParaTroca;
      } else {
        aliadoEscolhido = vivosNoDestino[0];
      }
    }

    const custoReal = custoZero ? 0 : Esquadrao.CUSTO_REPOSICIONAR;
    if (custoReal > 0) {
      gato.consumirPontosHabilidade(custoReal);
    }
    gato.posicao = destino;

    const textoCusto = custoReal === 0 ? "sem custo (Parkour do Telhado)" : `gastou ${custoReal} pt`;
    const pontosDelta = custoReal === 0 ? 0 : -custoReal;

    if (aliadoEscolhido) {
      aliadoEscolhido.posicao = origem;
      return {
        tipo: "REPOSICIONAR",
        atorId: gato.id,
        atorNome: gato.nome,
        alvoId: aliadoEscolhido.id,
        alvoNome: aliadoEscolhido.nome,
        pontosDelta,
        mensagem: `${gato.nome} ${textoCusto} e trocou de linha com ${aliadoEscolhido.nome} (${gato.nome} → ${destino}, ${aliadoEscolhido.nome} → ${origem}) sem perder o turno!`,
        mensagemHumana: `${gato.nome} e ${aliadoEscolhido.nome} trocaram rapidinho de lugar no muro.`,
      };
    }

    return {
      tipo: "REPOSICIONAR",
      atorId: gato.id,
      atorNome: gato.nome,
      alvoId: gato.id,
      alvoNome: gato.nome,
      pontosDelta,
      mensagem: `${gato.nome} ${textoCusto} para se reposicionar da ${origem} para a ${destino} (turno livre para agir)!`,
      mensagemHumana: `${gato.nome} deu um pulo ágil mudando de posição no quintal.`,
    };
  }

  /**
   * Inversão de Flanco 180° em todo o esquadrão (respeita imunidade *Peso Pesado* do Maine Coon).
   */
  public inverterFormacao(): EventoCombate[] {
    const eventos: EventoCombate[] = [];
    for (const gato of this.listarVivos()) {
      const novaPosicao: PosicaoFormacao =
        gato.posicao === "infantaria" ? "retaguarda" : "infantaria";
      const moveu = gato.moverPosicaoForcada(novaPosicao);
      eventos.push({
        tipo: "REPOSICIONAR",
        atorId: gato.id,
        atorNome: gato.nome,
        alvoId: gato.id,
        alvoNome: gato.nome,
        inverterFlancoAlvo: moveu,
        mensagem: moveu
          ? `${gato.nome} teve o flanco invertido para a ${gato.posicao}!`
          : `${gato.nome} resistiu à inversão de flanco com Peso Pesado e permaneceu na ${gato.posicao}!`,
      });
    }
    return eventos;
  }
}
