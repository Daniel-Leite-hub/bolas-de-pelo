import type { Gato } from "../entities/Gato";
import type { EventoCombate } from "../types/CombateTypes";
import { EfeitoStatus } from "./EfeitoStatus";

/**
 * Arranhado (Sangramento): causa dano direto por turno ignorando defesa e escudo.
 * Sinaliza `ehSangramento: true` para ativar fraquezas raciais (ex: Sphynx sem pelo).
 */
export class SangramentoEffect extends EfeitoStatus {
  private readonly _danoPorTurno: number;

  constructor(turnos: number = 2, danoPorTurno: number = 10) {
    super(
      "sangramento",
      "Arranhado",
      `Sofre ${Math.max(1, Math.round(danoPorTurno))} de dano de sangramento no início de cada turno (ignora defesa).`,
      "debuff",
      turnos
    );
    this._danoPorTurno = Math.max(1, Math.round(danoPorTurno));
  }

  public get danoPorTurno(): number {
    return this._danoPorTurno;
  }

  public override aoIniciarTurno(alvo: Gato): EventoCombate | null {
    if (!alvo.estaVivo()) {
      return null;
    }

    const resultado = alvo.receberDano(this._danoPorTurno, {
      ignorarDefesa: true,
      ignorarEscudo: true,
      ehSangramento: true,
    });
    return {
      tipo: "STATUS_TICK",
      atorId: alvo.id,
      atorNome: alvo.nome,
      alvoId: alvo.id,
      alvoNome: alvo.nome,
      dano: resultado.danoFinal,
      statusAplicado: this.nome,
      mensagem: `${alvo.nome} sofreu ${resultado.danoFinal} de dano por estar ${this.nome}!`,
    };
  }
}
