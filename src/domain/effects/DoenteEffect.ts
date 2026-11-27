import { EfeitoStatus } from "./EfeitoStatus";

/**
 * Adoentado (Doente): debuff puro de enfraquecimento, distinto de Sangramento.
 * Não causa dano por turno; em vez disso enfraquece ataque, reduz curas e deixa o gato vulnerável.
 */
export class DoenteEffect extends EfeitoStatus {
  private readonly _penalidadeAtaque: number;
  private readonly _penalidadeCura: number;
  private readonly _vulnerabilidadeDano: number;

  constructor(
    turnos: number = 3,
    penalidadeAtaque: number = 0.2,
    penalidadeCura: number = 0.4,
    vulnerabilidadeDano: number = 0.15
  ) {
    const penAtaque = Math.min(0.6, Math.max(0.05, penalidadeAtaque));
    const penCura = Math.min(0.8, Math.max(0.05, penalidadeCura));
    const vulnDano = Math.min(0.6, Math.max(0.05, vulnerabilidadeDano));

    super(
      "doente",
      "Adoentado",
      `Debuff de mal-estar: -${Math.round(penAtaque * 100)}% ataque, -${Math.round(
        penCura * 100
      )}% cura recebida e +${Math.round(vulnDano * 100)}% dano sofrido.`,
      "debuff",
      turnos
    );
    this._penalidadeAtaque = penAtaque;
    this._penalidadeCura = penCura;
    this._vulnerabilidadeDano = vulnDano;
  }

  public get penalidadeAtaque(): number {
    return this._penalidadeAtaque;
  }

  public get penalidadeCura(): number {
    return this._penalidadeCura;
  }

  public get vulnerabilidadeDano(): number {
    return this._vulnerabilidadeDano;
  }

  public override modificarAtaque(valorAtual: number): number {
    return valorAtual * (1 - this._penalidadeAtaque);
  }

  public override modificarCuraRecebida(valorAtual: number): number {
    return valorAtual * (1 - this._penalidadeCura);
  }

  public override modificarDanoRecebido(valorAtual: number): number {
    return valorAtual * (1 + this._vulnerabilidadeDano);
  }
}
