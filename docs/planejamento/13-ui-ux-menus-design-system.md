# Módulo 13 — UI/UX Global, Menus & Design System

- **Núcleo:** C · Arte, Interface, Espetáculo & Áudio
- **Status:** `PLANEJAMENTO` *(**65/65 assets visuais `"final"`** já disponíveis em `public/assets/manifest.json`, incluindo os 42 retratos `160×160` e o Mapa-Múndi top-down `2560×1440` + foreground do Módulo `08`; substituirá o placeholder atual de `src/main.ts` e `src/styles/main.css` na Fase 4)*
- **Versão Alvo:** `v1.0.0`
- **Depende de:** `01-sistema-batalha.md`, `02-arquitetura-outros-modos.md`, `03-design-minigames.md`, `05-missoes-secundarias.md`, `06-npcs-retratos-dialogos.md`, `07-arte-retratos-sprites-herois.md`, `08-mapa-mundi.md`, `12-direcao-audio.md`
- **Alimenta:** `09-tela-batalha.md`, `15-governanca-poo-escopo-qa.md`
- **Código Alvo:** `src/main.ts`, `src/styles/*`, `src/ui/components/*`, `src/ui/views/*`

---

## 1. Telas Fora da Batalha Que Precisam de Coesão Visual

1. **Tela Título / Entrada:** logotipo *Bolas de Pelo: Guerra dos Becos*, ilustração/parallax do bairro, botões diretos (`Continuar / Mapa do Bairro`, `Duelo Rápido`, `Desafios Táticos`, `Minigames do Bairro`, `Multiplayer`) e atalho 1-clique *"Carregar Elenco Demo (6×6)"*.
   - **Minigames do Bairro (`03`):** tela dedicada com todos os **6 minigames liberados desde o início**, seletor de gato protagonista (`ELENCO_DEMO_PADRAO` ou cadastro próprio), painel de `recordesMinigames` (`B/A/S`), os **6 Títulos + *Lenda de Kamurobeco***, controles espelhados teclado + mouse/toque e alternância ao vivo da **Lente Felina ↔ Humana** no HUD.
2. **Barra Superior Persistente (`08` / `12`):**
   - Navegação limpa (`Mapa do Bairro`, `Duelo`, `Desafios`, `Minigames`, `Multiplayer`, `Meus Gatos`, `Ranking`).
   - **Toggle Global `Lente Felina ↔ Lente Humana`** (sincronizado com `GerenciadorJogo`).
   - **Controle Compacto de Áudio (`12`):** botão **`Som ↔ Mudo`** (atalho **`M` exclusivo** fora de inputs; **`Tab` reservado** ao Mapa Expandido/Viagem Rápida de `08`) + botão lateral abrindo **mini-popover** com 2 sliders independentes (**Música** default `65%`, **Efeitos** default `85%`), sincronizado com `AudioService` e `PersistenciaService`.
   - **HUD Compacto da Exploração Top-Down (`08` APROVADO):** no canto inferior esquerdo sobre o mapa, mini-faixa do quarteto (4 retratos + HP), badge do **1 Bônus Pré-Luta ativo** (`03`/`05`), contador `Causos X/5` e dica de objetivo atual estilo *Yo-kai Watch*; no topo/canto, **banner discreto de entrada de setor (`~2s`, não-bloqueante, bilíngue Felina × Humana)** e **Minimapa + Modal de Mapa Expandido (`Tab`)** com Viagem Rápida para setores liberados; modal de **Aviso Pré-Chefe no Portão `Q4`** (*Esquadrão 4/4*, *Bônus Pré-Luta*, *Trégua com Chrono `Q1`*, *Causos `X/5`*); pausa obrigatória do movimento da filinha sempre que Diálogo, Taverna, Minigame ou Mapa Expandido estiverem abertos.
3. **Tela de Cadastro & Inspeção de Gatos (Vitrine da ADR-015 — 13 Combinações Blindadas):**
   - Seleciona 1 das **6 Raças** → exibe os **7 atributos base**, Bônus Sakurai e Fraqueza Cômica.
   - **Filtra/destaca automaticamente apenas as 2–3 Classes permitidas** via `listarJobsPermitidosParaRaca(codigoRaca)`, mostrando o **preview do sprite exato (`spriteVarianteId`)** e explicando com humor por que as demais estão bloqueadas!
   - Permite testar/demonstrar o tratamento de exceções (`JogadorDuplicadoError`, `CombinacaoRacaClasseError`, `BatalhaInvalidaError`) via **Toasts elegantes de erro** (requisito obrigatório do edital POO!).
4. **Diário de Missões Secundárias (`05`), Relíquias & Ranking:**
   - Seção **Causos do Quarteirão (`0/5 → 5/5`)** listando as 5 Missões Secundárias, os **5 Títulos permanentes** (*Discípulo do Sachê Maromba*, *Cavaleiro do Varal*, *Alma da Lua Cheia*, *Vencedor da Poça*, *Amigo do Cérbero*) e o Meta-Título ***Lenda do Quarteirão*** (em par com ***Lenda de Kamurobeco*** do Módulo `03`), sincronizados com `PersistenciaService.missoesSecundariasConcluidas`.
   - *Relíquias Conquistadas*, *Recordes de Minigames (`03`)*, *Ranks S/A/B dos 5 Desafios* e *Placar de Vitórias dos Gatos*.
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

## 3. Decisões Pendentes para Chat Focado

- [ ] Definir paleta exata de tokens CSS (`--bg-dia`, `--bg-noite`, `--gold-jrpg`, `--danger`, `--heal`, `--shield`, `--debuff`) e par tipográfico (com fallback 100% seguro offline).
- [ ] Definir o visual dos **cards de gato** (compacto na seleção de time, expandido na inspeção) exibindo claramente Raça, Classe, Posição ideal e 7 atributos.
- [ ] Padronizar modais reutilizáveis: **Draft de Relíquia (1 de 3)**, **Recrutamento pós-Ato**, **Soneca no Muro**, **Resultado de Batalha/Minigame** e **Epílogo do Dono**.

---

## 4. Critério de Pronto (DoD)

- [ ] Tokens visuais, tipografia, componentes reutilizáveis e fluxo de telas documentados.
- [ ] Cobertura de todas as 7 exceções POO no sistema de Toasts verificada.
- [ ] Status atualizado em `00-INDICE-MESTRE.md`.
