export {
  JOBS_GATO,
  LISTA_JOBS_GATO,
  ELENCO_DEMO_PADRAO,
  obterMetadadosJob,
  criarGato,
  obterCodigoJobDoGato,
  serializarGato,
  type CodigoJobGato,
  type MetadadosJobGato,
  type DadosCadastroGato,
  type DadosGatoPersistido,
} from "./FabricaGatos";
export {
  PersistenciaService,
  ArmazenamentoMemoria,
  type ArmazenamentoChaveValor,
  type EstadoSalvoJogo,
} from "./PersistenciaService";
export {
  CanalLocal,
  ContadorVotosVizinhanca,
  type CanalPartida,
  type MensagemCanalPartida,
  type OuvinteCanalPartida,
  type PapelParticipante,
  type ParticipanteSala,
} from "./CanalPartida";
export {
  GerenciadorJogo,
  type OpcoesGerenciadorJogo,
  type OpcoesDueloPorId,
  type OpcoesMultiplayerPorId,
} from "./GerenciadorJogo";
