import type { Gato } from "../entities/Gato";
import type { EventoCombate } from "../types/CombateTypes";
import { EfeitoStatus } from "./EfeitoStatus";

/**
 * Bola de Pelo Tóxica (Veneno): causa dano periódico e reduz curas recebidas em 35%.
 */
export class VenenoEffect extends EfeitoStatus {
  private readonly _danoPorTurno: number;
  private readonly _penalidadeCura: number;

  constructor(turnos: number = 3, danoPorTurno: number = 6, penalidadeCura: number = 0.35) {
    super(
      "veneno",
      "Bola de Pelo Tóxica",
      `Sofre ${Math.max(1, Math.round(danoPorTurno))} de dano venenoso por turno e recebe ${Math.round(
        penalidadeCura * 100
      )}% menos cura.`,
      "debuff",
      turnos
    );
    this._danoPorTurno = Math.max(1, Math.round(danoPorTurno));
    this._penalidadeCura = Math.min(0.8, Math.max(0, penalidadeCura));
  }

  public get danoPorTurno(): number {
    return this._danoPorTurno;
  }

  public get penalidadeCura(): number {
    return this._penalidadeCura;
  }

  public override aoIniciarTurno(alvo: Gato): EventoCombate | null {
    if (!alvo.estaVivo()) {
      return null;
    }

    const resultado = alvo.receberDano(this._danoPorTurno, {
      ignorarDefesa: true,
      ignorarEscudo: true,
    });
    return {
      tipo: "STATUS_TICK",
      atorId: alvo.id,
      atorNome: alvo.nome,
      alvoId: alvo.id,
      alvoNome: alvo.nome,
      dano: resultado.danoFinal,
      statusAplicado: this.nome,
      mensagem: `${alvo.nome} engasgou com ${this.nome} e perdeu ${resultado.danoFinal} de vida!`,
    };
  }

  public override modificarCuraRecebida(valorAtual: number): number {
    return valorAtual * (1 - this._penalidadeCura);
  }
}
