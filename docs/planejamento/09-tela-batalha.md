# Módulo 09 — Design & Arte da Tela de Batalha

- **Núcleo:** C · Arte, Interface, Espetáculo & Áudio
- **Status:** `APROVADO` *(design 100% fechado e sincronizado com `00`, `01`, `02`, `06`, `07`, `10`, `11`, `12`, `13` e `public/assets/manifest.json`: Wireframe Macro `1280×720+` zero-scroll, Grade Base Unificada + `arenaSlotsOverride` + `arenaElementos` nos 5 cenários `1280×720`, Micro-HUD polimórfico zero `instanceof`, Inspeção Rápida, Lente Humana com moldura/balões/Radar/*Carga do Rei* anti-spoiler, Hotseat `J1–J4` + Modo Festa, Dock 6 ações + atalhos + Log Dual, arquitetura `src/ui/battle/*` + `src/styles/battle.css`, responsividade e handoffs fechados para `15`)*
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

## 3. Decisões Fechadas

### 3.1 Wireframe Macro (`1280×720+`) & Calibração dos Slots `2×2` (+ Slot VIP) nos 5 Cenários *(Decisão 1 Fechada)*

- **Macro-Layout Desktop (`1280×720+`, `100vh`, zero scroll vertical, regra Sakurai `< 2s` de leitura):**
  1. **Faixa 1 — Topo (`height: 68px`, overlay `--surface-hud-overlay` + Barra Global `13` recolhida):**
     - **Esquerda:** **Timeline *Sora no Kiseki*** exibindo retrato `160×160` destacado do `gatoDaVez` + próximos **`5`** turnos da fila (`obterOrdemTurnosRestantes()`), com anel de lado (Aliado `--heal`/`--gold-jrpg` × Inimigo `--danger`) e atualização instantânea sob debuffs/terreno (`PequenoCorrego`).
     - **Centro:** Badge de **Rodada** + indicador **`☀️ Dia` / `🌙 Noite`** (com contador regressivo de rodadas até virar horário) + selo pulsante **`🍖 Hora da Ração (+25%/nível)`** quando `nivelHoraDaRacao > 0` + **Faixa Hotseat não-bloqueante** (`--player-j1..j4`) quando houver `> 1` jogador humano (`local_2p`, `pvp_*`, `coop_equipe`).
     - **Direita:** Controles recolhidos do Design System (`13`): **`🐾↔🪟 Lente (L)`**, **`Velocidade (1x → 2x → Instantâneo)`** (`10`), **`🔊/🔇 Áudio (M) ▾`** com mini-popover `Música`/`Efeitos` (`12`) e **`Sair`** (com confirmação modal via `ModalBase`).
     - **Barra de HP VIP do Chefão (condicional, `~40px` acoplada abaixo do topo sobre o céu):** ativada polimorficamente sempre que houver unidade com `sheetOverride` em campo (`don-bigode` / `don-bigode-fase2` — zero `instanceof`!), exibindo **selo visual na marca de `50%` (`82 HP`)**, trava anti-spoiler (`DON BIGODE` ↔ `Gato Fofão da Casa do Fundo`) e borda pulsante `--faccao-boss-vip` na Fase II.
  2. **Faixa 2 — Centro (Palco `16:9` fluido, ~`68%` da altura útil sobre o cenário `1280×720`):**
     - Container `aspect-ratio: 16 / 9` centralizado contendo: fundo pixel art `.pixel-art` → filtro `Dia↔Noite` (`10`) → marca visual de *Cobertura de Infantaria* e pins interativos → sprites ancorados em `baselineY` (`146` heróis / `232` Don Bigode) com `z-index` ordenado por `y` → Micro-HUD por gato → `<canvas>` 2D overlay (`≤ 80` partículas) → camada de cut-ins / *bark lines* `~2,2s` / modal único da Fase 2 (`11`).
  3. **Faixa 3 — Rodapé (`height: 148px`):**
     - **Esquerda (`~66%`):** **Dock de Comandos** (mini-ficha do gato ativo com retrato `160×160` + 6 ações claras e custo de Garra).
     - **Direita (`~34%`):** **Log de Combate Dual** compacto (`3–4` linhas recentes visíveis + scroll discreto, alternando instantaneamente entre `mensagem` Felina e `mensagemHumana` sem recarregar).

- **Escala Nativa & Âncora de Pés (`baselineY`):**
  - Tanto os **13 heróis (`160×160`, `baselineY: 146`)** quanto **Don Bigode (`256×256`, `baselineY: 232`)** usam o **mesmo fator de escala proporcional do palco** (`stageWidth / 1280`, `image-rendering: pixelated`), garantindo automaticamente a proporção oficial **`1.6×`** do Chefão (`256 / 160`) sem distorção de pixels!
  - Inimigos do Esquadrão B (direita) são espelhados exclusivamente no elemento do sprite (`transform: scaleX(-1)`), nunca no Micro-HUD/textos.
  - Ordenação de profundidade (**Y-sorting**): `z-index = Math.round(y * 100)`, garantindo que a fileira inferior (`y ≈ 0.91`) passe limpidamente na frente da fileira superior (`y ≈ 0.79`).

- **Calibração Oficial dos 8 Slots (Opção A — Grade Base Unificada + `arenaSlotsOverride` opcional no `manifest.json`):**
  - Coordenadas normalizadas `(x, y)` no plano `1280×720` representando o **ponto de apoio dos pés (`baselineY`)**, já calibradas para preservar `pequeno-corrego.png` (margem seca a partir de `y ≥ 0.76`) e a zona de combate central (`x ∈ [0.36, 0.64]` livre para dashes, cut-ins e *Carne no Varal*):

| Lado & Fileira | `slot 0` (Superior / Fundo) | `slot 1` (Inferior / Frente) | `solo` (Quando só há `1` gato na fileira / `1v1`) |
| :--- | :---: | :---: | :---: |
| **Esquadrão A · `retaguarda`** | `(0.14, 0.79)` | `(0.18, 0.91)` | `(0.16, 0.85)` |
| **Esquadrão A · `infantaria`** | `(0.32, 0.79)` | `(0.36, 0.91)` | `(0.34, 0.85)` |
| **Esquadrão B · `infantaria`** *(espelhado)* | `(0.68, 0.79)` | `(0.64, 0.91)` | `(0.66, 0.85)` |
| **Esquadrão B · `retaguarda`** *(espelhado)* | `(0.86, 0.79)` | `(0.82, 0.91)` | `(0.84, 0.85)` |

  - **Regras de Encaixe Dinâmico (`1v1`, `2v2`, `3v3`, `4v3`, `4v4` e Slot VIP):**
    - Em **Duelo `1v1` (`ModoDuelo`)** ou **`pvp_solo`**: ambos usam os pontos `solo` de `infantaria` — `(0.34, 0.85)` × `(0.66, 0.85)` — enquadramento cinematográfico de duelo no centro da arena.
    - Em **`2v2` / `3v3` / `4v3` / `4v4`**: cada fileira usa `solo` quando possui `1` membro ou `[slot 0, slot 1]` quando possui `2` membros *(membros caídos mantêm seu slot tombado em `defeated` `hurt[3]+Zzz` para não causar pulos visuais bruscos na formação!)*.
    - **Micro-ajustes por cenário (`arenaSlotsOverride` no `manifest.json` — validados nos 5 PNGs reimaginados `1280×720`):**
      - `rua-das-casas`: desloca o Esquadrão B para manter a **Lixeira de poste + hibiscos (`x: 0.83–0.99`)** 100% desobstruída (`infantaria: (0.65, 0.79) / (0.61, 0.91)` · `retaguarda: (0.80, 0.79) / (0.76, 0.91)` · `solo: 0.63 / 0.78`)!
      - `quintal-do-cachorro` (**Slot VIP Don Bigode**, ativado por `sheetOverride` no `manifest.json`): Don Bigode (`infantaria`, `slot 0`) ancora em **`(0.73, 0.81)`** (cabeça abaixo da Barra de HP VIP, corpo `256×256` livre da *Carne no Varal* `(0.510, 0.525)` e da churrasqueira), o guarda da `infantaria` (`Guarda Real Latão` / `Carrasco do Portão`, `slot 1`) flanqueia à frente em **`(0.61, 0.92)`** e o suporte da `retaguarda` (`Mordomo do Rei` / `Boticário Real`, `solo`) ocupa **`(0.87, 0.86)`** (livre da lixeira metálica do portão em `0.965`).
      - `area-gramada`, `terreno-baldio` e `pequeno-corrego`: utilizam a **Grade Base Unificada** diretamente (zero obstrução sobre mangueira, varal, lixeiras, poltrona ou ponte/riacho, com margem 100% seca no córrego).

### 3.2 Elementos Interativos do Cenário, Micro-HUD dos Gatos & Inspeção Rápida *(Decisão 2 Fechada)*

- **Elementos Interativos do Cenário (Opção A — Híbrido Sincronizado: Sub-menu no Dock + Pins Discretos no Palco):**
  - Os elementos de `TerrenoCidade.elementos` aparecem **no sub-menu do botão `Explorar Cenário`** (nome, usos restantes e resumo de efeito) **e** como **pins clicáveis discretos** ancorados diretamente sobre os objetos da arte `1280×720` via campo opcional `arenaElementos` em `public/assets/manifest.json`:

| Cenário (`manifest.json`) | `elementoId` (`ElementoCenario.id`) | Nome no Domínio | Coordenada Normalizada `(x, y)` | Regra Visual do Pin |
| :--- | :--- | :--- | :---: | :--- |
| `rua-das-casas` | `mulher_alimenta_gatos` | *Dona Lurdes (Tia dos Gatos)* | `(0.265, 0.420)` | Janela azul à esquerda com vasos e tigela · `2/2` no Dia / `🌙 Fechada` à Noite |
| `rua-das-casas` | `lixeira_do_beco` | *Lixeira da Calçada* | `(0.860, 0.820)` | Lixeira metálica de poste no canto inferior direito · `2/2` |
| `area-gramada` | `arvore_da_praca` | *Árvore da Praça* | `(0.250, 0.450)` | Tronco/copa da mangueira à esquerda · `∞` |
| `area-gramada` | `carne_no_varal` | *Carne no Varal* | `(0.525, 0.520)` | Bife iluminado no varal central · `1/1` |
| `terreno-baldio` | `lixeira_do_beco` | *Lixeira Enferrujada* | `(0.085, 0.620)` | Duas lixeiras metálicas amassadas à esquerda · `2/2` |
| `pequeno-corrego` | `arvore_da_praca` | *Árvore da Margem* | `(0.110, 0.400)` | Bananeira com cacho verde na margem esquerda · `∞` |
| `quintal-do-cachorro` | `carne_no_varal` | *Carne no Varal* | `(0.510, 0.525)` | Bife sob raios de sol no varal central · `1/1` |
| `quintal-do-cachorro` | `lixeira_do_beco` | *Lixeira do Portão* | `(0.965, 0.725)` | Lixeira metálica real junto ao portão de madeira à direita · `2/2` |

  - **Comportamento Interativo:**
    - Durante o turno humano, os pins ficam visíveis com badge compacto de usos (`1/1`, `2/2`, `∞`). Ao clicar em `Explorar Cenário`, os pins disponíveis pulsam em `--gold-jrpg` para escolha direta no palco ou no sub-menu.
    - Clicar diretamente num pin disponível durante o turno humano executa `EXPLORAR_CENARIO` (ou pede 1 confirmação rápida se não estiver no modo explorar, evitando clique acidental!).
    - Elementos indisponíveis (`🌙 Fechada` à Noite ou `Esgotado` `0/N`) ficam em opacidade reduzida; clicar neles **ainda invoca `ModoBatalha.executarComando()`** para demonstrar o disparo real de `BatalhaInvalidaError` → `ToastService` (`13`) + `sfx_ui_erro_dominio` (`12`).

- **Micro-HUD por Gato (`width: ~116px` em `1280×720`, jamais espelhado no Esquadrão B — ancorado sob `baselineY` na fileira frontal `slot 1`/`solo` e acima da cabeça na fileira superior `slot 0` para impedir sobreposição pelos sprites da frente; em `quintal-do-cachorro`, a Barra VIP do topo usa `max-width: 560px` centralizada para não colidir com o Radar/Vizinhança):**
  - **Barra de HP limpa:** gradiente semântico (`--heal` > `50%`, `--claw` `25–50%`, `--danger` < `25%`) + texto `atual/max` em `--font-mono` (`tabular-nums`). *(Em unidades com `sheetOverride` como **Don Bigode**, cujo HP principal já ocupa a Barra VIP do topo, a plaquinha sob os pés exibe apenas Garra + Status para evitar redundância visual.)*
  - **Pontos de Garra:** `5` ou `6` bolinhas/garrinhas em `--claw` usando o ícone pixel art `32×32` `recurso-ponto-garra.png` (`AssetResolver.obterUrlIcone("recursos", "ponto_garra")`), pulsando suavemente com contorno dourado quando `pontosHabilidade >= custoPontosEspecial` (sinalizando Especial pronto).
  - **Chips dos 4 Efeitos de Status (`01` + Frente `L5`):** ícones pixel art `32×32` (`obterUrlIcone("status", efeito.id)` — `status-arranhado.png` `--danger`, `status-adoentado.png` `--debuff`, `status-arrepiado.png` `--fury`, `status-pelo-blindado.png` `--shield`) acompanhados do micro-número de turnos restantes (`1–4`).
  - **Indicador de Cargas Polimórfico (zero `instanceof` na UI — extensão cirúrgica recomendada em `Gato.ts`):** getter `public get indicadorCargas(): { readonly tipo: "tampa" | "sache"; readonly atual: number; readonly maximo: number } | null` retornando `null` na superclasse e sobrescrito em `FortalezaDeLata` (`recurso-tampa-lata.png` `32×32`, `×N`, máx. `3`) e `SacerdoteDoSache` (`recurso-sache-atum.png` `32×32`, `×N`, máx. `_estoqueInicial`). *(Os `4` Pins clicáveis de `arenaElementos` e o sub-menu `Explorar Cenário` consomem os ícones `48×48` de `obterUrlIcone("cenario", elemento.id)` em `public/assets/icones/`.)*
  - **Estados de Turno, Alvo & Cobertura de Infantaria (`Esquadrao`):**
    - **Gato da Vez:** anel luminoso sob os pés (`--gold-jrpg` no PvE ou `--player-j1..j4` no Hotseat) + seta indicadora suave acima da cabeça.
    - **Seleção de Alvo (`Atacar` / `Especial`):** alvos válidos exibem **mira pulsante** (dourada/vermelha em inimigos; verde `--heal` em aliados quando o `SacerdoteDoSache` escolhe `Especial` para diferenciar *Bênção do Sachê* de *Miar Sagrado*).
    - **Cobertura de Infantaria:** quando o atacante tem `alcance === "corpo_a_corpo"` e o rival tem `Infantaria` viva, os gatos inimigos na `Retaguarda` recebem o selo **`🛡️ Coberto`** em opacidade reduzida; clicar em um alvo coberto **ainda invoca `ModoBatalha.executarComando()`**, capturando **`AlvoInvalidoError`** via `ToastService` (`13`) e exibindo a prova ao vivo da regra POO!
    - **Gatos Derrotados (`defeated` `10`):** sprite travado em `hurt[3]` tombado + `Zzz`, Micro-HUD reduzido a badge discreto `Zzz` (clicar durante seleção de alvo dispara `JogadorDerrotadoError` → `ToastService`).

- **Inspeção Rápida (Opção A — Mini-Tooltip Flutuante Inteligente):**
  - **Ativação:** `hover` com delay anti-ruído de `250ms` (ou foco via teclado) no desktop; toque no micro-botão `ⓘ` no canto do Micro-HUD em dispositivos touch (`< 768px` ou sem hover), nunca interferindo no clique de seleção de alvo.
  - **Conteúdo Compacto (padrão `CardGato` `13`, `max-width: 280px`):** retrato `160×160` (`48×48px`), Nome + Raça + Job + Alcance (`Corpo a corpo` / `Distância` / `Furtivo`), grade compacta dos **7 atributos** (`VID`, `FOR`, `DEF`, `VEL`, `FUR`, `INT`, `GAR` em `tabular-nums`), **Peculiaridade Racial** (`+ Bônus` / `! Fraqueza`), **Especial + custo**, lista detalhada de Status ativos com duração/efeito e **Relíquias ativas do esquadrão** (`reliquiasA`/`reliquiasB`).
  - **Posicionamento Defensivo:** flip automático horizontal/vertical relativo ao palco para nunca vazar da viewport nem cobrir o alvo clicável ou o Dock de Comandos.

### 3.3 Lente Humana, Telegraphing VIP (Don Bigode/Chrono), Faixa Hotseat & Modo Festa *(Decisão 3 Fechada)*

- **Apresentação Visual da Lente Humana (Opção A — Moldura "Janela do Vizinho" + Balões de Intenção + Gaveta Retrátil `📡 Radar do Bairro`):**
  - Alternância instantânea (`260ms`, não-bloqueante, atalho `L` ou botão no Topo, dispara `sfx_troca_lente` `12`, zero *layout shift*) coordenada ao eixo `<html data-lente="felina|humana">` (`13`).
  - **Moldura Ambiental (`pointer-events: none`):** na Lente Humana, o palco ganha uma moldura sutil de "janela de vizinho / visão cotidiana" nas bordas + selo discreto `🪟 Visão do Vizinho` (enquanto janelas, Barra VIP e Log Dual viram imediatamente para o tema papel-kraft + textos humanos).
  - **Balões & Setas de Intenção no Palco (só visíveis na Lente Humana — regra Sakurai anti-poluição):**
    - **PvE (`PainelLenteHumana.previsoesIA`):** micro-balão limpo acima de cada inimigo IA mostrando ícone da ação + nome curto do alvo (`⚔️ → Arthur`, `✨ Especial → Morgana`, `🍖 → Varal`, `💤 Cochilo`). Para evitar teia visual de 4 setas cruzadas simultâneas, a **seta SVG pontilhada conectando atacante → alvo** aparece ao passar o mouse/focar naquele inimigo **ou** automaticamente para o próximo inimigo a agir na Timeline!
    - **PvP (`PainelLenteHumana.ameacasPublicasPvP`):** exibe exclusivamente o badge público de ameaça nos rivais humanos com `prontoParaUsar === true` (`⚡ Especial Pronto: 3/3`), preservando 100% o sigilo das jogadas privadas (`01`/`02`).
  - **Gaveta Retrátil `📡 Radar do Bairro` (canto superior direito do palco, recolhível em 1 clique para pill compacta):**
    - Exibe `previsaoTerreno` (trânsito na Rua, sombra na Grama, água fria no Córrego, mato alto no Baldio ou contador de latidos do **Chrono** no Quintal + selo verde **`🤝 Trégua do Graveto (Rodada 2)`** quando `treguaChronoAtiva === true`), cargas dos elementos do cenário e nível da **Hora da Ração**.
    - **Telegraphing VIP *Carga do Rei* (`11`):** quando Don Bigode atingir `especialPronto === true` (`>= 3` Garra), ativa o banner explícito no Radar e acima do Chefão (*Fase 1:* `PRÓXIMO: Miado do Chefão (+Adoentado)` · *Fase 2:* `ALERTA: Miado do Rei Furioso (+Arranhado + Inversão de Flanco!)`) + alvo pretendido — mantendo rigorosamente a **trava anti-spoiler** (`Gato Fofão da Casa do Fundo` na Lente Humana até a Batida 2 do Epílogo!).
- **Faixa de Turno Hotseat (`J1–J4`) & Modo Festa (Vizinhança Interativa Local):**
  - **Hotseat (`local_2p`, `pvp_solo`, `pvp_equipe`, `coop_equipe` — `02`/`13`):** sem modal de pausa entre turnos; pílula colorida integrada ao centro do Topo (`TURNO DE J2 — Pantera Carmesim`), contorno pulsante no retrato da Timeline e anel sob os pés do gato ativo nas 4 cores congeladas (`--player-j1` `#f5b942` · `--player-j2` `#3b9eff` · `--player-j3` `#34c77b` · `--player-j4` `#a855f7`).
  - **Vizinhança Interativa Local (`14` APROVADO / `ADR-017`, visível apenas quando `statusVizinhanca.ativa === true` no Lobby de `ModoMultiplayer` `02`):** botão discreto **`🎉 Vizinhança`** no canto superior esquerdo do palco exibindo o contador/estado via `obterStatusVizinhanca()` (zero `instanceof` na UI: **`🎉 3/3`..`1/3`** disponível, **`🎉 ⏳ 1r`** em aguardo da Rodada 2 ou cooldown de 2 rodadas, **`🎉 0/3`** esgotado) e abrindo um micro-popover horizontal com os **4 eventos** (`🐕 Soltar Cachorro`, `🐟 Jogar Sardinha`, `🌧️ Pancada de Chuva`, `☀️🌙 Virar Horário`), exibindo selo discreto **`Último`** no último evento (mantendo clique ativo para demonstrar `BatalhaInvalidaError` → `ToastService`) e fechando automaticamente após disparo válido via callback `onEventoVizinhanca` → `CanalLocal` / `aplicarEventoVizinhanca()`.

### 3.4 Dock de Comandos (`6` Ações), Log Dual, Arquitetura `src/ui/battle/*` & Responsividade *(Decisão 4 Fechada)*

- **Dock de Comandos (`~66%` esquerda do rodapé) & Fluxo Sakurai Zero-Fricção:**
  - **Mini-Ficha do `gatoDaVez`:** retrato `heroi-<spriteVarianteId>.png` (`64×64px` `.pixel-art`), Nome, Job, selo de linha (`🛡️ Infantaria` / `✨ Retaguarda`), barra compacta de HP e Pontos de Garra (`atual/max`).
  - **As `6` Ações Oficiais (`TipoAcaoTurno`):**
    1. **`[1] Atacar (+1 🐾)`:** entra em seleção de alvo já com o **1º alvo inimigo válido pré-selecionado** (confirmável em 1 clique ou `Enter`).
    2. **`[2] <gato.nomeHabilidadeEspecial> (-2/-3 🐾)`:** permanece clicável em estado esmaecido quando `pontosHabilidade < custoPontosEspecial`, invocando `ModoBatalha.executarComando()` para demonstrar **`EnergiaInsuficienteError`** real em Toast (`13`) + `sfx_ui_erro_dominio` (`12`). Quando `gato.especialAceitaAliado === true` (`SacerdoteDoSache`), abre mira mista destacando aliados em verde `--heal` (*Bênção do Sachê*) e inimigos em dourado (*Miar Sagrado*).
    3. **`[3] Afiar Garras (+2 🐾 + Escudo)`:** execução imediata em 1 clique *(com micro-dica contextual de `+1 Tampa` para `fortaleza_lata` e `Sem Escudo` para `bombaim`)*.
    4. **`[4] Cochilo da Tarde (+3 🐾 · Guarda aberta)`:** execução imediata em 1 clique *(com micro-dica contextual de cura extra em `persa`, Sol do Dia ou `area_gramada`)*.
    5. **`[5] Explorar Cenário`:** abre sub-menu compacto acima do Dock listando os elementos do terreno com usos restantes + faz os pins disponíveis no palco pulsarem em `--gold-jrpg` (`3.2`).
    6. **`[6] Reposicionar (1 🐾 / GRÁTIS · Não gasta turno)`:** exibe selo **`GRÁTIS`** quando o *Manual de Parkour do Telhado* ainda tiver o 1º uso gratuito na rodada; move imediatamente (`320ms`) se houver vaga na outra fileira ou entra no modo rápido **`⇄ Escolher aliado para trocar`** quando a linha destino já possuir `2` vivos (`Esc` cancela sem custo; sem Garra dispara `EnergiaInsuficienteError` → `ToastService`).
  - **Atalhos de Teclado da Batalha (zero colisão com `13` — ignorados dentro de inputs):**
    - `1`–`6`: acionar/selecionar as 6 ações do Dock;
    - `←`/`→`/`↑`/`↓`: navegar entre alvos válidos;
    - `Enter`: confirmar ação/alvo pré-selecionado;
    - `Esc`: cancelar seleção de alvo/sub-menu (ou abrir confirmação modal de `Sair`);
    - **`Espaço`**: pular cut-in atual (`SequenciadorCombate.pularAtual()` — contrato `10`);
    - **`V`**: alternar velocidade em ciclo **`1x → 2x → Instantâneo`** (`10`);
    - `L` (Lente Felina ↔ Humana) e `M` (Som/Mudo) herdados da Barra Global (`12`/`13`).
  - **Durante Turno de IA / Simulação (`ehTurnoDeIA() === true`):** o Dock recolhe os botões para uma faixa limpa **`🤖 Turno de <Nome da IA>...`** mantendo ativos os atalhos `V` (velocidade) e `Espaço` (pular cut-in).
- **Log de Combate Dual (`~34%` direita do rodapé):**
  - Exibe as `3–4` últimas entradas de `ModoBatalha.historico` com ícone semântico por `TipoEventoCombate` + scroll discreto para rever todo o combate.
  - Alterna instantaneamente entre `evento.mensagem` (Lente Felina) e `evento.mensagemHumana ?? evento.mensagem` (Lente Humana) preservando posição de scroll.
- **Arquitetura Modular (`src/ui/battle/*` + `src/styles/battle.css`) & Zero `instanceof` na UI:**
  - **Extensões POO cirúrgicas recomendadas em `src/domain/entities/Gato.ts` (zero DOM, zero alteração numérica):**
    - `public get indicadorCargas(): { readonly tipo: "tampa" | "sache"; readonly atual: number; readonly maximo: number } | null { return null; }` *(sobrescrito em `FortalezaDeLata` e `SacerdoteDoSache`)*;
    - `public get especialAceitaAliado(): boolean { return false; }` *(sobrescrito para `true` em `SacerdoteDoSache`)*.
    - Somadas a `GatoChefe.spriteVarianteId` / `especialPronto` (`11`) e `CatalogoCombos` (`10`), garantem **100% de polimorfismo puro sem nenhum `instanceof` na UI de batalha**!
  - **5 Módulos Enxutos em `src/ui/battle/` + `src/styles/battle.css` (importado em `src/styles/main.css`):**
    1. `src/ui/battle/ArenaLayoutConfig.ts`: consome `arenaBaseSlots`, `arenaSlotsOverride` e `arenaElementos` de `public/assets/manifest.json` e resolve coordenadas normalizadas `(x, y)` para `1v1`, `2v2`, `3v3`, `4v3`, `4v4` e Slot VIP (`sheetOverride`).
    2. `src/ui/battle/PalcoArenaView.ts`: implementa a interface **`ContextoPalco`** (`10`: `obterCoordenadaSlot`, `obterElementoSprite`, `aplicarShake`, `abrirModalFase2`), gerencia `ControladorSpritesheet`, `MotorParticulasCanvas` (`≤ 80` partículas), Y-sorting, Micro-HUD, pins interativos, balões/setas da Lente Humana, Tooltip de Inspeção e *bark lines* flutuantes não-bloqueantes (`~2,2s`).
    3. `src/ui/battle/HudTopoBatalha.ts`: renderiza Timeline *Sora no Kiseki*, Rodada/`CicloDiaNoite`/*Hora da Ração*, controles recolhidos (`L`/`V`/`M`/`Sair`), Faixa Hotseat (`J1–J4`), Barra de HP VIP Don Bigode (`50%` selo + anti-spoiler) e popover `🎉 Vizinhança`.
    4. `src/ui/battle/DockComandosView.ts`: renderiza mini-ficha do gato ativo, 6 ações, sub-menu de cenário, seleção de troca do `Reposicionar`, atalhos de teclado e **Log Dual**.
    5. `src/ui/battle/BatalhaView.ts`: orquestra `ModoBatalha`, `SequenciadorCombate` (`10`), `IControladorAudio` (`12` — `definirPeriodo`, `definirHoraDaRacao`, `onSfx`, `tocarLoteInstantaneo`, supressão de `sfx_vitoria_fanfarra` no Ato V e Cue Sheet VIP `11`), `CaixaDialogoView` (variante modal `boss_vip` exclusiva da Fase 2), `ToastService` (`7/7` `DominioError`), `ModalResultado` e `ModalEpilogoDono` (`13`).
- **Responsividade da Tela de Batalha (alinhada aos 3 breakpoints de `13`):**
  - **Desktop (`>= 1280×720` — prioridade IFPI):** layout completo em `100vh` zero-scroll (`68px` Topo + Palco `16:9` + `148px` Rodapé Dock `66%` / Log `34%`).
  - **Notebook / Tablet (`768px–1279px`):** palco `16:9` escala proporcionalmente via `--stage-scale`, gaveta `📡 Radar` inicia recolhida em pill e Log Dual exibe `2` linhas com botão expandir.
  - **Mobile (`< 768px`):** Topo compacto (`Timeline` exibe ativo + `3` próximos), Palco `16:9` full-width com Micro-HUD condensado + botão `ⓘ` de inspeção, Dock em grade `3×2` (alvos de toque `>= 44×44px`) e Log Dual em gaveta retrátil `📜 Log` preservando visibilidade total dos sprites.

### 3.5 Contratos de Handoff Finais (`15` & `manifest.json`)

- **Sincronização em `public/assets/manifest.json`:** registradas as chaves retrocompatíveis `arenaBaseSlots` (raiz), `arenaSlotsOverride` (`rua-das-casas`, `quintal-do-cachorro`) e `arenaElementos` (nos `5` cenários de batalha), preservando intactos os `65/65` assets `"final"`.
- **Para `15` (Governança POO, Escopo & QA):**
  - Validar **zero imports de DOM/HTML/CSS/Audio em `src/domain/`** e **zero `instanceof` na camada `src/ui/battle/`**.
  - Exigir testes Vitest sem DOM cobrindo: (1) getters polimórficos `Gato.indicadorCargas` (`FortalezaDeLata`, `SacerdoteDoSache`, demais Jobs retornando `null`) e `Gato.especialAceitaAliado`; (2) `ArenaLayoutConfig` resolvendo todos os `5` cenários, formações `1v1`..`4v4`, Slot VIP (`sheetOverride`) e `arenaElementos` válidos contra `ElementoCenario.id`; (3) verificação E2E/UI de seleção de alvo coberto disparando `AlvoInvalidoError`, clique em Especial sem Garra disparando `EnergiaInsuficienteError`, troca `Lente Felina ↔ Humana` (sem vazar `"Oncinha"` nem intenções privadas em PvP), e `Reposicionar` com e sem troca de aliado.

---

## 4. Contratos Que Este Módulo Consome e Produz

- **Consome:** `ModoBatalha`, `PainelLenteHumana`, `EventoCombate`, fluxos/faixa Hotseat e Vizinhança Local (`02`), spritesheets (`07`), efeitos/combos (`10`), HUD especial do Chefe (`11`), `IControladorAudio`/`AudioService` (`12` — conectado a `SequenciadorCombate.onSfx` com `tocarLoteInstantaneo` em `Instantâneo`, `definirPeriodo` e `definirHoraDaRacao` em `bgm_batalha_comum`, `sfx_latido_chrono`, supressão de `sfx_vitoria_fanfarra` no Ato V e Cue Sheet VIP `11`), e **Design System & Componentes Globais (`13` APROVADO)** (`src/styles/tokens.css` com 2 eixos `data-periodo="dia|noite"` × `data-lente="felina|humana"`, tokens de status/Garra, `--player-j1..j4` e `--faccao-boss-vip`, `CaixaDialogoView` variante modal `boss_vip` apenas na Fase 2, `ToastService` cobrindo `7/7` `DominioError`, `ModalResultado`, `ModalEpilogoDono`, `AssetResolver` com `BASE_URL` e `BarraGlobal` recolhida mantendo `L` Lente, Velocidade, `M` Áudio + popover e `Sair`).
- **Produz:**
  - Wireframe definitivo da tela de batalha (desktop `1280×720+` e breakpoint responsivo).
  - Coordenadas normalizadas dos 4+4 slots da arena 2×2 sobre os fundos `1280×720` (evitando cobrir elementos-chave da arte dos cenários!).
  - Especificação visual das molduras de comando, ícones de status/garras e estados de alvo inválido/bloqueado por cobertura.

---

## 5. Decisões Pendentes para Chat Focado

- [x] **Passo 1 — Wireframe Macro (`1280×720+`) & Calibração dos 8 slots (`2×2` × `2×2` + Slot VIP Don Bigode) nos 5 cenários:** fechada em `3.1` (Topo `68px` + Barra VIP `40px` condicional + Palco `16:9` + Rodapé Dock `66%`/Log `34%`; Opção A — Grade Base Unificada com `arenaSlotsOverride` opcional no `manifest.json` para `rua-das-casas` e `quintal-do-cachorro`, escala nativa `1.6×` em `baselineY`).
- [x] **Passo 2 — Elementos Interativos do Cenário, Micro-HUD dos Gatos & Inspeção Rápida:** fechada em `3.2` (Opção A híbrida Sub-menu + Pins discretos calibrados nos 5 cenários via `arenaElementos`, Micro-HUD limpo com HP/Garra/4 Status/getter polimórfico `indicadorCargas` zero `instanceof`/selo `🛡️ Coberto` + demonstração real de `AlvoInvalidoError`/`BatalhaInvalidaError`/`JogadorDerrotadoError`, e Opção A Mini-Tooltip Flutuante Inteligente com flip automático).
- [x] **Passo 3 — Lente Humana, Telegraphing VIP (Don Bigode/Chrono), Faixa Hotseat (`J1–J4`) & Modo Festa:** fechada em `3.3` (Opção A Moldura "Janela do Vizinho" + balões de intenção PvE com seta SVG sob hover/próximo turno + badges PvP públicos + gaveta retrátil `📡 Radar do Bairro` com *Carga do Rei* e trava anti-spoiler; Faixa Hotseat colorida não-bloqueante + popover discreto `🎉 Vizinhança`).
- [x] **Passo 4 — Dock de Comandos (`6` ações + atalhos), Log Dual, Arquitetura `src/ui/battle/*`, Responsividade & Sync `manifest.json`:** fechada em `3.4` e `3.5` (pré-seleção Sakurai, demonstração ao vivo de `EnergiaInsuficienteError`, troca rápida em `Reposicionar`, getters polimórficos `indicadorCargas`/`especialAceitaAliado` zero `instanceof`, `5` módulos em `src/ui/battle/` + `src/styles/battle.css`, `3` breakpoints responsivos e coordenadas `arenaBaseSlots`/`arenaSlotsOverride`/`arenaElementos` sincronizadas em `public/assets/manifest.json`).

---

## 6. Critério de Pronto (DoD)

- [x] Layout da Arena 2×2, coordenadas dos slots, HUD da Lente Humana e Dock de Ações aprovados (Seções `3.1`–`3.4` + `public/assets/manifest.json`).
- [x] Zero poluição visual: cada turno legível em menos de 2 segundos (regra Sakurai — zero scroll em `1280×720+`, seta de intenção sob demanda, Micro-HUD limpo e Barra Global recolhida).
- [x] Status atualizado para `APROVADO` em `00-INDICE-MESTRE.md` e handoffs registrados para `15`.
