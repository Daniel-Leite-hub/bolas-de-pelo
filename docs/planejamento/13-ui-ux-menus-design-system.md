# Módulo 13 — UI/UX Global, Menus & Design System

- **Núcleo:** C · Arte, Interface, Espetáculo & Áudio
- **Status:** `APROVADO` *(Design System, fluxos, `CardGato`, `CaixaDialogoView`, Toasts `7/7`, `7` Modais e **Frente L5 — Atlas de Ícones Pixel Art 32-bit** `100%` concluídos e aprovados: `28/28` PNGs `"final"` RGBA `0/255` em `public/assets/icones/` sob `"icones"` no `manifest.json` + contrato `AssetResolver.obterUrlIcone`)*
- **Versão Alvo:** `v1.0.0`
- **Depende de:** `01-sistema-batalha.md`, `02-arquitetura-outros-modos.md`, `03-design-minigames.md`, `05-missoes-secundarias.md`, `06-npcs-retratos-dialogos.md`, `07-arte-retratos-sprites-herois.md`, `08-mapa-mundi.md`, `12-direcao-audio.md`
- **Alimenta:** `09-tela-batalha.md`, `15-governanca-poo-escopo-qa.md`
- **Código Alvo:** `src/main.ts`, `src/styles/*`, `src/ui/components/*`, `src/ui/views/*`

---

## 1. Telas Fora da Batalha Que Precisam de Coesão Visual

1. **Tela Título / Entrada & Painéis dos Modos Paralelos (`02` / `03` APROVADOS):** logotipo *Bolas de Pelo: Guerra dos Becos*, ilustração/parallax do bairro, botões diretos (`Continuar / Mapa do Bairro`, `Duelo Rápido`, `Desafios Táticos`, `Minigames do Bairro`, `Multiplayer`) e atalho 1-clique *"Carregar Elenco Demo (6×6)"*.
   - **Duelo de Muro 1v1 (`02`):** setup em 1 painel VS (Desafiante × Oponente com retrato `160×160`, seletor de IA condicional, 5 terrenos bilíngues, `Dia`/`Noite`, `vs_ia`/`local_2p`/`simulacao_ia`), botão **`Luta Rápida Aleatória`** 1-clique e resultado bilíngue (`Revanche` / `Trocar Luta` / `Voltar`).
   - **5 Desafios Táticos (`02`):** todas as 5 Provas do Beco **liberadas desde o início** (Opção A) com melhor Rank (`—`/`B`/`A`/`S`), Dica Tática bilíngue, **`Jogar com Time Recomendado`** (1 clique) ou **`Montar Meu Esquadrão`**, e resultado com selo `NOVO RECORDE!` (`Tentar Novamente` / `Próxima Prova` / `Lista de Desafios`).
   - **Minigames do Bairro (`03`):** tela dedicada com todos os **6 minigames liberados desde o início**, seletor de gato protagonista (`ELENCO_DEMO_PADRAO` ou cadastro próprio), painel de `recordesMinigames` (`B/A/S`), os **6 Títulos + *Lenda de Kamurobeco***, controles espelhados teclado + mouse/toque e alternância ao vivo da **Lente Felina ↔ Humana** no HUD.
   - **Multiplayer Local, Co-op & Simulação (`02`):** 4 abas (`pvp_solo`, `pvp_equipe`, `coop_equipe`, `simulacao_equipe`), grade `2×2` por slots com badges clicáveis `J1–J4/IA` (impedindo ID duplicado), **`Preencher Rápido`** (presets *Gangue do Beco* e *Corte de Don Bigode*) e toggle **Vizinhança Interativa Local (Modo Festa)**.
2. **Barra Superior Persistente (`02` / `08` / `12`):**
   - Navegação limpa (`Campanha (Mapa)`, `Duelo`, `Desafios`, `Minigames`, `Multiplayer`, `Meus Gatos`, `Ranking`) com **isolamento total da Campanha**: alternar para qualquer modo paralelo apenas pausa `exploracao_bairro` sem resetar posição, HP, `bonusPreLutaAtivo` ou `GerenciadorMissoes`.
   - **Toggle Global `Lente Felina ↔ Lente Humana`** (sincronizado com `GerenciadorJogo`).
   - **Controle Compacto de Áudio (`12`):** botão **`Som ↔ Mudo`** (atalho **`M` exclusivo** fora de inputs; **`Tab` reservado** ao Mapa Expandido/Viagem Rápida de `08`) + botão lateral abrindo **mini-popover** com 2 sliders independentes (**Música** default `65%`, **Efeitos** default `85%`), sincronizado com `AudioService` e `PersistenciaService`.
   - **HUD Compacto da Exploração Top-Down (`08` APROVADO):** no canto inferior esquerdo sobre o mapa, mini-faixa do quarteto (4 retratos + HP), badge do **1 Bônus Pré-Luta ativo** (`03`/`05`), contador `Causos X/5` e dica de objetivo atual estilo *Yo-kai Watch*; no topo/canto, **banner discreto de entrada de setor (`~2s`, não-bloqueante, bilíngue Felina × Humana)** e **Minimapa + Modal de Mapa Expandido (`Tab`)** com Viagem Rápida para setores liberados; modal de **Aviso Pré-Chefe no Portão `Q4`** (*Esquadrão 4/4*, *Bônus Pré-Luta*, *Trégua com Chrono `Q1`*, *Causos `X/5`*); pausa obrigatória do movimento da filinha sempre que Diálogo, Taverna, Minigame ou Mapa Expandido estiverem abertos.
3. **Tela de Cadastro & Inspeção de Gatos (Vitrine da ADR-015 — 13 Combinações Blindadas):**
   - Seleciona 1 das **6 Raças** → exibe os **7 atributos base**, Bônus Sakurai e Fraqueza Cômica.
   - **Filtra/destaca automaticamente apenas as 2–3 Classes permitidas** via `listarJobsPermitidosParaRaca(codigoRaca)`, mostrando o **preview do sprite exato (`spriteVarianteId`)** e explicando com humor por que as demais estão bloqueadas!
   - Permite testar/demonstrar o tratamento de exceções (`JogadorDuplicadoError`, `CombinacaoRacaClasseError`, `BatalhaInvalidaError`) via **Toasts elegantes de erro** (requisito obrigatório do edital POO!).
4. **Diário de Missões Secundárias (`05`), Relíquias & `Ranking & Medalhas` em 3 Abas (`02` / `03` / `05`):**
   - **Aba 1 — Ranking de Gatos:** placar de vitórias (`GerenciadorJogo.obterRanking()`, sem inflar com simulações IA) + resumo de `estatisticas` (`duelosVencidos`, `partidasMultiplayerJogadas`, `vitoriasCoop`).
   - **Aba 2 — Recordes:** melhores Ranks `S/A/B` dos **5 Desafios Táticos** + `recordesMinigames` dos **6 Minigames (`03`)** + *Relíquias Conquistadas* + *Causos do Quarteirão (`0/5 → 5/5`)* (`PersistenciaService.missoesSecundariasConcluidas`).
   - **Aba 3 — Títulos (`X/16`):** os **16 Títulos 100% derivados** em `GerenciadorJogo.obterTitulosDesbloqueados()` (`1` Campanha *Salvador do Quarteirão* + `2` Desafios *Estrategista do Beco* / ***Grão-Mestre dos Telhados*** + `7` Minigames incl. ***Lenda de Kamurobeco*** + `6` Side Quests incl. ***Lenda do Quarteirão***).
5. **Caixa de Diálogo JRPG Reutilizável (`06` / `11` — alimentada por `SessaoDialogo`):**
   - Retrato `160×160` expressivo com **Moldura Reativa à Lente** (5 temas Felinos: `aliado_bairro`, `imperio`, `boss_vip`, `morador_homenagem`, `easter_egg_dq` ↔ cartão polaroid/crachá Humano), micro-animações CSS por expressão (`feliz`, `dramatico`/`furia`, `sardinha`), brasão SVG para o Narrador Épico e trava anti-spoiler de **Oncinha** via `NpcBairro.obterTitulo()`.
   - Suporte a escolhas fechadas DQ3 (`opcoesResposta`), efeito máquina de escrever suave (clique acelera / pula) com **`tocarBlipNpc(npcId?, expressao?)`** (`7` perfis vocais + narrador) e **`aplicarDucking("dialogo")`** (`70%` BGM — contrato `12`), e botão inline para alternar **Lente Felina ↔ Humana** no meio da fala!
6. **Sistema Global de Toasts de Exceções POO:**
   - Captura todas as **7 subclasses de `DominioError`** com ícone distinto, título claro, som **`sfx_ui_erro_dominio`** (`12`) e texto amigável (sem `alert()` nativo nem crashes no console).

---

## 2. Diretrizes de Design System (Hi-Bit JRPG Aconchegante)

- **Identidade:** visual quente de cidade pequena brasileira em pixel art 32-bit (PS1/GBA) — bordas de janela clássicas de JRPG com altíssima legibilidade (fonte display estilizada apenas em títulos; fonte sans/pixel limpa e legível em textos de regras e diálogos!).
- **Dois Temas Atmosféricos Coordenados:**
  - **Dia (Tarde de Sol):** creme quente, dourado de pôr do sol, verde-folha, azul céu.
  - **Noite (Madrugada dos Telhados):** índigo profundo, amarelo quente de poste de rua, lilás arcano, ciano luar.
- **Responsividade:** layout principal otimizado para `1280×720+` (notebook/monitor da sala de aula do IFPI), degradando com elegância em telas menores sem quebrar a Arena 2×2 nem a câmera top-down e o Minimapa do Mapa-Múndi (`08`).

---

## 3. Decisões Fechadas

### 3.1 Design System (Tokens CSS, Eixos Dia/Noite × Lente, Tipografia Offline-First), Tela Título & Barra Global *(Decisão 1 Fechada)*

- **Arquitetura de Temas em Dois Eixos Independentes (`<html data-periodo="..." data-lente="...">`):**
  - **Eixo 1 — Atmosfera (`data-periodo="dia" | "noite"` — Opção A aprovada):**
    - **`dia` (*Tarde de Sol* — padrão da Tela Título, Menus e Mapa-Múndi `08`):** estética aconchegante de pergaminho/madeira quente estilo *Legend of Mana / Sea of Stars / Breath of Fire IV*, harmonizada ao Mapa-Múndi solar (sem ciclo Dia/Noite no mapa, contrato `06`/`08`). Overlays sobre o mapa/arena usam superfície ardósia quente semitransparente de alto contraste.
    - **`noite` (*Madrugada dos Telhados* — batalhas noturnas e overlays dramáticos):** evolui o baseline de `src/styles/main.css` para índigo profundo, luz amarela de poste, lilás arcano e ciano luar.
  - **Eixo 2 — Perspectiva (`data-lente="felina" | "humana"` — transição `260ms`, zero *layout shift*):**
    - **`felina` (Épico JRPG 32-bit):** janelas com borda dupla chanfrada (`--radius-janela: 4px`), filete interno dourado, cantoneiras pixeladas sutis e molduras de retrato coloridas pelas 5 facções (`06`).
    - **`humana` (Cotidiano do Bairro):** mesmas dimensões e posições, transicionando suavemente para cartão/caderno de vizinhança (`--radius-janela: 12px`, papel-kraft quente `#fdf8ef`, borda suave `#c7b49b`) e retratos em formato polaroid/crachá.
- **Paleta Oficial de Tokens CSS (`src/styles/tokens.css` — compartilhada com `09` e `10`):**

| Categoria | Tokens Oficiais | Valores (`dia` / `noite` ou Fixos) |
| :--- | :--- | :--- |
| **Atmosfera `dia`** | `--bg-dia`, `--surface-panel`, `--surface-elevated`, `--surface-hud-overlay`, `--border-jrpg`, `--border-jrpg-inner`, `--text-primary`, `--text-secondary`, `--gold-jrpg`, `--folha-dia`, `--ceu-dia` | `#f4e6cc` · `#fbf3e4` · `#fffaf0` · `rgba(42,31,37,0.90)` · `#8a5d3b` · `#e6b85c` · `#261c17` · `#5e4b3f` · `#d98a1c` *(em fundo escuro: `#f5b942`)* · `#2f855a` · `#2b7bb9` |
| **Atmosfera `noite`** | `--bg-noite`, `--surface-panel`, `--surface-elevated`, `--surface-hud-overlay`, `--border-jrpg`, `--border-jrpg-inner`, `--text-primary`, `--text-secondary`, `--gold-jrpg`, `--lilas-arcano`, `--ciano-luar` | `#14121f` · `#201c33` · `#2a2442` · `rgba(20,18,31,0.92)` · `#4b4175` · `#f5b942` · `#f4f1ea` · `#b9b2cc` · `#f5b942` · `#a78bfa` · `#67d8ef` |
| **Combate, Status & Ranks (`01`/`03`/`10`)** | `--danger`, `--heal`, `--shield`, `--debuff`, `--fury`, `--claw`, `--rank-s`, `--rank-a`, `--rank-b` | `#e04f5f` (`Arranhado`) · `#34c77b` (Cura) · `#4ea8de` (`Pelo Blindado`) · `#9b6bff` (`Adoentado`) · `#ff7b29` (`Arrepiado`) · `#f7c948` (Garra) · `#f5b942` · `#38bdf8` · `#94a3b8` |
| **5 Molduras de Facção (`06`)** | `--faccao-aliado`, `--faccao-imperio`, `--faccao-boss-vip`, `--faccao-morador`, `--faccao-easter-egg` | `#e8a838` · `#b83b5e` · `#7c3aed` *(+ brilho `#f5c542`)* · `#4caf7d` · `#38bdf8` |
| **4 Jogadores Hotseat (`02`/`09`)** | `--player-j1`, `--player-j2`, `--player-j3`, `--player-j4` | `#f5b942` (`J1` Dourado) · `#3b9eff` (`J2` Azul) · `#34c77b` (`J3` Verde) · `#a855f7` (`J4` Roxo) |
| **6 Cores-Assinatura dos Jobs (`07`)** | `--job-guerreiro`, `--job-fortaleza`, `--job-ninja`, `--job-cavaleiro`, `--job-sacerdote`, `--job-mago` | `#3b82f6` · `#d97706` *(+ aço `#94a3b8`)* · `#e11d48` · `#9f1239` · `#14b8a6` · `#8b5cf6` |

- **Par Tipográfico 100% Seguro Offline (Opção A aprovada):**
  - **`--font-display`:** 1 arquivo local leve `.woff2` (`~20–40 KB`, ex.: *Silkscreen* ou *Press Start 2P*, empacotado localmente via Vite / `public/fonts/` — zero dependência de CDN/internet na banca do IFPI), com fallback `"Trebuchet MS", "Segoe UI", sans-serif` e `font-display: swap`. Restrito a logotipo, títulos de tela, badges `Rank S/A/B`, banners de setor e cut-ins.
  - **`--font-body`:** `"Segoe UI", system-ui, -apple-system, BlinkMacSystemFont, "Roboto", sans-serif` — garante leitura confortável em projetor/notebook para diálogos, regras, cards e toasts.
  - **`--font-mono`:** `ui-monospace, "Cascadia Mono", "Consolas", monospace` + `font-variant-numeric: tabular-nums` — números de HP, 7 atributos, dano, timers de minigame e placares sem tremor horizontal.
  - **Pixel Art Nítida:** classe utilitária `.pixel-art { image-rendering: pixelated; image-rendering: crisp-edges; }` aplicada a todos os sprites (`640×640`, `1536×1536`), retratos (`160×160`) e cenários.
- **Tela Título (Key Art Dedicada `1280×720` em `manifest.json["vinhetas"]["tela-inicial"]`):**
  - Fundo principal usando a key art Hi-Bit Pixel Art 32-bit dedicada **`/assets/vinhetas/tela-inicial.png`** (`1280×720` `"final"`, resolvida com `import.meta.env.BASE_URL`, céu aberto no topo central reservado ao logotipo tipográfico, Don Bigode no muro ao fundo e o bando de heróis à frente; preserva `mapa-bairro-topdown.png` como fallback caso necessário e movimento sutil respeitando `prefers-reduced-motion: reduce`) + vinheta solar aconchegante.
  - Logotipo tipográfico ***Bolas de Pelo: Guerra dos Becos*** posicionado sobre o céu aberto superior central com subtítulo reativo à Lente (*"Crônicas do Quarteirão"* ↔ *"15 Minutos Antes do Jantar"*).
  - Hierarquia direta de ações: CTA primário **`Continuar Campanha`** (ou **`Nova Campanha`**), grade dos 4 modos paralelos (**`Duelo 1v1`**, **`Desafios Táticos`**, **`Minigames do Bairro`**, **`Multiplayer`**), atalho 1-clique **`Carregar Elenco Demo (6×6)`** (quando ainda não carregado) e acessos rápidos a **`Meus Gatos`** e **`Ranking & Medalhas`**.
- **Barra Superior Global Persistente (`height: 56px` desktop) & Mapa Fechado de Atalhos:**
  - **Esquerda:** Logo compacto (volta à Tela Título) + 7 destinos (`Campanha (Mapa)`, `Duelo`, `Desafios`, `Minigames`, `Multiplayer`, `Meus Gatos`, `Ranking`). Quando o jogador navega para um modo paralelo tendo uma Campanha ativa em `exploracao_bairro`, exibe badge discreto **`Campanha pausada`** confirmando o isolamento total do estado (`02`).
  - **Direita:** Toggle **`🐾 Lente Felina ↔ 🪟 Lente Humana`** + controle compacto de áudio **`🔊 Som / 🔇 Mudo`** com botão `▾` abrindo **mini-popover** com 2 sliders (**`Música 65%`** e **`Efeitos 85%`**, sincronizado com `AudioService` e `PersistenciaService` — contrato `12`).
  - **Durante Batalha (`09`) / Minigame (`03`):** recolhe a barra de navegação de telas para dar foco total à arena, mantendo visíveis Lente, Áudio (`Som/Mudo` + popover) e botão contextual `Sair / Voltar` (com confirmação se em combate).
  - **Atalhos Globais Fechados (sempre ignorados quando foco está em `input`/`textarea`/`select`):**
    - **`M`** → alternar Mudo (`12`),
    - **`Tab`** → abrir/fechar Mapa Expandido & Viagem Rápida em `exploracao_bairro` (`08`),
    - **`L`** → alternar Lente Felina ↔ Humana,
    - **`Esc`** → fechar modal ou popover aberto.

### 3.2 `CardGato` (Compacto × Expandido), `Meus Gatos` (13 Combinações), Modos Paralelos & `Ranking & Medalhas` *(Decisão 2 Fechada)*

- **Componente Reutilizável `CardGato` (consome `Gato`, `RacaGato`, `JOBS_GATO`, retratos `160×160` e sprites `640×640`):**
  - **Variante Compacta** *(lista `Meus Gatos`, Taverna da Dona Mimi, Duelo, seletor de Minigame e slots `2×2` de Multiplayer/Desafios)*:
    - Filete superior na cor-assinatura do Job (`--job-*`) + retrato `heroi-<spriteVarianteId>.png` (`56×56px` `.pixel-art`).
    - Nome, `#ID`, badges de **Raça** e **Job**, selo de **Linha Ideal** (`🛡️ Infantaria` ou `✨ Retaguarda` + alcance) e micro-faixa tabular com `HP`, atributo ofensivo principal (`FOR`/`INT`), `VEL` e `Garra (ini/max)`.
    - Slot contextual opcional no canto: selo `Em uso` (impedindo ID repetido), pill clicável `J1–J4/IA` (Multiplayer) ou mini-barra de HP atual (Taverna/Campanha).
  - **Variante Expandida** *(inspeção de gato e preview na Oficina de Cadastro)*:
    - Cabeçalho com retrato `160×160` + **preview animado do sprite `idle` (`6 fps`, `4×4`)** lado a lado + `apelidoGangue` + contador de `vitórias`.
    - **Grade dos 7 Atributos** com barras normalizadas sobre os tetos reais do domínio (`VID 95`, `FOR 23`, `DEF 16`, `VEL 20`, `FUR 19`, `INT 23`, `GAR 3/6`) em `tabular-nums`.
    - **Peculiaridade Racial (Sakurai):** 2 linhas explícitas — `+ Bônus` (`--heal`) e `! Fraqueza Cômica` (`--fury`/`--danger`).
    - **Especial do Job:** `nomeEspecial`, custo em bolinhas de Garra (`2–3 pts`) e `resumoMecanica`.
- **Tela `Meus Gatos` — Vitrine da ADR-015 (13 Combinações Blindadas, layout 2 colunas `1280×720+`):**
  - **Esquerda (Elenco Cadastrado):** botão 1-clique **`Carregar Elenco Demo (6×6)`**, filtro rápido por Raça/Job, lista de `CardGato` compacto com inspeção expandida ao clicar, edição rápida de nome/gangue e exclusão com confirmação (`GerenciadorJogo.excluirGato`).
  - **Direita (Oficina de Cadastro):** campos `ID` (pré-preenchido via `proximoIdDisponivel()`, editável para permitir testar `JogadorDuplicadoError`), `Nome`, `Apelido da Gangue`, `Posição Inicial` (auto-sugerida por `linhaIdeal`), seletor das **6 Raças** e matriz das **6 Classes**.
  - **Demonstração ao Vivo de `CombinacaoRacaClasseError` (Opção A aprovada):** ao selecionar uma Raça, as 2–3 Classes permitidas (`listarJobsPermitidosParaRaca`) ganham destaque e atualizam o preview vivo do sprite `spriteVarianteId`; as classes proibidas permanecem visíveis com ícone de cadeado e motivo cômico por Raça, e **clicar no cadeado invoca a validação real do domínio (`RacaGato.validarClassePermitida`)** disparando o Toast elegante de `CombinacaoRacaClasseError` + `sfx_ui_erro_dominio` (provando ao vivo na banca do IFPI que a regra vive em `src/domain/`, zero `alert()`).
- **Layout Consolidado dos 4 Modos Paralelos (`02`/`03` — zero telas duplicadas, 100% sobre `CardGato`):**
  - **Duelo 1v1 (`02`):** 1 painel **VS** (Desafiante × Oponente com `CardGato`, seletor IA condicional, 5 terrenos bilíngues, `Dia`/`Noite`, controle `vs_ia`/`local_2p`/`simulacao_ia`) + botão **`⚡ Luta Rápida Aleatória`** em 1 clique.
  - **Desafios Táticos (`02`):** grade com todas as **5 Provas do Beco liberadas desde o início**, melhor Rank (`—`/`B`/`A`/`S`), Dica Tática bilíngue e 2 CTAs (**`Jogar com Time Recomendado`** 1-clique ou **`Montar Meu Esquadrão`**).
  - **Minigames do Bairro (`03` + Frente `L2`):** barra superior com seletor de gato protagonista (`CardGato` mini) + grade `3×2` dos **6 minigames todos liberados** usando as **`6` capas dedicadas `1280×720` de `public/assets/minigames/bg-*.png`** (`obterUrlMinigameBackground`), melhor pontuação/Rank (`B/A/S`) e indicador **`Lenda de Kamurobeco: X/6 Rank S`**.
  - **Multiplayer (`02`):** 4 abas (`pvp_solo`, `pvp_equipe`, `coop_equipe`, `simulacao_equipe`), 2 quadros `2×2` (`Infantaria` 2 slots + `Retaguarda` 2 slots) com badges clicáveis `J1–J4/IA` nas cores `--player-j1..j4`, botão **`Preencher Rápido`** (presets *Gangue do Beco* / *Corte de Don Bigode*) e toggle **`Vizinhança Interativa Local (Modo Festa)`**.
- **Tela `Ranking & Medalhas` em 3 Abas (`02` / `03` / `05`):**
  1. **Aba 1 · Ranking de Gatos:** placar por vitórias (`GerenciadorJogo.obterRanking()`, sem inflar por simulações IA) com retrato `160×160` + 3 cards resumo de `estatisticas` (`Duelos Vencidos`, `Partidas Multiplayer`, `Vitórias Co-op`).
  2. **Aba 2 · Recordes, Relíquias & Causos:** melhores Ranks `S/A/B` (insígnias pixel art `48×48` via `obterUrlIcone("ranks", rank)`) dos **5 Desafios** + `recordesMinigames` dos **6 Minigames** + galeria das **6 Relíquias (`PetiscoReliquia`, ícones pixel art `64×64` via `obterUrlIcone("reliquias", codigo)`)** + **Diário dos 5 Causos do Quarteirão (`0/5 → 5/5`)** com status e textos bilíngues.
  3. **Aba 3 · Títulos (`X/16`):** estante das **16 Medalhas 100% derivadas** (`1` Campanha + `2` Desafios + `7` Minigames + `6` Side Quests) usando os selos pixel art `48×48` (`campanha`, `desafio`, `minigame`, `causo`, mapeados por `manifest.icones.titulosMapa`) e `medalha-bloqueada.png` (`48×48`) para medalhas ainda não conquistadas, destacando em moldura dourada os **3 Brasões Exclusivos `64×64` dos Meta-Títulos Supremos** (*Grão-Mestre dos Telhados*, *Lenda de Kamurobeco* e *Lenda do Quarteirão*) e exibindo o critério de desbloqueio nas medalhas ainda bloqueadas.

### 3.3 Caixa de Diálogo JRPG (`CaixaDialogoView`), Toasts POO (`7/7` `DominioError`) & Catálogo dos `7` Modais Padronizados *(Decisão 3 Fechada)*

- **Caixa de Diálogo JRPG Reutilizável (`CaixaDialogoView` ← `SessaoDialogo` `06`):**
  - Ancorada na base da tela (`max-width: 960px`, centralizada) sobre backdrop suave que **pausa automaticamente o movimento da filinha** em `exploracao_bairro` (`08`).
  - **Retrato `160×160` + Moldura Reativa à Lente (`06`):** `5` molduras ornamentadas Felinas (`aliado_bairro`, `imperio`, `boss_vip` com brilho púrpura/dourado, `morador_homenagem`, `easter_egg_dq`) ↔ cartão polaroid/crachá Humano; Narrador Épico (`npcId` ausente) exibe **brasão SVG** (patinha solar de Dia / lua crescente à Noite); micro-animações CSS por expressão (`feliz`, `dramatico`/`furia`, `sardinha`, respeitando `prefers-reduced-motion`).
  - **Trava Anti-Spoiler de `Oncinha`:** sempre consulta `NpcBairro.obterTitulo(lente, { oncinhaRevelado })` (`Gato Fofão da Casa do Fundo` até a revelação na Batida 2 do Epílogo).
  - **Fluxo Sakurai, Escolhas DQ3 & Áudio (`12`):** máquina de escrever ágil (`~22ms/caractere`; instantânea com `prefers-reduced-motion`) onde 1º clique/`Espaço`/`Enter` completa o texto e 2º avança; aciona `AudioService.aplicarDucking("dialogo")` (`70%` BGM) + `tocarBlipNpc(npcId?, expressao?)` a cada 2–3 letras visíveis; escolhas `opcoesResposta` empilhadas com navegação `↑/↓ + Enter` ou clique; **botão inline `🐾 ↔ 🪟`** no cabeçalho para alternar a Lente ao vivo no meio da fala sem reiniciar a digitação.
- **Sistema Global de Toasts POO (`ToastService` — Cobertura 100% das `7` Subclasses de `DominioError`):**
  - Empilhado no canto superior direito abaixo da Barra Global (`max: 3` simultâneos, auto-close `4,5s` com pausa no hover e botão `×`, `role="alert"` / `aria-live="assertive"`, zero `alert()` nativo), disparando `sfx_ui_erro_dominio` (`12`).
  - **Etiqueta POO Discreta (Opção A aprovada):** cada toast de erro de domínio exibe no rodapé uma tag monospace discreta com o nome real da classe de exceção capturada (ex.: `CombinacaoRacaClasseError`), valorizando a avaliação acadêmica de POO do IFPI sem prejudicar a clareza da mensagem amigável.
  - Suporta também variantes positivas (`sucesso` `--heal`, `info` `--gold-jrpg`) para cadastro salvo, desbloqueio de títulos e aplicação de bônus pré-luta.

| Subclasse `DominioError` | `erro.codigo` (Código Real) | Token de Cor | Ícone & Ação UX |
| :--- | :--- | :--- | :--- |
| `JogadorDuplicadoError` | `JOGADOR_DUPLICADO` | `--fury` | Selo `#ID` duplicado + sugere `proximoIdDisponivel()` |
| `JogadorNaoEncontradoError` | `JOGADOR_NAO_ENCONTRADO` | `--fury` | Lupa/pata + recarrega lista atualizada |
| `JogadorDerrotadoError` | `JOGADOR_DERROTADO` | `--danger` | Ícone `Zzz`/fora de combate em batalha |
| `EnergiaInsuficienteError` | `ENERGIA_INSUFICIENTE` | `--claw` | Garrinha vazia destacando `atual / necessária` |
| `BatalhaInvalidaError` | `BATALHA_INVALIDA` | `--danger` | Espadas barradas (preserva o setup preenchido!) |
| `AlvoInvalidoError` | `ALVO_INVALIDO` | `--shield` | Mira barrada (ex.: Retaguarda sob Cobertura) |
| `CombinacaoRacaClasseError` | `COMBINACAO_RACA_CLASSE_INVALIDA` | `--debuff` | Cadeado + exibe classes permitidas da Raça |

- **Catálogo dos `7` Modais Padronizados (todos sobre um único `ModalBase` acessível com *focus trap*, `Esc`, pausa da filinha `08` e `sfx_ui_clique`/`sfx_ui_confirmar`/`sfx_ui_cancelar`):**
  1. **`ModalTavernaMimi` (*Taverna do Leite Morno* — `npc_dona_mimi`):** recrutamento DQ3 do quarteto no Prólogo + troca livre de integrantes entre Atos em `R2` (Esquerda: 4 slots `2×2` com `CardGato` compacto + HP; Direita: pool da Taverna com aviso de aplicação automática das Relíquias conquistadas).
  2. **`ModalDraftReliquia` (Draft `1 de 3` pós-Ato — `PetiscoReliquia`):** 3 cards dourados exibindo ícone Pixel Art `64×64` (`.pixel-art`, resolvido via `AssetResolver.obterUrlIcone("reliquias", reliquia.codigo)`), `nome`, `parodiaDe`, `descricao` e `riscoRecompensa` (`01`), seleção em 1 clique + confirmação.
  3. **`ModalSonecaMuro` (Pós-Ato):** resumo acolhedor do quarteto recuperando `+50%` HP perdido + revividos com `50%` + recarga de Tampa/Sachês + Relíquia escolhida → botão **`Voltar ao Bairro`**.
  4. **`ModalAvisoPreChefe` (Portão `Q4` — `08`/`11`):** checklist pré-Ato V (*Esquadrão `4/4`*, *Bônus Pré-Luta*, *Trégua com Chrono `Q1`*, *Causos `X/5`*) + **`[Entrar no Trono de Don Bigode!]`** / **`[Me preparar mais]`**.
  5. **`ModalResultado` (Unificado para Batalha, Desafio, Multiplayer e Minigame — `02`/`03`):** cabeçalho com Vitória/Derrota ou **`Rank S/A/B`** (+ selo **`NOVO RECORDE!`**), resumo bilíngue, título recém-desbloqueado, seletor condicional do **slot único `bonusPreLutaAtivo`** na Campanha (*Manter atual* vs *Substituir pelo novo* — trava anti-*snowball* `03`/`05`) e CTAs de cada modo (`Revanche` / `Trocar Luta` / `Próxima Prova` / `Jogar Novamente` / `Voltar`).
  6. **`ModalEpilogoDono` (`EPILOGO_DONO_CAMPANHA` — 5 Batidas de `11`):** orquestra Batidas 1–2 (`quintal-do-cachorro.png` + corte seco `sfx_record_scratch` + `sfx_porta_creeak` + revelação de **Oncinha**), Batida 3 (vinheta `1280×720` **`epilogo-oncinha-sardinha.png`** + `don-bigode-sardinha.png`), Batida 4 (falas bônus `1–4/5` ou ***Festa do Portão*** `5/5` com `chrono-feliz.png`) e Batida 5 (Cartão Final + Créditos *"Elenco Real de Quatro Patas"* `~15s` puláveis + botões `[Continuar Explorando o Bairro]`, `[Desafio 5: Don Bigode Desperto]`, `[Menu Principal]`).
  7. **`ModalMapaExpandido` (`Tab` / clique no Minimapa — `08`):** `mapa-bairro-topdown.png` ampliado com os 5 pinos de **Viagem Rápida** (`fastTravelPoints`/`hubNodesNormalized`), legenda de pins (Ato, Side Quests `!`/`?`/`✓`, Minigames, Taverna `R2`) e teletransporte em 1 clique para setores liberados. *(A Transição de Fase 2 de Don Bigode reutiliza a própria `CaixaDialogoView` em variante modal `boss_vip` sobre o palco `09`.)*

### 3.4 Arquitetura Modular (`src/styles/*` + `src/ui/*`), Responsividade & Acessibilidade *(Decisão 4 Fechada)*

- **Zero Frameworks & Zero DOM em `src/domain/`:** toda a camada visual permanece estritamente em `src/styles/*` e `src/ui/*` (integrada às pastas já contratadas em `03` `src/ui/minigames/`, `08` `src/ui/map/`, `10` `src/ui/vfx/` e `12` `src/ui/audio/`).
- **Organização de Estilos (`src/styles/` — `5` arquivos enxutos):**
  1. `src/styles/tokens.css`: tokens dos 2 eixos (`data-periodo="dia|noite"` × `data-lente="felina|humana"`), combate/status, `5` facções, `J1–J4`, `6` Jobs e `@font-face` local da fonte display `.woff2`.
  2. `src/styles/base.css`: reset, tipografia (`--font-display`, `--font-body`, `--font-mono` + `tabular-nums`), `.pixel-art`, `:focus-visible` acessível e `@media (prefers-reduced-motion: reduce)`.
  3. `src/styles/components.css`: janelas JRPG ↔ cartões bairro, botões, `BarraGlobal`, `CardGato`, `CaixaDialogoView`, `ToastService`, `ModalBase` e os `7` modais.
  4. `src/styles/views.css`: layouts da Tela Título, `Meus Gatos` (2 colunas), `Duelo`, `Desafios`, `Minigames`, `Multiplayer` (`2×2`), `Ranking & Medalhas` (3 abas) e HUD compacto sobre o Mapa-Múndi (`08`).
  5. `src/styles/main.css`: entrada única importando os módulos acima (e posteriormente os estilos da Arena `09` / VFX `10`).
- **Organização de Código UI (`src/ui/` — TypeScript estrito, `import.meta.env.BASE_URL` centralizado):**
  - `src/ui/AssetResolver.ts`: ponto único de resolução de URLs de `public/assets/manifest.json` e `public/fonts/` com `import.meta.env.BASE_URL` (compatibilidade total com GitHub Pages `/bolas-de-pelo/`), oferecendo helpers tipados (`obterUrlSprite`, `obterUrlRetratoHeroi`, `obterUrlRetratoNpc`, `obterUrlCenario`, `obterUrlVinheta`, `obterUrlOverworldHeroi`, `obterUrlOverworldNpc`, `obterUrlOverworldProp`, `obterUrlMinigameBackground`, `obterUrlMinigameProp`, `obterUrlVfx`, **`obterUrlIcone(categoria, chave)`** cobrindo `"reliquias" | "status" | "recursos" | "cenario" | "ranks" | "medalhas"` + helper opcional `obterUrlMedalhaTitulo(nomeTitulo, desbloqueado)` sobre `manifest.icones.titulosMapa`) e fallback seguro.
  - `src/ui/AppShell.ts` *(instanciado por `src/main.ts`)*: roteador em memória (`RotaTela`: `"titulo" | "campanha_mapa" | "batalha" | "minigame" | "duelo" | "desafios" | "minigames_livre" | "multiplayer" | "meus_gatos" | "ranking"`), aplica `<html data-periodo data-lente>`, coordena atalhos globais (`M`, `Tab`, `L`, `Esc`), garante **isolamento total da Campanha** (suspende `exploracao_bairro` em memória sem resetar estado ao abrir modos paralelos) e captura polimorficamente `DominioError` → `ToastService`.
  - `src/ui/components/`: `BarraGlobal.ts`, `CardGato.ts`, `CaixaDialogoView.ts`, `ToastService.ts`, `ModalBase.ts`, `ModaisCampanha.ts` (`ModalTavernaMimi`, `ModalDraftReliquia`, `ModalSonecaMuro`, `ModalAvisoPreChefe`, `ModalResultado`, `ModalEpilogoDono`, `ModalMapaExpandido`) e `HudExploracaoMapa.ts` *(mini-faixa do quarteto, 1 Bônus Pré-Luta, `Causos X/5`, dica de objetivo e banner de setor `~2s` — contrato `08`)*.
  - `src/ui/views/`: `TituloView.ts`, `MeusGatosView.ts`, `DueloView.ts`, `DesafiosView.ts`, `MinigamesHubView.ts`, `MultiplayerLobbyView.ts`, `RankingMedalhasView.ts`.
- **Higiene & Segurança DOM:** proibição absoluta de `alert()`/`confirm()`/`prompt()` nativos; toda string digitada pelo usuário (nome/apelido de gangue) injetada com `textContent` / sanitização para evitar XSS.
- **Breakpoints Responsivos & Acessibilidade:**
  - **Desktop (`>= 1280×720` — prioridade IFPI):** Barra Global `56px` em linha única, 2 colunas (`Meus Gatos`, `Duelo VS`, `Multiplayer 2×2`), grade `3×2` (`Minigames`), viewport máximo para Mapa-Múndi (`08`) e Arena (`09`).
  - **Notebook / Tablet (`768px–1279px`):** rótulos condensados na Barra Global, `Minigames` `2×3`, `Meus Gatos` empilhado abaixo de `960px`, `CaixaDialogoView` em `94vw`.
  - **Mobile (`< 768px`):** menu compacto mantendo Lente e Áudio sempre visíveis, cards em 1 coluna, `ModalTavernaMimi`/`Multiplayer` em abas para preservar slots legíveis e alvos de toque `>= 44×44px`.
  - **Acessibilidade:** contraste mínimo WCAG AA em `Dia` e `Noite`, `:focus-visible` dourado, `aria-live` nos Toasts/banners e `prefers-reduced-motion: reduce` desativando pan da Tela Título, tremidinhas de retrato e máquina de escrever (texto instantâneo).

### 3.5 Contratos de Handoff Finais (`09` e `15`)

- **Para `09` (Tela de Batalha):**
  - Consumir `src/styles/tokens.css` (`data-periodo="dia|noite"` sincronizado ao `CicloDiaNoite`, `data-lente="felina|humana"`, tokens de status/Garra, `--player-j1..j4` na faixa Hotseat não-bloqueante e `--faccao-boss-vip` na Barra de HP VIP de Don Bigode).
  - Reutilizar `CaixaDialogoView` (variante modal `boss_vip` reservada à Transição Fase 2 de Don Bigode), `ToastService` (capturando `EnergiaInsuficienteError`, `AlvoInvalidoError`, `JogadorDerrotadoError` e `BatalhaInvalidaError`), `ModalResultado`, `ModalEpilogoDono` e `AssetResolver` (`BASE_URL`).
  - Recolher a navegação de telas da `BarraGlobal` em combate, mantendo Lente (`L`), Velocidade (`1x/2x/Instantâneo`), Áudio (`M` + popover) e botão `Sair` com confirmação modal.
- **Para `15` (Governança POO, Escopo & QA):**
  - Verificar **zero imports de `src/ui/` ou APIs de DOM/Audio em `src/domain/`**.
  - Exigir cobertura automatizada validando: (1) `AssetResolver` com prefixo `BASE_URL` cobrindo todos os **`180/180` assets `"final"`** de `public/assets/manifest.json` (`152` até `L4` + **`28` da Frente `L5`** sob `"icones"`, incluindo `obterUrlIcone` e resolução de todos os `16` títulos em `titulosMapa`); (2) mapeamento exaustivo dos **`7/7` códigos de `DominioError`** no `ToastService`; (3) fluxo UI/E2E de cadastro + clique no cadeado disparando `CombinacaoRacaClasseError`, isolamento da Campanha na Barra Global, troca `Dia/Noite` × `Lente Felina/Humana`, e `Ranking & Medalhas` em 3 abas.

---

## 4. Decisões Pendentes para Chat Focado

- [x] **Passo 1 — Design System, Tokens CSS, Tipografia Offline-First, Tela Título & Barra Global:** fechada em `3.1` (dois eixos `data-periodo="dia|noite"` × `data-lente="felina|humana"`, tema solar *Pergaminho/Madeira Quente* no Dia + índigo na Noite, 1 fonte display `.woff2` local + sans nativa + `tabular-nums`, Tela Título sobre a key art dedicada `tela-inicial.png` com fallback `mapa-bairro-topdown.png` e Barra Global com atalhos `M`/`Tab`/`L`/`Esc`).
- [x] **Passo 2 — Cards de Gato, `Meus Gatos` (13 Combinações), Modos Paralelos & `Ranking & Medalhas`:** fechada em `3.2` (`CardGato` compacto/expandido com 7 atributos + Peculiaridade + Especial, cadeado clicável disparando `CombinacaoRacaClasseError` real no domínio, layouts enxutos dos 4 modos `02`/`03` e `Ranking & Medalhas` em 3 abas cobrindo os `16` Títulos derivados).
- [x] **Passo 3 — Caixa de Diálogo JRPG, Toasts das 7 `DominioError` & 7 Modais Padronizados:** fechada em `3.3` (`CaixaDialogoView` com moldura reativa, blips/ducking `12`, anti-spoiler `Oncinha` e toggle inline; `ToastService` cobrindo 7/7 `DominioError` com tag monospace discreta da classe POO; e 7 modais unificados sobre `ModalBase`).
- [x] **Passo 4 — Arquitetura `src/styles/*` + `src/ui/*`, Responsividade (`1280×720+` e telas menores) & Handoffs Finais (`09`, `15`):** fechada em `3.4` e `3.5` (`5` folhas CSS, `AssetResolver` com `BASE_URL`, `AppShell` com isolamento da Campanha, `components/*` + `views/*`, 3 breakpoints responsivos + WCAG AA/`prefers-reduced-motion` e handoffs sincronizados para `09` e `15`).

### 4.1 Frente L5 (Onda 3.5 — Pós-Revisão Geral): Atlas de Ícones Pixel Art 32-bit (`Relíquias`, `Status`, `Elementos` & `Medalhas`) — **CONCLUÍDA (`28/28` `"final"`)**

> Aberta para substituir emojis/SVGs improvisados nos momentos nobres da interface (`ModalDraftReliquia`, Micro-HUD e pins da Arena `09`, `ModalResultado` e `Ranking & Medalhas`) por ícones em **Pixel Art 32-bit Hi-Bit** RGBA `0/255` (`0` pixels magenta, `110,1 KB` totais) coerentes com os retratos `160×160` e os cenários `1280×720`. Pasta dedicada: `public/assets/icones/` (chave raiz isolada `"icones"` em `public/assets/manifest.json`, levando o catálogo para **`180/180` assets `"final"`**).

- [x] **Passo L5.1 — Spec & Produção das `6` Relíquias (`PetiscoReliquia`, `64×64` px):** aprovadas visualmente em `2× NEAREST` + `1:1` (Dia × Noite) e promovidas sob `manifest.icones.reliquias`: `reliquia-sardinha-excalibur.png` (`sardinha_excalibur`), `reliquia-caixa-papelao.png` (`caixa_papelao_mais_um`), `reliquia-erva-gato.png` (`erva_gato_proibida`), `reliquia-coleira-guizo.png` (`coleira_guizo_silencioso`), `reliquia-tigela-ouro.png` (`tigela_ouro_dona_lurdes`) e `reliquia-manual-parkour.png` (`manual_parkour_telhado`).
- [x] **Passo L5.2 — Produção dos `11` Ícones de Combate & Cenário (`32×32` / `48×48` px, Handoff `09`):** aprovados visualmente em `2× NEAREST` + composição `1:1` sobre a Arena `09` (`rua-das-casas.png` / `area-gramada.png`):
  - **4 Status (`32×32`, `manifest.icones.status`):** `status-arranhado.png` (`sangramento`), `status-adoentado.png` (`doente`), `status-arrepiado.png` (`furia`) e `status-pelo-blindado.png` (`escudo_pelo`).
  - **3 Recursos (`32×32`, `manifest.icones.recursos`):** `recurso-ponto-garra.png` (`ponto_garra`), `recurso-tampa-lata.png` (`tampa_lata` · `indicadorCargasTipo: "tampa"`) e `recurso-sache-atum.png` (`sache_atum` · `indicadorCargasTipo: "sache"`).
  - **4 Elementos de Cenário (`48×48`, `manifest.icones.cenario`):** `cenario-carne-varal.png` (`carne_no_varal`), `cenario-lixeira-beco.png` (`lixeira_do_beco`), `cenario-arvore-praca.png` (`arvore_da_praca`) e `cenario-dona-lurdes.png` (`mulher_alimenta_gatos`).
- [x] **Passo L5.3 — `3` Insígnias de `Ranks S/A/B` & `8` Selos de Medalhas (`16` Títulos) + Registro em `manifest.json`:** aprovados visualmente em `2× NEAREST` + prévia `1:1` da Estante (Dia × Noite), com contrato `AssetResolver.obterUrlIcone(categoria, chave)` fechado e `28/28` registrados como `"final"`:
  - **3 Ranks (`48×48`, `manifest.icones.ranks`):** `rank-s.png` (`S`), `rank-a.png` (`A`) e `rank-b.png` (`B`).
  - **5 Selos Modulares (`48×48`, `manifest.icones.medalhas`):** `medalha-campanha.png` (`campanha`), `medalha-desafio.png` (`desafio`), `medalha-minigame.png` (`minigame`), `medalha-causo.png` (`causo`) e `medalha-bloqueada.png` (`bloqueada`).
  - **3 Brasões Exclusivos dos Meta-Títulos Supremos (`64×64`, `manifest.icones.medalhas`):** `supremo-grao-mestre-telhados.png` (`grao_mestre_telhados`), `supremo-lenda-kamurobeco.png` (`lenda_kamurobeco`) e `supremo-lenda-quarteirao.png` (`lenda_quarteirao`) + mapa declarativo `manifest.icones.titulosMapa` cobrindo `16/16` títulos derivados.

---

## 5. Critério de Pronto (DoD)

- [x] Tokens visuais, tipografia, componentes reutilizáveis e fluxo de telas documentados (Seções `3.1`–`3.4`).
- [x] Cobertura de todas as 7 exceções POO no sistema de Toasts verificada contra `src/domain/exceptions/` (Seção `3.3`).
- [x] Status atualizado para `APROVADO` em `00-INDICE-MESTRE.md` e handoffs sincronizados para `09` e `15`.
