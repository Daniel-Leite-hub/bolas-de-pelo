# Módulo 12 — Direção de Áudio (BGM, SFX & Transições Sonoras)

- **Núcleo:** C · Arte, Interface, Espetáculo & Áudio
- **Status:** `APROVADO` *(Arquitetura Web Audio API Procedural, `58` SFX, perfis vocais e **Frente L3 — `11` `CodigoBgm` `1:1` com os `6` climas de minigame + direção melódica, progressões harmônicas, compassos e `4` canais chiptune 16-bit** 100% fechados)*
- **Versão Alvo:** `v1.0.0`
- **Depende de:** `03-design-minigames.md`, `04-historia-missao-principal.md`, `10-animacoes-combos-vfx.md`, `11-chefe-final-don-bigode.md`
- **Alimenta:** `08-mapa-mundi.md`, `09-tela-batalha.md`, `13-ui-ux-menus-design-system.md`
- **Código Alvo:** `src/ui/audio/*` *(Web Audio API 100% procedural em TypeScript — zero arquivos externos obrigatórios e zero DOM/Audio em `src/domain/`)*

---

## 1. O Que Já Existe Hoje (Baseline)

- `GerenciadorJogo.audioMudo` + `PersistenciaService` já salvam e restauram a preferência de som/mudo do jogador entre sessões (`versao: 1`).
- O jogo segue estética **32-bit / Hi-Bit Pixel Art (PS1/GBA)** com `133/133` assets visuais já somando `38,28 MB` em `public/assets/`, tornando o áudio **100% Web Audio API Procedural** ideal: zero peso extra no deploy do GitHub Pages (`/bolas-de-pelo/`), latência zero, 100% offline-first e zero risco de direitos autorais na apresentação do IFPI.

---

## 2. Decisões Fechadas

### 2.1 Estratégia de Motor de Áudio, Mapa Oficial das `11` BGMs (`CodigoBgm`) & Direção Melódica das Partituras *(Decisão 1 + Frente L3 Fechadas)*

- **Estratégia Oficial (Opção A — 100% Web Audio API Procedural):**
  - Tanto os **SFX (8-bit/16-bit)** quanto as **BGMs (sintetizador chiptune 16-bit multi-canal em TypeScript)** rodam 100% via **Web Audio API** nativa do navegador — zero dependências externas no `package.json`, zero arquivos `.mp3`/`.ogg` inflando o bundle e zero risco de falha de rede ou copyright.
  - **Vantagens diretas sobre os contratos upstream:**
    - **Sincronização matemática exata (`03`):** `bgm_serenata_telhado` opera em **`90 BPM` (`4/4`) × `12` compassos = `32,0s` cravados** (`1ª metade = 0–16s`, `2ª metade = 16–32s`), compartilhando o mesmo relógio da partitura determinística de `24–28` notas de `SerenataTelhadoMinigame`.
    - **Modulação dinâmica em tempo real (`01` / `10`):** em batalhas comuns, o sintetizador alterna timbre/filtro entre **Dia ↔ Noite** no mesmo compasso (sem reiniciar a faixa) e acelera `+8%` BPM na **Hora da Ração**.
    - **Viradas dinâmicas nos `6` Minigames (`03` / `L3`):** o antigo `bgm_minigame_geral` foi desmembrado **`1:1`** nos **`6` climas `climaMusicalL3`** já calibrados em `manifest.json["minigames"]["stageLayouts"]`, todos reutilizando o mesmo gancho `definirCamadaEspecial(ativa)` de `IControladorAudio`.
    - **Cortes secos *sample-accurate* (`11`):** transições de Fase 2 de Don Bigode e o corte de `sfx_record_scratch` + `250ms` de silêncio absoluto do Epílogo executam com precisão de milissegundo.

- **Catálogo Fechado das `11` Trilhas Musicais (`CodigoBgm` — `5` Núcleo + `6` Minigames `1:1`):**

| `CodigoBgm` | Onde Toca (`climaMusicalL3`) | Tom / Escala | BPM | Compassos (`Loop`) | Identidade Musical (Hi-Bit 16-bit) & Regras Dinâmicas |
| :--- | :--- | :--- | :-: | :-: | :--- |
| `bgm_mapa_bairro` | Tela Título, Mapa-Múndi (`exploracao_bairro`), Prólogo (Varanda/Taverna), Menus | **Fá Maior** (`F`) | `114` | `16` (`~33,7s`) | Alegre e aconchegante (*Yo-kai Watch* / cidadezinha JRPG, swing leve). **Sem variação Dia/Noite** (Mapa-Múndi não tem ciclo Dia/Noite — contrato `06`/`08`). |
| `bgm_batalha_comum` | Atos I–IV, Duelo, Desafios 1–4, Multiplayer, Side Quest do Varal (`05`) | **Mi Menor / Dórico** (`Em`) | `138` | `16` (`~27,8s`) | Enérgico e ágil (*FF / Chrono Trigger*). **Reage a Dia ↔ Noite** no mesmo compasso (`8000 Hz` ↔ `2200 Hz` + troca de padrão `Ch2`) e **acelera `+8%` BPM** (`~149 BPM`) na **Hora da Ração**. |
| `bgm_mini_corrida` | `mini_corrida_latas` (`corrida_arcade`, `30s`) | **Dó Maior / Mixolídio** (`C`) | `152` | `8` (`~12,6s`) | Arcade *Ska/Run* acelerado de calçada (*Can Quest*). **`CamadaEspecial` (*Arrancada Felina `2×`*):** arpejo turbo `16th` + **`+6%` BPM** (`~161`). |
| `bgm_mini_academia` | `mini_treino_malhado` (`academia_maromba`, `30s`) | **Lá Menor / Dórico** (`Am`) | `128` | `8` (**`15,0s` exatos** · `2×` nos `30s`) | Synth-Rock/Funk maromba anos 80 (*RIZAP*) com pulso firme pra cadência. **`CamadaEspecial` (*últimos `4s` NO PAIN, NO SACHÊ!*):** riff dobrado + rufada `16th` + **`+10%` BPM** (`~141`). |
| `bgm_mini_soneca` | `mini_vigilia_soneca` (`soneca_solar`, `30s`) | **Mi♭ Maior** (`Eb`) | `96` | `8` (**`20,0s` exatos**) | Bossa/acalanto solar cômico de tarde preguiçosa (*"música de rede"*). **`CamadaEspecial` (*Alerta `< 35%` — pálpebras pesando*):** filtro *low-pass* `1400 Hz` + arpejo hipnótico + **`-6%` BPM** (`~90`). |
| `bgm_mini_rebatida` | `mini_rebatida_beco` (`rebatida_arcade`, `~30s` / `8` bolas) | **Si♭ Maior** (`Bb`) | `132` | `8` (`~14,5s`) | Groove de estádio/beisebol retrô (*Batting Center*), com pausas respirando para leitura de trajetória. **`CamadaEspecial` (*Combo Fever `≥ 3`*):** arpejo triunfante de órgão + percussão de torcida. |
| `bgm_serenata_telhado` | `mini_serenata_telhado` (`serenata_baka_mitai`, **`32,0s`**) | **Mi Menor / Sol Maior** (`Em`) | **`90`** | **`12` (`32,0s` cravados!)** | Balada dramática paródia *Baka Mitai*, sincronizada `1:1` às `24–28` notas (`1ª metade = comp. 1–6 / 0–16s`; `2ª metade = comp. 7–12 / 16–32s`). **`CamadaEspecial` (*Modo Paixão Felina*):** *strings* agudas + contramelodia. |
| `bgm_mini_pesca` | `mini_pesca_corrego` (`pesca_espreita`, `35s`) | **Lá Dórico / Pentatônica** (`Am`) | `108` | `8` (`~17,8s`) | Espreita noturna minimalista à beira d'água (`20 cm`), deixando espaço acústico pras fintas/ondulações. **`CamadaEspecial` (*Micro Cabo-de-Guerra `4s`*):** liga `Ch4` frenético + baixo galopante + **`+15%` BPM** (`~124`). |
| `bgm_chefe_fase1` | Ato V contra Don Bigode — Fase 1 (entra após *"Metade do Quarteirão"*) | **Ré Menor Harmônica** (`Dm`) | `124` | `16` (`~31,0s`) | Marcha pomposa/teatral (paródia de chefe de castelo *DQ/Castlevania*). Sofre `corte_seco` (`15ms` anti-pop) em `t=0ms` na transição para Fase 2 (`11`). |
| `bgm_chefe_fase2` | Don Bigode — Fase 2 (Ato V pós-modal VIP e Rodada 1 no Desafio 5) | **Ré Menor / Frígio** (`Dm`) | `160` | `16` (**`24,0s` exatos**) | Órgão/coral 16-bit frenético (*NieR / FFVI*) no mesmo centro tonal `D` da Fase 1. Suporta `acorde_suspenso` (Batida 1 do Epílogo) e `corte_seco` em `sfx_record_scratch` (`11`). |
| `bgm_epilogo_cozinha` | Epílogo (Batida 2+, após `250ms` silêncio + `sfx_porta_creeak` + `sfx_passos_crianca`) & Créditos | **Sol Maior** (`G`) | `118` | `16` (`~32,5s`) | Fofa, quentinha e alegre de cozinha/vitória (macarrão com sardinha + *Festa do Portão* + *"Elenco Real de Quatro Patas"*), contraste solar imediato após o `Dm` de Don Bigode. |

- **Direção Melódica, Progressões Harmônicas & Instrumentação dos `4` Canais Chiptune 16-bit *(Passo L3.2)*:**
  - **Grade Uniforme de Sequenciamento:** todas as `11` partituras operam em **`4/4` com `16` passos (semicolcheias) por compasso** (`8`, `12` ou `16` compassos) sobre **`4` canais fixos** (`Ch1 Melodia Principal` · `Ch2 Harmonia/Contramelodia/Arpejo` · `Ch3 Baixo` · `Ch4 Percussão/Ruído`), mantendo `SequenciadorBgm.ts` enxuto e determinístico.
  - **`bgm_mapa_bairro` (`F`, `114 BPM`, `A8 + B8`):**
    - *A:* `| F | C/E | Dm7 | Am7 | Bb | F/A | Gm7 | C7 |` · *B:* `| Dm7 | Am7 | Bb | C7 | F | Dm7 | Gm7 | C7 |`
    - *4 Canais:* `Ch1` Pulse 25% flautada (melodia assobiável) · `Ch2` Pulse 50% suave (acorde/pizzicato) · `Ch3` Triangle (*walking bass* leve) · `Ch4` Noise escovado macio.
  - **`bgm_batalha_comum` (`Em`, `138 BPM`, `A8 + B8`):**
    - *A:* `| Em | C | D | Bm7 | Em | C | Am7 | B7 |` · *B:* `| C | D | G | Em | Am7 | B7 | C D | Em |`
    - *4 Canais:* `Ch1` Pulse 25% heróica · `Ch2` Pulse 12.5% (**Dia:** arpejo staccato em 3ª/5ª com filtro `8000 Hz`; **Noite:** arpejo suspenso em 7ª/9ª com filtro `2200 Hz` sobre a mesma base harmônica, garantindo troca sem choque no meio do compasso) · `Ch3` Triangle em colcheias · `Ch4` bateria pop-rock 16-bit (+ acento extra na *Hora da Ração* a `+8%` BPM).
  - **`bgm_mini_corrida` (`C`, `152 BPM`, `8` comp.):**
    - `| C | G/B | Am7 | F G | C | Bb | F | G7 |`
    - *4 Canais:* `Ch1` Pulse 25% staccato ágil · `Ch2` Pulse 50% em contratempos *ska* (`&`) · `Ch3` Triangle em colcheias contínuas · `Ch4` chimbau acelerado + caixa *ska* (*Arrancada Felina* liga arpejo `16th` + `+6%` BPM).
  - **`bgm_mini_academia` (`Am`, `128 BPM`, `8` comp.):**
    - `| Am | Am | F | G | Am | C | Dm7 | E7 |`
    - *4 Canais:* `Ch1` Sawtooth filtrada (*synth brass* 80s) · `Ch2` Pulse 25% (*power chords* marcando a cadência) · `Ch3` Triangle em oitavas bombeando · `Ch4` bumbo *4-on-the-floor* + palmas/caixa marcada (*últimos `4s`* ligam riff dobrado + rufada `16th` + `+10%` BPM).
  - **`bgm_mini_soneca` (`Eb`, `96 BPM`, `8` comp.):**
    - `| Ebmaj7 | Cm7 | Fm7 | Bb7 | Ebmaj7 | G7 | Cm7 | Fm7 Bb7 |`
    - *4 Canais:* `Ch1` Sine/Triangle com vibrato macio (*vibraphone/caixinha de ninar*) · `Ch2` Sine (síncope bossa solar) · `Ch3` Triangle grave macio · `Ch4` Noise super leve (*shaker* de brisa; *Alerta `< 35%`* fecha filtro para `1400 Hz`, liga arpejo hipnótico agudo e reduz `-6%` BPM).
  - **`bgm_mini_rebatida` (`Bb`, `132 BPM`, `8` comp.):**
    - `| Bb | Bb7 | Eb | Ebm | Bb | G7 | Cm7 | F7 |`
    - *4 Canais:* `Ch1` Pulse 50% com vibrato (*órgão de estádio* com pausas curtas entre arremessos) · `Ch2` Pulse 12.5% (chamadas de beisebol) · `Ch3` Triangle (*walking bass* swingado) · `Ch4` *rimshot* + chimbau seco (*Combo Fever* liga arpejo triunfante + percussão de torcida).
  - **`bgm_serenata_telhado` (`Em`, `90 BPM`, `12` comp. = `32,0s` cravados):**
    - *1ª metade (Verso + Subida, `0–16s`):* `| Em7 | Am7 | D7 | Gmaj7 | Cmaj7 | B7 |` · *2ª metade (Refrão "Tigela Vazia" + Coda, `16–32s`):* `| Cmaj7 | D7 | Bm7 | Em7 | Am7 | B7→Em |`
    - *4 Canais:* `Ch1` Triangle+Sine com *pitch-bend*/vibrato emotivo (guia exato das `24–28` notas) · `Ch2` Pulse 50% quente (*piano elétrico* em arpejo lento) · `Ch3` Triangle sustentado · `Ch4` bateria de balada anos 80 (*Modo Paixão Felina* aciona *strings* filtradas agudas + contramelodia).
  - **`bgm_mini_pesca` (`Am`, `108 BPM`, `8` comp.):**
    - `| Am9 | D9 | Fmaj7 | Em7 | Am9 | G6 | Fmaj7 | E7sus4 |`
    - *4 Canais (Espreita):* `Ch1` Sine/Triangle percussivo curto (*marimba/gota*, muitos espaços acústicos) · `Ch2` Sine pad aquático `5ª/9ª` · `Ch3` Triangle esparso (tempos `1` e `3`) · `Ch4` quase mudo (*Cabo-de-Guerra `4s`* liga `Ch4` frenético + ostinato `Ch2` + baixo em colcheias + `+15%` BPM).
  - **`bgm_chefe_fase1` (`Dm`, `124 BPM`, `A8 + B8`):**
    - *A:* `| Dm | A7/C# | Dm | Gm | Bb | A7 | Gm | A7 |` · *B:* `| Bb | C | F | Dm | Gm | Dm/F | E7 | A7 |`
    - *4 Canais:* `Ch1` Sawtooth filtrada (fanfarra pomposa) · `Ch2` Pulse 12.5% (cravo barroco em colcheias) · `Ch3` Triangle (marcha solene) · `Ch4` tímpano grave + caixa real.
  - **`bgm_chefe_fase2` (`Dm`, `160 BPM`, `A8 + B8`):**
    - *A:* `| Dm | Eb | Dm | C | Bb | A7 | Gm | A7 |` · *B:* `| Bb | C | Dm | F | Gm | Eb | A7sus4 | A7 |`
    - *4 Canais:* `Ch1` Sawtooth+Square oitavadas (órgão de tubo furioso) · `Ch2` Pulse 50%+vibrato (arpejo `16th` / coral sintético) · `Ch3` Triangle+sub (baixo galopante em oitavas) · `Ch4` bumbo duplo + caixa épica. *(`acordeSuspensoMidi`: `D3-A3-D4-F4-A4` / tensão `A7(b9)` para `pararBgm("acorde_suspenso")` na Batida 1 do Epílogo).*
  - **`bgm_epilogo_cozinha` (`G`, `118 BPM`, `A8 + B8`):**
    - *A:* `| G | D/F# | Em7 | Bm7 | C | G/B | Am7 | D7 |` · *B:* `| C | D7 | Bm7 | Em7 | Am7 | D7 | G | G (D7) |`
    - *4 Canais:* `Ch1` Sine+Triangle (*celesta/caixinha quente*) · `Ch2` Pulse 25% macia (contramelodia brincalhona) · `Ch3` Triangle (*oom-pah* caseiro) · `Ch4` *shaker* leve + estalo alegre.

- **Derrota (*Fuga pra Varanda* — `04`):** sem 12ª BGM; dispara o jingle cômico curto `sfx_derrota_fuga` e retoma `bgm_mapa_bairro` ao voltar para a varanda do Rei Ronrom I.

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
  - **Karaoke `bgm_serenata_telhado` & Camada Especial dos `6` Minigames (`03` / `L3`):** `bgm_serenata_telhado` sincroniza no `t=0ms` da partitura (`90 BPM × 12 compassos = 32,0s`); `sfx_vizinho_xo` aplica apenas micro-*ducking* (`250ms`) sem interromper a faixa. Em todos os `6` minigames, `definirCamadaEspecial(ativa)` aciona a virada musical sem reiniciar o compasso (*Arrancada Felina* em `bgm_mini_corrida`, *NO PAIN NO SACHÊ!* nos últimos `4s` em `bgm_mini_academia`, filtro sonolento `1400 Hz` em `Alerta < 35%` em `bgm_mini_soneca`, *Combo Fever* em `bgm_mini_rebatida`, *Modo Paixão Felina* em `bgm_serenata_telhado` e *Micro Cabo-de-Guerra `4s`* em `bgm_mini_pesca`).
  - ***Ducking* Automático da BGM:** reduz BGM para **`45%`** (`80ms` descida / `300ms` retorno) em Cut-ins de Combo, Fanfarras e Modal VIP; reduz para **`70%`** durante caixas de diálogo (`SessaoDialogo`) mantendo os blips vocais dos 19 NPCs sempre nítidos.
  - **Cortes Secos VIP de Don Bigode (`11` — *sample-accurate*):**
    - *Transição Fase 1 → Fase 2 (`<= 50%` HP no Ato V):* `t=0ms` corte seco em `bgm_chefe_fase1` (`15ms` anti-pop) + `sfx_selo_quebrado` → `t=130ms` `sfx_fase2_despertar` → `t=700ms` modal VIP sobre silêncio tenso → confirmação dispara `bgm_chefe_fase2` imediato (`60ms`).
    - *Derrota no Ato V → Epílogo (`EPILOGO_DONO_CAMPANHA`):* golpe letal toca `sfx_combo_final_fanfarra` (**`sfx_vitoria_fanfarra` suprimido!**) → Batida 1 entra em **acorde final dramático sustentado** → Batida 2 dispara **`sfx_record_scratch`** + corte seco + **`250ms` de silêncio absoluto** → **`sfx_porta_creeak`** + **`sfx_passos_crianca`** → entra **`bgm_epilogo_cozinha`** (`fade-in 200ms`) → Batida 3 `sfx_brilho_sardinha` → Batida 4 (`5/5`) `sfx_latido_chrono_feliz`.
    - *Desafio 5 (`despertar_rei_demonio`, `iniciarEmFase2: true`):* entra direto em `bgm_chefe_fase2` na Rodada 1 e toca `sfx_vitoria_fanfarra` normalmente ao vencer (sem Epílogo).

### 2.4 Arquitetura POO/UI (`src/ui/audio/*`), Contrato de `AudioService`, Testes & Handoffs Finais *(Decisão 4 Fechada)*

- **Separação Estrita POO (`src/domain/` — Zero DOM/Audio):**
  - `src/domain/` **nunca** importa `src/ui/audio/*` nem `AudioContext`; o domínio segue emitindo apenas metadados puros (`sfxId`, `PeriodoDia`, `EventoCombate`, `EventoMinigame`, `FalaDialogo`).
  - `public/assets/manifest.json` permanece intacto (`133/133` assets visuais finais, zero arquivos de áudio externos e zero dependências runtime no `package.json`).
- **Arquitetura em `src/ui/audio/` (`5` módulos enxutos em TypeScript estrito, `_nomeAtributo`):**
  1. **`src/ui/audio/AudioTypes.ts`:** uniões fechadas `CodigoBgm` (`11` = `5` núcleo + `6` minigames `1:1`), `CodigoSfx` (`58`), `PerfilVozNpc` (`8` = `7` arquétipos + `narrador_neutro`), `PrioridadeSfx` (`"boss_vip" | "combo" | "combate" | "ui"`), `ModoParadaBgm` (`"fade" | "corte_seco" | "acorde_suspenso"`), `PartituraBgm` (metadados + grade `4/4` de `16` passos/compasso em `4` canais), `EstadoAudioSnapshot` e interface **`IControladorAudio`** (injeção de dependência + `AudioServiceNulo` em testes).
  2. **`src/ui/audio/CatalogoAudio.ts`:** receitas declarativas puras (zero Web Audio!) dos **`58` SFX**, das **`11` partituras chiptune 16-bit (`PartituraBgm`)** — cada uma com `{ id, tonalidade, bpmBase, compassos: 8 | 12 | 16, filtroBaseHz, canais: { melodia, harmonia, baixo, percussao }, modulacaoPeriodo?, camadaEspecial?: { deltaBpmPercent?, filtroHz?, padraoExtra? }, acordeSuspensoMidi? }` — e do mapa tipado exaustivo `Record<CodigoNpc, PerfilVozNpc>` dos **`19` NPCs**.
  3. **`src/ui/audio/SintetizadorSfx.ts`:** executa receitas de SFX + blips vocais (`±6%` pitch) sobre o `sfxBus`, aplicando debounce (`45ms`/`65ms`), teto de `6` vozes simultâneas por prioridade e encurtamento de cauda em `2x` (`~20%`, preservando pitch).
  4. **`src/ui/audio/SequenciadorBgm.ts`:** motor *lookahead* leve (`setInterval` `25ms` agendando `100ms` à frente em `AudioContext.currentTime` — sem jitter de frame) sobre grade uniforme `4/4` de `16` passos/compasso (`8`/`12`/`16` compassos), suportando loop contínuo, modulação Dia↔Noite via `BiquadFilterNode` + troca de padrão `Ch2` no mesmo compasso (`bgm_batalha_comum`), `+8%` BPM na *Hora da Ração*, `camadaEspecial` (`deltaBpmPercent`, `filtroHz` e `padraoExtra` para os `6` minigames), `acorde_suspenso` (`acordeSuspensoMidi`) e `corte_seco` (`15ms` anti-pop).
  5. **`src/ui/audio/AudioService.ts` (+ `AudioServiceNulo`):** fachada principal implementando `IControladorAudio` com grafo `BgmBus + SfxBus → DynamicsCompressorNode → destination`, desbloqueio lazy (`pointerdown`/`keydown` `{ once: true }`), `visibilitychange` e sincronização com `GerenciadorJogo`.
- **Contrato Público Completo de `IControladorAudio` / `AudioService`:**
  - *Ciclo & BGM:* `desbloquearComGesto()`, `tocarBgm(id, { imediato? })`, `pararBgm(modo?)`, `definirPeriodo(dia | noite)` *(modula apenas `bgm_batalha_comum`)*, `definirHoraDaRacao(ativa)`, `definirCamadaEspecial(ativa)` *(Arrancada Felina / NO PAIN NO SACHÊ / Alerta `< 35%` / Combo Fever / Modo Paixão / Cabo-de-Guerra)*, `aplicarDucking("nenhum" | "dialogo" | "destaque")`.
  - *SFX & Vozes:* `tocarSfx(id, { velocidade? })`, `tocarLoteInstantaneo(ids)` *(colapsa para 1 único SFX de maior prioridade no modo `Instantâneo`)*, `tocarBlipNpc(npcId?, expressao?)`.
  - *Mixer & Estado:* `alternarMudo()`, `definirMudo(mudo)`, `definirVolumeMusica(v)`, `definirVolumeSfx(v)`, `obterEstado(): EstadoAudioSnapshot`, `destruir()`.
- **Persistência (`src/application/PersistenciaService.ts` + `GerenciadorJogo.ts` — retrocompatível `versao: 1`):**
  - Adicionar campos opcionais `volumeMusica?: number` (default `0.65`) e `volumeSfx?: number` (default `0.85`) em `EstadoSalvoJogo` e getters/setters correspondentes em `GerenciadorJogo`, com clamping defensivo `[0, 1]` em `carregar()`.
- **Resumo de Handoffs Fechados:**
  - **`03` (Minigames):** mapeamento `1:1` entre `climaMusicalL3` em `manifest.json["minigames"]["stageLayouts"]` e as `6` `CodigoBgm` de minigame (`corrida_arcade` → `bgm_mini_corrida`, `academia_maromba` → `bgm_mini_academia`, `soneca_solar` → `bgm_mini_soneca`, `rebatida_arcade` → `bgm_mini_rebatida`, `serenata_baka_mitai` → `bgm_serenata_telhado` `90 BPM × 12 comp. = 32,0s`, `pesca_espreita` → `bgm_mini_pesca`), acionando `definirCamadaEspecial(ativa)` nos gatilhos definidos em `2.1`/`2.3`.
  - **`08` (Mapa-Múndi):** `bgm_mapa_bairro` sem modulação Dia/Noite + `sfx_ui_clique`/`sfx_ui_confirmar` nos pins + `sfx_missao_aceita`/`sfx_missao_concluida` nas 5 Side Quests.
  - **`09` (Tela de Batalha):** pluga `SequenciadorCombate.onSfx` ao `AudioService` (respeitando `1x/2x/Instantâneo`), aciona `definirPeriodo` e `definirHoraDaRacao`, suprime `sfx_vitoria_fanfarra` no Ato V contra Don Bigode e executa o Cue Sheet VIP (`11`) na Fase 2 e no Epílogo.
  - **`13` (UI/UX & Menus):** botão compacto `Som/Mudo` (atalho `M`) + mini-popover `Música`/`Efeitos` na barra superior persistente, `sfx_ui_erro_dominio` no sistema global de Toasts das 7 exceções `DominioError`, e `tocarBlipNpc` + `aplicarDucking("dialogo")` na Caixa de Diálogo JRPG.
  - **`15` (Governança POO & QA):** cobertura Vitest sem DOM validando: (1) integridade exaustiva de `CatalogoAudio` (**`11/11` BGMs** com `PartituraBgm` válida em `8`/`12`/`16` compassos, `bgm_serenata_telhado` cravada em `32,0s` a `90 BPM × 12` comp., `camadaEspecial` nos `6` minigames, `58/58` SFX e `19/19` NPCs com `PerfilVozNpc`); (2) `AudioService` em ambiente Node/mock (`_bgmPendente`, `tocarLoteInstantaneo`, `definirPeriodo` ignorando `bgm_mapa_bairro`, `definirCamadaEspecial`, throttle e `alternarMudo`); (3) retrocompatibilidade e clamping `[0, 1]` de `volumeMusica`/`volumeSfx` em `PersistenciaService` (`versao: 1`) e `GerenciadorJogo`.

---

## 3. Decisões Pendentes para Chat Focado

- [x] **Estratégia de BGM & Mapa das `11` trilhas (`CodigoBgm`):** fechada em `2.1` (Opção A — 100% Web Audio API Procedural Chiptune 16-bit, inicialmente `7` faixas e expandida na Frente `L3` para `11` faixas oficiais `1:1` com os `6` minigames, preservando modulação Dia↔Noite + `+8%` BPM em `bgm_batalha_comum` e cortes secos VIP).
- [x] **Catálogo completo de SFX (`CodigoSfx`), perfis de "blip" vocal dos 19 NPCs & proteção anti-clipping em `2x` / `Instantâneo`:** fechada em `2.2` (`58` SFX oficiais, `7` perfis vocais + narrador, `DynamicsCompressorNode`, debounce `45/65ms`, teto de `6` vozes simultâneas e colapso em `Instantâneo`).
- [x] **Controle de Volume (`Som/Mudo` + mixer `Música`/`Efeitos`), persistência, desbloqueio seguro de `AudioContext` e coreografia de transições:** fechada em `2.3` (Opção A + `volumeMusica`/`volumeSfx` opcionais em `versao: 1`, desbloqueio lazy, `visibilitychange`, *ducking* `45%/70%` e cortes secos de Don Bigode/Epílogo).
- [x] **Arquitetura POO/UI (`src/ui/audio/*`), contrato de `AudioService`, testes sem DOM e handoffs finais (`03`, `08`, `09`, `13`, `15`):** fechada em `2.4` (`5` módulos em `src/ui/audio/`, `PartituraBgm`, `IControladorAudio` + `AudioServiceNulo`, *lookahead* sem jitter, zero DOM em `src/domain/` e plano de testes Vitest).

### 3.1 Frente L3 (Onda 3.5 — Pós-Revisão Geral): Trilhas Dedicadas dos Minigames & Curadoria das Partituras *(100% Concluída · `11/11` BGMs + Partituras `4` Canais)*

> Concluída substituindo `bgm_minigame_geral` por trilhas `1:1` para todos os `6` climas `climaMusicalL3` dos minigames (`manifest.json["minigames"]["stageLayouts"]`) e especificando tom, escala, BPM, compassos, progressões harmônicas e instrumentação dos `4` canais chiptune 16-bit para todas as `11` BGMs.

- [x] **Passo L3.1 — Mapa Expandido de `CodigoBgm` para os 6 Minigames:** aprovada a Opção A (`11` `CodigoBgm` totais — `5` núcleo + `6` minigames `1:1`), substituindo `bgm_minigame_geral` por `bgm_mini_corrida`, `bgm_mini_academia`, `bgm_mini_soneca`, `bgm_mini_rebatida` e `bgm_mini_pesca` + `bgm_serenata_telhado` (congelada), todas conectadas a `definirCamadaEspecial(ativa)` e sincronizadas em `2.1`, `2.4` e `00-INDICE-MESTRE.md`.
- [x] **Passo L3.2 — Direção Melódica & Estrutura de Compassos de Todas as BGMs:** especificadas em `2.1` e `2.4` as `11` partituras em grade uniforme `4/4` (`16` passos/compasso, `8`/`12`/`16` compassos) com tonalidade, escala, BPM exato (incluindo `bgm_serenata_telhado` cravada em `90 BPM × 12 compassos = 32,0s` e `bgm_mini_academia` em `128 BPM × 8 compassos = 15,0s`), progressões harmônicas, `4` canais chiptune 16-bit, variações dinâmicas (`Dia↔Noite`, *Hora da Ração*, `camadaEspecial` e `acordeSuspensoMidi`) e contrato declarativo `PartituraBgm` em `CatalogoAudio.ts`.

---

## 4. Critério de Pronto (DoD)

- [x] Catálogo fechado de **`11` BGMs** (`5` núcleo + `6` minigames `1:1`, com direção melódica, tom, BPM, compassos, progressões harmônicas e `4` canais chiptune 16-bit especificados) e **`58` SFX** sincronizado com `03`, `04`, `05`, `06`, `10` e `11`.
- [x] Contrato completo de `AudioService` (`IControladorAudio`) e `PartituraBgm` definido (`tocarSfx`, `tocarLoteInstantaneo`, `tocarBgm`, `pararBgm`, `alternarMudo`, `definirVolumeMusica`, `definirVolumeSfx`, `definirPeriodo`, `definirHoraDaRacao`, `definirCamadaEspecial`, `aplicarDucking`, `tocarBlipNpc`, `obterEstado`, `destruir`).
- [x] Status atualizado para `APROVADO` em `12-direcao-audio.md` e `00-INDICE-MESTRE.md` (`3.1 L3 ✅` e `4.3`).
