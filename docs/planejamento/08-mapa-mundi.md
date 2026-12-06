# Módulo 08 — Design & Arte do Mapa-Múndi (O Bairro)

- **Núcleo:** C · Arte, Interface, Espetáculo & Áudio
- **Status:** `EM_PROGRESSO` *(Base e mapa `2560×1440` aprovados; reaberto na **Frente L1** para substituir sprites laterais/medalhões por **Sprites Overworld Top-Down `3/4`** da filinha, dos `18` NPCs no mapa e dos `3` props de barreiras)*
- **Versão Alvo:** `v1.0.0`
- **Depende de:** `02-arquitetura-outros-modos.md`, `03-design-minigames.md`, `04-historia-missao-principal.md`, `05-missoes-secundarias.md`, `06-npcs-retratos-dialogos.md`, `12-direcao-audio.md`
- **Alimenta:** `13-ui-ux-menus-design-system.md`, `15-governanca-poo-escopo-qa.md`
- **Arte Vinculada:** `public/assets/cenarios/mapa-bairro-topdown.png` (`2560×1440` RGB `"final"`), `public/assets/cenarios/mapa-bairro-foreground.png` (`2560×1440` RGBA transparente `"final"`), `public/assets/manifest.json` *(antigo `mapa-bairro.png` `1280×720` removido)*

---

## 1. Direção de Arte & Pivot do Baseline

- **Descarte do `mapa-bairro.png` anterior (`1280×720`):** a primeira versão de mapa panorâmico estático foi **descartada como referência de design** e será substituída por um novo cenário urbano desenhado **a partir do roteiro (`04`), das 5 Side Quests (`05`), dos 6 Minigames (`03`) e dos 19 NPCs (`06`)**.
- **Referências Oficiais (Layout + Arte):**
  - **Layout & Densidade Urbana:** ***Yo-kai Watch 1 & 2*** (Springdale) + ***Yakuza / Like a Dragon*** (Kamurocho compacto cheio de becos e vielas).
  - **Qualidade de Pintura & Pixel Art (Refação do Zero — Etapa Arte B):** ***Legend of Mana*** (PS1, atmosfera pintada à mão/guache), ***Eastward*** (pixel art 32-bit Hi-Bit cinematográfico com iluminação atmosférica quente, sombras longas azuis/roxas e densidade urbana orgânica), ***Sea of Stars*** (volume 3D pixel-by-pixel em pedras/telhas/vegetação), ***Valkyrie Profile*** (riqueza poética 2D) e ***Breath of Fire IV*** (paleta quente terrosa 32-bit Capcom).
- **Escopo Concluído:** planta lógica, coordenadas calibradas (`R1–Q5`, 8 barreiras, 5 Fast Travels), UX, arquitetura POO e a **arte definitiva `2560×1440` (`mapa-bairro-topdown.png` + `mapa-bairro-foreground.png`)** produzida no padrão *Legend of Mana / Eastward / Sea of Stars / Valkyrie Profile / Breath of Fire IV* estão 100% concluídos e registrados como `"final"` em `public/assets/manifest.json`.
- **Sem ciclo Dia/Noite no Mapa-Múndi (decisão fechada no Módulo `06`):** o bairro mantém iluminação diurna acolhedora fixa durante `exploracao_bairro` para que todos os NPCs, Side Quests e Minigames dos setores liberados fiquem sempre visíveis e acessíveis *(o ciclo Dia ↔ Noite segue 100% ativo nas batalhas!)*.

---

## 2. Decisões Fechadas

### 2.1 Navegação Top-Down Livre & Macro-Geografia Urbana *(Decisão 1 Fechada)*

- **Modo de Navegação (Opção B — Exploração Livre Top-Down com Câmera Seguindo):**
  - O jogador explora o bairro **a pé** controlando o líder do esquadrão pelas ruas, calçadas, becos, praça e pontezinha (`WASD` / Setas + clique-para-andar opcional para acessibilidade), com câmera acompanhando suavemente, colisão nas construções/muros/água e **Minimapa do Bairro** no canto da tela.
  - Interação por proximidade (`Espaço` / `Enter` / clique direto no indicador contextual) com NPCs, pontos de Ato Principal, Missões Secundárias, Minigames e serviços (`Varanda do Rei Ronrom I` e `Taverna do Leite Morno`).
  - Toda a lógica espacial (coordenadas lógicas, colisões, barreiras de progressão por Ato, detecção de setor/proximidade e *Fuga pra Varanda*) nasce em **POO pura (`src/domain/map/*`, zero DOM)**, mantendo separação estrita do renderizador em `src/ui/`.
- **Macro-Geografia Aprovada (5 Setores Compactos + Múltiplos Caminhos & Becos):**
  - Em vez de um corredor linear, os 5 territórios congelados (`rua_das_casas`, `area_gramada`, `terreno_baldio`, `pequeno_corrego`, `quintal_do_cachorro`) formam um quarteirão vivo e interconectado por ruas principais, becos de ligação, atalhos de muro, beco secreto e canalzinho urbano:

```text
  NORTE (FUNDO DO BAIRRO)
 +----------------------------------------------------------------------+
 |  [2] AREA GRAMADA (Pracinha)     |   [5] QUINTAL DO CACHORRO         |
 |   - Arvore + Sol (Thorfinn/Tifa) |    [CASA DO FUNDO: Janela/Porta   |
 |   - Banco do Sol (Vigilia)       |     da Cozinha -> Crianca/Epilogo]|
 |   - Varal de Carne (Cap. Lata    |    - Degrau da Casa (Querem)      |
 |     + Rebatida)                  |    - Casinha-Trono (Don Bigode)   |
 |        |              \          |    - Cerca/Vaso (Chrono + Bell)   |
 |   (Rua da Praca)   (Muro/Atalho) |=====[PORTAO]======(Escada)========|
 |        |                \        |                      |            |
 |========+=========+=======v=======+=====(Muro c/ Gatinho)|            |
 |                  |  [3] TERRENO BALDIO (Miolo de Becos) |  [4]       |
 | [1] RUA DAS      |   - Tijolos (Sombra de Veludo)       | PEQUENO    |
 |     CASAS        |   - Muro/Janela (Serenata)           | CORREGO    |
 | - Varanda (Rei   |   - Beco Secreto -> (Slime Peludo!)  | (Canal     |
 |   Ronrom)        |<--(Beco da Lixeira)                  |  20cm)     |
 | - Taverna (Mimi) |   ============(Trilha de Terra)======+=[PONTE]    |
 | - Casa 42(Lurdes)|                                      | - Pacoca   |
 | - Vaso (Homura)  |---(Avenida / Calcada das Latas)------+ - Pesca    |
 | - Poste (Bolinha)|    - Calcada (Mestre Malhado)        | - Lama:Bill|
 +----------------------------------------------------------------------+
  SUL (RUA RESIDENCIAL)
```

- **Coerência Narrativa da Planta:**
  - A **Casa do Fundo (`quintal_do_cachorro`)** divide muro com o **`terreno_baldio`**, explicando espacialmente por que **`npc_gatinho`** fica emburrado no muro observando a casa do pai e como os sons/aromas da cozinha (lata de sardinha, cheiro de macarrão, passos da criança, luz acendendo na vidraça) alcançam o quarteirão nos 6 *foreshadowings* (`04`).
  - O **`terreno_baldio`** funciona como miolo urbano de becos (estilo Kamurocho), ligando `rua_das_casas` (via *Beco da Lixeira*), `area_gramada` (via *Passagem do Muro*), `pequeno_corrego` (via *Trilha de Terra*) e escondendo o **Beco Secreto do Entulho** onde mora **`npc_slime_felino`**.

### 2.2 Planta Detalhada: Ruas, Becos, Posicionamento dos 19 NPCs & Barreiras Orgânicas *(Decisão 2 Fechada)*

#### Esboço Técnico da Planta (Posições, Becos & Trajetos)

```text
   NORTE (FUNDO DO QUARTEIRAO)
  +-------------------------------+------------------------------------------+
  | [2] AREA GRAMADA (Pracinha)   |  [5] QUINTAL DO CACHORRO (Casa do Fundo) |
  |                               |    [CASA DO FUNDO] === (Q5: Cozinha)     |
  |  (G1) Sol: Thorfinn & Tifa    |     |  (Q4) Casinha-Trono: Don Bigode    |
  |  (G2) Banco: Vigilia Soneca   |     |       [Arena Ato V — Varal/Lixo]   |
  |                               |   (Q3) Mureta: Querem   +===[PORTAO]===+ |
  |  (G3) Arvore+Varal: Cap.Lata  |=========================|  (Q1) Chrono | |
  |  (G4) Campo: Rebatida         |  (Q2) Bell  <-- Calcada da Cerca -->   | |
  |    |                 \        |                         |    (Vaso)    | |
  | [Subida]        [Passagem     +-------(Muro Divisa)-----+--[Escadaria]-+ |
  | [Praca]          do Muro*]    |     (B3) Gatinho no Muro       ||        |
  |    |                  \       |                                ||        |
  |===[R5]=================+======+================================||========|
  |   Poste: Bolinha       |  [3] TERRENO BALDIO (Miolo de Becos)  || [4]    |
  |   (Ato I)              |                                       || PEQUENO|
  |                        |   (B2) Muro/Janela:  (B1) Tijolos:    || CORREGO|
  | [1] RUA DAS CASAS      |        Serenata       Sombra Veludo   || (Canal |
  |                        |                        (Ato III)      ||  20cm) |
  |  (R3) Casa 42: Lurdes  |   [Beco Secreto]                      ||        |
  |  (R2) Taverna: Mimi    |    -> (B4) Slime!!     [Trilha Terra*]===(C1)===|
  |  (R1) Varanda: Ronrom  |                           |         [PONTE:     |
  |     |                  |<--[Beco da Lixeira*]------+          Pacoca]    |
  |     +---(R4) Vaso:     |                                      (C2) Pesca |
  |          Homura        |                                      ~~ agua ~~ |
  |     |                  |                                      (C3) Lama: |
  |     +---(R6) Templo:   +=======[Avenida Calcada das Latas*]======== Bill |
  |         M. Malhado              (R7) Trecho: Corrida Latas               |
  +-------------------------------+------------------------------------------+
   SUL (RUA RESIDENCIAL)         * = passagens/atalhos liberados por Ato
```

#### Mapa Ambiental Completo (`19` NPCs + `5` Atos + `5` Side Quests + `6` Minigames)

| Setor (`CodigoTerreno`) | Ponto | Ambiente no Cenário | Conteúdo / NPCs Posicionados | Regra de Ativação |
| :--- | :-: | :--- | :--- | :--- |
| **`rua_das_casas`** | `R1` | Varanda com caixa de papelão | `npc_rei_ronrom` *(Spawn Prólogo & destino da **Fuga pra Varanda**)* | Desde o Prólogo |
| | `R2` | Janela com pires de leite morno | `npc_dona_mimi` *(**Taverna do Leite Morno** — recrutar/trocar quarteto)* | Desde o Prólogo |
| | `R3` | Janela florida da Casa 42 + tigela | `npc_dona_lurdes` *(falas da calçada + intro Ato I)* | Desde o Prólogo |
| | `R4` | Vaso de planta junto à mureta lateral | `npc_homura` *(espiando arredia perto da entrada do Beco da Lixeira)* | Desde o Ato I |
| | `R5` | Cruzamento do Poste Sagrado + lixeira | `npc_bolinha` *(**Ato I** — guarda a subida da praça)* | Ato I *(libera passagem ao vencer)* |
| | `R6` | Recuo de calçada com latas/caixotes | `npc_mestre_malhado` *(**`mini_treino_malhado`** + **`side_rua_templo_ferro`**)* | Pós-Ato I |
| | `R7` | Trecho reto muro + calçada + meio-fio | **`mini_corrida_latas`** *(plaquinha de latinhas; zero carros trafegando sobre o jogador)* | Pós-Ato I |
| **`area_gramada`** | `G1` | Mancha de sol no gramado da praça | `npc_thorfinn` *(roncando no sol)* + `npc_tifa` *(pulando ao lado)* | Pós-Ato I |
| | `G2` | Banco ensolarado vizinho ao gramado | **`mini_vigilia_soneca`** *(diálogo visual com Thorfinn)* | Pós-Ato II |
| | `G3` | Sombra da árvore + muro do Varal | `npc_capitao_lata` *(**Ato II** → pós-Ato II: **`side_grama_desforra_varal`**)* | Pós-Ato I *(Side pós-Ato II)* |
| | `G4` | Corredor gramado de frente pro varal | **`mini_rebatida_beco`** *(alvos/bolinhas no gramado)* | Pós-Ato II |
| **`terreno_baldio`** | `B1` | Pilha de tijolos / ruína central | `npc_sombra_veludo` *(**Ato III** → pós-Ato III: **`side_baldio_opera_rival`**)* | Pós-Ato II *(Side pós-Ato III)* |
| | `B2` | Muro/beiral sob janela de vizinho | **`mini_serenata_telhado`** *(janela fechada pronta pro "XÔ, GATO!")* | Pós-Ato III |
| | `B3` | Muro Norte da divisa com Casa do Fundo | `npc_gatinho` *(emburrado olhando pro quintal do pai)* | Pós-Ato II |
| | `B4` | **Beco Secreto do Entulho** *(viela oculta)* | `npc_slime_felino` *(Easter Egg DQ5 premiando exploração)* | Pós-Ato II |
| **`pequeno_corrego`** | `C1` | Cabeceira seca da pontezinha de madeira | `npc_general_pacoca` *(**Ato IV** → pós-Ato IV: **`side_corrego_leviata_sardinha`**)* | Pós-Ato III *(Side pós-Ato IV)* |
| | `C2` | Deck de pedras rasas na beira da água | **`mini_pesca_corrego`** *(ondulações no canal de 20 cm)* | Pós-Ato IV |
| | `C3` | Barranco / poça de lama na margem Sul | `npc_bill` *(rolando feliz na lama, oposto ao pânico do Paçoca)* | Pós-Ato III |
| **`quintal_do_cachorro`** | `Q1` | Grade da cerca + vaso com graveto fora | `npc_chrono` *(**`side_quintal_tregua_cerbero`** — acessível **pré-Ato V**)* | Pós-Ato IV |
| | `Q2` | Cantinho da cerca ao lado de Chrono | `npc_bell` *(poodle alegre pertinho do marido — acessível **pré-Ato V**)* | Pós-Ato IV |
| | `Q3` | Mureta / varandinha lateral da casa | `npc_querem` *(mandando recado pro marido — acessível **pré-Ato V**)* | Pós-Ato IV |
| | `Q4` | Portão do Quintal → Casinha-Trono | `npc_don_bigode` *(Aviso Pré-Chefe no portão → **Ato V**)* | Pós-Ato IV |
| | `Q5` | Porta e Janela da Cozinha *(fundo)* | `npc_dono` *(sinais visuais de **Foreshadowing** + **Epílogo**)* | Visual sempre; cena no Epílogo |

#### Barreiras Orgânicas & Loops de Atalho Destrancáveis (Zero Quebra de Sequência)
1. **Prólogo:** sair do quarteirão inicial dispara lembrete amigável para montar o quarteto na **Taverna do Leite Morno (`R2`)**.
2. **Ato I:** `npc_bolinha` (`R5`) bloqueia a **Subida da Praça**; caixotes/lixeira travam o **Beco da Lixeira**; uma poça gigante de mangueira molhando a calçada *(pavor felino!)* barra a **Avenida do Canal**. → **Vencer Ato I** libera a **Praça (`area_gramada`)** e ativa `R6`/`R7`.
3. **Ato II:** `npc_capitao_lata` (`G3`) guarda a **Passagem do Muro**. → **Vencer Ato II** libera o **Terreno Baldio (`terreno_baldio`)**, ativa `G2`/`G4` e **destranca o Beco da Lixeira** *(1º loop rápido `Rua ↔ Baldio ↔ Praça`)*.
4. **Ato III:** `npc_sombra_veludo` (`B1`) guarda a **Trilha de Terra**. → **Vencer Ato III** libera o **Pequeno Córrego (`pequeno_corrego`)**, ativa `B2` e **seca a poça da Avenida do Canal** *(2º loop rápido `Rua ↔ Avenida/Bill ↔ Córrego ↔ Baldio`)*.
5. **Ato IV:** `npc_general_pacoca` (`C1`) bloqueia a **Ponte**. → **Vencer Ato IV** libera a **Ponte + Escadaria**, ativa `C2`, abre a **Calçada da Cerca (`Q1`–`Q3`: Chrono, Bell e Querem)** e libera o **Portão do Ato V (`Q4`: Don Bigode)**.

### 2.3 UX da Exploração Top-Down, Filinha do Quarteto, Minimapa, Lente & Integrações *(Decisão 3 Fechada)*

- **Esquadrão em Filinha (*Caterpillar* estilo *Dragon Quest III / Yo-kai Watch*):**
  - O jogador controla o **Líder** com seu mini-sprite real (`idle` com espelhamento esquerda/direita, micro-balanço de passo e sombra no chão), e os demais membros do quarteto o seguem em **filinha** traçando o histórico recente de posições caminháveis do Líder *(zero risco de enrosco em becos estreitos!)*.
  - No Prólogo (entre `R1` e `R2`), apenas o Líder caminha; assim que o jogador recruta os 3 companheiros na *Taverna do Leite Morno (`R2`)*, a **filinha completa dos 4 gatos** se forma imediatamente no mapa!
- **Representação Visual dos 19 NPCs no Cenário (Opção B — Híbrida, 100% reuso dos assets finais):**
  - **6 NPCs combatentes com mini-sprite de corpo inteiro (`idle`):** `npc_bolinha`, `npc_mestre_malhado`, `npc_capitao_lata`, `npc_sombra_veludo`, `npc_general_pacoca` e `npc_don_bigode` *(em escala de chefe sobre a Casinha-Trono `Q4`)*.
  - **12 moradores com medalhão pixel-art ilustrado (retrato `160×160` final + moldura da facção + sombra no chão):** `npc_rei_ronrom`, `npc_dona_mimi`, `npc_dona_lurdes`, `npc_chrono`, os 7 moradores homenagem (`npc_homura`, `npc_thorfinn`, `npc_tifa`, `npc_gatinho`, `npc_bill`, `npc_bell`, `npc_querem`) e `npc_slime_felino`.
  - **`npc_dono` (A Criança):** representado arquitetonicamente pela **Porta e Janela da Cozinha (`Q5`)** com sinais sutis de *foreshadowing* (ex.: fumacinha/cheiro de sardinha pós-Ato II, luz acesa na janela pós-Ato IV) até a entrada triunfal no Epílogo.
- **Indicadores Flutuantes & Interação por Proximidade:**
  - Acima dos pontos interativos: coroa/seta pulsante no **Próximo Ato**, selo `PinMapaMissao` (`!` dourado / `!` azul / `?` dourado / `✓` verde) nas 5 Side Quests, estrela + Rank (`B/A/S`) nos 6 Minigames, ícones permanentes na Varanda (`R1`) e Taverna (`R2`), e balão discreto `...` nos moradores ao aproximar-se.
  - Ao entrar no raio de interação, exibe balão contextual `[Espaço / Clicar] ...` reativo à Lente Felina ↔ Humana.
- **Controles, Minimapa & Viagem Rápida (Ritmo Sakurai):**
  - **Movimento:** `WASD` ou Setas + `Shift` (**Corridinha Felina** `1,45×`) + **clique-para-andar** opcional para acessibilidade em mouse/toque.
  - **Minimapa / Radar do Bairro** no canto superior direito mostrando ruas/becos, posição do jogador e ícones de Próximo Ato, Side Quests, Minigames e Taverna (`R2`).
  - **Mapa Expandido & Viagem Rápida (`Tab` ou clique no Minimapa — mantendo `M` exclusivo do Mudo `12`):** permite clicar em qualquer setor já liberado para teletransportar diretamente até lá (facilitando visitas rápidas à Taverna/Side Quests e demonstrações ágeis).
- **HUD Compacto sobre o Mapa:**
  - **Topo:** Barra Global persistente (`13`) com atalhos para `Duelo`, `Desafios`, `Minigames`, `Multiplayer`, `Meus Gatos`, `Ranking`, toggle `Lente Felina ↔ Humana` e controle `Som/Mudo` (`12`). *(Contrato de isolamento fechado em `02`: sair pela Barra Global para qualquer modo paralelo apenas **pausa** `exploracao_bairro`, preservando posição da filinha, HP, `bonusPreLutaAtivo` e `GerenciadorMissoes`.)*
  - **Canto inferior esquerdo:** mini-faixa do quarteto (4 retratos + HP), **1 Bônus Pré-Luta ativo** (`03`/`05`), contador `Causos X/5` e **dica de objetivo atual** estilo *Yo-kai Watch*.
- **Dualidade Lente Felina × Lente Humana (Banner Discreto de Setor `~2s`, não-bloqueante):**

| Setor (`CodigoTerreno`) | Nome na **Lente Felina** | Nome na **Lente Humana** |
| :--- | :--- | :--- |
| `rua_das_casas` | *Estrada dos Monstros de Ferro* | *Rua das Casas & Cruzamento* |
| `area_gramada` | *Floresta da Sombra Eterna* | *Pracinha da Árvore & Varal* |
| `terreno_baldio` | *Ruínas do Labirinto de Becos* | *Terreno Baldio & Muro dos Fundos* |
| `pequeno_corrego` | *Abismo do Rio da Perdição* | *Córrego Raso de 20 cm* |
| `quintal_do_cachorro` | *Fortaleza de Cérbero e do Rei Demônio* | *Quintal da Casa do Fundo* |

- **Fluxos Especiais & Áudio (`04` / `12`):**
  - ***Fuga pra Varanda*:** derrota em qualquer Ato dispara `sfx_derrota_fuga`, reposiciona a filinha em **`R1` (Varanda)** com 100% HP restaurado e abre a bronca cômica de `npc_rei_ronrom`.
  - **Aviso Pré-Chefe no Portão `Q4`:** modal rápido exibindo checklist (*Esquadrão 4/4*, *Bônus Pré-Luta ativo*, *Trégua com Chrono `Q1`*, *Causos `X/5`*) + `[Entrar no Trono de Don Bigode!]` / `[Me preparar mais]`.
  - **Áudio (`12`):** `bgm_mapa_bairro` fixa (sem modulação Dia/Noite), `sfx_ui_clique`/`sfx_ui_confirmar`/`sfx_ui_cancelar`, `sfx_troca_lente`, `sfx_missao_aceita`/`sfx_missao_concluida`, `sfx_derrota_fuga` e `aplicarDucking("dialogo")` nas conversas com NPCs.

### 2.4 Escala Técnica, Arquitetura POO/UI, Substituição no `manifest.json` & Handoffs *(Decisão 4 Fechada)*

- **Dimensões Lógicas & Enquadramento de Câmera (`Yo-kai Watch / Yakuza` Compacto):**
  - **Mundo lógico:** **`2560 × 1440` px** *(grade lógica `80 × 45` tiles de `32×32` px — `2×2` telas `1280×720`)*.
  - **Ritmo de travessia:** `~220 px/s` andando (`~10–12s` de ponta a ponta) e `~320 px/s` na Corridinha Felina (`Shift` = `1,45×`, `~7–8s`), mantendo densidade urbana onde cada esquina guarda um beco ou NPC.
  - **Divisão geométrica dos 5 setores na planta `2560×1440` (zero sobreposição):**
    - `area_gramada` (Noroeste): `x: 0..1088, y: 0..768`
    - `rua_das_casas` (Sudoeste + Avenida Sul): `x: 0..1088, y: 768..1440` + faixa `x: 1088..1856, y: 1184..1440`
    - `terreno_baldio` (Centro — Miolo de Becos): `x: 1088..1856, y: 576..1184` *(dividindo muro em `y = 576` com a Casa do Fundo!)*
    - `pequeno_corrego` (Leste / Sudeste): `x: 1856..2560, y: 672..1440`
    - `quintal_do_cachorro` (Nordeste — Casa do Fundo + Calçada da Cerca): `x: 1088..2560, y: 0..576` *(+ ligação da Escadaria em `x: 1856..2560, y: 576..672`)*
  - **Responsividade sem deriva:** colisões, posições `R1–Q5`, câmera e minimapa operam no mesmo sistema lógico `2560×1440`; a câmera acompanha o Líder travada às bordas do mapa e adapta o viewport sem jamais desalinhar colisões ou NPCs.
- **Arquitetura POO Pura (`src/domain/map/*` — ZERO DOM/Canvas/Audio, strict TS, `_nomeAtributo`):**
  1. `src/domain/map/MapaTypes.ts`: `Vetor2D`, `RetanguloColisao`, `CodigoPontoInteresse` (`"R1".."Q5"`), `TipoPontoInteresse`, `InteracaoDisponivel`, `SnapshotMapaBairro`.
  2. `src/domain/map/PontoInteresseMapa.ts`: encapsula os **23 pontos (`R1–Q5`)** com posição lógica, raio de interação, setor, representação visual (`mini_sprite` / `medalhao_retrato` / `arquitetura`), regra de ativação por progresso e rótulos bilíngues (`Lente Felina` × `Lente Humana`).
  3. `src/domain/map/BarreiraProgressao.ts`: encapsula as **7 barreiras lógicas em 8 retângulos** (`BAR_01A`/`BAR_01B` Prólogo, Subida da Praça, Portão Sul do Baldio, Passagem do Muro, Trilha de Terra, Poça da Avenida e Ponte) com `estaBloqueada(progresso)` e aviso cômico bilíngue.
  4. `src/domain/map/PlantaBairro.ts`: catálogo imutável da planta `2560×1440` (setores bilíngues, retângulos de colisão, `23` pontos `R1–Q5`, `7` barreiras lógicas em `8` retângulos e `5` pontos de chegada de Viagem Rápida).
  5. `src/domain/map/ExploracaoBairro.ts`: motor POO puro da exploração — encapsula `_posicaoLider`, `_direcaoHorizontal`, **`_trilhaFilinha`** *(histórico de posições caminháveis do Líder para guiar os `1..4` gatos em filinha sem colisão extra nem enrosco em becos)*, resolução AABB contra muros/barreiras, proximidade de interação, `teletransportarViagemRapida(terreno, progresso)` e `executarFugaParaVaranda()` *(retorna instantaneamente para `R1`)*.
- **Camada de Renderização (`src/ui/map/*` — desacoplada do domínio):**
  1. `src/ui/map/MapaBairroView.ts`: loop `requestAnimationFrame`, câmera suave presa às bordas, inputs (`WASD`/Setas/`Shift`/`Espaço`/`Enter`/`Tab` + clique-para-andar), **Y-sorting** de profundidade (filinha + 6 mini-sprites + 12 medalhões), camada opcional de sobreposição (`foreground` de copas/telhados) e **fallback automático de planta estilizada em Canvas** desenhada direto de `PlantaBairro.ts`.
  2. `src/ui/map/MinimapaOverlay.ts`: radar compacto no canto superior direito + modal de Mapa Expandido (`Tab`) com botões de **Viagem Rápida**.
- **Substituição Definitiva Concluída no `public/assets/manifest.json` (`65/65` assets `"final"`, `0` erros, `0` órfãos):**
  - Antigo `mapa-bairro.png` (`1280×720`) removido.
  - `cenarios["mapa-bairro-topdown"]` (`2560×1440` RGB `"final"`) e `cenarios["mapa-bairro-foreground"]` (`2560×1440` RGBA transparente `"final"`) instalados e auditados no padrão **Legend of Mana / Eastward / Sea of Stars / Valkyrie Profile / Breath of Fire IV**.
- **Handoffs Fechados:**
  - **Para `13` (UI/UX & Menus):** barra superior global (reservando `M` pro Mudo `12` e `Tab` pro Mapa Expandido), HUD compacto do quarteto no canto inferior esquerdo, banner de setor não-bloqueante (`~2s`), modal de Aviso Pré-Chefe no Portão `Q4`, e pausa do movimento da exploração ao abrir Diálogo/Taverna/Minigame.
  - **Para `15` (Governança POO & QA):** suíte Vitest pura (zero DOM) validando `PlantaBairro` (integridade dos `19` NPCs, `5` Atos, `5` Side Quests e `6` Minigames) e `ExploracaoBairro` (colisões, desbloqueio progressivo dos 2 loops de atalho sem quebra de sequência, filinha `1→4` gatos, Viagem Rápida apenas para setores liberados e *Fuga pra Varanda* → `R1`).

### 2.5 Arte Definitiva (`Legend of Mana / Eastward / Sea of Stars / BoF IV`) & Coordenadas Calibradas (`2560×1440`)

- **Assets Finais Instalados e Auditados em Disco:**
  - `public/assets/cenarios/mapa-bairro-topdown.png` (`2560×1440` RGB, `"final"`): gerado em `2K Aprimorada` (`2752×1536`) via Google Flow (`Nano Banana Pro`, Candidata 2 aprovada) com iluminação solar dourada diagonal, sombras longas azuis/roxas, telhas com musgo, pétalas de bougainvillea, 4 árvores volumétricas na Praça, barraco de zinco com hera e poltrona no Baldio, córrego turquesa com nenúfares/ponte/deck/lama/bambuzal e Quintal com Casinha-Trono + picanha + churrasqueira + tanque + Casa do Fundo. Reparos cirúrgicos concluídos: 2º portãozinho do Quintal convertido em grade contínua (restando **1 único Portão Principal `Q4`**), churrasqueira extra do Baldio removida e 2 barquinhos extras do Córrego removidos (restando **1 único barquinho icônico**).
  - `public/assets/cenarios/mapa-bairro-foreground.png` (`2560×1440` RGBA transparente, `"final"`, alinhamento `0,0 px`): dupla de árvores da Praça (`G3`), árvore da borda inferior central da Rua Sul e os 4 cordões de bandeirinhas coloridas (Subida `R5`, Casa 42 e Quintal `Q4/Q5`).
- **Renderização Dinâmica das Barreiras Destrancáveis (`MapaBairroView.ts`):**
  - **Loop 1 (`BAR_03`, pós-Ato II):** o **Portão de Ferro do Muro Sul do Terreno Baldio** (`x: 1472..1632, y: 1088..1184`) permanece visualmente trancado com cadeado/aviso cômico até vencer o Ato II e destranca ligando diretamente `Rua / Avenida ↔ Terreno Baldio` *(sem quebra de sequência; e o beco rachado ao lado da Casa 42 serve de esconderijo visual para `npc_homura` em `R4`)*.
  - **Passagem do Muro (`BAR_04`, pós-Ato II):** como a divisa entre `area_gramada` e `terreno_baldio` é um muro contínuo na arte final (`x: 1064..1112, y: 608..736`), `MapaBairroView.ts` desenha um prop leve de caixotes/pegadas felinas sobre esse trecho assim que o Ato II é vencido para sinalizar visualmente que o quarteto já pode saltar o muro.
  - **Loop 2 (`BAR_06`, pós-Ato III):** a **poça gigante de mangueira na Avenida (`x: 1752..1848, y: 1216..1368`)** é desenhada dinamicamente sobre a calçada enquanto bloqueada e seca ao vencer o Ato III.
- **Coordenadas Lógicas Calibradas na Arte Definitiva (`2560×1440` — pronto para `PlantaBairro.ts`):**
  - **23 Pontos de Interesse (`R1–Q5`):**
    - `rua_das_casas`: `R1=(184,1036)`, `R2=(380,1036)`, `R3=(880,1036)`, `R4=(996,1052)`, `R5=(656,904)`, `R6=(672,1344)`, `R7=(1440,1288)`.
    - `area_gramada`: `G1=(288,304)`, `G2=(672,256)`, `G3=(928,640)`, `G4=(320,584)`.
    - `terreno_baldio`: `B1=(1600,912)`, `B2=(1320,744)`, `B3=(1536,656)`, `B4=(1224,920)` *(portinha misteriosa do Barraco de Zinco com hera e pneus — esconderijo do `npc_slime_felino`!)*.
    - `pequeno_corrego`: `C1=(2208,884)`, `C2=(2324,1044)`, `C3=(2072,1288)`.
    - `quintal_do_cachorro`: `Q1=(2048,488)`, `Q2=(1760,488)`, `Q3=(1248,488)`, `Q4=(1584,336)` *(único Portão Principal do Quintal: sprite do Chefe no interior em `(1584,336)` e zona de gatilho do portão estendida em `x: 1536..1664, y: 368..512` para alcançar a Calçada da Cerca e disparar o Aviso Pré-Chefe sem bloqueio pela grade)*, `Q5=(1856,152)`.
  - **Barreiras Orgânicas (retângulos `x0,y0,x1,y1`):** `BAR_01A` Prólogo Subida `(576,1020,736,1044)`, `BAR_01B` Prólogo Avenida `(1064,1168,1096,1384)`, `BAR_02` Ato I Bolinha `(576,804,736,836)`, `BAR_03` Loop 1 Portão Sul do Baldio `(1472,1088,1632,1184)`, `BAR_04` Ato II Passagem do Muro `(1064,608,1112,736)`, `BAR_05` Ato III Trilha de Terra `(1828,848,1880,976)`, `BAR_06` Loop 2 Poça da Avenida `(1752,1216,1848,1368)`, `BAR_07` Ato IV Ponte Paçoca `(2144,748,2272,796)`.
  - **Chegada de Viagem Rápida (`Tab` — sincronizado em `manifest.json`):** `rua_das_casas=(304,1126)`, `area_gramada=(656,656)`, `terreno_baldio=(1440,880)`, `pequeno_corrego=(2032,960)`, `quintal_do_cachorro=(2208,496)`.

---

## 3. Papel do Mapa-Múndi na Experiência do Jogo

- **Exploração do Bairro (`exploracao_bairro` — contrato do Módulo `04`):**
  - Em `rua_das_casas`, oferece acesso permanente entre Atos à **Varanda do Rei Ronrom I (`npc_rei_ronrom`)** e à **Taverna do Leite Morno (`npc_dona_mimi`)** para trocar integrantes do quarteto (com aplicação automática de Relíquias).
  - Ao aproximar-se do portão/trono do `quintal_do_cachorro` antes do Ato V, exibe aviso amigável de preparação pré-chefe (revisar grupo na Taverna, relíquias e side quests pendentes).
  - Em caso de derrota em qualquer Ato, o grupo recua para a varanda da `rua_das_casas` (*Fuga pra Varanda* + `sfx_derrota_fuga`).
- **Camada de Mundo Vivo (posicionados diretamente nos seus ambientes no cenário):**
  - **5 Atos da Missão Principal (`04`)**;
  - **5 Missões Secundárias (`05` — `PinMapaMissao`: `!` dourado / `!` azul / `?` dourado / `✓` verde, Entrega Imediata):**
    - `rua_das_casas` (pós-Ato I): `side_rua_templo_ferro` (`npc_mestre_malhado`);
    - `area_gramada` (pós-Ato II): `side_grama_desforra_varal` (`npc_capitao_lata`);
    - `terreno_baldio` (pós-Ato III): `side_baldio_opera_rival` (`npc_sombra_veludo`);
    - `pequeno_corrego` (pós-Ato IV): `side_corrego_leviata_sardinha` (`npc_general_pacoca`);
    - `quintal_do_cachorro` (pré-Ato V): `side_quintal_tregua_cerbero` (`npc_chrono`);
  - **19 NPCs posicionados no ambiente (`06`):** `11` núcleo (`npc_rei_ronrom`, `npc_dona_mimi`, `npc_dona_lurdes`, `npc_mestre_malhado`, `npc_bolinha`, `npc_capitao_lata`, `npc_sombra_veludo`, `npc_general_pacoca`, `npc_chrono`, `npc_dono`, `npc_don_bigode`) + `7` moradores homenagem (`npc_homura`, `npc_thorfinn`, `npc_tifa`, `npc_gatinho`, `npc_bill`, `npc_bell`, `npc_querem`) + `1` easter egg DQ5 (`npc_slime_felino`);
  - **6 Minigames do Bairro (`03` — 4 territórios pré-chefe em `exploracao_bairro`):**
    - `rua_das_casas` (pós-Ato I): `mini_corrida_latas`, `mini_treino_malhado`;
    - `area_gramada` (pós-Ato II): `mini_vigilia_soneca`, `mini_rebatida_beco`;
    - `terreno_baldio` (pós-Ato III): `mini_serenata_telhado`;
    - `pequeno_corrego` (pós-Ato IV): `mini_pesca_corrego`;
    - `quintal_do_cachorro`: reservado ao clímax do Ato V (Don Bigode + Chrono).
  - Atalho de barra/menu para **Duelo**, **5 Desafios Táticos**, **Minigames do Bairro**, **Multiplayer**, **Meus Gatos** e **Ranking** (`02` / `03` / `13`).
- **Reatividade à Perspectiva (`06`):**
  - **Sem ciclo Dia/Noite no Mapa-Múndi** (iluminação diurna acolhedora fixa; Dia ↔ Noite segue ativo nas batalhas).
  - **Lente Felina ↔ Lente Humana:** alterna nomes dos setores, placas/indicadores contextuais, descrições no Minimapa e falas dos NPCs ao vivo.

---

## 4. Contratos Que Este Módulo Consome e Produz

- **Consome:** estados da Campanha (`04`), lista de Side Quests (`05`), lista de Minigames (`03`), catálogo dos 19 NPCs (`06`), fluxo dos outros modos (`02`) e trilha/SFX do Módulo `12` (`bgm_mapa_bairro` sem modulação Dia/Noite, `sfx_ui_clique`/`sfx_ui_confirmar`, `sfx_missao_aceita`/`sfx_missao_concluida`, `sfx_troca_lente` e `sfx_derrota_fuga` na *Fuga pra Varanda*).
- **Produz:**
  - **Planta Técnica / Esboço de Posições e Trajetos** (grade lógica com ruas, becos, atalhos, bloqueios por Ato e posicionamento ambiental exato dos 19 NPCs, 5 Atos, 5 Side Quests e 6 Minigames).
  - Especificação de UX da exploração top-down (câmera, movimentação, indicadores no cenário, Minimapa + Viagem Rápida opcional, Lente Felina × Humana, aviso pré-chefe).
  - Arquitetura POO pura (`src/domain/map/*`, zero DOM) + camada de renderização (`src/ui/map/*`) + brief técnico para a futura geração da arte final do novo mapa no `manifest.json`.

---

## 5. Decisões Pendentes para Chat Focado

- [x] **Passo 1 — Direção Visual, Modo de Navegação & Macro-Geografia:** fechada em `2.1` (descarte do `mapa-bairro.png` antigo; referência *Yo-kai Watch 1 & 2* + *Yakuza*; **Opção B — Exploração Livre Top-Down com câmera seguindo**; macro-geografia dos 5 setores interconectados aprovada).
- [x] **Arte Noturna do Mapa:** resolvido no Módulo `06` (sem ciclo Dia/Noite no Mapa-Múndi; Dia ↔ Noite exclusivo das batalhas).
- [x] **Passo 2 — Planta Detalhada (Esboço de Posições, Trajetos, Becos & Barreiras por Ato):** fechada em `2.2` (planta completa `R1–R7`, `G1–G4`, `B1–B4`, `C1–C3`, `Q1–Q5` cobrindo 100% dos 19 NPCs, 5 Atos, 5 Side Quests, 6 Minigames e barreiras orgânicas com 2 loops de atalho destrancáveis).
- [x] **Passo 3 — UX da Exploração Top-Down, Minimapa, Lente Felina × Humana & Integrações (`02`/`12`/`13`):** fechada em `2.3` (filinha de 4 gatos, 6 NPCs combatentes com mini-sprite + 12 moradores com medalhão `160×160` + Cozinha `Q5`, `WASD`/Setas/`Shift` + clique-para-andar, Minimapa + `Tab` Viagem Rápida, nomes bilíngues dos 5 setores, Aviso Pré-Chefe `Q4` e ganchos de áudio `12`).
- [x] **Passo 4 — Dimensões da Planta, Arquitetura POO (`src/domain/map/*`) + UI (`src/ui/map/*`), Contrato do Novo Mapa no `manifest.json` & Handoffs (`13`, `15`):** fechada em `2.4` (planta `2560×1440` / `80×45` tiles, 5 classes POO puras sem DOM em `src/domain/map/*`, 2 views em `src/ui/map/*` com Y-sorting e fallback Canvas, contrato de substituição no `manifest.json` e handoffs para `13` e `15`).
- [x] **Etapa Arte B — Refação do Zero (`Legend of Mana / Eastward / Sea of Stars / Valkyrie Profile / Breath of Fire IV`):** concluída em `2.5` via Google Flow (`Nano Banana Pro · 2K · 2752×1536 → 2560×1440`, Candidata 2 aprovada) + 3 reparos cirúrgicos invisíveis + camada transparente `mapa-bairro-foreground.png` (`0,0 px` de deriva) + auditoria `65/65` `"final"` em `manifest.json`.

### 5.1 Frente L1 (Onda 3.5 — Pós-Revisão Geral): Sprites Overworld Top-Down (`3/4`) & Props de Barreiras

> Aberta para eliminar o choque visual entre a pintura `2K` do Mapa-Múndi e os atalhos antigos (sprites de batalha deslizando de lado na filinha + 12 medalhões circulares flutuantes + barreiras em Canvas). Pasta dedicada: `public/assets/overworld/` (nova chave `"overworld"` em `public/assets/manifest.json`).

- [ ] **Passo L1.1 — Spec Técnico dos Sprites Overworld da Filinha (*Caterpillar*):** decidir granularidade (**6 Raças** vs **13 Combinações Blindadas**), dimensão da célula (ex.: `48×48` ou `64×64` px proporcional às portas/calçadas de `mapa-bairro-topdown.png`) e grade de direções/frames (`down`, `up`, `side` espelhado · `walk` + `idle`).
- [ ] **Passo L1.2 — Spec & Produção dos `18` NPCs Ambientais no Mapa (Fim dos Medalhões Flutuantes):** definir e gerar mini-sprites `3/4` pixel art (`2–4` frames `idle` vivos integrados ao cenário) para os 18 NPCs posicionados (`R1` Rei Ronrom na caixa, `R2` Dona Mimi na janela, `R3` Dona Lurdes na janela, `R4` Homura atrás do vaso, `R5` Bolinha, `R6` Mestre Malhado, `G1` Thorfinn dormindo no sol + Tifa, `G3` Capitão Lata-Velha, `B1` Sombra de Veludo no tijolo, `B3` Gatinho no muro, `B4` Slime Peludo, `C1` General Paçoca, `C3` Bill na lama, `Q1` Chrono na cerca, `Q2` Bell, `Q3` Querem na mureta, `Q4` Don Bigode no trono — mantendo `Q5` arquitetônico).
- [ ] **Passo L1.3 — Produção dos Sprites Overworld dos Heróis + `3` Props Pixel Art das Barreiras Dinâmicas:** gerar as folhas de caminhada da filinha e os 3 props integrados à pintura (`BAR_03` cadeado/corrente do portão sul, `BAR_04` caixotes/pegadas da passagem do muro, `BAR_06` poça gigante de mangueira na calçada), atualizar `2.3`/`2.5` e registrar tudo como `"final"` em `public/assets/manifest.json`.

---

## 6. Critério de Pronto (DoD)

- [x] Planta/esboço completo de posições, trajetos, becos e barreiras cobrindo 100% dos 19 NPCs, 5 Atos, 5 Side Quests e 6 Minigames fechado.
- [x] UX de exploração top-down (câmera, controles, Minimapa, Lente Felina × Humana, áudio e integração com outros modos) fechada.
- [x] Arquitetura POO pura (`src/domain/map/*`, zero DOM) + coordenadas calibradas documentadas.
- [x] Arte definitiva `mapa-bairro-topdown.png` + `mapa-bairro-foreground.png` aprovada no padrão **Legend of Mana / Eastward / Sea of Stars / Valkyrie Profile / Breath of Fire IV** e promovida para `"final"` no `manifest.json` + status `APROVADO` em `00-INDICE-MESTRE.md`.
