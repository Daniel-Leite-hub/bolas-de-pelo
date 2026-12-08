import type { Gato } from "../entities/Gato";
import {
  AlvoInvalidoError,
  BatalhaInvalidaError,
  JogadorDerrotadoError,
} from "../exceptions";
import type { PetiscoReliquia } from "../items/PetiscoReliquia";
import type { TerrenoCidade } from "../territories/TerrenoCidade";
import type {
  ComandoTurno,
  EventoCombate,
  ModificadorCombateTerritorio,
  PosicaoFormacao,
} from "../types/CombateTypes";
import { CatalogoCombos } from "./CatalogoCombos";
import type { Esquadrao } from "./Esquadrao";

export interface ContextoExecucaoAcao {
  readonly ator: Gato;
  readonly comando: Exclude<ComandoTurno, { readonly tipo: "REPOSICIONAR" }>;
  readonly esquadraoAtor: Esquadrao;
  readonly esquadraoInimigo: Esquadrao;
  readonly reliquiasAtor: readonly PetiscoReliquia[];
  readonly modificador: ModificadorCombateTerritorio;
  readonly jaAjudouNaRodada: Set<number>;
  readonly elementosUsadosAtor: Set<string>;
}

/**
 * Subcontrolador de resolução de comandos de turno em `ModoBatalha`:
 * valida alvos (ofensivos e de suporte), despacha a ação polimórfica do `Gato`,
 * coleta ganchos pós-dano (`consumirEventoPosDano`), dispara reações do terreno
 * e coordena o **Pulo em Bando** (incluindo os 6 Combos Duplos nomeados).
 */
export class ResolvedorAcoesBatalha {
  private readonly _terreno: TerrenoCidade;
  private readonly _fatorApoioBase: number;

  constructor(terreno: TerrenoCidade, fatorApoioBase: number) {
    this._terreno = terreno;
    this._fatorApoioBase = fatorApoioBase;
  }

  public executar(ctx: ContextoExecucaoAcao): EventoCombate[] {
    const eventos: EventoCombate[] = [];
    const { ator, comando, esquadraoAtor, esquadraoInimigo, reliquiasAtor, modificador } = ctx;
    const posicoesAtorAntes = this.capturarPosicoes(esquadraoAtor);
    const posicoesInimigoAntes = this.capturarPosicoes(esquadraoInimigo);

    switch (comando.tipo) {
      case "ATACAR": {
        const alvo = this.resolverAlvoInimigo(ator, esquadraoInimigo, comando.alvoId);
        const eventoAtaque = ator.atacar(alvo, modificador);
        eventos.push(eventoAtaque);

        this.coletarEventoPosDano(alvo, eventos);
        this.processarGanchoTerrenoAtaque(ator, alvo, eventos);

        if (eventoAtaque.critico && !eventoAtaque.esquivou && alvo.estaVivo()) {
          this.tentarPuloEmBando(
            ator,
            alvo,
            esquadraoAtor,
            reliquiasAtor,
            modificador,
            ctx.jaAjudouNaRodada,
            eventos
          );
        }
        break;
      }

      case "ESPECIAL": {
        const alvo = this.resolverAlvoEspecial(
          ator,
          esquadraoAtor,
          esquadraoInimigo,
          comando.alvoId
        );
        const alvoEhInimigo = esquadraoInimigo.possuiGato(alvo.id);
        const eventoEspecial = ator.usarHabilidadeEspecial(
          alvo,
          esquadraoAtor.listarVivos(),
          modificador
        );
        eventos.push(eventoEspecial);

        if (alvoEhInimigo) {
          this.coletarEventoPosDano(alvo, eventos);
          if (ator.alcance === "corpo_a_corpo") {
            this.processarGanchoTerrenoAtaque(ator, alvo, eventos);
          }
          if (!eventoEspecial.esquivou && (eventoEspecial.dano ?? 0) > 0 && alvo.estaVivo()) {
            this.tentarPuloEmBando(
              ator,
              alvo,
              esquadraoAtor,
              reliquiasAtor,
              modificador,
              ctx.jaAjudouNaRodada,
              eventos
            );
          }
        }
        break;
      }

      case "AFIAR_GARRAS": {
        eventos.push(ator.afiarGarras());
        break;
      }

      case "COCHILO_DA_TARDE": {
        eventos.push(ator.cochiloDaTarde(modificador));
        break;
      }

      case "EXPLORAR_CENARIO": {
        if (!comando.elementoId) {
          throw new BatalhaInvalidaError("É necessário informar o elemento do cenário a explorar.");
        }
        eventos.push(this._terreno.explorarElemento(ator, comando.elementoId));
        ctx.elementosUsadosAtor.add(comando.elementoId);
        break;
      }
    }

    this.rebalancearSeHouveDeslocamento(esquadraoInimigo, posicoesInimigoAntes, eventos);
    this.rebalancearSeHouveDeslocamento(esquadraoAtor, posicoesAtorAntes, eventos);

    return eventos;
  }

  private capturarPosicoes(esquadrao: Esquadrao): Map<number, PosicaoFormacao> {
    return new Map(esquadrao.membros.map((membro) => [membro.id, membro.posicao]));
  }

  private rebalancearSeHouveDeslocamento(
    esquadrao: Esquadrao,
    posicoesAntes: ReadonlyMap<number, PosicaoFormacao>,
    eventos: EventoCombate[]
  ): void {
    const idsMovidos = esquadrao.membros
      .filter((membro) => posicoesAntes.get(membro.id) !== membro.posicao)
      .map((membro) => membro.id);
    if (idsMovidos.length === 0) {
      return;
    }
    eventos.push(...esquadrao.rebalancearFormacaoAposDeslocamento(idsMovidos));
  }

  private resolverAlvoInimigo(
    ator: Gato,
    esquadraoInimigo: Esquadrao,
    alvoId: number | undefined
  ): Gato {
    if (alvoId === undefined) {
      throw new AlvoInvalidoError(`É obrigatório informar o alvo de ${ator.nome}.`);
    }
    const alvo = esquadraoInimigo.membros.find((m) => m.id === alvoId);
    if (!alvo) {
      throw new AlvoInvalidoError(
        `O alvo #${alvoId} não pertence ao esquadrão inimigo ${esquadraoInimigo.nome}.`
      );
    }
    esquadraoInimigo.validarAlvoParaAtacante(ator, alvo);
    return alvo;
  }

  private resolverAlvoEspecial(
    ator: Gato,
    esquadraoAtor: Esquadrao,
    esquadraoInimigo: Esquadrao,
    alvoId: number | undefined
  ): Gato {
    if (alvoId === undefined) {
      throw new AlvoInvalidoError(
        `É obrigatório informar o alvo para ${ator.nomeHabilidadeEspecial}.`
      );
    }

    if (ator.especialAceitaAliado) {
      const aliado = esquadraoAtor.membros.find((m) => m.id === alvoId);
      if (aliado) {
        if (!aliado.estaVivo()) {
          throw new JogadorDerrotadoError(aliado.nome, `receber ${ator.nomeHabilidadeEspecial}`);
        }
        return aliado;
      }
    }

    return this.resolverAlvoInimigo(ator, esquadraoInimigo, alvoId);
  }

  private coletarEventoPosDano(alvo: Gato, eventos: EventoCombate[]): void {
    const eventoPosDano = alvo.consumirEventoPosDano();
    if (eventoPosDano) {
      eventos.push(eventoPosDano);
    }
  }

  private processarGanchoTerrenoAtaque(
    ator: Gato,
    alvo: Gato,
    eventos: EventoCombate[]
  ): void {
    const eventoTerreno = this._terreno.aoRealizarAtaque(ator, alvo);
    if (eventoTerreno) {
      eventos.push(eventoTerreno);
    }
  }

  private tentarPuloEmBando(
    ator: Gato,
    alvo: Gato,
    esquadraoAtor: Esquadrao,
    reliquiasAtor: readonly PetiscoReliquia[],
    modificador: ModificadorCombateTerritorio,
    jaAjudouNaRodada: Set<number>,
    eventos: EventoCombate[]
  ): void {
    const parceiro = esquadraoAtor.obterParceiroDeLinha(ator.id);
    if (!parceiro || jaAjudouNaRodada.has(parceiro.id) || !alvo.estaVivo()) {
      return;
    }

    jaAjudouNaRodada.add(parceiro.id);
    const bonusReliquia = reliquiasAtor.reduce(
      (acc, rel) => acc + rel.bonusFatorApoioEmBando,
      0
    );
    const fator = this._fatorApoioBase + bonusReliquia;

    const eventoBase = parceiro.executarApoioEmBando(alvo, modificador, fator);
    const combo = CatalogoCombos.resolverCombo(ator.codigoJob, parceiro.codigoJob);

    const eventoApoio: EventoCombate = combo
      ? {
          ...eventoBase,
          iniciadorComboId: ator.id,
          comboId: combo.id,
          comboNome: combo.nomeFelino,
          ...(!eventoBase.esquivou
            ? {
                mensagem: combo.gerarMensagemFelina(
                  ator.nome,
                  parceiro.nome,
                  alvo.nome,
                  eventoBase.dano ?? 0
                ),
                mensagemHumana: combo.gerarMensagemHumana(ator.nome, parceiro.nome, alvo.nome),
              }
            : {}),
        }
      : {
          ...eventoBase,
          iniciadorComboId: ator.id,
        };

    eventos.push(eventoApoio);
    this.coletarEventoPosDano(alvo, eventos);
  }
}
