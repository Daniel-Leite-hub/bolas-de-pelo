import type { CodigoJobGato } from "../types/CombateTypes";
import { DominioError } from "./DominioError";

/**
 * Exceção lançada quando se tenta criar ou associar um gato com uma combinação
 * de Raça × Classe (Job) incompatível com a identidade biológica/tática da raça.
 */
export class CombinacaoRacaClasseError extends DominioError {
  private readonly _codigoRaca: string;
  private readonly _nomeRaca: string;
  private readonly _codigoClasse: CodigoJobGato;
  private readonly _nomeClasse: string;
  private readonly _classesPermitidas: readonly CodigoJobGato[];

  constructor(
    codigoRaca: string,
    nomeRaca: string,
    codigoClasse: CodigoJobGato,
    nomeClasse: string,
    classesPermitidas: readonly CodigoJobGato[],
    nomesClassesPermitidas: readonly string[]
  ) {
    super(
      "COMBINACAO_RACA_CLASSE_INVALIDA",
      "Combinação raça e classe incompatível",
      `A raça "${nomeRaca}" não pode assumir a classe "${nomeClasse}". Classes permitidas para ${nomeRaca}: ${nomesClassesPermitidas.join(", ")}.`
    );
    this._codigoRaca = codigoRaca;
    this._nomeRaca = nomeRaca;
    this._codigoClasse = codigoClasse;
    this._nomeClasse = nomeClasse;
    this._classesPermitidas = [...classesPermitidas];
  }

  public get codigoRaca(): string {
    return this._codigoRaca;
  }

  public get nomeRaca(): string {
    return this._nomeRaca;
  }

  public get codigoClasse(): CodigoJobGato {
    return this._codigoClasse;
  }

  public get nomeClasse(): string {
    return this._nomeClasse;
  }

  public get classesPermitidas(): readonly CodigoJobGato[] {
    return [...this._classesPermitidas];
  }
}
