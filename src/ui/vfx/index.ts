export {
  ControladorSpritesheet,
  type QuadroSpritesheet,
} from "./ControladorSpritesheet";
export {
  calcularPosicaoAncoraVfx,
  ControladorVfx,
  resolverVfxIdParaBoss,
  resolverVfxIdParaCombo,
  resolverVfxIdParaJob,
  type InstanciaVfxAtiva,
} from "./ControladorVfx";
export { FabricaSvgVfx } from "./FabricaSvgVfx";
export {
  MAX_PARTICULAS_CANVAS,
  MotorParticulasCanvas,
  type ParticulaPixel,
} from "./MotorParticulasCanvas";
export { RenderizadorCutIn } from "./RenderizadorCutIn";
export {
  escalarDuracaoMs,
  mapearSfxEvento,
  SequenciadorCombate,
} from "./SequenciadorCombate";
export type {
  ContextoPalco,
  DadosCutInCombo,
  DadosCutInFinal,
  InfoUnidadePalco,
  NivelShake,
  OpcoesDisparoVfx,
  OpcoesSequenciadorCombate,
  PontoPalco,
  PresetParticulas,
  ResumoExecucaoLote,
  TipoAnimacaoSprite,
  TipoPopupCombate,
  VelocidadeAnimacao,
} from "./VfxTypes";
