import type { GerenciadorJogo } from "../../application/GerenciadorJogo";
import type { Gato } from "../../domain/entities/Gato";
import type { CodigoMinigame } from "../../domain/minigames";
import type { ModoCampanhaCidade } from "../../domain/modes";
import type { LentePercepcao, PeriodoDia } from "../../domain/types/CombateTypes";
import type { AudioService } from "../audio/AudioService";
import type { BatalhaView } from "../battle/BatalhaView";
import type { RotaApp } from "../components/DomUtils";
import type { ToastService } from "../components/ToastService";
import type { MapaBairroView } from "../map/MapaBairroView";

export type SessaoSubtela = "menu" | "mapa" | "batalha" | "minigame";

/**
 * Contrato de fachada fornecido por `AppShell` aos seus subcontroladores de fluxo
 * (`ControladorCampanhaUI` e `ControladorPartidasLivresUI`), mantendo baixo acoplamento
 * e protegendo montagens assíncronas (dynamic import) via token de navegação.
 */
export interface ContextoShellUI {
  readonly jogo: GerenciadorJogo;
  readonly audio: AudioService;
  readonly toast: ToastService;
  readonly main: HTMLElement;
  readonly obterLente: () => LentePercepcao;
  readonly alternarLente: () => void;
  readonly definirPeriodoDocumento: (periodo: PeriodoDia) => void;
  readonly obterCampanhaAtiva: () => ModoCampanhaCidade | null;
  readonly definirCampanhaAtiva: (campanha: ModoCampanhaCidade | null) => void;
  readonly prepararSubtela: (subtela: SessaoSubtela, rota?: RotaApp) => number;
  readonly tokenAindaValido: (token: number) => boolean;
  readonly registrarCleanup: (cleanup: () => void) => void;
  readonly registrarMapaAtual: (mapa: MapaBairroView | null) => void;
  readonly obterMapaAtual: () => MapaBairroView | null;
  readonly registrarBatalhaAtual: (batalha: BatalhaView | null) => void;
  readonly navegarPara: (rota: RotaApp) => Promise<void>;
  readonly renderizarRotaMenu: (rota: RotaApp) => Promise<void>;
  readonly iniciarMinigame: (
    id: CodigoMinigame,
    protagonista: Gato,
    naCampanha: boolean
  ) => Promise<void>;
}
