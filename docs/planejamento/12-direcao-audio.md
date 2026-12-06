# Módulo 12 — Direção de Áudio (BGM, SFX & Transições Sonoras)

- **Núcleo:** C · Arte, Interface, Espetáculo & Áudio
- **Status:** `EM_PROGRESSO` *(Arquitetura Web Audio API Procedural, `58` SFX e perfis vocais aprovados; reaberto na **Frente L3** para dar **trilhas musicais próprias aos diferentes climas dos 6 minigames** e detalhar as partituras reais antes da codificação)*
- **Versão Alvo:** `v1.0.0`
- **Depende de:** `03-design-minigames.md`, `04-historia-missao-principal.md`, `10-animacoes-combos-vfx.md`, `11-chefe-final-don-bigode.md`
- **Alimenta:** `08-mapa-mundi.md`, `09-tela-batalha.md`, `13-ui-ux-menus-design-system.md`
- **Código Alvo:** `src/ui/audio/*` *(Web Audio API 100% procedural em TypeScript — zero arquivos externos obrigatórios e zero DOM/Audio em `src/domain/`)*

---

## 1. O Que Já Existe Hoje (Baseline)

- `GerenciadorJogo.audioMudo` + `PersistenciaService` já salvam e restauram a preferência de som/mudo do jogador entre sessões (`versao: 1`).
- O jogo segue estética **32-bit / Hi-Bit Pixel Art (PS1/GBA)** com `64/64` assets visuais já somando `24,47 MB` em `public/assets/`, tornando o áudio **100% Web Audio API Procedural** ideal: zero peso extra no deploy do GitHub Pages (`/bolas-de-pelo/`), latência zero, 100% offline-first e zero risco de direitos autorais na apresentação do IFPI.

---

## 2. Decisões Fechadas

### 2.1 Estratégia de Motor de Áudio & Mapa Oficial das `7` BGMs (`CodigoBgm`) *(Decisão 1 Fechada)*

- **Estratégia Oficial (Opção A — 100% Web Audio API Procedural):**
  - Tanto os **SFX (8-bit/16-bit)** quanto as **BGMs (sintetizador chiptune 16-bit multi-canal em TypeScript)** rodam 100% via **Web Audio API** nativa do navegador — zero dependências externas no `package.json`, zero arquivos `.mp3`/`.ogg` inflando o bundle e zero risco de falha de rede ou copyright.
  - **Vantagens diretas sobre os contratos upstream:**
    - **Sincronização matemática exata (`03`):** `bgm_serenata_telhado` compartilha o mesmo BPM/relógio da partitura determinística de 24–28 notas de `SerenataTelhadoMinigame`.
    - **Modulação dinâmica em tempo real (`01` / `10`):** em batalhas comuns, o sintetizador alterna timbre/filtro entre **Dia ↔ Noite** no mesmo compasso (sem reiniciar a faixa) e acelera sutilmente na **Hora da Ração**.
    - **Cortes secos *sample-accurate* (`11`):** transições de Fase 2 de Don Bigode e o corte de `sfx_record_scratch` + `250ms` de silêncio absoluto do Epílogo executam com precisão de milissegundo.
- **Catálogo Fechado das `7` Trilhas Musicais (`CodigoBgm`):**

| `CodigoBgm` | Onde Toca | Identidade Musical (Hi-Bit 16-bit) & Regras Dinâmicas |
| :--- | :--- | :--- |
| `bgm_mapa_bairro` | Tela Título, Mapa-Múndi (`exploracao_bairro`), Prólogo (Varanda/Taverna), Menus | Alegre e aconchegante (*Yo-kai Watch* / cidadezinha JRPG). **Sem variação Dia/Noite** (Mapa-Múndi não tem ciclo Dia/Noite — contrato `06`/`08`). |
| `bgm_batalha_comum` | Atos I–IV, Duelo, Desafios 1–4, Multiplayer, Side Quest do Varal (`05`) | Enérgico e ágil (*FF / Chrono Trigger*). **Reage a Dia ↔ Noite** no mesmo compasso (timbre solar brilhante ↔ filtro/arpejo noturno misterioso) e **acelera `+8%` BPM** quando ativa a **Hora da Ração**. |
| `bgm_minigame_geral` | 5 Minigames arcade (`mini_corrida_latas`, `mini_treino_malhado`, `mini_vigilia_soneca`, `mini_rebatida_beco`, `mini_pesca_corrego`) | Ritmado/brincalhão estilo *Yakuza* arcade; ativa camada extra de energia durante *Arrancada Felina* / *Combo Fever*. |
| `bgm_serenata_telhado` | `mini_serenata_telhado` (`~32s`) | Balada dramática parodiando *Baka Mitai*, sincronizada às 24–28 notas determinísticas do Karaoke felino; ganha camada melódica de clímax no **Modo Paixão Felina**. |
| `bgm_chefe_fase1` | Ato V contra Don Bigode — Fase 1 (entra após a oferta *"Metade do Quarteirão"*) | Pomposo/teatral (paródia de chefe de castelo). Sofre corte seco em `t=0ms` na transição para Fase 2 (`11`). |
| `bgm_chefe_fase2` | Don Bigode — Fase 2 (Ato V pós-modal VIP e desde a Rodada 1 no Desafio 5) | Frenético, órgão/coral 16-bit épico (*NieR* / *FFVI*). Sofre corte seco por `sfx_record_scratch` no Epílogo do Ato V (`11`). |
| `bgm_epilogo_cozinha` | Epílogo (a partir da Batida 2, após `250ms` silêncio + `sfx_porta_creeak` + `sfx_passos_crianca`) & Créditos | Fofa, quentinha e alegre de cozinha/vitória (macarrão com sardinha + *Festa do Portão* + *"Elenco Real de Quatro Patas"*). |

- **Derrota (*Fuga pra Varanda* — `04`):** sem 8ª BGM; dispara um jingle cômico curto de SFX e retoma `bgm_mapa_bairro` ao voltar para a varanda do Rei Ronrom I.

---

### 2.2 Catálogo Unificado de `58` SFX (`CodigoSfx`), Perfis Vocais dos `19` NPCs & Anti-Clipping *(Decisão 2 Fechada)*

- **Catálogo Fechado de `58` SFX (`CodigoSfx` — 100% Web Audio API Procedural):** preserva integralmente os `45` IDs congelados pelos Módulos `03`, `06`, `10` e `11` e fecha os `13` IDs de UI, Side Quests, *Foreshadowing*, Chrono e *Hora da Ração*:

| Grupo | Qtd | IDs Oficiais (`CodigoSfx`) |
| :--- | :-: | :--- |
| **Combate, Combos & VFX (`10` — congelado)** | `20` | `sfx_ataque_arranhao`, `sfx_critico_impacto`, `sfx_esquiva_whoosh`, `sfx_tampa_clang`, `sfx_escudo_quebrado`, `sfx_afiar_garras`, `sfx_cochilo_ronrono`, `sfx_especial_corte`, `sfx_especial_lata_sonica`, `sfx_especial_magia`, `sfx_cura_sache`, `sfx_susto_miado`, `sfx_inversao_flanco`, `sfx_peso_pesado`, `sfx_combo_cutin`, `sfx_combo_impacto`, `sfx_combo_final_fanfarra`, `sfx_turno_dia_noite`, `sfx_troca_lente`, `sfx_vitoria_fanfarra` *(**suprimido no Ato V contra Don Bigode** para preservar acorde suspenso + `sfx_record_scratch` do Epílogo `11`; toca normalmente no Desafio 5 e demais lutas)* |
| **Chefe Final VIP & Epílogo (`11`/`06` — congelado)** | `10` | `sfx_chefe_carga`, `sfx_miado_chefao`, `sfx_selo_quebrado`, `sfx_fase2_despertar`, `sfx_miado_rei_furioso`, `sfx_record_scratch`, `sfx_porta_creeak`, `sfx_passos_crianca`, `sfx_brilho_sardinha`, `sfx_latido_chrono_feliz` |
| **Minigames (`03` — congelado)** | `15` | `sfx_mini_start`, `sfx_mini_hit_bom`, `sfx_mini_hit_perfeito`, `sfx_mini_erro`, `sfx_mini_combo_fever`, `sfx_mini_rank_b`, `sfx_mini_rank_a`, `sfx_mini_rank_s`, `sfx_buzina_susto`, `sfx_peso_pose`, `sfx_ronco_sono`, `sfx_homerun_patada`, `sfx_vizinho_xo`, `sfx_respingo_agua`, `sfx_peixe_fisgado` |
| **UI, Mapa, Exceções POO & Derrota** | `5` | `sfx_ui_clique`, `sfx_ui_confirmar`, `sfx_ui_cancelar`, `sfx_ui_erro_dominio` *(toasts das 7 subclasses de `DominioError`)*, `sfx_derrota_fuga` *(jingle cômico descendente na Fuga pra Varanda / derrota)* |
| **Missões Secundárias (`05`)** | `2` | `sfx_missao_aceita`, `sfx_missao_concluida` *(Entrega Imediata + desbloqueio de Títulos)* |
| ***Foreshadowing* Atos I–IV (`04`)** | `4` | `sfx_foreshadow_lata_abrindo` *(Vitória Ato I)*, `sfx_foreshadow_aroma_cozinha` *(Vitória Ato II)*, `sfx_foreshadow_colher_prato` *(Vitória Ato III)*, `sfx_foreshadow_interruptor` *(Vitória Ato IV)* |
| **Eventos de Arena** | `2` | `sfx_latido_chrono` *(latido dramático nas rodadas pares de Dia em `QuintalDoCachorro`, distinto de `sfx_latido_chrono_feliz`)*, `sfx_hora_da_racao` *(sino/pote metálico ao ativar Hora da Ração)* |

- **Perfis de "Blip" Vocal dos `19` NPCs + Narrador (`tocarBlipNpc(npcId?, expressao?)`):**
  - Disparado a cada `2–3` caracteres visíveis na máquina de escrever da Caixa de Diálogo (`13`), ignorando espaços e pontuação, com micro-variação de pitch `±6%` para evitar fadiga auditiva.

| `PerfilVozNpc` | Timbre Sintetizado (Web Audio) | NPCs Mapeados (`19` oficiais de `06`) |
| :--- | :--- | :--- |
| `soberano_grave` | Onda quadrada filtrada grave (`145–185 Hz`) | `npc_don_bigode` *(sobe pressão/harmônico em `furia`)*, `npc_capitao_lata`, `npc_general_pacoca`, `npc_mestre_malhado` |
| `anciao_calmo` | Triângulo quente com vibrato leve (`210–250 Hz`) | `npc_rei_ronrom`, `npc_dona_lurdes`, `npc_thorfinn` *(cadência sonolenta)* |
| `acolhedor_agudo` | Seno/triângulo cristalino alegre (`390–540 Hz`) | `npc_dona_mimi`, `npc_tifa`, `npc_dono` *(A Criança — tom infantil mais agudo)* |
| `edgy_dramatico` | Dente-de-serra suave com pitch-bend descendente (`250–310 Hz`) | `npc_sombra_veludo`, `npc_gatinho`, `npc_querem`, `npc_bolinha` |
| `timido_agudo` | Seno curtinho e delicado (`510–570 Hz`) | `npc_homura` |
| `canino_latido` | Pulso curto estilo *"arf"* 8-bit (`190→280 Hz`) | `npc_chrono`, `npc_bill`, `npc_bell` *(mais agudinho e saltitante)* |
| `slime_gelatinoso` | Glissando borbulhante ascendente *"blup!"* (`300→620 Hz`) | `npc_slime_felino` *(easter egg DQ5)* |
| `narrador_neutro` | Clique suave de máquina de escrever JRPG (`320 Hz`) | Narrador Épico (`npcId` ausente) |

- **Proteção Anti-Clipping & Integração com Velocidades do `SequenciadorCombate` (`10`):**
  - **Master Bus com `DynamicsCompressorNode` (limiter suave):** garante zero distorção/clipping quando BGM + Combos + SFX coincidem.
  - **Debounce & Polifonia Controlada:** janela mínima de `45ms` por `sfxId` (`65ms` em blips vocais) e teto de **máximo `6` SFX simultâneos**, respeitando prioridade **`boss_vip > combo > combate > ui/blip`**.
  - **Reação às velocidades (`1x` / `2x` / `Instantâneo`):**
    - `1x`: reprodução integral nos timestamps exatos de `10`.
    - `2x`: toca normalmente preservando o pitch original *(sem efeito "esquilo")*, apenas encurtando envelopes/caudas longas em `~20%`.
    - `Instantâneo`: colapsa o lote para tocar **no máximo 1 SFX de maior prioridade** (zero metralhadora sonora!), preservando intactos a transição modal da Fase 2 de Don Bigode e o corte do Epílogo.

### 2.3 UX de Controles de Volume, Autoplay (`AudioContext`), Persistência & Coreografia de Transições *(Decisão 3 Fechada)*

- **Controle de Volume & Barra Superior (`13` / `09` — Opção A aprovada):**
  - Na barra superior persistente, ocupa **1 controle compacto**: clique direto alterna **`Som ↔ Mudo`** instantaneamente (atalho de teclado **`M`** fora de campos de texto), com botão discreto ao lado abrindo um **mini-popover** contendo 2 sliders independentes:
    - **Música (`BGM`):** `0%–100%` (padrão **`65%`**).
    - **Efeitos (`SFX` & Blips):** `0%–100%` (padrão **`85%`**).
  - **Persistência Retrocompatível (`src/application/PersistenciaService.ts` — `versao: 1`):**
    - Mantém `audioMudo: boolean` intacto em `EstadoSalvoJogo` e `GerenciadorJogo`.
    - Adiciona dois campos opcionais retrocompatíveis: `volumeMusica?: number` (`0..1`, fallback `0.65`) e `volumeSfx?: number` (`0..1`, fallback `0.85`), garantindo 100% de compatibilidade com saves antigos e todos os testes existentes.
- **Desbloqueio Seguro de `AudioContext` (Autoplay) & Ciclo de Vida da Aba:**
  - **Inicialização *Lazy*:** `AudioContext` só é instanciado/retomado (`resume()`) no **primeiro gesto real do usuário** (`pointerdown` ou `keydown` com `{ once: true, passive: true }`), eliminando warnings de autoplay no console.
  - **Intenção Pendente (`_bgmPendente`):** se a Tela Título chamar `tocarBgm("bgm_mapa_bairro")` antes do 1º gesto, o serviço memoriza o ID e inicia com *fade-in* suave (`250ms`) no instante da primeira interação (respeitando `audioMudo`).
  - **Auto-Pausa ao Trocar de Aba (`visibilitychange`):** quando `document.hidden === true`, aplica *fade-out* (`150ms`) e chama `ctx.suspend()`; ao retornar à aba (se `!mudo`), retoma suavemente com `ctx.resume()` + *fade-in* (`200ms`).
  - **Degradação Silenciosa:** em ambientes sem `AudioContext` (Node/Vitest ou navegadores restritos), opera em modo no-op seguro sem lançar exceções.
- **Coreografia de Transições Sonoras & *Ducking* Dinâmico:**
  - **Trocas normais de tela (Mapa ↔ Batalha ↔ Minigame):** *fade-out* `300ms` → *fade-in* `250ms` via rampas Web Audio (zero clique digital).
  - **Modulação Dia ↔ Noite em `bgm_batalha_comum` (`01` / `10`):** transição contínua (`550–650ms`, sincronizada ao filtro visual) no **mesmo compasso** (sem reiniciar a faixa), modulando `BiquadFilterNode` (`Dia` brilhante `8000 Hz` ↔ `Noite` misterioso `2200 Hz` + troca de arpejo) + `sfx_turno_dia_noite`. *(Nunca aplicada a `bgm_mapa_bairro`, pois o Mapa-Múndi `06`/`08` não possui ciclo Dia/Noite.)*
  - **Hora da Ração (`01` / `10`):** dispara `sfx_hora_da_racao` e acelera `bgm_batalha_comum` em **`+8%` BPM** sem interromper o compasso.
  - **Karaoke `bgm_serenata_telhado` (`03`):** sincronizada no `t=0ms` da partitura; **Modo Paixão Felina** liga camada harmônica extra; `sfx_vizinho_xo` aplica apenas micro-*ducking* (`250ms`) sem interromper a faixa.
  - ***Ducking* Automático da BGM:** reduz BGM para **`45%`** (`80ms` descida / `300ms` retorno) em Cut-ins de Combo, Fanfarras e Modal VIP; reduz para **`70%`** durante caixas de diálogo (`SessaoDialogo`) mantendo os blips vocais dos 19 NPCs sempre nítidos.
  - **Cortes Secos VIP de Don Bigode (`11` — *sample-accurate*):**
    - *Transição Fase 1 → Fase 2 (`<= 50%` HP no Ato V):* `t=0ms` corte seco em `bgm_chefe_fase1` (`15ms` anti-pop) + `sfx_selo_quebrado` → `t=130ms` `sfx_fase2_despertar` → `t=700ms` modal VIP sobre silêncio tenso → confirmação dispara `bgm_chefe_fase2` imediato (`60ms`).
    - *Derrota no Ato V → Epílogo (`EPILOGO_DONO_CAMPANHA`):* golpe letal toca `sfx_combo_final_fanfarra` (**`sfx_vitoria_fanfarra` suprimido!**) → Batida 1 entra em **acorde final dramático sustentado** → Batida 2 dispara **`sfx_record_scratch`** + corte seco + **`250ms` de silêncio absoluto** → **`sfx_porta_creeak`** + **`sfx_passos_crianca`** → entra **`bgm_epilogo_cozinha`** (`fade-in 200ms`) → Batida 3 `sfx_brilho_sardinha` → Batida 4 (`5/5`) `sfx_latido_chrono_feliz`.
    - *Desafio 5 (`despertar_rei_demonio`, `iniciarEmFase2: true`):* entra direto em `bgm_chefe_fase2` na Rodada 1 e toca `sfx_vitoria_fanfarra` normalmente ao vencer (sem Epílogo).

### 2.4 Arquitetura POO/UI (`src/ui/audio/*`), Contrato de `AudioService`, Testes & Handoffs Finais *(Decisão 4 Fechada)*

- **Separação Estrita POO (`src/domain/` — Zero DOM/Audio):**
  - `src/domain/` **nunca** importa `src/ui/audio/*` nem `AudioContext`; o domínio segue emitindo apenas metadados puros (`sfxId`, `PeriodoDia`, `EventoCombate`, `EventoMinigame`, `FalaDialogo`).
  - `public/assets/manifest.json` permanece intacto (`64/64` assets visuais finais, zero arquivos de áudio externos e zero dependências runtime no `package.json`).
- **Arquitetura em `src/ui/audio/` (`5` módulos enxutos em TypeScript estrito, `_nomeAtributo`):**
  1. **`src/ui/audio/AudioTypes.ts`:** uniões fechadas `CodigoBgm` (`7`), `CodigoSfx` (`58`), `PerfilVozNpc` (`8` = `7` arquétipos + `narrador_neutro`), `PrioridadeSfx` (`"boss_vip" | "combo" | "combate" | "ui"`), `ModoParadaBgm` (`"fade" | "corte_seco" | "acorde_suspenso"`), `EstadoAudioSnapshot` e interface **`IControladorAudio`** (injeção de dependência + `AudioServiceNulo` em testes).
  2. **`src/ui/audio/CatalogoAudio.ts`:** receitas declarativas puras (zero Web Audio!) dos **`58` SFX**, das **`7` partituras chiptune 16-bit** (BPM, canais melodia/harmonia/baixo/percussão e camadas Dia↔Noite / *Modo Paixão* / *Fever*) e do mapa tipado exaustivo `Record<CodigoNpc, PerfilVozNpc>` dos **`19` NPCs**.
  3. **`src/ui/audio/SintetizadorSfx.ts`:** executa receitas de SFX + blips vocais (`±6%` pitch) sobre o `sfxBus`, aplicando debounce (`45ms`/`65ms`), teto de `6` vozes simultâneas por prioridade e encurtamento de cauda em `2x` (`~20%`, preservando pitch).
  4. **`src/ui/audio/SequenciadorBgm.ts`:** motor *lookahead* leve (`setInterval` `25ms` agendando `100ms` à frente em `AudioContext.currentTime` — sem jitter de frame), suportando loop contínuo, modulação Dia↔Noite via `BiquadFilterNode` no mesmo compasso, `+8%` BPM na *Hora da Ração*, camada *Modo Paixão/Fever*, `acorde_suspenso` e `corte_seco` (`15ms` anti-pop).
  5. **`src/ui/audio/AudioService.ts` (+ `AudioServiceNulo`):** fachada principal implementando `IControladorAudio` com grafo `BgmBus + SfxBus → DynamicsCompressorNode → destination`, desbloqueio lazy (`pointerdown`/`keydown` `{ once: true }`), `visibilitychange` e sincronização com `GerenciadorJogo`.
- **Contrato Público Completo de `IControladorAudio` / `AudioService`:**
  - *Ciclo & BGM:* `desbloquearComGesto()`, `tocarBgm(id, { imediato? })`, `pararBgm(modo?)`, `definirPeriodo(dia | noite)` *(modula apenas `bgm_batalha_comum`)*, `definirHoraDaRacao(ativa)`, `definirCamadaEspecial(ativa)` *(Modo Paixão / Fever)*, `aplicarDucking("nenhum" | "dialogo" | "destaque")`.
  - *SFX & Vozes:* `tocarSfx(id, { velocidade? })`, `tocarLoteInstantaneo(ids)` *(colapsa para 1 único SFX de maior prioridade no modo `Instantâneo`)*, `tocarBlipNpc(npcId?, expressao?)`.
  - *Mixer & Estado:* `alternarMudo()`, `definirMudo(mudo)`, `definirVolumeMusica(v)`, `definirVolumeSfx(v)`, `obterEstado(): EstadoAudioSnapshot`, `destruir()`.
- **Persistência (`src/application/PersistenciaService.ts` + `GerenciadorJogo.ts` — retrocompatível `versao: 1`):**
  - Adicionar campos opcionais `volumeMusica?: number` (default `0.65`) e `volumeSfx?: number` (default `0.85`) em `EstadoSalvoJogo` e getters/setters correspondentes em `GerenciadorJogo`, com clamping defensivo `[0, 1]` em `carregar()`.
- **Resumo de Handoffs Fechados:**
  - **`08` (Mapa-Múndi):** `bgm_mapa_bairro` sem modulação Dia/Noite + `sfx_ui_clique`/`sfx_ui_confirmar` nos pins + `sfx_missao_aceita`/`sfx_missao_concluida` nas 5 Side Quests.
  - **`09` (Tela de Batalha):** pluga `SequenciadorCombate.onSfx` ao `AudioService` (respeitando `1x/2x/Instantâneo`), aciona `definirPeriodo` e `definirHoraDaRacao`, suprime `sfx_vitoria_fanfarra` no Ato V contra Don Bigode e executa o Cue Sheet VIP (`11`) na Fase 2 e no Epílogo.
  - **`13` (UI/UX & Menus):** botão compacto `Som/Mudo` (atalho `M`) + mini-popover `Música`/`Efeitos` na barra superior persistente, `sfx_ui_erro_dominio` no sistema global de Toasts das 7 exceções `DominioError`, e `tocarBlipNpc` + `aplicarDucking("dialogo")` na Caixa de Diálogo JRPG.
  - **`15` (Governança POO & QA):** cobertura Vitest sem DOM validando: (1) integridade exaustiva de `CatalogoAudio` (`7/7` BGMs, `58/58` SFX, `19/19` NPCs com `PerfilVozNpc`); (2) `AudioService` em ambiente Node/mock (`_bgmPendente`, `tocarLoteInstantaneo`, `definirPeriodo` ignorando `bgm_mapa_bairro`, throttle e `alternarMudo`); (3) retrocompatibilidade e clamping `[0, 1]` de `volumeMusica`/`volumeSfx` em `PersistenciaService` (`versao: 1`) e `GerenciadorJogo`.

---

## 3. Decisões Pendentes para Chat Focado

- [x] **Estratégia de BGM & Mapa das `7` trilhas (`CodigoBgm`):** fechada em `2.1` (Opção A — 100% Web Audio API Procedural Chiptune 16-bit + 7 faixas oficiais com modulação Dia↔Noite e aceleração na *Hora da Ração* em `bgm_batalha_comum`).
- [x] **Catálogo completo de SFX (`CodigoSfx`), perfis de "blip" vocal dos 19 NPCs & proteção anti-clipping em `2x` / `Instantâneo`:** fechada em `2.2` (`58` SFX oficiais, `7` perfis vocais + narrador, `DynamicsCompressorNode`, debounce `45/65ms`, teto de `6` vozes simultâneas e colapso em `Instantâneo`).
- [x] **Controle de Volume (`Som/Mudo` + mixer `Música`/`Efeitos`), persistência, desbloqueio seguro de `AudioContext` e coreografia de transições:** fechada em `2.3` (Opção A + `volumeMusica`/`volumeSfx` opcionais em `versao: 1`, desbloqueio lazy, `visibilitychange`, *ducking* `45%/70%` e cortes secos de Don Bigode/Epílogo).
- [x] **Arquitetura POO/UI (`src/ui/audio/*`), contrato de `AudioService`, testes sem DOM e handoffs finais (`08`, `09`, `13`, `15`):** fechada em `2.4` (`5` módulos em `src/ui/audio/`, `IControladorAudio` + `AudioServiceNulo`, *lookahead* sem jitter, zero DOM em `src/domain/` e plano de testes Vitest).

### 3.1 Frente L3 (Onda 3.5 — Pós-Revisão Geral): Trilhas Dedicadas dos Minigames & Curadoria das Partituras

> Aberta porque agrupar 5 minigames de climas opostos (*Corrida*, *Academia*, *Soneca no Sol*, *Rebatida* e *Pesca*) numa única `bgm_minigame_geral` enfraquece a identidade de cada minigame — e porque nenhuma trilha foi ainda especificada ao nível de progressão harmônica/melódica real.

- [ ] **Passo L3.1 — Mapa Expandido de `CodigoBgm` para os 6 Minigames:** desmembrar `bgm_minigame_geral` por clima musical (ex.: arcade frenético para *Corrida/Rebatida*, rock/funk maromba para *Treino do Malhado*, acalanto ensolarado/cômico para *Vigília da Soneca*, espreita aquática/cabo-de-guerra para *Pesca no Córrego*, mantendo `bgm_serenata_telhado` exclusiva do Karaoke) e sincronizar os novos IDs com `03` e `00-INDICE-MESTRE.md`.
- [ ] **Passo L3.2 — Direção Melódica & Estrutura de Compassos de Todas as BGMs:** documentar tom, escala, BPM exato, duração do loop em compassos, instrumentação dos 4 canais chiptune 16-bit e variações dinâmicas (*Dia↔Noite*, *Hora da Ração*, *Fever/Modo Paixão*) para orientar a implementação fiel em `CatalogoAudio.ts` (+ opcionalmente gerar um mini-player HTML de audição prévia no navegador se desejar validar no ouvido antes de fechar!).

---

## 4. Critério de Pronto (DoD)

- [x] Catálogo fechado de `7` BGMs e `58` SFX sincronizado com `03`, `04`, `05`, `06`, `10` e `11`.
- [x] Contrato completo de `AudioService` definido (`tocarSfx`, `tocarLoteInstantaneo`, `tocarBgm`, `pararBgm`, `alternarMudo`, `definirVolumeMusica`, `definirVolumeSfx`, `definirPeriodo`, `definirHoraDaRacao`, `definirCamadaEspecial`, `aplicarDucking`, `tocarBlipNpc`, `obterEstado`, `destruir`).
- [x] Status atualizado para `APROVADO` em `00-INDICE-MESTRE.md`.
