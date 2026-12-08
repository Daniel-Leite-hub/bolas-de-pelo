import { ValidacaoDominioError } from "../domain/exceptions";
import type {
  ComandoTurno,
  ControladorGato,
  EventoVizinhanca,
} from "../domain/types/CombateTypes";

export type PapelParticipante = "jogador" | "espectador";

export interface ParticipanteSala {
  readonly id: string;
  readonly nome: string;
  readonly papel: PapelParticipante;
  readonly controlador?: ControladorGato;
}

export type MensagemCanalPartida =
  | {
      readonly tipo: "ENTRAR_SALA";
      readonly participante: ParticipanteSala;
    }
  | {
      readonly tipo: "SAIR_SALA";
      readonly participanteId: string;
    }
  | {
      readonly tipo: "COMANDO_TURNO";
      readonly remetenteId: string;
      readonly comando: ComandoTurno;
    }
  | {
      readonly tipo: "VOTO_PLATEIA";
      readonly espectadorId: string;
      readonly evento: EventoVizinhanca;
    }
  | {
      readonly tipo: "EVENTO_VIZINHANCA";
      readonly evento: EventoVizinhanca;
      readonly totalVotos: number;
    };

export type OuvinteCanalPartida = (mensagem: MensagemCanalPartida) => void;

/**
 * Porta hexagonal de transporte para o Modo Multiplayer (Local Hotseat ou Online).
 * O núcleo do jogo usa `CanalLocal` por padrão (100% offline-first), permitindo plugar
 * futuramente um adaptador Supabase Realtime / Firebase RTDB sem alterar o domínio.
 */
export interface CanalPartida {
  readonly modoTransporte: "local" | "online";
  readonly conectado: boolean;
  readonly codigoSala: string | null;
  readonly participantes: readonly ParticipanteSala[];
  conectar(codigoSala: string, participante: ParticipanteSala): Promise<void>;
  desconectar(): Promise<void>;
  enviar(mensagem: MensagemCanalPartida): Promise<void>;
  assinar(ouvinte: OuvinteCanalPartida): () => void;
}

/**
 * Apurador determinístico de votos da **Vizinhança Interativa** (suporta até 40+ espectadores
 * votando no próximo evento do bairro: Soltar o Cachorro, Jogar Sardinha, Chuva ou Virar Horário).
 */
export class ContadorVotosVizinhanca {
  public static readonly LIMITE_ESPECTADORES_RECOMENDADO = 40;

  private readonly _votosPorEspectador: Map<string, EventoVizinhanca> = new Map();

  public get totalVotos(): number {
    return this._votosPorEspectador.size;
  }

  public registrarVoto(espectadorId: string, evento: EventoVizinhanca): void {
    const idLimpo = espectadorId.trim();
    if (idLimpo.length === 0) {
      throw new ValidacaoDominioError("O identificador do espectador não pode estar vazio.");
    }
    this._votosPorEspectador.set(idLimpo, evento);
  }

  public obterPlacar(): Record<EventoVizinhanca, number> {
    const placar: Record<EventoVizinhanca, number> = {
      soltar_cachorro: 0,
      jogar_sardinha: 0,
      pancada_chuva: 0,
      virar_horario: 0,
    };
    for (const voto of this._votosPorEspectador.values()) {
      placar[voto] += 1;
    }
    return placar;
  }

  public apurarVencedor(): { readonly evento: EventoVizinhanca; readonly votos: number } | null {
    if (this._votosPorEspectador.size === 0) {
      return null;
    }

    const ordem: readonly EventoVizinhanca[] = [
      "jogar_sardinha",
      "soltar_cachorro",
      "pancada_chuva",
      "virar_horario",
    ];
    const placar = this.obterPlacar();
    let vencedor: EventoVizinhanca = ordem[0]!;
    let maior = -1;

    for (const evento of ordem) {
      const contagem = placar[evento];
      if (contagem > maior) {
        maior = contagem;
        vencedor = evento;
      }
    }

    return { evento: vencedor, votos: maior };
  }

  public limparRodada(): void {
    this._votosPorEspectador.clear();
  }
}

/**
 * Implementação padrão Offline-First de `CanalPartida`:
 * entrega mensagens serializáveis em memória para partidas locais (Solo 1v1, Equipe 2×2 e Co-op)
 * e integra nativamente o apurador de votos da Vizinhança Interativa.
 */
export class CanalLocal implements CanalPartida {
  private _conectado: boolean = false;
  private _codigoSala: string | null = null;
  private readonly _participantes: Map<string, ParticipanteSala> = new Map();
  private readonly _ouvintes: Set<OuvinteCanalPartida> = new Set();
  private readonly _contadorVotos: ContadorVotosVizinhanca = new ContadorVotosVizinhanca();

  public get modoTransporte(): "local" {
    return "local";
  }

  public get conectado(): boolean {
    return this._conectado;
  }

  public get codigoSala(): string | null {
    return this._codigoSala;
  }

  public get participantes(): readonly ParticipanteSala[] {
    return Array.from(this._participantes.values());
  }

  public get contadorVotos(): ContadorVotosVizinhanca {
    return this._contadorVotos;
  }

  public async conectar(codigoSala: string, participante: ParticipanteSala): Promise<void> {
    const salaLimpa = codigoSala.trim().toUpperCase();
    if (salaLimpa.length === 0) {
      throw new ValidacaoDominioError("O código da sala não pode estar vazio.");
    }

    this._codigoSala = salaLimpa;
    this._conectado = true;
    this._participantes.set(participante.id, participante);

    await this.notificar({
      tipo: "ENTRAR_SALA",
      participante,
    });
  }

  public async desconectar(): Promise<void> {
    const ids = Array.from(this._participantes.keys());
    this._participantes.clear();
    this._contadorVotos.limparRodada();
    this._conectado = false;
    this._codigoSala = null;

    for (const id of ids) {
      await this.notificar({
        tipo: "SAIR_SALA",
        participanteId: id,
      });
    }
  }

  public async enviar(mensagem: MensagemCanalPartida): Promise<void> {
    if (!this._conectado) {
      throw new ValidacaoDominioError("O canal da partida precisa estar conectado antes de enviar mensagens.");
    }

    if (mensagem.tipo === "ENTRAR_SALA") {
      this._participantes.set(mensagem.participante.id, mensagem.participante);
    } else if (mensagem.tipo === "SAIR_SALA") {
      this._participantes.delete(mensagem.participanteId);
    } else if (mensagem.tipo === "VOTO_PLATEIA") {
      this._contadorVotos.registrarVoto(mensagem.espectadorId, mensagem.evento);
    }

    await this.notificar(mensagem);
  }

  public async encerrarVotacaoVizinhanca(): Promise<EventoVizinhanca | null> {
    const apurado = this._contadorVotos.apurarVencedor();
    if (!apurado) {
      return null;
    }

    this._contadorVotos.limparRodada();
    await this.enviar({
      tipo: "EVENTO_VIZINHANCA",
      evento: apurado.evento,
      totalVotos: apurado.votos,
    });
    return apurado.evento;
  }

  public assinar(ouvinte: OuvinteCanalPartida): () => void {
    this._ouvintes.add(ouvinte);
    return () => {
      this._ouvintes.delete(ouvinte);
    };
  }

  private async notificar(mensagem: MensagemCanalPartida): Promise<void> {
    for (const ouvinte of [...this._ouvintes]) {
      ouvinte(mensagem);
    }
  }
}
