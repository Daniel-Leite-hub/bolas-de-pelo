import type { Esquadrao } from "../battle/Esquadrao";
import { EscudoPeloEffect, FuriaEffect } from "../effects";
import type { Gato } from "../entities";
import { ValidacaoDominioError } from "../exceptions";
import type { BonusPreLuta, EscopoAlvoBonusPreLuta } from "../minigames";
import type { EventoCombate } from "../types/CombateTypes";

export interface ResultadoOfertaBonusPreLuta {
  readonly aplicado: boolean;
  readonly precisaDecisao: boolean;
  readonly ativo: BonusPreLuta;
  readonly pendente: BonusPreLuta | null;
}

/**
 * Subcontrolador do slot único `bonusPreLutaAtivo` da Campanha (Módulos `03` e `05`).
 * Garante que bônus nunca se empilhem, gerencia a decisão substituir/manter
 * e aplica buffs pré-Rodada 1 com compensação `turnosEfetivos + 1`.
 */
export class ControladorBonusPreLuta {
  private _ativo: BonusPreLuta | null = null;
  private _pendente: BonusPreLuta | null = null;

  public get ativo(): BonusPreLuta | null {
    return this._ativo ? { ...this._ativo } : null;
  }

  public get pendente(): BonusPreLuta | null {
    return this._pendente ? { ...this._pendente } : null;
  }

  public limparPendente(): void {
    this._pendente = null;
  }

  public oferecer(
    novoBonus: BonusPreLuta,
    substituirSeOcupado?: boolean
  ): ResultadoOfertaBonusPreLuta {
    const copia = { ...novoBonus };

    if (!this._ativo || substituirSeOcupado === true) {
      this._ativo = copia;
      this._pendente = null;
      return {
        aplicado: true,
        precisaDecisao: false,
        ativo: { ...this._ativo },
        pendente: null,
      };
    }

    if (substituirSeOcupado === false) {
      this._pendente = null;
      return {
        aplicado: false,
        precisaDecisao: false,
        ativo: { ...this._ativo },
        pendente: null,
      };
    }

    this._pendente = copia;
    return {
      aplicado: false,
      precisaDecisao: true,
      ativo: { ...this._ativo },
      pendente: { ...this._pendente },
    };
  }

  public resolverPendente(decisao: "substituir" | "manter"): BonusPreLuta | null {
    if (!this._pendente) {
      throw new ValidacaoDominioError("Não há bônus de pré-luta pendente para decidir.");
    }
    if (decisao === "substituir") {
      this._ativo = this._pendente;
    }
    this._pendente = null;
    return this.ativo;
  }

  public consumirEAplicar(esquadrao: Esquadrao): EventoCombate[] {
    const bonus = this._ativo;
    if (!bonus) {
      return [];
    }
    this._ativo = null;

    const eventos: EventoCombate[] = [];

    if (bonus.curaPercentualEsquadrao !== undefined && bonus.curaPercentualEsquadrao > 0) {
      const pct = bonus.curaPercentualEsquadrao;
      for (const gato of esquadrao.membros) {
        let curaReal = 0;
        if (pct >= 1 || !gato.estaVivo()) {
          curaReal = gato.descansarEntreAtos(Math.min(1, pct));
        } else {
          curaReal = gato.recuperarVida(Math.max(1, Math.round(gato.vidaMaxima * pct)));
        }
        eventos.push({
          tipo: "RELIQUIA",
          atorId: gato.id,
          atorNome: gato.nome,
          alvoId: gato.id,
          alvoNome: gato.nome,
          cura: curaReal,
          mensagem: `${bonus.nome}: ${gato.nome} entrou revigorado (+${curaReal} HP)!`,
          mensagemHumana: bonus.descricaoHumana,
        });
      }
    }

    if (bonus.pontosGarraExtras && bonus.pontosGarraExtras.quantidade > 0) {
      const alvos = this.selecionarAlvos(esquadrao, bonus.pontosGarraExtras.escopo);
      for (const gato of alvos) {
        const ganho = gato.ganharPontosHabilidade(bonus.pontosGarraExtras.quantidade);
        eventos.push({
          tipo: "RELIQUIA",
          atorId: gato.id,
          atorNome: gato.nome,
          alvoId: gato.id,
          alvoNome: gato.nome,
          pontosDelta: ganho,
          mensagem: `${bonus.nome}: ${gato.nome} começou com +${ganho} Ponto(s) de Garra!`,
          mensagemHumana: bonus.descricaoHumana,
        });
      }
    }

    if (bonus.furiaTurnos && bonus.furiaTurnos.turnosEfetivos > 0) {
      const alvos = this.selecionarAlvos(esquadrao, bonus.furiaTurnos.escopo);
      // +1 turno compensa o consumirTurno() disparado no início da Rodada 1!
      const duracaoInterna = bonus.furiaTurnos.turnosEfetivos + 1;
      for (const gato of alvos) {
        const efeito = new FuriaEffect(duracaoInterna, 0.3);
        gato.aplicarEfeito(efeito);
        eventos.push({
          tipo: "RELIQUIA",
          atorId: gato.id,
          atorNome: gato.nome,
          alvoId: gato.id,
          alvoNome: gato.nome,
          statusAplicado: efeito.nome,
          mensagem: `${bonus.nome}: ${gato.nome} começou ${efeito.nome} (${bonus.furiaTurnos.turnosEfetivos} turno(s) efetivo(s))!`,
          mensagemHumana: bonus.descricaoHumana,
        });
      }
    }

    if (bonus.escudoPeloTurnos && bonus.escudoPeloTurnos.turnosEfetivos > 0) {
      const alvos = this.selecionarAlvos(esquadrao, bonus.escudoPeloTurnos.escopo);
      // +1 turno compensa o consumirTurno() disparado no início da Rodada 1!
      const duracaoInterna = bonus.escudoPeloTurnos.turnosEfetivos + 1;
      for (const gato of alvos) {
        const efeito = new EscudoPeloEffect(duracaoInterna, 0.35);
        gato.aplicarEfeito(efeito);
        eventos.push({
          tipo: "RELIQUIA",
          atorId: gato.id,
          atorNome: gato.nome,
          alvoId: gato.id,
          alvoNome: gato.nome,
          statusAplicado: efeito.nome,
          mensagem: `${bonus.nome}: ${gato.nome} começou com ${efeito.nome} (${bonus.escudoPeloTurnos.turnosEfetivos} turno(s) efetivo(s))!`,
          mensagemHumana: bonus.descricaoHumana,
        });
      }
    }

    return eventos;
  }

  private selecionarAlvos(esquadrao: Esquadrao, escopo: EscopoAlvoBonusPreLuta): Gato[] {
    const vivos = esquadrao.listarVivos();
    if (vivos.length === 0) {
      return [];
    }

    switch (escopo) {
      case "lider": {
        const lider = esquadrao.membros[0];
        return lider && lider.estaVivo() ? [lider] : [vivos[0]!];
      }
      case "infantaria": {
        const frente = esquadrao.listarLinha("infantaria", true);
        return frente.length > 0 ? frente : vivos.slice(0, 2);
      }
      case "dois_aliados":
        return vivos.slice(0, 2);
      case "esquadrao":
        return vivos;
    }
  }
}
