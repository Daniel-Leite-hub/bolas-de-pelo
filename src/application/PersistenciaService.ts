import type { CodigoDesafioTatico, RankDesafio } from "../domain/modes/ModoDesafiosTaticos";
import type { LentePercepcao } from "../domain/types/CombateTypes";
import type { DadosGatoPersistido } from "./FabricaGatos";

export interface ArmazenamentoChaveValor {
  getItem(chave: string): string | null;
  setItem(chave: string, valor: string): void;
  removeItem(chave: string): void;
}

export interface EstadoSalvoJogo {
  readonly versao: 1;
  readonly gatos: readonly DadosGatoPersistido[];
  readonly melhoresRanksDesafios: Partial<Record<CodigoDesafioTatico, RankDesafio>>;
  readonly campanhasConcluidas: number;
  readonly lentePreferida: LentePercepcao;
  readonly audioMudo: boolean;
}

/**
 * Implementação em memória de `ArmazenamentoChaveValor` para ambientes sem DOM (Node / Vitest).
 */
export class ArmazenamentoMemoria implements ArmazenamentoChaveValor {
  private readonly _dados: Map<string, string> = new Map();

  public getItem(chave: string): string | null {
    return this._dados.get(chave) ?? null;
  }

  public setItem(chave: string, valor: string): void {
    this._dados.set(chave, valor);
  }

  public removeItem(chave: string): void {
    this._dados.delete(chave);
  }
}

/**
 * Serviço de persistência local (`localStorage` no navegador, `ArmazenamentoMemoria` nos testes).
 * Salva elenco cadastrado, contagem de vitórias, recordes de Rank S dos Desafios,
 * campanhas concluídas e preferências de Lente / Áudio de forma resiliente.
 */
export class PersistenciaService {
  public static readonly CHAVE_PADRAO = "bolas_de_pelo:estado:v1";

  private readonly _storage: ArmazenamentoChaveValor;
  private readonly _chave: string;

  constructor(
    storage?: ArmazenamentoChaveValor,
    chave: string = PersistenciaService.CHAVE_PADRAO
  ) {
    this._storage = storage ?? PersistenciaService.obterArmazenamentoPadrao();
    this._chave = chave;
  }

  public salvar(estado: EstadoSalvoJogo): boolean {
    try {
      this._storage.setItem(this._chave, JSON.stringify(estado));
      return true;
    } catch {
      return false;
    }
  }

  public carregar(): EstadoSalvoJogo | null {
    try {
      const bruto = this._storage.getItem(this._chave);
      if (!bruto) {
        return null;
      }

      const dados = JSON.parse(bruto) as Partial<EstadoSalvoJogo> | null;
      if (!dados || typeof dados !== "object" || dados.versao !== 1 || !Array.isArray(dados.gatos)) {
        return null;
      }

      const gatosNormalizados: DadosGatoPersistido[] = dados.gatos.map((gato) => {
        const codigoBruto = (gato as { codigoRaca?: string }).codigoRaca;
        if (codigoBruto === "laranja") {
          return { ...gato, codigoRaca: "bombaim" };
        }
        return gato;
      });

      return {
        versao: 1,
        gatos: gatosNormalizados,
        melhoresRanksDesafios:
          dados.melhoresRanksDesafios && typeof dados.melhoresRanksDesafios === "object"
            ? dados.melhoresRanksDesafios
            : {},
        campanhasConcluidas:
          typeof dados.campanhasConcluidas === "number" && dados.campanhasConcluidas >= 0
            ? Math.floor(dados.campanhasConcluidas)
            : 0,
        lentePreferida: dados.lentePreferida === "humana" ? "humana" : "felina",
        audioMudo: Boolean(dados.audioMudo),
      };
    } catch {
      return null;
    }
  }

  public limpar(): void {
    try {
      this._storage.removeItem(this._chave);
    } catch {
      // Ignora falhas de ambiente restrito
    }
  }

  private static obterArmazenamentoPadrao(): ArmazenamentoChaveValor {
    try {
      const candidate = (globalThis as { localStorage?: ArmazenamentoChaveValor }).localStorage;
      if (
        candidate &&
        typeof candidate.getItem === "function" &&
        typeof candidate.setItem === "function" &&
        typeof candidate.removeItem === "function"
      ) {
        return candidate;
      }
    } catch {
      // Ambientes sem acesso a localStorage caem para memória
    }
    return new ArmazenamentoMemoria();
  }
}
