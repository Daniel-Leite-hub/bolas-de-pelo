import type { Gato } from "../entities/Gato";
import type { EventoCombate, TipoEfeitoStatus } from "../types/CombateTypes";

/**
 * Classe abstrata base para efeitos temporários de combate (buffs e debuffs).
 * Cada subclasse sobrescreve apenas os ganchos necessários para sua mecânica.
 */
export abstract class EfeitoStatus {
  private readonly _id: string;
  private readonly _nome: string;
  private readonly _descricao: string;
  private readonly _tipo: TipoEfeitoStatus;
  private _turnosRestantes: number;

  protected constructor(
    id: string,
    nome: string,
    descricao: string,
    tipo: TipoEfeitoStatus,
    turnosRestantes: number
  ) {
    this._id = id;
    this._nome = nome;
    this._descricao = descricao;
    this._tipo = tipo;
    this._turnosRestantes = Math.max(1, Math.floor(turnosRestantes));
  }

  public get id(): string {
    return this._id;
  }

  public get nome(): string {
    return this._nome;
  }

  public get descricao(): string {
    return this._descricao;
  }

  public get tipo(): TipoEfeitoStatus {
    return this._tipo;
  }

  public get turnosRestantes(): number {
    return this._turnosRestantes;
  }

  public estaExpirado(): boolean {
    return this._turnosRestantes <= 0;
  }

  public renovar(turnos: number): void {
    const turnosValidos = Math.max(1, Math.floor(turnos));
    if (turnosValidos > this._turnosRestantes) {
      this._turnosRestantes = turnosValidos;
    }
  }

  public consumirTurno(): void {
    if (this._turnosRestantes > 0) {
      this._turnosRestantes -= 1;
    }
  }

  public aoIniciarTurno(_alvo: Gato): EventoCombate | null {
    return null;
  }

  public modificarAtaque(valorAtual: number): number {
    return valorAtual;
  }

  public modificarDanoRecebido(valorAtual: number): number {
    return valorAtual;
  }

  public modificarCuraRecebida(valorAtual: number): number {
    return valorAtual;
  }
}
