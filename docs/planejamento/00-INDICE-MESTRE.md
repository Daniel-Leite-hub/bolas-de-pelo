# Índice Mestre de Planejamento Modular — *Bolas de Pelo: Guerra dos Becos*

> **Fonte Única da Verdade (SSOT)** para coordenar múltiplos chats especializados (narrativa, arte, minigames, UI, áudio, chefe final e código) sem conflitos de IDs, escopo ou arquitetura POO.

---

## 1. Como Funciona a Integração Entre Chats

1. **Todo chat focado lê antes de propor:** este `00-INDICE-MESTRE.md`, o arquivo do seu próprio módulo (`XX-*.md`) e os módulos listados em **Depende de**.
2. **Nenhuma decisão fica "presa" só no histórico do chat:** toda especificação aprovada pelo Daniel deve ser gravada no arquivo `docs/planejamento/XX-*.md` correspondente (e em `public/assets/manifest.json` quando envolver arte/áudio).
3. **Contratos compartilhados são imutáveis sem ADR:** IDs de raças, as 13 combinações blindadas, terrenos, relíquias, exceções e convenções de assets só mudam mediante atualização explícita aqui e em `docs/decisoes-tecnicas.md`.
4. **Escopo `v1.0.0` fechado com o usuário:** **Missões Secundárias (05)** e **Minigames (03)** estão **incluídos na versão `v1.0.0`** em formato enxuto, divertido e 100% compatível com a arquitetura POO do edital do IFPI. Apenas o adaptador de servidor remoto do Módulo `14` (Online) permanece opcional/plugável sobre `CanalPartida`.

---

## 2. Mapa Geral dos 15 Módulos

### Legenda de Status
- `CONGELADO_BASELINE`: já implementado e testado em código; mudanças exigem ADR.
- `EM_PROGRESSO`: já possui protótipos de arte ou código parcial; precisa fechamento de design.
- `PLANEJAMENTO`: escopo e contratos definidos; pronto para abrir chat dedicado.
- `APROVADO`: design fechado e pronto para implementação.
- `INTEGRADO`: implementado, testado e verificado na versão jogável.

### Tabela Mestra

| # | Núcleo | Módulo | Arquivo | Alvo | Status | Depende de | Alimenta |
| :-: | :--- | :--- | :--- | :-: | :---: | :--- | :--- |
| **01** | A · Sistemas | Sistema de Batalha & Balanceamento | [01-sistema-batalha.md](./01-sistema-batalha.md) | `v1.0.0` | `CONGELADO_BASELINE` | — | Todos (`02`–`15`) |
| **02** | A · Sistemas | Arquitetura dos Outros Modos de Jogo | [02-arquitetura-outros-modos.md](./02-arquitetura-outros-modos.md) | `v1.0.0` | `APROVADO` | `01`, `03` | `08`, `09`, `13`, `14`, `15` |
| **03** | A · Sistemas | Design de Minigames | [03-design-minigames.md](./03-design-minigames.md) | `v1.0.0` | `EM_PROGRESSO` *(Frente L2)* | `01`, `08` | `02`, `04`, `05`, `06`, `08`, `12`, `13`, `15` |
| **04** | B · Narrativa | História & Missão Principal (Campanha) | [04-historia-missao-principal.md](./04-historia-missao-principal.md) | `v1.0.0` | `APROVADO` | `01` | `05`, `06`, `08`, `11`, `12` |
| **05** | B · Narrativa | Design das Missões Secundárias | [05-missoes-secundarias.md](./05-missoes-secundarias.md) | `v1.0.0` | `APROVADO` | `01`, `03`, `04` | `01`, `04`, `06`, `08`, `11`, `13`, `15` |
| **06** | B · Narrativa | NPCs, Retratos & Diálogos | [06-npcs-retratos-dialogos.md](./06-npcs-retratos-dialogos.md) | `v1.0.0` | `APROVADO` | `03`, `04`, `05`, `11` | `07`, `08`, `09`, `11`, `13` |
| **07** | C · Arte & UX | Arte, Retratos & Sprites dos Heróis | [07-arte-retratos-sprites-herois.md](./07-arte-retratos-sprites-herois.md) | `v1.0.0` | `APROVADO` | `01`, `06` | `09`, `10`, `13` |
| **08** | C · Arte & UX | Design & Arte do Mapa-Múndi (Bairro) | [08-mapa-mundi.md](./08-mapa-mundi.md) | `v1.0.0` | `EM_PROGRESSO` *(Frente L1)* | `02`, `03`, `04`, `05`, `06`, `12` | `13`, `15` |
| **09** | C · Arte & UX | Design & Arte da Tela de Batalha | [09-tela-batalha.md](./09-tela-batalha.md) | `v1.0.0` | `APROVADO` | `01`, `02`, `06`, `07`, `10`, `11`, `12`, `13` | `15` |
| **10** | C · Arte & UX | Animações de Combos, VFX & Game Feel | [10-animacoes-combos-vfx.md](./10-animacoes-combos-vfx.md) | `v1.0.0` | `EM_PROGRESSO` *(Frente L4)* | `01`, `07`, `09`, `11` | `09`, `12` |
| **11** | C · Arte & UX | Chefe Final — Don Bigode (Módulo VIP) | [11-chefe-final-don-bigode.md](./11-chefe-final-don-bigode.md) | `v1.0.0` | `EM_PROGRESSO` *(Frente L6)* | `01`, `04`, `05`, `06` | `01`, `09`, `10`, `12`, `15` |
| **12** | C · Arte & UX | Direção de Áudio (BGM, SFX & Epílogo) | [12-direcao-audio.md](./12-direcao-audio.md) | `v1.0.0` | `EM_PROGRESSO` *(Frente L3)* | `03`, `04`, `10`, `11` | `08`, `09`, `13` |
| **13** | C · Arte & UX | UI/UX Global, Menus & Design System | [13-ui-ux-menus-design-system.md](./13-ui-ux-menus-design-system.md) | `v1.0.0` | `EM_PROGRESSO` *(Frente L5)* | `01`, `02`, `03`, `05`, `06`, `07`, `08`, `12` | `09`, `15` |
| **14** | D · Técnico | Multiplayer Online & Vizinhança Interativa | [14-multiplayer-online-vizinhanca.md](./14-multiplayer-online-vizinhanca.md) | `v1.0.0` *(Local)* / `v1.1+` *(Online)* | `EM_PROGRESSO` *(Frente L7)* | `01`, `02` | `09`, `13`, `15` |
| **15** | D · Técnico | Governança POO, Escopo & QA | [15-governanca-poo-escopo-qa.md](./15-governanca-poo-escopo-qa.md) | `v1.0.0` | `EM_PROGRESSO` *(Frente L7)* | Todos (`01`–`14`) | Entrega `v1.0.0` |

---

## 3. Grafo de Integração & Ordem Sugerida de Chats

```mermaid
flowchart LR
  M01["01 Sistema de Batalha\n(Baseline Congelado)"]
  M04["04 História Principal"]
  M03["03 Minigames"]
  M05["05 Missões Secundárias"]
  M06["06 NPCs, Retratos & Diálogos"]
  M07["07 Arte & Retratos Heróis"]
  M11["11 Chefe Final Don Bigode"]
  M08["08 Mapa-Múndi"]
  M02["02 Outros Modos"]
  M10["10 Combos & VFX"]
  M09["09 Tela de Batalha"]
  M12["12 Direção de Áudio"]
  M13["13 UI/UX & Menus"]
  M14["14 Online & Vizinhança"]
  M15["15 Governança POO & QA"]

  M01 --> M04
  M01 --> M02
  M01 --> M03
  M01 --> M07
  M01 --> M10
  M04 --> M05
  M03 --> M02
  M03 --> M05
  M03 --> M06
  M03 --> M12
  M03 --> M13
  M04 --> M06
  M05 --> M06
  M05 --> M11
  M04 --> M11
  M06 --> M11
  M06 --> M07
  M02 --> M08
  M03 --> M08
  M04 --> M08
  M05 --> M08
  M06 --> M08
  M06 --> M09
  M06 --> M13
  M07 --> M09
  M10 --> M09
  M11 --> M09
  M11 --> M10
  M07 --> M10
  M10 --> M12
  M11 --> M12
  M04 --> M12
  M12 --> M08
  M12 --> M09
  M12 --> M13
  M08 --> M13
  M02 --> M13
  M05 --> M13
  M13 --> M09
  M02 --> M14
  M09 --> M15
  M13 --> M15
  M14 --> M15
```

### Ordem Recomendada de Execução dos Chats (para evitar retrabalho)
1. **Onda 1 — Alma & Conteúdo:** `04 História` → `03 Minigames` + `05 Missões Secundárias` → `06 NPCs, Retratos & Diálogos` → `11 Chefe Final Don Bigode`.
2. **Onda 2 — Arte & Espetáculo:** `07 Retratos/Sprites Finais dos Heróis` + `11 Arte Final Don Bigode (fotos reais)` → `10 Animações de Combos & VFX` → `12 Direção de Áudio`.
3. **Onda 3 — Telas & Fluxos:** `08 Mapa-Múndi Interativo` + `02 Outros Modos` → `13 UI/UX Global & Menus` → `09 Tela de Batalha 2×2`.
4. **Onda 3.5 — As 7 Frentes de Coesão Total (`L1`–`L7`, Pós-Revisão Geral):** eliminar todos os "atalhos antigos" (sprites de batalha/medalhões no mapa top-down, minigames sem arte/trilha dedicada, especiais e relíquias só em SVG, resíduos textuais pré-ADR-016 e escopo `14`/`15`) antes de iniciar a codificação!
5. **Onda 4 — Implementação, Polimento & Entrega (`15`):** Código em `src/domain` (minigames/missões/narrativa/mapa), `src/application`, `src/ui`, testes Vitest + E2E, compressão lossless de PNGs, `README.md`, Diagrama de Classes e tag `v1.0.0`.

### 3.1 Mapa das 7 Frentes da Onda 3.5 (`L1`–`L7`)

> **Regra Anti-Conflito no `manifest.json`:** cada Frente de arte grava seus arquivos na sua própria subpasta isolada de `public/assets/` e na sua própria chave raiz em `public/assets/manifest.json`. Recomenda-se fechar e auditar no QG uma Frente de arte por vez (enquanto `L3` Áudio e `L7` Governança não tocam no `manifest.json` e podem rodar em paralelo).

| Frente | Módulo(s) Alvo | Escopo Exato da Lacuna | Pasta / Chave Isolada no `manifest.json` |
| :-: | :--- | :--- | :--- |
| **`L1`** | [08-mapa-mundi.md](./08-mapa-mundi.md) *(Seção `5.1`)* | **Sprites Overworld Top-Down (`3/4`):** caminhada da filinha (*Caterpillar*) + mini-sprites integrados dos `18` NPCs no mapa (fim dos medalhões flutuantes!) + `3` props pixel art das barreiras (`BAR_03`, `BAR_04`, `BAR_06`). | `public/assets/overworld/` · chave `"overworld"` |
| **`L2`** | [03-design-minigames.md](./03-design-minigames.md) *(Seção `4.1`)* | **Arte & Telas Dedicadas dos 6 Minigames:** pistas/enquadramentos compatíveis (`3` faixas da Corrida, água da Pesca, muro + vinheta P&B do Karaoke, Academia, Banco do Sol, Rebatida) + props/peixes/poses em Pixel Art 32-bit. | `public/assets/minigames/` · chave `"minigames"` |
| **`L3`** | [12-direcao-audio.md](./12-direcao-audio.md) *(Seção `3.1`)* | **Músicas Dedicadas por Clima de Minigame & Partituras Reais:** desmembrar `bgm_minigame_geral` nos climas distintos dos minigames + especificar progressões/compassos/BPM reais (+ audição prévia opcional). | *(Sem PNG — código/spec em `12`)* |
| **`L4`** | [10-animacoes-combos-vfx.md](./10-animacoes-combos-vfx.md) *(Seção `5.1`)* | **Artes Pixel Art 32-bit dos Golpes Especiais, Projéteis & Combos:** spritesheets de impacto/projétil dos `6` Jobs + `2` Especiais de Don Bigode + `6` Combos Duplos + nuvem cartoon da *Patada Suprema do Quarteirão*. | `public/assets/vfx/` · chave `"vfx"` |
| **`L5`** | [13-ui-ux-menus-design-system.md](./13-ui-ux-menus-design-system.md) *(Seção `4.1`)* + `09` | **Atlas de Ícones Pixel Art 32-bit:** as `6` Relíquias (`64×64`), os `4` Status + Garra/Tampa/Sachê, os `4` Elementos de Cenário e insígnias de `Rank S/A/B` & `16` Medalhas. | `public/assets/icones/` · chave `"icones"` |
| **`L6`** | [11-chefe-final-don-bigode.md](./11-chefe-final-don-bigode.md) *(Seção `4.1`)* + `04`/`05`/`06` | **Coesão Pós-ADR-016 & Higiene Canônica:** revisar gato laranja → `bombaim` em `epilogo-oncinha-sardinha.png`, limpar `Dona Lurdes`/`Rex` residuais no corpo de `04`/`05` e alinhar piada dupla do *Mecha de Lata* (`06`). | `public/assets/vinhetas/` · chave `"vinhetas"` |
| **`L7`** | [14-multiplayer-online-vizinhanca.md](./14-multiplayer-online-vizinhanca.md) *(Seção `3`)* + `15` | **Fechamento `14` + Pipeline Lossless de PNGs:** cravar `v1.0.0` Local (`CanalLocal` + Modo Festa + cooldown) vs `v1.1+` Online e script de compressão lossless de todos os PNGs para o GitHub Pages. | *(Sem PNG novo — governança `14`/`15`)* |

---

## 4. Contratos Compartilhados Congelados (SSOT)

> Nenhum módulo/chat pode violar ou renomear estes contratos sem atualizar `src/domain/`, `public/assets/manifest.json` e `docs/decisoes-tecnicas.md`.

### 4.1 Regras Invioláveis de Arquitetura e Design
- **Separação POO estrita:** `src/domain/` tem **ZERO** imports de DOM/HTML/CSS/Audio. Toda regra de combate, missão secundária e lógica de minigame nasce em classes POO testáveis no domínio.
- **Convenções TypeScript:** `strict: true`, `noImplicitOverride: true`, `noUncheckedIndexedAccess: true`, `exactOptionalPropertyTypes: true`; atributos privados sempre `_nomeAtributo`; nunca expor `set vida` público.
- **Tom & Segurança Temática:** paródia épica de JRPG em bairro acolhedor. **Carros/motos NUNCA atropelam gatos** — apenas geram sustos cômicos (`reagirAoSusto`).
- **Dualidade de Perspectiva obrigatória:** toda cena narrativa, diálogo de NPC, evento de missão e log relevante deve prever **Lente Felina** (épico JRPG) e **Lente Humana** (cotidiano divertido do bairro).
- **Ritmo Sakurai:** lutas ágeis (`3–5` turnos 1v1, `4–6` rodadas 4v4, `6–8` rodadas no Boss); minigames curtos (`15–45s`, sem travar o fluxo da campanha).
- **Caminhos de Assets (GitHub Pages):** sempre resolver URLs com `import.meta.env.BASE_URL` (deploy em `/bolas-de-pelo/`).

### 4.2 As 13 Combinações Blindadas (Raça × Classe — ADR-015) + Chefe

| Raça (`CodigoRacaGato`) | Classes Permitidas (`CodigoJobGato`) | `spriteVarianteId` (em `public/assets/sprites/`) |
| :--- | :--- | :--- |
| `vira_lata` | `guerreiro_luz_poste`, `fortaleza_lata`, `ninja_telhado` | `vira-lata-guerreiro-poste`, `vira-lata-fortaleza-lata`, `vira-lata-ninja-telhado` |
| `bombaim` | `cavaleiro_sombrio_beco`, `guerreiro_luz_poste` | `bombaim-cavaleiro-sombrio`, `bombaim-guerreiro-poste` |
| `maine_coon` | `fortaleza_lata`, `cavaleiro_sombrio_beco` | `maine-coon-fortaleza-lata`, `maine-coon-cavaleiro-sombrio` |
| `persa` | `sacerdote_sache`, `mago_negro_caldeirao` | `persa-sacerdote-sache`, `persa-mago-caldeirao` |
| `siames` | `ninja_telhado`, `mago_negro_caldeirao` | `siames-ninja-telhado`, `siames-mago-caldeirao` |
| `sphynx` | `mago_negro_caldeirao`, `sacerdote_sache` | `sphynx-mago-caldeirao`, `sphynx-sacerdote-sache` |
| `boss_especial` *(Don Bigode)* | `GatoChefe` (`165 HP`, 2 Fases) | `don-bigode`, `don-bigode-fase2` |

### 4.3 IDs Oficiais de Terrenos, Relíquias, Status, Exceções e Elenco Demo
- **5 Terrenos (`CodigoTerreno`):** `rua_das_casas`, `area_gramada`, `terreno_baldio`, `pequeno_corrego`, `quintal_do_cachorro` (+ `mapa-bairro-topdown.png` e `mapa-bairro-foreground.png` `2560×1440` `"final"` no padrão *Legend of Mana / Eastward / Sea of Stars / Valkyrie Profile / Breath of Fire IV* com `fastTravelPoints` e `hubNodesNormalized` em `public/assets/manifest.json`).
- **4 Elementos Interativos:** `CarneNoVaral`, `LixeiraDoBeco`, `ArvoreDaPraca`, `MulherQueAlimentaGatos` *(Dona Lurdes — Dia)*.
- **6 Relíquias (`CodigoPetiscoReliquia`):** `sardinha_excalibur`, `caixa_papelao_mais_um`, `erva_gato_proibida`, `coleira_guizo_silencioso`, `tigela_ouro_dona_lurdes`, `manual_parkour_telhado`.
- **4 Status (`EfeitoStatus`):** `Arranhado` (`SangramentoEffect`), `Adoentado` (`DoenteEffect`), `Arrepiado` (`FuriaEffect`), `Pelo Blindado` (`EscudoPeloEffect`).
- **7 Exceções POO (`DominioError`):** `JogadorDuplicadoError`, `JogadorNaoEncontradoError`, `JogadorDerrotadoError`, `EnergiaInsuficienteError`, `BatalhaInvalidaError`, `AlvoInvalidoError`, `CombinacaoRacaClasseError`.
- **Elenco Demo Padrão (`IDs 101–106`):** `Arthur de Poste` (`vira_lata`/Guerreiro), `Morgana Caldeirão` (`sphynx`/Mago Negro), `Kuro da Telha` (`siames`/Ninja), `Pantera Carmesim` (`bombaim`/Cavaleiro Sombrio), `Frei Mingau` (`persa`/Sacerdote), `Sir Latão` (`maine_coon`/Fortaleza).
- **Convenção de Novos IDs (para manter consistência):**
  - `npcId`: `snake_case` prefixado — **11 núcleo** (`npc_rei_ronrom`, `npc_dona_mimi`, `npc_dona_lurdes`, `npc_mestre_malhado`, `npc_bolinha`, `npc_capitao_lata`, `npc_sombra_veludo`, `npc_general_pacoca`, `npc_chrono` *(ex-`npc_rex`)*, `npc_dono`, `npc_don_bigode` *(nome real: Oncinha)*) + **7 homenagem (fotos reais)** (`npc_homura`, `npc_thorfinn`, `npc_tifa`, `npc_gatinho`, `npc_bill`, `npc_bell`, `npc_querem`) + **1 easter egg DQ5** (`npc_slime_felino`).
  - `missaoSecundariaId` *(5 oficiais `v1.0.0` — Módulo `05` APROVADO)*: `side_rua_templo_ferro`, `side_grama_desforra_varal`, `side_baldio_opera_rival`, `side_corrego_leviata_sardinha`, `side_quintal_tregua_cerbero`.
  - `minigameId` *(6 oficiais `v1.0.0` — Módulo `03` APROVADO)*: `mini_corrida_latas`, `mini_treino_malhado`, `mini_vigilia_soneca`, `mini_rebatida_beco`, `mini_serenata_telhado`, `mini_pesca_corrego`.
  - `comboId` *(6 duplos nomeados + 1 finisher final `v1.0.0` — Módulo `10` APROVADO)*: `combo_guerreiro_ninja`, `combo_guerreiro_fortaleza`, `combo_cavaleiro_ninja`, `combo_cavaleiro_fortaleza`, `combo_mago_sacerdote`, `combo_mago_ninja` + `combo_final_quarteirao` *(finisher visual contra Don Bigode Fase 2)*.
  - `bgmId` *(7 trilhas Web Audio API 100% procedural `v1.0.0` — Módulo `12` APROVADO)*: `bgm_mapa_bairro`, `bgm_batalha_comum`, `bgm_minigame_geral`, `bgm_serenata_telhado`, `bgm_chefe_fase1`, `bgm_chefe_fase2`, `bgm_epilogo_cozinha` (+ catálogo fechado de `58` `sfxId` e `7` perfis vocais + narrador em `12-direcao-audio.md`, zero arquivos externos obrigatórios).
  - `retratos`: `public/assets/retratos/<id>-<expressao>.png` (`160×160`) registrados no `public/assets/manifest.json`.
  - `vinhetas`: `public/assets/vinhetas/<id>.png` (`1280×720`, ex.: `epilogo-oncinha-sardinha.png`) registradas no `public/assets/manifest.json`.

---

## 5. Kit de Prompts — Protocolo de Abertura e Fechamento de Chat

Copie e cole o bloco abaixo ao abrir **qualquer novo chat especializado**, substituindo apenas o `[NÚMERO E NOME DO MÓDULO]`:

```markdown
Estamos planejando o módulo **[XX — NOME DO MÓDULO]** do jogo *Bolas de Pelo: Guerra dos Becos* (TypeScript + HTML + CSS, trabalho de POO do IFPI).

Antes de propor qualquer coisa, leia obrigatoriamente:
1. `docs/planejamento/00-INDICE-MESTRE.md` (contratos compartilhados e regras invioláveis)
2. `docs/planejamento/XX-arquivo-do-modulo.md` (estado atual e decisões pendentes deste módulo)
3. Os módulos listados em "Depende de" no cabeçalho desse arquivo (e `public/assets/manifest.json` se envolver arte/UI).

Regras deste chat:
- Foque exclusivamente neste módulo, respeitando rigorosamente os IDs congelados (13 combinações blindadas, 5 terrenos, Lente Felina × Humana, ritmo rápido Sakurai e zero DOM no `src/domain`).
- Vamos debater e decidir em passos curtos (sem fazer tudo de uma vez).
- Ao fecharmos cada decisão, atualize `docs/planejamento/XX-arquivo-do-modulo.md` e o status na tabela do `docs/planejamento/00-INDICE-MESTRE.md` para manter todos os outros chats sincronizados.
```

---

## 6. Registro de Sincronização (Changelog do Planejamento)

| Data | Módulo(s) | Atualização Realizada |
| :--- | :--- | :--- |
| 2026-12-04 | `00`–`15` | Criação da arquitetura modular de planejamento integrado (`v1.0.0` incluindo Missões Secundárias e Minigames enxutos), sincronizada com o commit `619bf5f` e `public/assets/manifest.json`. |
| 2026-12-04 | `04` | Decisão 3.1 fechada: party silenciosa estilo *Dragon Quest III* (respostas pré-determinadas) e abertura parodiando a audiência com o Rei + envio para recrutar o grupo. |
| 2026-12-04 | `04` | Decisão 3.2 fechada: `npc_rei_ronrom` (Rei Ronrom I) na varanda + Taverna do Leite Morno (`npc_dona_lurdes`) com recrutamento DQ3 puro do quarteto (4 gatos) já no Prólogo (unificado ao Elenco Demo `101–106`, escalando inimigos dos Atos I–II). |
| 2026-12-04 | `04` | Decisão 3.3 fechada: estado `exploracao_bairro` no Mapa-Múndi (`08`) entre Atos com acesso livre a Side Quests (`05`), Minigames (`03`) e Taverna do Leite Morno; desbloqueio em escada por Ato; derrota = "Fuga pra Varanda" do Rei Ronrom I (sem Game Over punitivo). |
| 2026-12-04 | `04` | Decisão 3.4 fechada: escaleta do Prólogo e Atos I–III (Ato I escalado `4v3` com `Faísca do Muro`, Ato II `4v4` com `Cabo Pregador`, `Sombra de Veludo` assumido como gato laranja *edgy*, `Kuro do Muro` → `Garras da Meia-Noite`, `Taverna do Leite Morno` confirmado). |
| 2026-12-04 | `04` | **Módulo `04` APROVADO (Decisões 3.5–3.7):** escaleta dos Atos IV–V (com oferta clássica *"Metade do Quarteirão"*), *foreshadowing* progressivo em 6 batidas e Epílogo atualizado — `npc_dono` é uma **criança** que chama Don Bigode para comer **macarrão com sardinha** e vem pegá-lo no colo. Contratos de handoff registrados para `01`, `03`, `05`, `06`, `08`, `11` e `12`. |
| 2026-12-04 | `00`, `05`, `06`, `08`, `11`, `12` | **Auditoria QG do Módulo `04`:** validadas todas as 18 unidades inimigas nas 13 combinações blindadas e propagados os contratos aprovados (Prólogo DQ3, `npc_rei_ronrom`, *Taverna do Leite Morno*, `exploracao_bairro`, `Sombra de Veludo` laranja e Epílogo da Criança com macarrão com sardinha) aos documentos downstream. |
| 2026-12-04 | `03`, `00` | Decisão 2.1 fechada: elenco oficial de **6 minigames inspirados em *Yakuza / Like a Dragon*** na `v1.0.0` (`mini_corrida_latas`, `mini_treino_malhado` com o trocadilho do Gato Malhado / `npc_mestre_malhado`, `mini_vigilia_soneca`, `mini_rebatida_beco`, `mini_serenata_telhado`, `mini_pesca_corrego`), distribuídos pelos 4 territórios pré-Ato V. |
| 2026-12-04 | `03`, `00` | Decisão 2.2 fechada: regras e controles acessíveis (teclado + mouse/toque) dos 6 minigames, arquitetura POO `MinigameBairro` + 6 subclasses + `AvaliadorJanelaTiming` + `FabricaMinigames` (zero DOM em `src/domain/minigames/`), e acesso duplo obrigatório (**Campanha/`exploracao_bairro` + Menu Principal** — handoff para `02` e `13`). |
| 2026-12-04 | `03`, `00` | Decisão 2.3 fechada: Ranks `B/A/S` com metas numéricas, 6 Títulos + meta-título ***Lenda de Kamurobeco*** (`6× Rank S`), sistema de **1 Bônus de Pré-Luta ativo por vez** na Campanha (reutilizando `Arrepiado`, `Pelo Blindado`, Garra e cura sem novas Relíquias) e critério de **Rank `A+`** para Missões Secundárias (`05`). |
| 2026-12-04 | `03`, `00` | **Módulo `03` APROVADO (Decisões 2.4–2.5):** todos os 6 minigames liberados desde o início no Menu Principal (**Minigames do Bairro**) e em escada na Campanha (`exploracao_bairro`); persistência retrocompatível `recordesMinigames` em `PersistenciaService` (`versao: 1`); 100% reuso de cenários/sprites + props SVG/CSS leves; lista de 15 SFX + `bgm_serenata_telhado` (`~32s`); IDs `mini_*` e `npc_mestre_malhado` oficializados na Seção 4.3 com handoffs fechados para `02`, `04`, `05`, `06`, `08`, `12`, `13` e `15`. |
| 2026-12-04 | `00`, `02`, `05`, `06`, `08`, `12`, `13`, `15` | **Auditoria QG do Módulo `03`:** arquitetura POO pura (`MinigameBairro` + 6 subclasses, zero DOM, zero novas relíquias, 1 bônus pré-luta por vez) validada; propagados os 6 IDs `mini_*`, `npc_mestre_malhado`, acesso duplo Menu Principal + Campanha, Rank `A+` em Side Quests, 15 SFX + `bgm_serenata_telhado` e nota técnica de duração de buffs pré-batalha (`turnos + 1`) aos módulos downstream. |
| 2026-12-04 | `05`, `00` | Decisão 2.1 fechada: elenco oficial das **5 Missões Secundárias** (`side_rua_templo_ferro`, `side_grama_desforra_varal`, `side_baldio_opera_rival`, `side_corrego_leviata_sardinha`, `side_quintal_tregua_cerbero`), 1 por território, reaproveitando 100% NPCs canônicos (incl. `npc_general_pacoca` no córrego) e combinando 3 Minigames (`Rank A+`), 1 Combate Tático Opcional e 1 Missão Narrativa de Escolha estilo *Like a Dragon* (`npc_rex`). |
| 2026-12-04 | `05`, `00` | Decisão 2.2 fechada: fluxo de pins no Mapa-Múndi (`!` dourado / `!` azul / `?` dourado / `✓` verde) com **Entrega Imediata** sem burocracia, retry sem punição (treino do `npc_capitao_lata` sem *Fuga pra Varanda*), reconhecimento retroativo na mesma Campanha, escopo exclusivo da Campanha (`exploracao_bairro`) e persistência retrocompatível `missoesSecundariasConcluidas` em `PersistenciaService` (`versao: 1`). |
| 2026-12-04 | `05`, `00` | Decisão 2.3 fechada: recompensas anti-*snowball* (zero novas Relíquias, slot único `bonusPreLutaAtivo` compartilhado com `03`, Cura Total cortesia, 5 Títulos + Meta-Título ***Lenda do Quarteirão***), **1º Latido Amigável** cirúrgico de `npc_rex` na Rodada 2 do Ato V (*"TRAIDOR CANINO!"*) e **Fala Bônus Progressiva** no Epílogo (`1–4/5` = 1 fala; `5/5` = *Festa do Portão* com os 4 gatos + Rex). |
| 2026-12-04 | `05`, `00` | **Módulo `05` APROVADO (Decisões 2.4–2.6):** fichas bilíngues completas das 5 `side_*` (incl. formação `9601–9603` 100% nas 13 combinações + condição `carne_no_varal` na Missão 2, roteiro de 3 batidas *Like a Dragon* com `npc_rex` na Missão 5 e *Festa do Portão* no Epílogo), arquitetura POO pura (`src/domain/quests/*`: `ObjetivoMissao` + 3 subclasses, `MissaoSecundaria`, `GerenciadorMissoes`, `FabricaMissoesSecundarias`, zero DOM), 5 IDs `side_*` oficializados na Seção 4.3 e handoffs fechados para `01`, `04`, `06`, `08`, `11`, `13` e `15`. |
| 2026-12-04 | `00`, `01`, `06`, `08`, `11`, `13`, `15` | **Auditoria QG do Módulo `05`:** validadas em código as 3 unidades `9601–9603` (13 combinações), `CarneNoVaral.id === "carne_no_varal"` e a necessidade de passar `idsAliadosProtegidos?: ReadonlySet<number>` em `QuintalDoCachorro` para a Rodada 2 da Trégua com Rex; propagados os contratos das 5 `side_*`, zero NPC extra, pins `PinMapaMissao`, *Festa do Portão* e ***Lenda do Quarteirão*** aos documentos downstream. |
| 2026-12-04 | `06`, `00` | Decisão 1 fechada: elenco definitivo de **19 NPCs** — `npc_mestre_malhado` (`vira_lata`/Fortaleza), `npc_dona_mimi` (gata anfitriã da *Taverna do Leite Morno*, mantendo `npc_dona_lurdes` no elemento congelado `MulherQueAlimentaGatos`), `npc_chrono` (ex-`npc_rex`, foto real), `npc_dono` (retrato 32-bit alegre revelando o nome real **Oncinha** de Don Bigode no Epílogo), **7 moradores homenagem baseados em fotos reais** (`npc_homura`, `npc_thorfinn`, `npc_tifa`, `npc_diego`, `npc_bill`, `npc_bell`, `npc_querem` — apenas falas em `exploracao_bairro`) e **1 easter egg DQ5** (`npc_slime_felino`). |
| 2026-12-04 | `06`, `00` | Decisão 2 fechada: spec de retratos **`160×160` px** (`/assets/retratos/<slug>-<expressao>.png`, fallback `idle[0]` pros combatentes), **29 retratos fechados** (`13` de fotos reais + `16` pixel art original), união `ExpressaoRetrato` (3 padrão + 4 VIP unificados com `11`: `majestoso`, `furia`, `derrotado`, `sardinha`), moldura reativa à Lente e proteção anti-spoiler do nome **Oncinha** até o Epílogo. |
| 2026-12-04 | `06`, `00` | Decisão 3 fechada: arquitetura POO pura em `src/domain/narrative/` (`DialogoTypes`, `NpcBairro`, `SessaoDialogo`, `CatalogoNpcs`, `BancoDialogos`, zero DOM, retrocompatível com `ModoCampanhaCidade`), **Mapa-Múndi sem ciclo Dia/Noite** (handoff `08`; ciclo Dia/Noite permanece intacto nas batalhas) e *bark lines* não-bloqueantes (`~2,2s`, pausa modal só na Fase 2 de Don Bigode). |
| 2026-12-04 | `06`, `00` | Decisão 4A fechada: roteiro bilíngue (Felina × Humana) aprovado para o Prólogo DQ3 (`npc_rei_ronrom` + `npc_dona_mimi`), *Fuga pra Varanda*, Epílogo com revelação do nome real **Oncinha** + *Festa do Portão* (`npc_chrono`), falas rotativas dos **7 moradores homenagem** (sem spoiler de Oncinha) e fala clássica DQ5 do **`npc_slime_felino`**. |
| 2026-12-04 | `06`, `00` | **Módulo `06` APROVADO (Decisão 4B):** roteiro completo dos Atos I–V (+ *foreshadowing* 2–5), falas de mapa do Grupo A (sem ciclo Dia/Noite no Mapa-Múndi), 19 *bark lines* não-bloqueantes de combate (`~2,2s`, pausa modal só na Fase 2 de Don Bigode), 29 retratos `160×160` (`13` de fotos reais + `16` originais), POO pura em `src/domain/narrative/` e handoffs fechados para `04`, `05`, `07`, `08`, `09`, `11`, `13` e `15`. |
| 2026-12-04 | `00`, `01`, `04`, `05`, `07`, `08`, `09`, `11`, `12`, `13`, `15` | **Auditoria QG do Módulo `06`:** mapeadas as 5 fontes + 1 teste para renomeação `Rex` → `Chrono` (zero quebra de IDs), validada a trava anti-spoiler de **Oncinha**, a divisão `npc_dona_mimi` × `npc_dona_lurdes`, o Mapa-Múndi sem Dia/Noite, `sfx_porta_creeak` e os 29 retratos `160×160`; contratos propagados para todos os módulos afetados. |
| 2026-12-04 | `11`, `00` | Decisão 1 fechada: curadoria oficial das fotos reais do **Oncinha** (`Fotos animais/Oncinha/`), figurino *Rei Demônio Improvisado*, spritesheet maior dedicado **`800×800`** (`200×200`/célula, `baselineY: 184`, `sheetOverride` em `manifest.json`), 4 retratos VIP `160×160` e produção da arte VIP incluída neste módulo. |
| 2026-12-04 | `11`, `00` | Decisão 2 fechada: Barra de HP VIP no topo com selo `50%` e trava anti-spoiler (`Gato Fofão da Casa do Fundo`), transição modal única da Fase 2, paridade do Desafio 5 (`iniciarEmFase2: true`), zero alteração numérica em `GatoChefe` + Telegraphing *Carga do Rei* (`>= 3` Garra) e interações com **Chrono** (Rodada 2 `treguaChronoAtiva` + reação no log). |
| 2026-12-04 | `11`, `00` | Decisão 3 fechada: Storyboard do Epílogo em 5 batidas com corte seco musical, revelação de **Oncinha**, **vinheta `16:9` (`1280×720`) dedicada** (`/assets/vinhetas/epilogo-oncinha-sardinha.png`), *Festa do Portão* (`5/5`) e créditos *"Elenco Real de Quatro Patas"*. |
| 2026-12-04 | `11`, `00` | Decisão 4 fechada: Cue Sheet de Áudio/VFX (`3` BGMs + `9` SFX, timings da Fase 2 e Epílogo), contrato POO cirúrgico (`spriteVarianteId` polimórfico + `especialPronto` em `GatoChefe`, zero DOM) e estrutura do pacote de 7 assets VIP no `manifest.json`; iniciada produção da arte VIP do **Oncinha**. |
| 2026-12-04 | `11`, `00` | **Wave 5A Aprovada & Upgrade VIP dos Spritesheets:** 4 retratos VIP `160×160` (`majestoso`, `furia`, `derrotado`, `sardinha`) concluídos e salvos em `public/assets/retratos/` com direção de arte de gatão parrudo/imponente de briga de rua; spritesheets dedicados elevados para **`1536×1536` (`6×6` células `256×256`, `baselineY: 232`)** com 6 animações exclusivas de Chefe (`idle`, `charge`, `attack`, `special`, `hurt`, `transform`/`defeat`) em postura **Quadrúpede Predatório / Leão de Beco**. |
| 2026-12-05 | `11`, `00` | **Módulo `11` APROVADO (Waves 5B & 5C concluídas — 7/7 assets VIP finais em `public/assets/manifest.json`):** finalizados e aprovados os 2 spritesheets VIP `1536×1536` (`don-bigode.png` e `don-bigode-fase2.png`, `6×6` células `256×256`, `baselineY: 232`, `globalScale` travado entre fases) e a vinheta `16:9` do Epílogo (`public/assets/vinhetas/epilogo-oncinha-sardinha.png`, `1280×720`, com dono baseado em `garoto1–3.jpg` e quarteto de 4 raças distintas: Sphynx, Laranja, Siamês e Persa); seções `retratos`, `sprites` (`sheetOverride`) e `vinhetas` sincronizadas como `"final"` no `manifest.json` e DoD 100% fechado. |
| 2026-12-05 | `00`, `01`, `04`, `06`, `09`, `10`, `12`, `15` | **Auditoria QG do Módulo `11` (Onda 1 100% Fechada!):** validados em disco os 7/7 PNGs VIP com dimensões pixel-perfect (`1536×1536`, `160×160`, `1280×720`) e `manifest.json` válido; adicionada proteção de `Fotos animais/` ao `.gitignore`; propagados `sheetOverride`, `spriteVarianteId` polimórfico, `especialPronto`, Cue Sheet de VFX/Áudio (`3` BGMs + `10` SFX), Barra de HP VIP + selo `50%` e 4/29 retratos marcados como `"final"` aos módulos downstream. |
| 2026-12-05 | `07`, `00` | Decisão 1 fechada: postura oficial dos 13 heróis em **Bípede Heroico JRPG 32-bit** (alinhada ao piloto da *Direção Artística Bolas de Pelo*, contrastando com Don Bigode quadrúpede gigante), spec congelado `640×640` (`4×4` células `160×160`, `baselineY: 146`), hierarquia de escala entre as 6 raças, regras limpas de `special`/`hurt` e higiene de `Fotos animais/` confirmada (8 pastas reais protegidas no `.gitignore`). |
| 2026-12-05 | `07`, `00` | Decisão 2 fechada: Bíblia Visual das **6 Raças × 6 Jobs** (13 combinações blindadas, com `maine_coon` em cinza-grafite escuro contrastando com Don Bigode) e 3 âncoras visuais oficializadas (`vira-lata-guerreiro-poste` + 3 polimentos, `persa-sacerdote-sache` e `persa-mago-caldeirao`); pasta `Bell` adicionada em `Fotos animais/`. |
| 2026-12-05 | `07`, `00` | Decisão 3 fechada: **13 retratos dedicados `160×160`** para Heróis (`/assets/retratos/heroi-<spriteVarianteId>.png`), `defeated`/`victory` via CSS+partículas (`10`), catálogo completo de **42 retratos** (`13` Heróis + `29` NPCs de `06`) sincronizado em `public/assets/manifest.json` e iniciada produção em ondas. |
| 2026-12-05 | `07`, `00` | Revisão de Onda 1A: `vira-lata-guerreiro-poste` e `vira-lata-ninja-telhado` aprovados e gravados como `"final"` em `public/assets/sprites/` + `manifest.json`; visual de `fortaleza_lata` evoluído para **Mecha de Lata** (cockpit de sucata com piloto visível), e iniciada regeração da Onda 1A com `bombaim` (ADR-016) + Mecha de Lata (sincronizado também com `npc_gatinho` para a Onda 3). |
| 2026-12-05 | `06`, `00`, `08`, `11` | **Ajuste de elenco no Módulo `06`:** substituído `npc_diego` (*Diego*) por **`npc_gatinho` (*Gatinho*)** — filho do **Oncinha** (*Don Bigode*) e da **Querem**, que vive brigando com o pai (`terreno_baldio`, retrato `gatinho-dramatico.png` via foto real, sem spoiler de Oncinha); referências sincronizadas em `00`, `06`, `08` e `11`. |
| 2026-12-05 | `00`, `07`, `manifest.json` | **Auditoria QG (`npc_gatinho`):** validada a consistência das falas/anti-spoiler de `Gatinho` e corrigidos os últimos 2 rastros legados de `diego` em `07-arte-retratos-sprites-herois.md` e em `public/assets/manifest.json` (`diego-dramatico` → `gatinho-dramatico` / `npc_gatinho`), prevenindo divergência na Onda 3 de retratos. |
| 2026-12-05 | `00`, `04`, `05`, `06`, `07`, `src/` | **ADR-016 (Troca de Raça `laranja` → `bombaim` — Bombaim / Gato Preto):** substituída a raça `laranja` por `bombaim` (*Bombaim — Gato Preto*, mini-pantera preta de olhos dourados) preservando os 7 atributos calibrados, as 13 combinações blindadas (`bombaim-cavaleiro-sombrio`, `bombaim-guerreiro-poste`), migração retrocompatível no `PersistenciaService` e sincronização total em código, testes, `manifest.json`, `GDD`/`README` e módulos `00`, `04`, `05`, `06`, `07`. |
| 2026-12-05 | `07`, `00`, `manifest.json` | **Onda 1A 100% Aprovada (`5/13` sprites finais):** gravados como `"final"` em `public/assets/sprites/` + `manifest.json` os 3 sprites restantes da Onda 1A (`vira-lata-fortaleza-lata` em versão **Mecha de Lata**, `bombaim-guerreiro-poste` e `bombaim-cavaleiro-sombrio`), somando-se a `vira-lata-guerreiro-poste` e `vira-lata-ninja-telhado`; iniciada produção da **Onda 1B** (`maine-coon-*` e `persa-*`). |
| 2026-12-05 | `07`, `00`, `manifest.json` | **Onda 1B 100% Aprovada (`9/13` sprites finais):** gravados como `"final"` em `public/assets/sprites/` + `manifest.json` os 4 sprites de **Maine Coon** e **Persa** (`maine-coon-fortaleza-lata` Mecha Colosso, `maine-coon-cavaleiro-sombrio`, `persa-sacerdote-sache` e `persa-mago-caldeirao`); iniciada produção da **Onda 1C** (`siames-*` e `sphynx-*`, fechando os 13 heróis). |
| 2026-12-05 | `07`, `00`, `manifest.json` | **Onda 1C 100% Aprovada (`13/13` spritesheets dos Heróis `"final"`!):** gravados em `public/assets/sprites/` + `manifest.json` os 4 últimos heróis (`siames-ninja-telhado`, `siames-mago-caldeirao`, `sphynx-mago-caldeirao` e `sphynx-sacerdote-sache`), fechando 100% dos `15/15` sprites do jogo (`13` heróis + `2` fases de Don Bigode); iniciada produção da **Onda 2** (`13` retratos dedicados de Heróis `160×160`). |
| 2026-12-05 | `07`, `00`, `manifest.json` | **Onda 2 100% Aprovada (`13/13` Retratos de Heróis `"final"`!):** gravados em `public/assets/retratos/` + `manifest.json` todos os 13 retratos dedicados `heroi-<spriteVarianteId>.png` (`160×160`, paridade total com `don-bigode-majestoso.png`, chegando a `17/42` retratos finais); iniciada curadoria e produção da **Onda 3** (`25` retratos de NPCs: `10` de fotos reais + `15` originais). |
| 2026-12-05 | `07`, `00`, `manifest.json` | **Sub-onda 3A 100% Aprovada (`29/42` retratos `"final"`):** gravados em `public/assets/retratos/` + `manifest.json` todos os 10 retratos baseados nas fotos reais em `Fotos animais/` (`chrono` ×2, `bill`, `bell`, `thorfinn`, `tifa`, `homura`, `gatinho`, `querem`, `dono` alinhado ao Epílogo) + `dona-lurdes-feliz` + `slime-felino-feliz` (DQ5); disparada **Sub-onda 3B** (últimos `13` retratos de NPCs originais). |
| 2026-12-05 | `07`, `00`, `manifest.json` | **Módulo `07` APROVADO (Sub-onda 3B concluída — `64/64` assets do `manifest.json` 100% `"final"`!):** gravados e validados os últimos 13 retratos de NPCs (`rei-ronrom` ×2, `dona-mimi` ×2, `mestre-malhado` ×2, `capitao-lata` ×2, `sombra-veludo` ×2, `general-pacoca` ×2 e `bolinha-dramatico`), fechando **`13/13` spritesheets de heróis (`640×640` RGBA, `baselineY: 146` nas `208` células)**, **`2/2` boss sheets VIP (`1536×1536`)**, **`42/42` retratos (`160×160` — `13` Heróis + `29` NPCs)**, **`6/6` cenários (`1280×720`)** e **`1/1` vinheta (`1280×720`)** com `0` erros de auditoria, zero órfãos e `Fotos animais/` protegido no `.gitignore`; handoffs de arte 100% destravados para `09`, `10` e `13`! |
| 2026-12-05 | `00`, `06`, `09`, `10`, `13`, `15` | **Auditoria QG do Módulo `07` (Arte 100% Finalizada!):** validados em disco os `64/64` PNGs (`15` sprites `11,06 MB` + `6` cenários `9,19 MB` + `42` retratos `1,85 MB` + `1` vinheta `2,37 MB` = `24,47 MB`, `0` erros, `0` órfãos); propagados `29/29` retratos `"final"` em `06`, regras de `defeated`/`victory`/hit-flash/Mecha de Lata para `10`, e arte 100% pronta em `09`, `13` e `15`. |
| 2026-12-05 | `10`, `00` | Decisão 1 fechada: Combos Duplos Nomeados 100% visuais/narrativos com `CatalogoCombos` POO em `src/domain/battle/` (zero impacto no balanceamento `01`), catálogo oficial dos 6 combos (`combo_guerreiro_ninja`, `combo_guerreiro_fortaleza`, `combo_cavaleiro_ninja`, `combo_cavaleiro_fortaleza`, `combo_mago_sacerdote`, `combo_mago_ninja`) + fallback padrão + Combo Final cinematográfico `combo_final_quarteirao` (*Patada Suprema do Quarteirão*) no golpe letal em Don Bigode Fase 2. |
| 2026-12-05 | `10`, `00` | Decisão 2 fechada: stack híbrida zero dependências (CSS Keyframes + SVG pixelado `crispEdges` + 1 Canvas 2D overlay com pool ≤ `80` partículas + `prefers-reduced-motion`), coreografia frame-a-frame de cut-ins (`1150ms` nomeado / `900ms` padrão / `1750ms` Combo Final), Inversão de Flanco 180° (`520ms` arco+seta / `280ms` *Peso Pesado* / `320ms` `REPOSICIONAR`) e estados `defeated` (`hurt[3]+Zzz`) e `victory` (`bounce+estrelinhas+vapor Mecha`). |
| 2026-12-05 | `10`, `00` | Decisão 3 fechada: biblioteca completa de *Game Feel* Sakurai (hit-flash `60+80ms` sobre `hurt` limpo, 3 níveis de shake, popups coloridos, timings `1x` por `TipoEventoCombate` cobrindo os 6 Especiais + Mecha de Lata), VFX clean dos 4 Status (Opção A), transições Dia↔Noite (`650/550ms`) e Lente (`260ms` não-bloqueante) e integração exata com o Cue Sheet VIP de Don Bigode (`11`). |
| 2026-12-05 | `10`, `00`, `01`, `09`, `12` | **Módulo `10` APROVADO (Decisão 4 fechada):** especificadas a extensão POO cirúrgica (`CatalogoCombos` em `src/domain/battle/` + 5 metadados opcionais em `EventoCombate`, zero DOM e zero alteração numérica), a arquitetura em `src/ui/vfx/*` (`SequenciadorCombate` com ciclo `1x → 2x → Instantâneo`, `ControladorSpritesheet` polimórfico, `MotorParticulasCanvas` ≤ 80 partículas, `RenderizadorCutIn` + `FabricaSvgVfx`, interface `ContextoPalco`) e o catálogo fechado de `20` SFX de combate/VFX sincronizados (suprimindo `sfx_vitoria_fanfarra` no Ato V para preservar o corte seco do Epílogo `11`); IDs `combo_*` oficializados na Seção 4.3 e handoffs propagados para `01`, `09` e `12`. |
| 2026-12-05 | `00`, `15` | **Auditoria QG do Módulo `10`:** validados o zero impacto numérico em *Pulo em Bando*, o reuso direto de `ResultadoDano.absorvidoPorTampa` e `removerEfeitoPorId("escudo_pelo")` para eliminar string-parsing na UI, os `20` SFX + preservação dos `10` cues VIP de `11`, e sincronizados escopo e cobertura Vitest em `15-governanca-poo-escopo-qa.md`. |
| 2026-12-05 | `12`, `00` | Decisão 1 fechada: estratégia **100% Web Audio API Procedural (Chiptune 16-bit + SFX em TypeScript, zero arquivos externos/dependências)** e mapa oficial das **7 `CodigoBgm`** (`bgm_mapa_bairro`, `bgm_batalha_comum` com modulação Dia↔Noite + `+8%` BPM na *Hora da Ração*, `bgm_minigame_geral`, `bgm_serenata_telhado` sincronizada à partitura do Karaoke `03`, `bgm_chefe_fase1`, `bgm_chefe_fase2` e `bgm_epilogo_cozinha`). |
| 2026-12-05 | `12`, `00` | Decisão 2 fechada: catálogo unificado de **`58` `CodigoSfx`** (`20` Combate `10` + `10` VIP/Epílogo `11` + `15` Minigames `03` + `13` UI/Side Quests/Foreshadowing/Chrono/Hora da Ração), **7 perfis de blip vocal** cobrindo todos os `19` NPCs + narrador e proteção anti-clipping (`DynamicsCompressorNode`, debounce `45/65ms`, teto de `6` vozes e colapso em `Instantâneo`). |
| 2026-12-05 | `12`, `00` | Decisão 3 fechada: controle compacto `Som/Mudo` (atalho `M`) + mini-popover `Música (65%)` / `Efeitos (85%)` com persistência retrocompatível `volumeMusica`/`volumeSfx` em `PersistenciaService` (`versao: 1`), desbloqueio lazy de `AudioContext` + auto-pausa `visibilitychange`, *ducking* automático (`45%/70%`), modulação Dia↔Noite em batalha e cortes secos *sample-accurate* da Fase 2 e Epílogo (`250ms` silêncio). |
| 2026-12-05 | `12`, `00` | **Módulo `12` APROVADO (Decisão 4 fechada — Onda 2 100% Fechada!):** especificada arquitetura enxuta em `src/ui/audio/` (`AudioTypes`, `CatalogoAudio`, `SintetizadorSfx`, `SequenciadorBgm` com *lookahead* sem jitter, `AudioService` + `AudioServiceNulo`, zero DOM/Audio em `src/domain/` e zero arquivos externos mantendo `64/64` assets visuais no `manifest.json`), contrato completo de `IControladorAudio`, plano de testes Vitest sem DOM, `bgmId` oficializados na Seção 4.3 e handoffs fechados para `08`, `09`, `13` e `15`. |
| 2026-12-05 | `00`, `08`, `09`, `13`, `15` | **Auditoria QG do Módulo `12` (Onda 2 100% Fechada!):** validada contagem exata (`7` BGMs, `58` SFX, `19/19` NPCs mapeados incluindo `npc_gatinho` + narrador, zero dependências externas, `DynamicsCompressorNode`, *lookahead* sem jitter e retrocompatibilidade `volumeMusica`/`volumeSfx`); propagados handoffs de áudio para `08`, `09`, `13` e `15`. |
| 2026-12-05 | `08`, `00` | Decisão 1 fechada: descartado o antigo `mapa-bairro.png` (`1280×720`) como referência de design; novo Mapa-Múndi será um bairro urbano compacto e denso estilo ***Yo-kai Watch 1 & 2* + *Yakuza*** com **exploração livre top-down** (câmera seguindo, colisões e Minimapa, POO pura em `src/domain/map/*`), desenhado a partir do roteiro e dos 19 NPCs na macro-geografia aprovada de 5 setores interconectados por ruas, becos e atalhos. |
| 2026-12-05 | `08`, `00` | Decisão 2 fechada: planta baixa completa (`R1–R7`, `G1–G4`, `B1–B4`, `C1–C3`, `Q1–Q5`) aprovada cobrindo 100% dos 19 NPCs (com `Chrono`, `Bell` e `Querem` acessíveis na Calçada da Cerca pré-Ato V, `Gatinho` no muro da divisa, `Slime Peludo` no Beco Secreto do Entulho e `Porta/Janela da Cozinha` como marco do *foreshadowing*/Epílogo), 5 Atos, 5 Side Quests, 6 Minigames e barreiras orgânicas que abrem 2 loops de atalho (*Beco da Lixeira* e *Avenida do Canal*). |
| 2026-12-05 | `08`, `00` | Decisão 3 fechada: UX da exploração top-down definida com **filinha dos 4 gatos** (caterpillar DQ3/Yo-kai Watch), representação híbrida dos NPCs (**6 combatentes com mini-sprite** + **12 moradores com medalhão `160×160`** + `Q5` Cozinha), controles `WASD`/Setas/`Shift` + clique-para-andar, **Minimapa + `Tab` Viagem Rápida** (preservando `M` pro Mudo `12`), nomes bilíngues dos 5 setores, Aviso Pré-Chefe no Portão `Q4`, *Fuga pra Varanda* em `R1` e integração completa com `12`/`13`. |
| 2026-12-05 | `08`, `00` | Decisão 4 fechada: escala técnica (`2560×1440` / grade `80×45` tiles de `32px`), arquitetura POO pura sem DOM em `src/domain/map/*` (`MapaTypes`, `PontoInteresseMapa`, `BarreiraProgressao`, `PlantaBairro`, `ExploracaoBairro` com `_trilhaFilinha`), renderização `src/ui/map/*` (Y-sorting + fallback Canvas + `MinimapaOverlay`), contrato de substituição do novo mapa no `manifest.json` e handoffs fechados para `13` e `15`; aguardando definição da etapa de arte do novo mapa. |
| 2026-12-05 | `08`, `00`, `manifest.json` | **Módulo `08` APROVADO (Etapas Arte A & B concluídas — `65/65` assets `"final"` em `public/assets/manifest.json`!):** Planta-Guia visual `2560×1440` aprovada e transformada na pixel art 32-bit Hi-Bit final `public/assets/cenarios/mapa-bairro-topdown.png` (`2560×1440` RGB, alinhamento 1:1 com os 5 cenários de batalha, 19 NPCs, 5 Atos, 5 Side Quests, 6 Minigames, Beco da Lixeira e Beco Secreto abertos e Muro Sul selado sem quebra de sequência) + camada transparente `public/assets/cenarios/mapa-bairro-foreground.png` (`2560×1440` RGBA, copa da mangueira + 4 cordões de bandeirinhas com `0,0 px` de deriva); antigo `mapa-bairro.png` removido, coordenadas calibradas registradas em `08-mapa-mundi.md` (`2.5`), auditoria `65/65` com `0` erros / `0` órfãos e DoD 100% fechado. |
| 2026-12-05 | `08`, `00`, `manifest.json` | **Upgrade JRPG Pixel Art Modular (Opção B — `66/66` assets `"final"`!):** substituído o mapa suavizado por um **tileset pixel art 16/32-bit autêntico (`public/assets/cenarios/tileset-bairro.png`, `512×512`, `38` tiles `32×32` em `2× nearest` + `2` frames de água animada)** com paleta *hue-shifted* extraída dos 5 cenários de batalha, compondo o novo `mapa-bairro-topdown.png` (`2560×1440`, `320 KB`, zero blur, micro-detalhes JRPG estilo *Chrono Trigger / Stardew Valley / Yo-kai Watch*) e `mapa-bairro-foreground.png` (`27 KB`, `0,0 px` de deriva); auditoria `66/66` com `0` erros e `0` órfãos. |
| 2026-12-05 | `08`, `00`, `manifest.json` | **Reabertura da Etapa Arte B (`EM_PROGRESSO`):** tileset procedural rejeitado e removido (`tileset-bairro.png` deletado); direção de arte definitiva do Mapa-Múndi elevada para o padrão **Legend of Mana, Eastward, Sea of Stars, Valkyrie Profile e Breath of Fire IV** (refação do zero em 4 quadrantes `16:9` de alta densidade via modelo de imagem / pintura real). Mantidos `mapa-bairro-topdown.png` e `mapa-bairro-foreground.png` anteriores como `"provisorio"` (`65/65` arquivos em disco sem órfãos) enquanto a cota do `generate_image` (`HTTP 429`, ~`72h`) não reseta ou não se conecta `gemini-api`. |
| 2026-12-06 | `08`, `00`, `manifest.json` | **Módulo `08` APROVADO DEFINITIVAMENTE (Arte Final Google Flow `Nano Banana Pro 2K` — `65/65` assets `"final"`!):** produzida do zero via Google Flow a arte `2K` (`2752×1536 → 2560×1440`) aprovada no padrão **Legend of Mana, Eastward, Sea of Stars, Valkyrie Profile e Breath of Fire IV** (Candidata 2), aplicada cirurgia invisível (remoção do 2º portão do Quintal → grade contínua, remoção da churrasqueira extra do Baldio e dos 2 barquinhos extras do Córrego), extraída a camada transparente `mapa-bairro-foreground.png` (`2560×1440` RGBA, `0,0 px` de deriva), recalibradas todas as coordenadas `R1–Q5` + 8 barreiras (`BAR_03` Portão Sul do Baldio) em `08-mapa-mundi.md` (`2.5`) e auditados `65/65` assets `"final"` (`0` erros, `0` órfãos). |
| 2026-12-06 | `00`, `02`, `08`, `09`, `13`, `15` | **Auditoria QG do Módulo `08` (1º Módulo da Onda 3 Fechado!):** validados em disco os `65/65` PNGs (`28,86 MB`, `0` erros, `0` órfãos, `mapa-bairro-topdown.png` `2560×1440` RGB `6,05 MB` + `mapa-bairro-foreground.png` `2560×1440` RGBA `0,28 MB`), auditada visualmente sobre o mapa a calibração dos `23` POIs (`R1–Q5`), `5` Fast Travels (`hubNodesNormalized` exato) e `8` retângulos de barreiras (`BAR_01A`–`BAR_07`), verificados `19/19` NPCs / `5/5` Side Quests / `6/6` Minigames / zero termos legados, conciliada a descrição `7` barreiras lógicas em `8` retângulos + zona de gatilho do Portão `Q4` e dica visual `BAR_04` em `08`, e propagados handoffs + contagem `65/65` para `02`, `09`, `13` e `15`. |
| 2026-12-06 | `02`, `00` | Decisão 1 fechada: fluxo completo do Duelo de Muro (`ModoDuelo` 1v1) em 1 painel VS com **Luta Rápida Aleatória** em 1 clique, regra de Ranking (conta `vs_ia` humano e `local_2p`; exclui `simulacao_ia`), validações POO (`BatalhaInvalidaError`/`JogadorNaoEncontradoError`) e tela de resultado bilíngue (`Revanche` / `Trocar Luta` / `Voltar`). |
| 2026-12-06 | `02`, `00` | Decisão 2 fechada: **5 Desafios Táticos (`ModoDesafiosTaticos`)** todos liberados desde o início (Opção A, paridade com `03`), setup com `Time Recomendado` (1 clique) ou `Montar Meu Esquadrão`, títulos ***Estrategista do Beco*** (`5/5`) e ***Grão-Mestre dos Telhados*** (`5× Rank S`), tela de resultado com `NOVO RECORDE!` e nota de sincronização `Rex` → `Chrono` na Prova 5. |
| 2026-12-06 | `02`, `00` | Decisão 3 fechada: **Lobby & Hotseat do Multiplayer (`ModoMultiplayer`)** com 4 abas (`pvp_solo`/`pvp_equipe`/`coop_equipe`/`simulacao_equipe`), grade `2×2` por slots com badges `J1–J4/IA`, **`Preencher Rápido`** (presets *Gangue do Beco* e *Corte de Don Bigode*), faixa de turno colorida não-bloqueante (`J1`–`J4`) em ritmo Sakurai e toggle **Vizinhança Interativa Local** via `CanalPartida`. |
| 2026-12-06 | `02`, `00` | **Módulo `02` APROVADO (Decisão 4 fechada):** consolidado o schema `EstadoSalvoJogo` (`versao: 1` retrocompatível unificando `03`, `05`, `12` + bloco `estatisticas` excluindo simulações IA), catálogo oficial dos **16 Títulos/Medalhas 100% derivados** (`1` Campanha + `2` Desafios + `7` Minigames + `6` Side Quests) com tela `Ranking & Medalhas` em 3 abas, diagrama de fluxo global com **isolamento total da Campanha**, mapa das 7 exceções `DominioError` (zero DOM em `src/domain/`) e handoffs fechados para `08`, `09`, `13`, `14` e `15`. |
| 2026-12-06 | `00`, `02`, `08`, `09`, `13`, `14`, `15` | **Auditoria QG do Módulo `02` (`11/15` módulos fechados!):** validados os `16/16` Títulos caractere-a-caractere contra `03` e `05`, auditados os contratos contra o código baseline (`ModoDuelo.ts`, `ModoDesafiosTaticos.ts`, `ModoMultiplayer.ts`, `ModoBatalha.ts`, `GerenciadorJogo.ts`, `PersistenciaService.ts`) e registradas 3 notas cirúrgicas de implementação em `15` (clonagem de gatos em `GerenciadorJogo` para isolar Campanha/impedir `ModoBatalha.ts:799` de inflar `vitorias` em simulações IA, validação `<= tamanhoEsquadraoJogador` em `ModoDesafiosTaticos.ts` e suporte a presets `gangue_beco`/`corte_don_bigode` em `iniciarMultiplayer`); handoffs propagados para `08`, `09`, `13`, `14` e `15`. |
| 2026-12-06 | `13`, `00` | Decisão 1 fechada: Design System em 2 eixos independentes (`data-periodo="dia\|noite"` × `data-lente="felina\|humana"`), tema solar *Pergaminho/Madeira Quente* no Dia + índigo na Noite, paleta completa de tokens CSS (`combate`, `5` facções `06`, `J1–J4` Hotseat `02`, `6` Jobs `07`), tipografia offline-first (`1` `.woff2` local display + sans nativa + `tabular-nums`), Tela Título sobre `mapa-bairro-topdown.png` e Barra Superior Global Persistente com atalhos `M`/`Tab`/`L`/`Esc`. |
| 2026-12-06 | `13`, `00` | Decisão 2 fechada: componente `CardGato` (compacto × expandido com 7 atributos, Peculiaridade Sakurai, Especial e sprite `idle`), tela `Meus Gatos` vitrine das 13 combinações (cadeado clicável invocando `RacaGato.validarClassePermitida()` para demonstrar `CombinacaoRacaClasseError` real em Toast), layouts padronizados dos 4 modos paralelos (`02`/`03`) e tela `Ranking & Medalhas` em 3 abas (`Ranking`, `Recordes/Relíquias/Causos`, `Títulos X/16`). |
| 2026-12-06 | `13`, `00` | Decisão 3 fechada: `CaixaDialogoView` (`SessaoDialogo`, 5 molduras reativas ↔ polaroid, anti-spoiler `Oncinha`, blips/ducking `12`, toggle inline de Lente), `ToastService` polimórfico cobrindo 7/7 subclasses reais de `DominioError` (com tag monospace discreta da classe POO + `sfx_ui_erro_dominio`) e catálogo dos `7` modais padronizados sobre `ModalBase` (Taverna da Dona Mimi, Draft `1 de 3`, Soneca no Muro, Aviso Pré-Chefe `Q4`, Resultado unificado com slot único de Bônus Pré-Luta, Epílogo `16:9` e Mapa Expandido `Tab`). |
| 2026-12-06 | `13`, `00`, `09`, `15` | **Módulo `13` APROVADO (Decisão 4 fechada):** especificadas arquitetura modular (`src/styles/*` `5` arquivos + `src/ui/AssetResolver.ts` com `BASE_URL` + `AppShell.ts` com isolamento da Campanha + `components/*` + `views/*`, zero DOM em `src/domain/` e zero `alert()`), responsividade (`>=1280×720` / `768–1279px` / `<768px`) + WCAG AA / `prefers-reduced-motion`, DoD 100% fechado e handoffs propagados para `09` e `15`. |
| 2026-12-06 | `00`, `13`, `15` | **Auditoria QG do Módulo `13` (`12/15` módulos fechados!):** validados contra o código-fonte real todos os `7/7` códigos de `DominioError`, os tetos exatos dos 7 atributos em `RacaGato.ts` (`95/23/16/20/19/23`), os símbolos de `FabricaGatos.ts` (`JOBS_GATO`, `listarJobsPermitidosParaRaca`, `RacaGato.validarClassePermitida`) e a fórmula da `Soneca no Muro` (`0.5` em `ModoCampanhaCidade.ts`); registradas em `15` as notas para `GerenciadorJogo.atualizarGato()` (edição rápida em `Meus Gatos` preservando encapsulamento) e empacotamento local da fonte `.woff2` em `public/fonts/`. |
| 2026-12-06 | `09`, `00` | Decisão 1 fechada: Wireframe Macro desktop `1280×720+` zero-scroll (Topo `68px` Timeline + Rodada/Dia-Noite + Barra recolhida `13` + Barra HP VIP `40px` condicional · Palco `16:9` · Rodapé `148px` Dock `66%` / Log Dual `34%`) e Grade Base Unificada dos 8 slots (`baselineY` nativo garantindo `1.6×` em Don Bigode) + `arenaSlotsOverride` opcional no `manifest.json` calibrado nos 5 PNGs (`rua-das-casas` desobstruindo a Lixeira e `quintal-do-cachorro` com Slot VIP + flanqueio dos 2 guardas). |
| 2026-12-06 | `09`, `00` | Decisão 2 fechada: Elementos Interativos híbridos (Sub-menu `Explorar Cenário` + Pins discretos calibrados nos 5 cenários via `arenaElementos` no `manifest.json`), Micro-HUD compacto sob os pés (HP/Garra/4 Status/getter polimórfico `indicadorCargas` zero `instanceof`/selo `🛡️ Coberto` + disparo real de `AlvoInvalidoError`/`BatalhaInvalidaError`/`JogadorDerrotadoError` em Toasts) e Inspeção Rápida em Mini-Tooltip Flutuante Inteligente (`hover 250ms` / botão `ⓘ` touch). |
| 2026-12-06 | `09`, `00` | Decisão 3 fechada: Lente Humana (`260ms`, `data-lente`) com moldura sutil "Janela do Vizinho", balões de intenção PvE (seta SVG pontilhada no hover ou próximo turno evitando poluição) / ameaças públicas PvP e gaveta retrátil `📡 Radar do Bairro` com *Carga do Rei* + trava anti-spoiler (`Gato Fofão da Casa do Fundo`) + selo `Trégua do Graveto`; Faixa Hotseat colorida (`J1–J4`) e popover discreto `🎉 Vizinhança` (Modo Festa). |
| 2026-12-06 | `09`, `00`, `manifest.json` | **Módulo `09` APROVADO (Decisão 4 fechada — `13/15` módulos fechados!):** fechado Dock de Comandos (`6` ações com pré-seleção Sakurai, demonstração real de `EnergiaInsuficienteError`, troca rápida em `Reposicionar`, atalhos `1–6`/`Setas`/`Enter`/`Esc`/`Espaço`/`V`), Log Dual compacto, arquitetura `src/ui/battle/*` (`5` módulos + `src/styles/battle.css` sobre `ContextoPalco` `10`, `AudioService` `12` e Design System `13`), extensões polimórficas `Gato.indicadorCargas` e `Gato.especialAceitaAliado` (zero `instanceof` na UI), responsividade `3` breakpoints, sincronização de `arenaBaseSlots`/`arenaSlotsOverride`/`arenaElementos` em `public/assets/manifest.json` (`65/65` assets `"final"` preservados) e handoffs fechados para `15`. |
| 2026-12-06 | `00`, `09`, `15` | **Auditoria QG do Módulo `09` (Onda 3 Obrigatória 100% Fechada! — `13/15` módulos aprovados):** validados os `65/65` assets `"final"` (`0` erros, `0` órfãos, `0` termos legados), plotados visualmente os `5` cenários `1280×720` com sprites reais (`160×160` + Don Bigode `256×256`) validando `arenaBaseSlots`, `arenaSlotsOverride`, `arenaElementos` (`8/8` IDs exatos contra `ElementoCenario.id`) e formações do Ato V / Prova 5; ajustado o posicionamento do Micro-HUD em `slot 0` (acima da cabeça) + limite `560px` da Barra VIP para zero oclusão visual e registradas em `15` as notas técnicas de domínio (`ModoBatalha.obterPrevisaoTimeline`, `proximoReposicionarEhGratis`, `Gato.especialPronto`, callback `onEventoVizinhanca` sem `instanceof`, `+2 🐾` dinâmico no Cochilo do `vira_lata` e fallback `4v4` em `bossVipEsquadraoB`). |
| 2026-12-06 | `00`, `03`, `08`, `10`, `11`, `12`, `13`, `14`, `15` | **Revisão Geral Pré-Onda 4 & Abertura da Onda 3.5 (`Frentes L1–L7`):** auditoria holística identificou 7 lacunas herdadas de atalhos antigos frente ao salto de qualidade artística do jogo; abertas oficialmente as **7 Frentes de Coesão Total** (`L1` Sprites Overworld Top-Down `08`, `L2` Arte/Telas dos 6 Minigames `03`, `L3` BGMs Individuais & Partituras `12`, `L4` VFX Pixel Art de Especiais/Combos `10`, `L5` Atlas de Ícones Pixel Art `13`/`09`, `L6` Vinheta Pós-ADR-016 + Higiene Textual `11`/`04`/`05`/`06`, e `L7` Fechamento `14` + Pipeline Lossless `15`) com pastas/chaves isoladas no `manifest.json`. |
