import { ValidacaoDominioError } from "../exceptions";
import type { LentePercepcao } from "../types/CombateTypes";
import type {
  CenaNarrativa,
  ContextoInterpolacaoDialogo,
  EfeitoOpcaoDialogo,
  FalaBaseDialogo,
  FalaDialogo,
  OpcaoRespostaDialogo,
} from "./DialogoTypes";

export interface ResultadoEscolhaDialogo {
  readonly opcaoId: string;
  readonly efeito: EfeitoOpcaoDialogo;
  readonly falaAtual: FalaDialogo | null;
  readonly concluida: boolean;
}

/**
 * Máquina de estados POO pura para conduzir uma `CenaNarrativa` bilíngue (*Lente Felina* × *Humana*):
 * - Interpola `{nomeLider}` e `{listaAliados}` em todas as falas e reações imediatas.
 * - Suporta protagonista silencioso estilo *Dragon Quest III* (`opcoesResposta`),
 *   incluindo o loop *"Mas tu deves!"* (`efeito: "loop_fala"`) e *"Metade do Quarteirão"*.
 */
export class SessaoDialogo {
  private readonly _cena: CenaNarrativa;
  private readonly _nomeLider: string;
  private readonly _listaAliados: string;

  private _indiceAtual: number = 0;
  private _concluida: boolean = false;
  private _reacaoAtiva: FalaDialogo | null = null;
  private _efeitoAposReacao: EfeitoOpcaoDialogo | null = null;
  private _escolhasRealizadas: string[] = [];

  constructor(cena: CenaNarrativa, contexto?: ContextoInterpolacaoDialogo) {
    this._cena = cena;
    this._nomeLider = contexto?.nomeLider?.trim() || "Herói";
    this._listaAliados = contexto?.listaAliados?.trim() || "seu bando";
    if (cena.falas.length === 0) {
      this._concluida = true;
    }
  }

  public get cena(): CenaNarrativa {
    return this._cena;
  }

  public get indiceAtual(): number {
    return this._indiceAtual;
  }

  public get totalFalas(): number {
    return this._cena.falas.length;
  }

  public get estaConcluida(): boolean {
    return this._concluida;
  }

  public get exibindoReacao(): boolean {
    return this._reacaoAtiva !== null;
  }

  public get escolhasRealizadas(): readonly string[] {
    return [...this._escolhasRealizadas];
  }

  public temOpcoesPendentes(): boolean {
    if (this._concluida || this._reacaoAtiva !== null) {
      return false;
    }
    const atual = this._cena.falas[this._indiceAtual];
    return Boolean(atual?.opcoesResposta && atual.opcoesResposta.length > 0);
  }

  public obterFalaAtual(): FalaDialogo | null {
    if (this._concluida) {
      return null;
    }
    if (this._reacaoAtiva !== null) {
      return this._reacaoAtiva;
    }
    const fala = this._cena.falas[this._indiceAtual];
    return fala ? this.interpolarFala(fala) : null;
  }

  public obterTextoAtual(lente: LentePercepcao): string | null {
    const fala = this.obterFalaAtual();
    if (!fala) {
      return null;
    }
    return lente === "humana" ? fala.textoHumano : fala.textoFelino;
  }

  /**
   * Avança para o próximo balão da cena.
   * - Se houver uma `reacaoImediata` ativa:
   *   - se veio de `loop_fala` (ex.: *"Mas tu deves!"*), retorna à mesma fala com as opções;
   *   - caso contrário, avança para a próxima fala (ou conclui a cena).
   * - Se a fala atual aguarda escolha em `opcoesResposta`, mantém o estado aguardando `escolherOpcao()`.
   */
  public avancar(): FalaDialogo | null {
    if (this._concluida) {
      return null;
    }

    if (this._reacaoAtiva !== null) {
      const efeito = this._efeitoAposReacao ?? "avancar";
      this._reacaoAtiva = null;
      this._efeitoAposReacao = null;

      if (efeito === "loop_fala") {
        return this.obterFalaAtual();
      }
      this.avancarIndice();
      return this.obterFalaAtual();
    }

    if (this.temOpcoesPendentes()) {
      return this.obterFalaAtual();
    }

    this.avancarIndice();
    return this.obterFalaAtual();
  }

  /**
   * Seleciona uma das `opcoesResposta` da fala atual (estilo protagonista silencioso DQ3).
   */
  public escolherOpcao(opcaoId: string): ResultadoEscolhaDialogo {
    if (this._concluida) {
      throw new ValidacaoDominioError("A sessão de diálogo já foi concluída.");
    }
    if (this._reacaoAtiva !== null) {
      throw new ValidacaoDominioError(
        "Avance a reação atual antes de selecionar outra opção de resposta."
      );
    }

    const falaBruta = this._cena.falas[this._indiceAtual];
    const opcoes = falaBruta?.opcoesResposta ?? [];
    const escolhida = opcoes.find((opcao) => opcao.id === opcaoId);
    if (!escolhida) {
      throw new ValidacaoDominioError(
        `A opção de diálogo "${opcaoId}" não está disponível na fala atual.`
      );
    }

    const efeito: EfeitoOpcaoDialogo = escolhida.efeito ?? "avancar";
    this._escolhasRealizadas.push(escolhida.id);

    if (escolhida.reacaoImediata) {
      this._reacaoAtiva = this.interpolarFalaBase(escolhida.reacaoImediata);
      this._efeitoAposReacao = efeito;
      return {
        opcaoId: escolhida.id,
        efeito,
        falaAtual: this._reacaoAtiva,
        concluida: this._concluida,
      };
    }

    if (efeito !== "loop_fala") {
      this.avancarIndice();
    }

    return {
      opcaoId: escolhida.id,
      efeito,
      falaAtual: this.obterFalaAtual(),
      concluida: this._concluida,
    };
  }

  private avancarIndice(): void {
    this._indiceAtual += 1;
    if (this._indiceAtual >= this._cena.falas.length) {
      this._concluida = true;
    }
  }

  private interpolarTexto(texto: string): string {
    return texto
      .replace(/\{nomeLider\}/g, this._nomeLider)
      .replace(/\{listaAliados\}/g, this._listaAliados);
  }

  private interpolarFalaBase(fala: FalaBaseDialogo): FalaDialogo {
    return {
      ...fala,
      textoFelino: this.interpolarTexto(fala.textoFelino),
      textoHumano: this.interpolarTexto(fala.textoHumano),
    };
  }

  private interpolarOpcao(opcao: OpcaoRespostaDialogo): OpcaoRespostaDialogo {
    return {
      ...opcao,
      rotulo: this.interpolarTexto(opcao.rotulo),
      ...(opcao.reacaoImediata
        ? { reacaoImediata: this.interpolarFalaBase(opcao.reacaoImediata) }
        : {}),
    };
  }

  private interpolarFala(fala: FalaDialogo): FalaDialogo {
    return {
      ...this.interpolarFalaBase(fala),
      ...(fala.opcoesResposta
        ? { opcoesResposta: fala.opcoesResposta.map((op) => this.interpolarOpcao(op)) }
        : {}),
    };
  }
}
