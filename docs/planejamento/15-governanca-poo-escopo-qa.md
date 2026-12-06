# Módulo 15 — Governança POO, Escopo (`v1.0.0`) & QA

- **Núcleo:** D · Infraestrutura, Escopo & Entrega POO
- **Status:** `EM_PROGRESSO` *(domínio e aplicação já com 39 testes passando e TypeScript strict limpo; acompanhará toda a execução até a tag `v1.0.0`)*
- **Versão Alvo:** `v1.0.0`
- **Depende de:** Todos os módulos (`01`–`14`)
- **Alimenta:** Entrega Final do Trabalho POO (IFPI — ADS, Prof. Ely) + GitHub Pages + `git tag v1.0.0`
- **Arquivos Vinculados:** `README.md`, `docs/GDD.md`, `docs/decisoes-tecnicas.md`, `docs/diario-ia.md`, `tests/*`, `.github/workflows/*`

---

## 1. Checklist Inegociável do Edital POO (Prof. Ely)

| Requisito do Edital (`Trabalho_POO_Arena_de_Batalha_Final.pdf`) | Estado Atual | Meta `v1.0.0` |
| :--- | :---: | :--- |
| TypeScript + HTML + CSS (web jogável publicada) | Parcial (core pronto, UI Fase 4 pendente) | App completo no GitHub Pages (`/bolas-de-pelo/`) |
| Encapsulamento rigoroso (`_nomeAtributo`, getters/setters, sem `set vida` público) | **Atendido** | Manter em Missões (`05`), Minigames (`03`), Narrativa (`06`) e Mapa (`08`) |
| Herança, Polimorfismo, `override`, `super`, classes abstratas | **Atendido** (`Gato`, `EfeitoStatus`, `TerrenoCidade`, `ElementoCenario`, `ModoBatalha`, `EstrategiaIA`, `DominioError`) | Ampliar com `MinigameBairro` (`03`), `ObjetivoMissao` (`05`) e classes de domínio em `narrative`/`map` (`06`/`08`) |
| Separação rigorosa `src/domain` (zero DOM) × `src/application` × `src/ui` | **Atendido** | Blindar `src/domain/minigames`, `src/domain/quests`, `src/domain/narrative` e `src/domain/map` sem DOM |
| Mínimo 3 exceções personalizadas exibidas com `try/catch` na UI | **7 classes prontas no domínio** | Toasts amigáveis testados na UI (`13` / `09`) |
| Mínimo 3 novos tipos de personagens com mecânicas distintas | **6 Jobs jogáveis + Chefe + 13 combinações blindadas** | Todos jogáveis com sprites e retratos finais |
| Mínimo 3 modos de batalha incluindo Duelo | **4 modos principais** + Missões Secundárias + Minigames | Todos navegáveis pelo Mapa-Múndi (`08`) |
| Mínimo 5 cenários de testes automatizados TS com instruções | **39 testes em 7 suítes (Vitest)** | Ampliar com suítes de Minigames (`03`) e Missões (`05`) + E2E no navegador |
| GitHub progressivo em português + **exatamente 2 tags** (`baseline` e `v1.0.0`) | `baseline` selada (`6abeb1b`); 16 commits limpos | Selar `v1.0.0` **somente** após aprovação final do Daniel |
| `README.md` com 8 seções obrigatórias + Diagrama de Classes + Registro de IA (2+ prompts) | Atualizado até ADR-015 | Sincronizar com Minigames, Missões, UI final e link live |

---

## 2. Controle de Escopo `v1.0.0` (Incluindo Missões Secundárias & Minigames)

Para incluir **Missões Secundárias (`05`)** e **Minigames (`03`)** na `v1.0.0` com excelência e zero risco de atraso:
- **Teto enxuto de conteúdo da `v1.0.0`:**
  - **13 combinações blindadas** (+ Don Bigode) — sem adicionar novas raças ou classes.
  - **5 Territórios** + **1 Mapa-Múndi Top-Down (`2560×1440` + foreground `0,0 px`)** — todos já com arte final pronta!
  - **6 Minigames Yakuza/LaD (`03` — `25–40s`):** `MinigameBairro` + 6 subclasses + `AvaliadorJanelaTiming` + `FabricaMinigames` em `src/domain/minigames/` (zero DOM, 100% reuso de cenários/sprites + props SVG/CSS leves, máximo 1 `bonusPreLutaAtivo` por vez sem novas relíquias).
    - *Nota técnica QG (timing de buffs pré-batalha):* buffs aplicados antes da Rodada 1 (`FuriaEffect` / `EscudoPeloEffect` de `1` ou `2` turnos em `mini_corrida_latas`, `mini_treino_malhado` e `mini_serenata_telhado`) devem seguir o padrão da `Caixa de Papelão +1` (`turnos + 1` no construtor do efeito, ou aplicação pós-tick inicial) para não expirarem antes da 1ª ação do gato!
  - **5 Missões Secundárias (*Causos do Quarteirão* — `05`, 1 por território, zero NPC extra):** `ObjetivoMissao` + 3 subclasses (`ObjetivoMinigame`, `ObjetivoCombateTatico`, `ObjetivoInteracaoNpc`), `MissaoSecundaria`, `GerenciadorMissoes` e `FabricaMissoesSecundarias` em `src/domain/quests/` (zero DOM, zero novas Relíquias, slot único `bonusPreLutaAtivo` compartilhado com `03`, Cura Total cortesia).
    - *Nota técnica QG (`QuintalDoCachorro.ts` — Trégua com Chrono):* hoje `executarEventoDeRodada(gatosEmCampo, rodadaAtual)` recebe ambos os esquadrões numa lista plana; ao adicionar `treguaChronoAtiva?: boolean`, aceitar também `idsAliadosProtegidos?: ReadonlySet<number>` para que **somente** a Infantaria aliada seja poupada na Rodada 2 enquanto Don Bigode e sua Infantaria ainda reagem normalmente ao latido!
  - **Narrativa, 19 NPCs & 65/65 Assets Finais (`06` / `07` / `08` / `11`):** `src/domain/narrative/` (`DialogoTypes`, `NpcBairro`, `SessaoDialogo`, `CatalogoNpcs`, `BancoDialogos`, zero DOM, retrocompatível com `ModoCampanhaCidade`); **100% da arte finalizada em `public/assets/manifest.json`** (`15/15` sprites `11,06 MB` + `7/7` cenários `13,58 MB` [5 arenas `1280×720` + `mapa-bairro-topdown.png` `2560×1440` + `mapa-bairro-foreground.png` `2560×1440`] + `42/42` retratos `160×160` `1,85 MB` + `1/1` vinheta `2,37 MB` = `28,86 MB`, `0` erros e `0` órfãos!).
    - *Checklist cirúrgico de renomeação `Rex` → `Chrono` (zero quebra de IDs):* atualizar strings/comentários em `QuintalDoCachorro.ts`, `CicloDiaNoite.ts`, `ModoCampanhaCidade.ts`, `ModoDesafiosTaticos.ts`, `ModoBatalha.ts` e `tests/formacao-ciclo-terrenos.test.ts`.
  - **Outros Modos, Persistência Consolidada & 16 Títulos (`02`):** Duelo 1v1 (1 painel VS + *Luta Rápida Aleatória*), 5 Desafios Táticos todos liberados desde o início (Opção A), Multiplayer em 4 abas + grade `2×2` (`J1–J4/IA`) + *Vizinhança Interativa Local*, schema unificado `EstadoSalvoJogo` (`versao: 1` retrocompatível adicionando `estatisticas`, `recordesMinigames`, `missoesSecundariasConcluidas`, `volumeMusica`, `volumeSfx`) e **16 Títulos 100% derivados** em `GerenciadorJogo.obterTitulosDesbloqueados()`.
    - *Notas técnicas QG (`02` — armadilhas verificadas no código baseline):* (1) **Clonagem de combate em `GerenciadorJogo`:** `iniciarDuelo`, `iniciarDesafioTatico`, `iniciarMultiplayer` e `iniciarCampanha` devem clonar gatos via `criarGato(serializarGato(gato))` em vez de passar referências vivas de `_gatos` — isso blinda o isolamento da Campanha pausada, viabiliza `Revanche` com 100% HP e impede que `ModoBatalha.encerrarBatalha()` (L799) infle `vitorias` em `simulacao_ia`/`simulacao_equipe` ou derrotas para a IA; creditar `vitorias` + `estatisticas` no elenco canônico via `registrarResultadoDuelo()` / `registrarResultadoMultiplayer()`; (2) **Limite de esquadrão em `ModoDesafiosTaticos.ts`:** restringir `gatosJogador.length` a `Math.min(definicao.tamanhoEsquadraoJogador, Esquadrao.LIMITE_TOTAL)` (`2`/`3`/`4`, hoje só checa `<= 4`); (3) **Presets de Time B no Multiplayer:** suportar `presetTimeB?: "gangue_beco" | "corte_don_bigode"` em `GerenciadorJogo.iniciarMultiplayer()` para permitir `4v4` em `coop_equipe`/`simulacao_equipe` mesmo com apenas os 6 gatos do `ELENCO_DEMO_PADRAO`.
  - **Mapa-Múndi Top-Down Explorável (`08`):** `src/domain/map/*` (`MapaTypes`, `PontoInteresseMapa`, `BarreiraProgressao`, `PlantaBairro`, `ExploracaoBairro` com `_trilhaFilinha`, AABB, `23` POIs `R1–Q5`, `7` barreiras lógicas em `8` retângulos `BAR_01A`–`BAR_07`, `2` loops destrancáveis, Viagem Rápida e *Fuga pra Varanda* → `R1`, zero DOM) + `src/ui/map/*` (`MapaBairroView` com Y-sorting, foreground e fallback Canvas + `MinimapaOverlay` com `Tab` Viagem Rápida).
    - *Notas técnicas QG (`08`):* (1) estender a zona de gatilho de `Q4` (`x: 1536..1664, y: 368..512`) até a *Calçada da Cerca* para acionar o Aviso Pré-Chefe sem travar na grade; (2) renderizar prop visual leve (caixotes/pegadas) em `BAR_04` pós-Ato II para sinalizar a *Passagem do Muro*.
  - **6 Combos Duplos Nomeados + Finisher Final (`10`):** `CatalogoCombos` em `src/domain/battle/CatalogoCombos.ts` (zero DOM, lookup simétrico `(A,B)===(B,A)`, 100% visual/narrativo sem alterar multiplicadores `35%`/`50%` de *Pulo em Bando*), 5 campos opcionais retrocompatíveis em `EventoCombate` (`iniciadorComboId`, `comboId`, `comboNome`, `absorvidoPorTampa`, `quebrouEscudo`) e stack VFX leve zero-dependências em `src/ui/vfx/` (`SequenciadorCombate` `1x/2x/Instantâneo`, `ControladorSpritesheet`, `MotorParticulasCanvas ≤ 80` partículas + `prefers-reduced-motion`, `RenderizadorCutIn` + `FabricaSvgVfx`, `combo_final_quarteirao`).
  - **Áudio 100% Procedural Web Audio API (`12`):** `src/ui/audio/*` (`AudioTypes`, `CatalogoAudio`, `SintetizadorSfx`, `SequenciadorBgm` *lookahead* sem jitter, `AudioService` + `AudioServiceNulo`, zero DOM/Audio em `src/domain/`, zero arquivos externos/dependências): `7` BGMs chiptune 16-bit, `58` SFX, `7` perfis vocais dos `19` NPCs + narrador, `DynamicsCompressorNode`, desbloqueio lazy + `visibilitychange` e `volumeMusica`/`volumeSfx` retrocompatíveis em `PersistenciaService` (`versao: 1`).
  - **Don Bigode / Oncinha VIP (`11` — 7/7 assets `"final"` entregues em `public/assets/manifest.json`):** spritesheets `1536×1536` (`6×6` células `256×256`, `sheetOverride`), 4 retratos `160×160` (`majestoso`, `furia`, `derrotado`, `sardinha`) e vinheta `1280×720` (`epilogo-oncinha-sardinha.png`). No domínio (`GatoChefe.ts`): adicionar `override get spriteVarianteId()` e `especialPronto` sem alterar os números congelados (`165 HP`, `3 pts`, `1.25×/1.55×`).
- **Higiene do Git & Performance Web:** `Trabalho_POO_Arena_de_Batalha_Final.pdf`, **`Fotos animais/`** e `gato_persa/` blindados no `.gitignore` (fotos reais pessoais nunca sobem pro GitHub público!); antes do deploy `v1.0.0`, avaliar compressão lossless/otimizada dos PNGs grandes (`mapa-bairro-topdown.png` ~6,05 MB, `don-bigode*.png` ~3 MB e `epilogo-oncinha-sardinha.png` ~2,4 MB) para carregamento instantâneo no GitHub Pages sem perda de qualidade.

---

## 3. Portão de Qualidade (Quality Gate) a Cada Entrega de Código

Antes de qualquer commit de código na `main`:
1. `npm.cmd run typecheck` (`tsc --noEmit`) → **0 erros**.
2. `npm.cmd test` (`vitest run`) → **100% dos testes verdes** (incluindo suíte de `src/domain/minigames/` com Ranks `B/A/S` determinísticos, invariante zero-atropelamento e `recordesMinigames`; suíte de `src/domain/quests/` cobrindo as 3 subclasses de `ObjetivoMissao`, transições de estado, reconhecimento retroativo só na mesma Campanha, esquadrão `9601–9603` nas 13 combinações, não-empilhamento de `bonusPreLutaAtivo`, efeito exclusivo da Rodada 2 em `treguaChronoAtiva`, `obterFalasBonusEpilogo()` `0`/`1–4`/`5/5` e `missoesSecundariasConcluidas`; suíte de `src/domain/narrative/` cobrindo os 19 `NpcBairro`, `resolverExpressao()`, `obterChaveRetrato()`, anti-spoiler de **Oncinha**, `SessaoDialogo` com `{nomeLider}` / loop *"Mas tu deves!"* / *"Metade do Quarteirão"*, `CatalogoNpcs` e `BancoDialogos` com zero imports de DOM; suíte de `src/domain/map/` validando `PlantaBairro` [`23` POIs `R1–Q5`, `19` NPCs, `5` Atos, `5` Side Quests, `6` Minigames, `5` pontos de Viagem Rápida] e `ExploracaoBairro` [colisões AABB, desbloqueio progressivo dos `2` loops sem quebra de sequência, filinha `1→4` gatos, Viagem Rápida restrita a setores liberados e *Fuga pra Varanda* → `R1`]; suíte do Módulo `02` validando clonagem/isolamento entre Campanha ativa e modos paralelos, `estatisticas` e Ranking excluindo `simulacao_ia`/`simulacao_equipe`, derivação determinística dos **16 Títulos** em `GerenciadorJogo.obterTitulosDesbloqueados()`, retrocompatibilidade total do `EstadoSalvoJogo` `versao: 1`, limite `<= tamanhoEsquadraoJogador` em `ModoDesafiosTaticos` e presets de Time B no Multiplayer; testes VIP de `GatoChefe` cobrindo `spriteVarianteId` em Fase 1/2 e `iniciarEmFase2: true` e `especialPronto`; testes do Módulo `10` cobrindo `CatalogoCombos` simétrico `(A,B)===(B,A)` e fallback, metadados opcionais em `EventoCombate` — `iniciadorComboId`, `comboId`, `absorvidoPorTampa`, `quebrouEscudo` — e `SequenciadorCombate` em modo `"instantaneo"`; + testes sem DOM do Módulo `12` validando `CatalogoAudio` `7/7` BGMs · `58/58` SFX · `19/19` NPCs, `AudioService` em Node/mock e clamping `[0, 1]` de `volumeMusica`/`volumeSfx` em `PersistenciaService`).
3. `npm.cmd run build` (`vite build`) → **build limpo** (respeitando `base: "/bolas-de-pelo/"`).
4. Na Fase 4/5: **teste E2E ao vivo no navegador** verificando cadastro + toasts de exceção (`JogadorDuplicadoError`, `CombinacaoRacaClasseError`, `EnergiaInsuficienteError`), Mapa-Múndi, Campanha + Missões + Minigames, Duelo, 5 Desafios, Multiplayer, Lente Felina ↔ Humana, Dia ↔ Noite, Don Bigode Fase 2 + Epílogo do Dono, zero erros de console e carregamento de 100% das imagens.

---

## 4. Critério de Pronto Final (`v1.0.0`)

- [ ] Todos os módulos `01`–`15` com status `INTEGRADO` no `00-INDICE-MESTRE.md` (exceto adaptador Online remoto se deixado para `v1.1+`).
- [ ] `README.md`, `docs/GDD.md`, `docs/decisoes-tecnicas.md`, `docs/diario-ia.md` e Diagrama de Classes 100% sincronizados com o código final.
- [ ] GitHub Actions publicando com sucesso em `https://daniel-leite-hub.github.io/bolas-de-pelo/`.
- [ ] Aprovação explícita do Daniel para criar e enviar `git tag v1.0.0`.
