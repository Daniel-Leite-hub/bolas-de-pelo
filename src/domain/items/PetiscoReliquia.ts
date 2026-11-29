import { EscudoPeloEffect } from "../effects";
import type { BonusReliquia, Gato } from "../entities/Gato";
import type { EventoCombate, GeradorAleatorio } from "../types/CombateTypes";

export type CodigoPetiscoReliquia =
  | "sardinha_excalibur"
  | "caixa_papelao_mais_um"
  | "erva_gato_proibida"
  | "coleira_guizo_silencioso"
  | "tigela_ouro_dona_lurdes"
  | "manual_parkour_telhado";

export interface PropsPetiscoReliquia {
  readonly codigo: CodigoPetiscoReliquia;
  readonly nome: string;
  readonly parodiaDe: string;
  readonly descricao: string;
  readonly riscoRecompensa: string;
  readonly bonusAtributos: BonusReliquia;
  readonly escudoInicialTurnos?: number;
  readonly curaExtraCochilo?: number;
  readonly primeiroReposicionarGratis?: boolean;
  readonly bonusFatorApoioEmBando?: number;
}

/**
 * Relíquia / Petisco passivo de esquadrão (Draft 1 de 3 entre atos da Campanha).
 * Paródia bem-humorada de equipamentos lendários de JRPG sem adicionar botões extras ao turno.
 */
export class PetiscoReliquia {
  private readonly _codigo: CodigoPetiscoReliquia;
  private readonly _nome: string;
  private readonly _parodiaDe: string;
  private readonly _descricao: string;
  private readonly _riscoRecompensa: string;
  private readonly _bonusAtributos: BonusReliquia;
  private readonly _escudoInicialTurnos: number;
  private readonly _curaExtraCochilo: number;
  private readonly _primeiroReposicionarGratis: boolean;
  private readonly _bonusFatorApoioEmBando: number;

  constructor(props: PropsPetiscoReliquia) {
    this._codigo = props.codigo;
    this._nome = props.nome;
    this._parodiaDe = props.parodiaDe;
    this._descricao = props.descricao;
    this._riscoRecompensa = props.riscoRecompensa;
    this._bonusAtributos = { ...props.bonusAtributos };
    this._escudoInicialTurnos = props.escudoInicialTurnos ?? 0;
    this._curaExtraCochilo = props.curaExtraCochilo ?? 0;
    this._primeiroReposicionarGratis = props.primeiroReposicionarGratis ?? false;
    this._bonusFatorApoioEmBando = props.bonusFatorApoioEmBando ?? 0;
  }

  public get codigo(): CodigoPetiscoReliquia {
    return this._codigo;
  }

  public get nome(): string {
    return this._nome;
  }

  public get parodiaDe(): string {
    return this._parodiaDe;
  }

  public get descricao(): string {
    return this._descricao;
  }

  public get riscoRecompensa(): string {
    return this._riscoRecompensa;
  }

  public get bonusAtributos(): BonusReliquia {
    return { ...this._bonusAtributos };
  }

  public get escudoInicialTurnos(): number {
    return this._escudoInicialTurnos;
  }

  public get curaExtraCochilo(): number {
    return this._curaExtraCochilo;
  }

  public get primeiroReposicionarGratis(): boolean {
    return this._primeiroReposicionarGratis;
  }

  public get bonusFatorApoioEmBando(): number {
    return this._bonusFatorApoioEmBando;
  }

  public aplicarEmGato(gato: Gato): void {
    gato.aplicarBonusReliquia(this._bonusAtributos);
  }

  public aplicarNoInicioDaBatalha(membros: readonly Gato[]): EventoCombate[] {
    if (this._escudoInicialTurnos <= 0) {
      return [];
    }

    const eventos: EventoCombate[] = [];
    for (const gato of membros) {
      if (!gato.estaVivo()) {
        continue;
      }
      const escudo = new EscudoPeloEffect(this._escudoInicialTurnos);
      gato.aplicarEfeito(escudo);
      eventos.push({
        tipo: "RELIQUIA",
        atorId: gato.id,
        atorNome: gato.nome,
        alvoId: gato.id,
        alvoNome: gato.nome,
        statusAplicado: escudo.nome,
        mensagem: `${this._nome}: ${gato.nome} começou protegido dentro da caixa com ${escudo.nome} (${this._escudoInicialTurnos} turno)!`,
        mensagemHumana: `${gato.nome} se enfiou numa caixa de papelão antes de encarar os outros gatos.`,
      });
    }
    return eventos;
  }
}

export const PETISCOS_RELIQUIA: Readonly<Record<CodigoPetiscoReliquia, PetiscoReliquia>> = {
  sardinha_excalibur: new PetiscoReliquia({
    codigo: "sardinha_excalibur",
    nome: "Sardinha Excalibur",
    parodiaDe: "Espada Lendária (Excalibur)",
    descricao:
      "Uma sardinha seca reluzente retirada do balcão da peixaria. Concede +3 Força e +2 Inteligência a todo o esquadrão.",
    riscoRecompensa: "Pressão ofensiva pura para encerrar batalhas ainda mais rápido.",
    bonusAtributos: {
      forca: 3,
      inteligencia: 2,
    },
  }),
  caixa_papelao_mais_um: new PetiscoReliquia({
    codigo: "caixa_papelao_mais_um",
    nome: "Caixa de Papelão +1",
    parodiaDe: "Armadura Lendária +1",
    descricao:
      "Nenhuma armadura de mithril supera uma caixa de encomenda recém-aberta. Concede +10 Vida Máxima, +3 Defesa e Pelo Blindado na 1ª rodada de cada batalha.",
    riscoRecompensa: "Defesa sólida para aguentar emboscadas e o despertar de Don Bigode.",
    bonusAtributos: {
      vidaMaxima: 10,
      defesa: 3,
    },
    escudoInicialTurnos: 2,
  }),
  erva_gato_proibida: new PetiscoReliquia({
    codigo: "erva_gato_proibida",
    nome: "Erva-de-Gato Proibida",
    parodiaDe: "Anel do Berserker / Item Amaldiçoado",
    descricao:
      "Catnip colhido sob lua cheia no muro da esquina: +4 Força e +1 Ponto de Garra Inicial/Máximo, mas -2 Defesa (adrenalina pura!).",
    riscoRecompensa: "Alto risco e explosão no Turno 1: libera Especiais imediatamente com guarda menor.",
    bonusAtributos: {
      forca: 4,
      defesa: -2,
      pontosHabilidadeMaximos: 1,
      pontosHabilidadeIniciais: 1,
    },
  }),
  coleira_guizo_silencioso: new PetiscoReliquia({
    codigo: "coleira_guizo_silencioso",
    nome: "Coleira de Guizo Silencioso",
    parodiaDe: "Botas de Hermes / Acessório de Velocidade",
    descricao:
      "Alguém enfiou algodão no guizo! Concede +3 Velocidade e +3 Furtividade ao esquadrão inteiro para dominar a linha do tempo.",
    riscoRecompensa: "Iniciativa superior e menos sustos no trânsito da Rua das Casas.",
    bonusAtributos: {
      velocidade: 3,
      furtividade: 3,
    },
  }),
  tigela_ouro_dona_lurdes: new PetiscoReliquia({
    codigo: "tigela_ouro_dona_lurdes",
    nome: "Tigela de Ouro da Dona Lurdes",
    parodiaDe: "Cálice Sagrado / Elixir",
    descricao:
      "A lendária tigela de inox sempre cheia da tia dos gatos: +8 Vida Máxima, +3 Inteligência e +8 HP extras ao usar Cochilo da Tarde.",
    riscoRecompensa: "Sustentação impecável para builds de Sacerdote, Mago Negro e Persa.",
    bonusAtributos: {
      vidaMaxima: 8,
      inteligencia: 3,
    },
    curaExtraCochilo: 8,
  }),
  manual_parkour_telhado: new PetiscoReliquia({
    codigo: "manual_parkour_telhado",
    nome: "Manual de Parkour do Telhado",
    parodiaDe: "Tomo Tático / Sinergia de Grupo",
    descricao:
      "Anotações em arranhões de telha: +2 Velocidade, o 1º Reposicionar de cada rodada sai por 0 pts e o Pulo em Bando sobe para 50% do ataque!",
    riscoRecompensa: "Recompensa maestria na formação 2×2 e ataques combinados em fileira.",
    bonusAtributos: {
      velocidade: 2,
    },
    primeiroReposicionarGratis: true,
    bonusFatorApoioEmBando: 0.15,
  }),
};

export const LISTA_PETISCOS_RELIQUIA: readonly PetiscoReliquia[] = Object.values(PETISCOS_RELIQUIA);

export function obterPetiscoReliquiaPorCodigo(codigo: CodigoPetiscoReliquia): PetiscoReliquia {
  return PETISCOS_RELIQUIA[codigo];
}

/**
 * Sorteia `quantidade` (padrão 3) relíquias distintas ainda não adquiridas pelo esquadrão.
 */
export function sortearOpcoesDraft(
  codigosJaAdquiridos: readonly CodigoPetiscoReliquia[],
  quantidade: number = 3,
  geradorAleatorio: GeradorAleatorio = Math.random
): PetiscoReliquia[] {
  const disponiveis = LISTA_PETISCOS_RELIQUIA.filter(
    (reliquia) => !codigosJaAdquiridos.includes(reliquia.codigo)
  );
  const copia = [...disponiveis];
  const escolhidas: PetiscoReliquia[] = [];
  const limite = Math.min(Math.max(1, quantidade), copia.length);

  for (let i = 0; i < limite; i++) {
    const indice = Math.min(copia.length - 1, Math.floor(geradorAleatorio() * copia.length));
    const item = copia.splice(indice, 1)[0];
    if (item) {
      escolhidas.push(item);
    }
  }

  return escolhidas;
}
