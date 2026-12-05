# Módulo 08 — Design & Arte do Mapa-Múndi (O Bairro)

- **Núcleo:** C · Arte, Interface, Espetáculo & Áudio
- **Status:** `EM_PROGRESSO` *(`mapa-bairro.png` 1280×720 final e `hubNodesNormalized` prontos; ciclo Dia/Noite removido do Mapa-Múndi pelo Módulo `06`; falta design de interação e sub-pins dos 19 NPCs / 5 Side Quests / 6 Minigames)*
- **Versão Alvo:** `v1.0.0`
- **Depende de:** `02-arquitetura-outros-modos.md`, `03-design-minigames.md`, `04-historia-missao-principal.md`, `05-missoes-secundarias.md`, `06-npcs-retratos-dialogos.md`, `12-direcao-audio.md`
- **Alimenta:** `13-ui-ux-menus-design-system.md`, `15-governanca-poo-escopo-qa.md`
- **Arte Vinculada:** `public/assets/cenarios/mapa-bairro.png`, `public/assets/manifest.json` (`cenarios.mapa-bairro.hubNodesNormalized`)

---

## 1. O Que Já Existe Hoje (Baseline de Arte)

- **Arte principal concluída:** `public/assets/cenarios/mapa-bairro.png` (`1280×720`, `status: "final"`).
- **Coordenadas normalizadas dos 5 territórios já calibradas em `manifest.json`:**
  - `rua_das_casas`: `{ x: 0.21, y: 0.80 }` *(Ato I / Início)*
  - `area_gramada`: `{ x: 0.27, y: 0.44 }` *(Ato II)*
  - `terreno_baldio`: `{ x: 0.53, y: 0.57 }` *(Ato III)*
  - `pequeno_corrego`: `{ x: 0.74, y: 0.59 }` *(Ato IV)*
  - `quintal_do_cachorro`: `{ x: 0.82, y: 0.24 }` *(Ato V — Trono de Don Bigode)*

---

## 2. Papel do Mapa-Múndi na Experiência do Jogo

O Mapa-Múndi é o **coração vivo do jogo** — inspira-se em *Super Mario World*, *Final Fantasy Tactics Advance* e *Yo-kai Watch*:
- **Navegação visual da Campanha (`exploracao_bairro` — contrato do Módulo `04`):**
  - Mostra o caminho ligando os 5 territórios, o marcador do grupo do jogador se deslocando no mapa, território atual destacado e territórios conquistados com bandeira/patinha.
  - Em `rua_das_casas`, oferece acesso permanente entre Atos à **Varanda do Rei Ronrom I (`npc_rei_ronrom`)** e à **Taverna do Leite Morno (`npc_dona_mimi`)** para trocar integrantes do quarteto (com aplicação automática de Relíquias).
  - Ao clicar no `quintal_do_cachorro` antes do Ato V, exibe aviso amigável de preparação pré-chefe (revisar grupo na Taverna, relíquias e side quests pendentes).
  - Em caso de derrota em qualquer Ato, o peão recua visualmente para a varanda da `rua_das_casas` (*Fuga pra Varanda*).
- **Camada de Mundo Vivo:** sobre cada nó (ou em sub-pins ao lado), exibe:
  - Pin principal (coroa/espada) = **Ato da Missão Principal (`04`)**;
  - Pin secundário (`PinMapaMissao` do Módulo `05`: `!` dourado disponível · `!` azul ativa · `?` dourado pronta · `✓` verde concluída) = **5 Missões Secundárias (*Causos do Quarteirão*, 1 por território, clique direto com botão "Iniciar agora!" e Entrega Imediata):**
    - `rua_das_casas` (pós-Ato I): `side_rua_templo_ferro` (`npc_mestre_malhado`);
    - `area_gramada` (pós-Ato II): `side_grama_desforra_varal` (`npc_capitao_lata`);
    - `terreno_baldio` (pós-Ato III): `side_baldio_opera_rival` (`npc_sombra_veludo`);
    - `pequeno_corrego` (pós-Ato IV): `side_corrego_leviata_sardinha` (`npc_general_pacoca`);
    - `quintal_do_cachorro` (pré-Ato V): `side_quintal_tregua_cerbero` (`npc_chrono`);
  - Pin de moradores conversáveis (`06` — **8 NPCs opcionais de `exploracao_bairro`**, apenas falas curtas bilíngues sem interferir na campanha/side quests):
    - `rua_das_casas`: `npc_homura` (*Homura*) + falas de `npc_rei_ronrom`, `npc_dona_mimi`, `npc_dona_lurdes`;
    - `area_gramada`: `npc_thorfinn` (*Thorfinn*) e `npc_tifa` (*Tifa*);
    - `terreno_baldio`: `npc_gatinho` (*Gatinho*) e `npc_slime_felino` (*Slime Peludo* — easter egg DQ5);
    - `pequeno_corrego`: `npc_bill` (*Bill*);
    - `quintal_do_cachorro`: `npc_bell` (*Bell*) e `npc_querem` (*Querem*);
  - Pin de diversão (ícone de estrela/peixe) = **Minigames do Bairro (`03` — distribuídos nos 4 territórios pré-chefe em `exploracao_bairro`):**
    - `rua_das_casas` (pós-Ato I): `mini_corrida_latas`, `mini_treino_malhado` (`npc_mestre_malhado`);
    - `area_gramada` (pós-Ato II): `mini_vigilia_soneca`, `mini_rebatida_beco`;
    - `terreno_baldio` (pós-Ato III): `mini_serenata_telhado`;
    - `pequeno_corrego` (pós-Ato IV): `mini_pesca_corrego`;
    - `quintal_do_cachorro`: reservado ao clímax do Ato V (Don Bigode + Chrono).
  - Atalho de painel lateral para **Duelo**, **5 Desafios Táticos**, **Minigames do Bairro**, **Multiplayer**, **Meus Gatos** e **Ranking** (`02` / `03` / `13`).
- **Reatividade à Perspectiva (`06`):**
  - **Sem ciclo Dia/Noite no Mapa-Múndi (decisão fechada no Módulo `06`):** o mapa mantém iluminação diurna acolhedora fixa para que **todos os 19 NPCs e pins** dos territórios liberados fiquem sempre visíveis e acessíveis durante `exploracao_bairro` *(o ciclo Dia ↔ Noite segue 100% ativo nas batalhas!)*.
  - **Lente Felina ↔ Lente Humana:** alterna os nomes e descrições dos locais no mapa (ex.: *"Estrada dos Monstros de Ferro"* ↔ *"Rua das Casas — cuidado com a moto do entregador"*).

---

## 3. Contratos Que Este Módulo Consome e Produz

- **Consome:** `hubNodesNormalized` do `manifest.json`, estados da Campanha (`04`), lista de Side Quests (`05`), lista de Minigames (`03`), lista de NPCs posicionados (`06`), fluxo dos outros modos (`02`) e trilha/SFX do Módulo `12` (`bgm_mapa_bairro` sem modulação Dia/Noite, `sfx_ui_clique`/`sfx_ui_confirmar`, `sfx_missao_aceita`/`sfx_missao_concluida` e `sfx_derrota_fuga` na *Fuga pra Varanda*).
- **Produz:**
  - Mapa de camadas (Fundo → Trilhas SVG entre nós → Efeito Dia/Noite → Pins interativos → Tooltip/Card de Território → Barra superior de navegação).
  - Especificação de arte complementar (ícones de pins, avatar/peão do esquadrão no mapa, versão ou shader CSS de Noite).
  - Regras de responsividade (como o mapa `16:9` se comporta em telas menores mantendo os pins alinhados pelas coordenadas normalizadas `x, y`).

---

## 4. Decisões Pendentes para Chat Focado

- [ ] **Trilha visual entre os 5 nós:** desenhar linha tracejada animada em SVG ligando `rua_das_casas → area_gramada → terreno_baldio → pequeno_corrego → quintal_do_cachorro` que vai "acendendo" conforme os atos são vencidos?
- [ ] **Ao clicar num território:** abre um **Card/Drawer Lateral do Território** listando tudo disponível ali (Ato Principal, Missão Secundária ativa, Minigame local, NPC para conversar, ou botão "Jogar Duelo aqui")?
- [ ] **Peão do Jogador no Mapa:** usar o retrato/mini-sprite do líder do esquadrão saltitando no nó atual?
- [x] **Arte Noturna do Mapa:** **resolvido no Módulo `06`!** O Mapa-Múndi não terá ciclo Dia/Noite (`mapa-bairro.png` único em iluminação acolhedora; Dia ↔ Noite permanece exclusivo das telas de batalha).

---

## 5. Critério de Pronto (DoD)

- [ ] Wireframe/especificação de interação de todos os pins (Principal, Side Quest, Minigame, NPC, Modos) fechada.
- [ ] Coordenadas normalizadas extras (se houver sub-pins) documentadas e prontas para o `manifest.json`.
- [ ] Status atualizado em `00-INDICE-MESTRE.md`.
