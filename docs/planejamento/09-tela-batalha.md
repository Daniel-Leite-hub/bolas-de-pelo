# Módulo 09 — Design & Arte da Tela de Batalha

- **Núcleo:** C · Arte, Interface, Espetáculo & Áudio
- **Status:** `EM_PROGRESSO` *(**65/65 assets visuais `"final"`** prontos em `public/assets/manifest.json` — 5 cenários de batalha `1280×720`, 2 camadas do mapa top-down `2560×1440`, 13 spritesheets heróis `640×640`, 2 boss sheets `1536×1536`, 42 retratos `160×160` e 1 vinheta; falta fechar layout UX/HUD e coordenadas da Arena 2×2)*
- **Versão Alvo:** `v1.0.0`
- **Depende de:** `01-sistema-batalha.md`, `02-arquitetura-outros-modos.md`, `06-npcs-retratos-dialogos.md`, `07-arte-retratos-sprites-herois.md`, `10-animacoes-combos-vfx.md`, `11-chefe-final-don-bigode.md`, `12-direcao-audio.md`, `13-ui-ux-menus-design-system.md`
- **Alimenta:** `15-governanca-poo-escopo-qa.md`
- **Arte/Código Vinculados:** `public/assets/cenarios/{rua-das-casas,area-gramada,terreno-baldio,pequeno-corrego,quintal-do-cachorro}.png`, `public/assets/manifest.json`, `src/domain/modes/ModoBatalha.ts`

---

## 1. O Que Já Existe Hoje (Baseline de Arte & Domínio)

- **5 fundos de batalha finais (`1280×720`, `status: "final"`):**
  - `rua-das-casas.png`, `area-gramada.png`, `terreno-baldio.png`, `pequeno-corrego.png`, `quintal-do-cachorro.png`.
- **Motor completo pronto para alimentar a UI (`ModoBatalha`):**
  - Ordem de turnos por velocidade (*Sora no Kiseki*), formação 2×2 (Esquadrão A à esquerda olhando para direita; Esquadrão B à direita espelhado com `scaleX(-1)`), `CicloDiaNoite`, `obterPainelLenteHumana()`, `EventoCombate[]` com `mensagem` e `mensagemHumana`, e as 7 exceções `DominioError`.

---

## 2. Zonas Obrigatórias da Tela de Batalha (Inspirado em Sakurai + JRPG 32-bit)

1. **Topo — Barra de Ritmo & Perspectiva:**
   - **Timeline *Sora no Kiseki*:** retratos ordenados do gato atual + próximos 5 turnos (reagindo ao vivo a debuffs/terrenos!).
   - **Indicador de Rodada + Ciclo Dia/Noite** (quantas rodadas faltam para virar o horário + alerta de *Hora da Ração* quando ativa).
   - **Toggle Global `Lente Felina 🐾 ↔ Lente Humana 🪟`** (`260ms`, não-bloqueante) + botão **`Velocidade (1x / 2x / Instantâneo)`** (`10` — padrão `1x`, com skip de cut-ins por clique/Espaço) + **Controle Compacto `Som/Mudo` (`M`) + Mini-Popover `Música`/`Efeitos`** (`12`).
   - **Faixa de Turno Hotseat & Vizinhança Local (`02` APROVADO):** em `local_2p`, `pvp_solo`, `pvp_equipe` e `coop_equipe`, exibe faixa colorida não-bloqueante no topo + borda pulsante no retrato/sprite ativo por jogador (**`J1` Dourado · `J2` Azul · `J3` Verde · `J4` Roxo**, ex.: `TURNO DE J2 — Pantera Carmesim`, sem modal de pausa entre turnos); quando o toggle **Vizinhança Interativa Local (Modo Festa)** estiver ligado no Lobby de `ModoMultiplayer`, exibe painel discreto da plateia com os 4 eventos (`soltar_cachorro`, `jogar_sardinha`, `pancada_chuva`, `virar_horario`).
2. **Centro — Palco 2×2 (`16:9` sobre o Cenário):**
   - **Lado Esquerdo (Aliados):** 2 slots de `Retaguarda` (mais à esquerda) + 2 slots de `Infantaria` (centro-esquerda).
   - **Lado Direito (Inimigos):** 2 slots de `Infantaria` (centro-direita) + 2 slots de `Retaguarda` (mais à direita) — ou **Slot VIP do Chefão Don Bigode (`11`)** com suporte a `sheetOverride` do `manifest.json` (`1536×1536`, `6×6` células `256×256`, `baselineY: 232`, `1.6×` maior que heróis, `6` linhas: `idle`, `charge`, `attack`, `special`, `hurt`, `transform`/`defeat`), alternando automaticamente para `charge` (row 1) quando `especialPronto === true` (`>= 3` Garra) e trocando para `don-bigode-fase2.png` via `spriteVarianteId` polimórfico!
   - **Barra de HP VIP do Chefão (`11` — Ato V e Desafio 5):** barra larga ornamentada no topo com **selo visual na marca de `50%` (`82 HP`)** que estilhaça na Fase 2, reativa à Lente + anti-spoiler (`DON BIGODE` ↔ `Gato Fofão da Casa do Fundo`; Desafio 5 entra direto em Fase II com aura e `don-bigode-fase2.png`).
   - **Micro-HUD em cada gato:** barra de Vida limpa, bolinhas/garrinhas discretas de `Pontos de Garra` (`0–5`/`6`), ícones de Status (`Arranhado`, `Adoentado`, `Arrepiado`, `Pelo Blindado`), indicador de cargas (`Tampa de Lata` / `Sachês`) e destaque claro de **quem está agindo** e **alvos válidos**.
   - **Camada de VFX, *Bark Lines* & Feedback (`06` / `10` — Handoff `10` APROVADO):** palco expõe a interface **`ContextoPalco`** (`obterCoordenadaSlot`, `obterElementoSprite`, `aplicarShake`, `abrirModalFase2`) para o `SequenciadorCombate` (`src/ui/vfx/`), com `ControladorSpritesheet` polimórfico (zero `instanceof`), 1 `<canvas>` 2D overlay (`≤ 80` partículas), cut-ins diagonais dos 6 Combos Nomeados + `combo_final_quarteirao` (golpe letal em Don Bigode Fase 2), Inversão 180° / *Peso Pesado*, estados `defeated`/`victory`, números flutuantes, filtro Dia/Noite, marca visual de *Cobertura de Infantaria* e ***bark lines* flutuantes de 1 linha (`~2,2s`, não-bloqueantes)**, reservando pausa modal exclusivamente à **Fase 2 de Don Bigode** (`11`).
3. **Painel Retrátil/Flutuante — *Lente Humana* (`obterPainelLenteHumana()`):**
   - No **PvE:** mostra setas/cartões com a **intenção exata do próximo turno de cada inimigo** (qual alvo e qual ação — sabotável!).
   - No **PvP:** mostra **Alerta de Ameaças Públicas** (quem tem pontos para Especial).
   - **Radar do Bairro & Telegraphing VIP (`11`):** estado do terreno, contador de latidos do **Chrono** (se no Quintal), cargas dos Elementos de Cenário e **banner de *Carga do Rei*** quando Don Bigode atingir `>= 3` Pontos de Garra (`PRÓXIMO: Miado do Chefão (+Adoentado)` / `ALERTA: Miado do Rei Furioso (+Arranhado + Inversão de Flanco!)`). *(Respeitar trava anti-spoiler de `NpcBairro.obterTitulo()` mantendo `"Gato Fofão da Casa do Fundo"` na Lente Humana até o Epílogo!)*
4. **Rodapé — Dock de Comandos & Log Dual:**
   - **6 Ações claras:** `Atacar (+1)`, `Especial (-2/-3)`, `Afiar Garras (+2 + Escudo)`, `Cochilo da Tarde (+3)`, `Explorar Cenário`, e botão lateral `Reposicionar (1 pt / Grátis · não gasta turno)`.
   - **Log de Combate compacto:** alterna automaticamente entre `mensagem` (Felino) e `mensagemHumana` (Humano) sem recarregar a página.
   - **Toast de Exceções POO:** exibe mensagens amigáveis quando `EnergiaInsuficienteError`, `AlvoInvalidoError` ou `JogadorDerrotadoError` são capturados (cumprindo requisito do edital!).

---

## 3. Contratos Que Este Módulo Consome e Produz

- **Consome:** `ModoBatalha`, `PainelLenteHumana`, `EventoCombate`, fluxos/faixa Hotseat e Vizinhança Local (`02`), spritesheets (`07`), efeitos/combos (`10`), HUD especial do Chefe (`11`), `IControladorAudio`/`AudioService` (`12` — conectado a `SequenciadorCombate.onSfx` com `tocarLoteInstantaneo` em `Instantâneo`, `definirPeriodo` e `definirHoraDaRacao` em `bgm_batalha_comum`, `sfx_latido_chrono`, supressão de `sfx_vitoria_fanfarra` no Ato V e Cue Sheet VIP `11`), e **Design System & Componentes Globais (`13` APROVADO)** (`src/styles/tokens.css` com 2 eixos `data-periodo="dia|noite"` × `data-lente="felina|humana"`, tokens de status/Garra, `--player-j1..j4` e `--faccao-boss-vip`, `CaixaDialogoView` variante modal `boss_vip` apenas na Fase 2, `ToastService` cobrindo `7/7` `DominioError`, `ModalResultado`, `ModalEpilogoDono`, `AssetResolver` com `BASE_URL` e `BarraGlobal` recolhida mantendo `L` Lente, Velocidade, `M` Áudio + popover e `Sair`).
- **Produz:**
  - Wireframe definitivo da tela de batalha (desktop `1280×720+` e breakpoint responsivo).
  - Coordenadas normalizadas dos 4+4 slots da arena 2×2 sobre os fundos `1280×720` (evitando cobrir elementos-chave da arte dos cenários!).
  - Especificação visual das molduras de comando, ícones de status/garras e estados de alvo inválido/bloqueado por cobertura.

---

## 4. Decisões Pendentes para Chat Focado

- [ ] **Calibração dos 8 slots (2×2 vs 2×2) sobre os 5 cenários:** usar a mesma grade normalizada nos 5 fundos ou permitir pequenos ajustes por terreno no `manifest.json`?
- [ ] **Elementos Interativos do Cenário:** exibir apenas como sub-menu do botão `Explorar Cenário` ou também como ícones clicáveis brilhando dentro da própria arena (ex.: Carne no Varal, Lixeira, Dona Lurdes na janela)?
- [ ] **Apresentação da Lente Humana:** quando o jogador liga a Lente Humana, aplicamos também uma moldura sutil de "janela de vizinho / visão realista" nas bordas da tela + balões de intenção sobre os inimigos?
- [ ] **Inspeção rápida:** passar o mouse / tocar num gato abre um mini-tooltip com os 7 atributos, Raça (Bônus + Fraqueza) e Classe?

---

## 5. Critério de Pronto (DoD)

- [ ] Layout da Arena 2×2, coordenadas dos slots, HUD da Lente Humana e Dock de Ações aprovados.
- [ ] Zero poluição visual: cada turno legível em menos de 2 segundos (regra Sakurai).
- [ ] Status atualizado em `00-INDICE-MESTRE.md`.
