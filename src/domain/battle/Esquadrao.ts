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

  /**
   * Reorganiza a fileira (`infantaria` ↔ `retaguarda`) de um membro **fora de combate**
   * (sem custo de turno nem Pontos de Garra), mantendo o limite de `2` gatos por linha.
   * Se a linha destino já tiver 2 gatos, troca automaticamente com `idAliadoParaTroca`
   * (ou com o primeiro membro daquela linha).
   */
  public definirPosicaoMembro(
    gatoId: number,
    destino: PosicaoFormacao,
    idAliadoParaTroca?: number
  ): void {
    const gato = this._membros.find((membro) => membro.id === gatoId);
    if (!gato) {
      throw new AlvoInvalidoError(
        `O gato #${gatoId} não faz parte do esquadrão ${this._nome}.`
      );
    }
    if (gato.posicao === destino) {
      return;
    }

    const origem = gato.posicao;
    const naLinhaDestino = this._membros.filter((membro) => membro.posicao === destino);
    if (naLinhaDestino.length >= Esquadrao.LIMITE_POR_LINHA) {
      let parceiro: Gato | undefined;
      if (idAliadoParaTroca !== undefined) {
        parceiro = naLinhaDestino.find((membro) => membro.id === idAliadoParaTroca);
        if (!parceiro) {
          throw new AlvoInvalidoError(
            `O gato #${idAliadoParaTroca} não está na ${destino} de ${this._nome} para troca.`
          );
        }
      } else {
        parceiro = naLinhaDestino[0];
      }
      if (parceiro) {
        parceiro.posicao = origem;
      }
    }

    gato.posicao = destino;
  }

  /**
   * Troca dois integrantes de slot no esquadrão (ordem na filinha/slots da arena)
   * e, opcionalmente, também troca suas fileiras (`Infantaria ↔ Retaguarda`).
   */
  public trocarOrdemMembros(
    idA: number,
    idB: number,
    trocarLinhas: boolean = true
  ): void {
    if (idA === idB) {
      return;
    }
    const idxA = this._membros.findIndex((membro) => membro.id === idA);
    const idxB = this._membros.findIndex((membro) => membro.id === idB);
    if (idxA < 0 || idxB < 0) {
      throw new AlvoInvalidoError(
        `Não foi possível trocar #${idA} e #${idB} na formação de ${this._nome}.`
      );
    }

    const gatoA = this._membros[idxA]!;
    const gatoB = this._membros[idxB]!;
    this._membros[idxA] = gatoB;
    this._membros[idxB] = gatoA;

    if (trocarLinhas) {
      const posA = gatoA.posicao;
      gatoA.posicao = gatoB.posicao;
      gatoB.posicao = posA;
    }
  }

  /**
   * Promove um integrante para o índice `0` (Líder da filinha no mapa e primeiro slot).
   */
  public definirLider(gatoId: number): void {
    const idx = this._membros.findIndex((membro) => membro.id === gatoId);
    if (idx < 0) {
      throw new AlvoInvalidoError(
        `O gato #${gatoId} não faz parte do esquadrão ${this._nome}.`
      );
    }
    if (idx === 0) {
      return;
    }
    const [novoLider] = this._membros.splice(idx, 1);
    if (novoLider) {
      this._membros.unshift(novoLider);
    }
  }

  /**
   * Inverte voluntariamente `Infantaria ↔ Retaguarda` de todo o esquadrão fora de combate
   * (respeitando o limite de 2 gatos por fileira).
   */
  public inverterFormacaoLivre(): void {
    for (const membro of this._membros) {
      membro.posicao = membro.posicao === "infantaria" ? "retaguarda" : "infantaria";
    }
  }

  /**
   * Distribui automaticamente o esquadrão conforme `posicaoPreferida` de cada Job,
   * respeitando o máximo de 2 gatos por fileira.
   */
  public aplicarAutoFormacaoIdeal(): void {
    let qtdInf = 0;
    let qtdRet = 0;
    for (const membro of this._membros) {
      const pref = membro.posicaoPreferida;
      if (pref === "infantaria" && qtdInf < Esquadrao.LIMITE_POR_LINHA) {
        membro.posicao = "infantaria";
        qtdInf += 1;
      } else if (pref === "retaguarda" && qtdRet < Esquadrao.LIMITE_POR_LINHA) {
        membro.posicao = "retaguarda";
        qtdRet += 1;
      } else if (qtdInf < Esquadrao.LIMITE_POR_LINHA) {
        membro.posicao = "infantaria";
        qtdInf += 1;
      } else {
        membro.posicao = "retaguarda";
        qtdRet += 1;
      }
    }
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
    }

    // Se algum membro CAÍDO ocupava slot visual na linha destino, desloca-o silenciosamente
    // para a linha origem preservando o teto 2×2 sem impactar regras de combate.
    while (this.contarMembrosNaLinha(destino) > Esquadrao.LIMITE_POR_LINHA) {
      const caidoNoDestino = this._membros.find(
        (membro) => membro.posicao === destino && !membro.estaVivo()
      );
      if (!caidoNoDestino) {
        break;
      }
      caidoNoDestino.posicao = origem;
    }

    if (aliadoEscolhido) {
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
   * Restaura o invariante tático 2×2 (`<= LIMITE_POR_LINHA` membros por fileira,
   * incluindo gatos `CAÍDO` que continuam ocupando slot visual) após deslocamentos forçados
   * (emboscadas, sustos, empurrões ou interação com árvore).
   *
   * Prioridade para ceder espaço da fileira sobrecarregada para a fileira oposta
   * (preservando os recém-movidos em `idsRecemMovidos` e a imunidade `imuneEmpurraoLinha`
   * de membros vivos, como Maine Coon):
   * 1. Membro `CAÍDO` (ajuste silencioso de slot visual, sem poluir o log);
   * 2. Membro vivo não imune cuja `posicaoPreferida` coincide com a fileira oposta;
   * 3. Primeiro membro vivo não imune restante.
   */
  public rebalancearFormacaoAposDeslocamento(
    idsRecemMovidos: readonly number[] = []
  ): EventoCombate[] {
    const protegidos = new Set<number>(idsRecemMovidos);
    const eventos: EventoCombate[] = [];
    const linhas: readonly PosicaoFormacao[] = ["infantaria", "retaguarda"];

    for (const linha of linhas) {
      const linhaOposta: PosicaoFormacao =
        linha === "infantaria" ? "retaguarda" : "infantaria";

      while (this.contarMembrosNaLinha(linha) > Esquadrao.LIMITE_POR_LINHA) {
        const candidatos = this._membros.filter(
          (membro) => membro.posicao === linha && !protegidos.has(membro.id)
        );
        if (candidatos.length === 0) {
          break;
        }

        const caido = candidatos.find((membro) => !membro.estaVivo());
        if (caido) {
          caido.posicao = linhaOposta;
          continue;
        }

        const elegiveisVivos = candidatos.filter(
          (membro) => membro.estaVivo() && !membro.raca.peculiaridade.imuneEmpurraoLinha
        );
        const escolhido =
          elegiveisVivos.find((membro) => membro.posicaoPreferida === linhaOposta) ??
          elegiveisVivos[0];

        if (!escolhido) {
          break;
        }

        const moveu = escolhido.moverPosicaoForcada(linhaOposta);
        if (!moveu) {
          break;
        }

        const labelDestino = linhaOposta === "infantaria" ? "Infantaria" : "Retaguarda";
        eventos.push({
          tipo: "REPOSICIONAR",
          atorId: escolhido.id,
          atorNome: escolhido.nome,
          alvoId: escolhido.id,
          alvoNome: escolhido.nome,
          inverterFlancoAlvo: true,
          mensagem: `${escolhido.nome} cedeu espaço na formação 2×2 e passou para a ${labelDestino}!`,
          mensagemHumana: `${escolhido.nome} deu um pulinho pro lado pra não embolar no quintal.`,
        });
      }
    }

    return eventos;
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
