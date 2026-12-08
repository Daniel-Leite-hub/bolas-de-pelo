import type { Esquadrao } from "../battle/Esquadrao";
import type { Gato } from "../entities";
import { ValidacaoDominioError } from "../exceptions";
import {
  obterPetiscoReliquiaPorCodigo,
  sortearOpcoesDraft,
  type CodigoPetiscoReliquia,
  type PetiscoReliquia,
} from "../items";
import type { GeradorAleatorio } from "../types/CombateTypes";

/**
 * Subcontrolador de Relíquias e Draft pós-Ato da Campanha:
 * mantém o acervo conquistado, os artefatos equipados, o sorteio 1-de-3
 * e a sincronização reversível nos atributos dos gatos do esquadrão.
 */
export class GerenciadorReliquiasCampanha {
  private readonly _adquiridas: PetiscoReliquia[] = [];
  private readonly _codigosEquipadas: Set<CodigoPetiscoReliquia> = new Set();
  private _opcoesDraftAtual: PetiscoReliquia[] = [];
  private _reliquiaEscolhidaNoAto: boolean = false;

  public get adquiridas(): readonly PetiscoReliquia[] {
    return [...this._adquiridas];
  }

  public get equipadas(): readonly PetiscoReliquia[] {
    return this._adquiridas.filter((rel) => this._codigosEquipadas.has(rel.codigo));
  }

  public get opcoesDraftAtual(): readonly PetiscoReliquia[] {
    return [...this._opcoesDraftAtual];
  }

  public get reliquiaEscolhidaNoAto(): boolean {
    return this._reliquiaEscolhidaNoAto;
  }

  public estaEquipada(codigo: CodigoPetiscoReliquia): boolean {
    return this._codigosEquipadas.has(codigo);
  }

  public equipar(codigo: CodigoPetiscoReliquia, esquadrao: Esquadrao): void {
    this.exigirConquistada(codigo);
    this._codigosEquipadas.add(codigo);
    this.sincronizarNoEsquadrao(esquadrao);
  }

  public desequipar(codigo: CodigoPetiscoReliquia, esquadrao: Esquadrao): void {
    this.exigirConquistada(codigo);
    this._codigosEquipadas.delete(codigo);
    this.sincronizarNoEsquadrao(esquadrao);
  }

  public alternar(codigo: CodigoPetiscoReliquia, esquadrao: Esquadrao): boolean {
    if (this._codigosEquipadas.has(codigo)) {
      this.desequipar(codigo, esquadrao);
      return false;
    }
    this.equipar(codigo, esquadrao);
    return true;
  }

  public prepararDraft(rng: GeradorAleatorio): readonly PetiscoReliquia[] {
    this._reliquiaEscolhidaNoAto = false;
    this._opcoesDraftAtual = sortearOpcoesDraft(
      this._adquiridas.map((r) => r.codigo),
      3,
      rng
    );
    return this.opcoesDraftAtual;
  }

  public escolherDoDraft(
    codigo: CodigoPetiscoReliquia,
    esquadrao: Esquadrao
  ): PetiscoReliquia {
    const permitida = this._opcoesDraftAtual.find((op) => op.codigo === codigo);
    if (!permitida) {
      throw new ValidacaoDominioError(
        `A relíquia "${codigo}" não faz parte das 3 opções sorteadas neste ato.`
      );
    }

    const reliquia = obterPetiscoReliquiaPorCodigo(codigo);
    this._adquiridas.push(reliquia);
    this._codigosEquipadas.add(codigo);
    this.sincronizarNoEsquadrao(esquadrao);
    this._reliquiaEscolhidaNoAto = true;
    return reliquia;
  }

  public limparDraft(): void {
    this._opcoesDraftAtual = [];
  }

  public sincronizarNoGato(gato: Gato): void {
    const bonusAtivos = this.equipadas.map((reliquia) => reliquia.bonusAtributos);
    gato.definirBonusReliquias(bonusAtivos);
  }

  public sincronizarNoEsquadrao(esquadrao: Esquadrao): void {
    for (const gato of esquadrao.membros) {
      this.sincronizarNoGato(gato);
    }
  }

  private exigirConquistada(codigo: CodigoPetiscoReliquia): void {
    const possui = this._adquiridas.some((rel) => rel.codigo === codigo);
    if (!possui) {
      throw new ValidacaoDominioError(
        `O artefato "${codigo}" ainda não foi conquistado nesta Campanha.`
      );
    }
  }
}
