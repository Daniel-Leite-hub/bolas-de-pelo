# Módulo 07 — Arte, Retratos & Sprites dos Heróis

- **Núcleo:** C · Arte, Interface, Espetáculo & Áudio
- **Status:** `APROVADO` *(100% da arte final entregue, auditada e sincronizada em `public/assets/manifest.json`: **`13/13` spritesheets dos heróis `640×640` RGBA (`baselineY: 146`) + `13/13` retratos de Heróis `160×160` + `25/25` retratos pendentes de NPCs `160×160`**, totalizando **`64/64` assets `"final"`** no jogo!)*
- **Versão Alvo:** `v1.0.0`
- **Depende de:** `01-sistema-batalha.md`, `06-npcs-retratos-dialogos.md`
- **Alimenta:** `09-tela-batalha.md`, `10-animacoes-combos-vfx.md`, `13-ui-ux-menus-design-system.md`
- **Arte Vinculada:** `public/assets/manifest.json`, `public/assets/sprites/*.png`, `public/assets/retratos/*.png`

---

## 1. O Que Já Existe Hoje (Baseline de Arte)

- **Estilo oficial (`manifest.json`):** `Hi-Bit Pixel Art 32-bit (PS1/GBA)`, renderizado com `image-rendering: pixelated` e inimigos espelhados via `transform: scaleX(-1)`.
- **Especificação técnica dos spritesheets (`spriteSheetSpec`):**
  - Dimensão total: `640×640` (`4` colunas × `4` linhas de células `160×160`), `baselineY: 146`, `facing: "right"`.
  - Linha 0: `idle` (`4` frames, `6 fps`, loop).
  - Linha 1: `attack` (`4` frames, `10 fps`, sem loop).
  - Linha 2: `special` (`4` frames, `10 fps`, sem loop).
  - Linha 3: `hurt` (`4` frames, `10 fps`, sem loop).
- **13 spritesheets das combinações blindadas entregues em `public/assets/sprites/` (`status: "final"`, `640×640` RGBA, `baselineY: 146` verificado em todas as `208` células):**
  1. `vira-lata-guerreiro-poste.png`
  2. `vira-lata-fortaleza-lata.png`
  3. `vira-lata-ninja-telhado.png`
  4. `bombaim-cavaleiro-sombrio.png`
  5. `bombaim-guerreiro-poste.png`
  6. `maine-coon-fortaleza-lata.png`
  7. `maine-coon-cavaleiro-sombrio.png`
  8. `persa-sacerdote-sache.png`
  9. `persa-mago-caldeirao.png`
  10. `siames-ninja-telhado.png`
  11. `siames-mago-caldeirao.png`
  12. `sphynx-mago-caldeirao.png`
  13. `sphynx-sacerdote-sache.png`

---

## 2. Contratos Que Este Módulo Consome e Produz

- **Consome:** tabela exata das **13 combinações blindadas** (`00-INDICE-MESTRE.md`), requisitos de retratos (`06` — **padrão oficial `160×160` px** em `/assets/retratos/<slug>-<expressao>.png`; heróis são **silenciosos estilo DQ3**, então retratos dos heróis servem ao HUD/Timeline, Taverna da Dona Mimi, cadastro e cut-ins de `10`, sem balões de fala), e necessidade de poses/frames para cut-ins de combos (`10`).
- **Produz:**
  - Evolução dos 13 spritesheets de `prototype` → `final` mantendo 100% do `spriteSheetSpec` (`640×640`, `baselineY: 146`, transparência limpa, silhueta legível sobre os 5 cenários).
  - **Retratos (Portraits `160×160`) dos Heróis** para a barra de Timeline (*Sora no Kiseki*), Taverna da Dona Mimi, tela de cadastro das 13 combinações e cut-ins de *Pulo em Bando* (`10`).
  - **Sincronia com o Pacote de `29` Retratos de NPCs (`06`):** alinhar a seção `retratos` do `public/assets/manifest.json` (`13` na trilha `awaiting_real_pet_photos` + `16` originais `planned`, usando fallback `idle[0]` nos 6 NPCs combatentes).
  - Atualização contínua do `public/assets/manifest.json` (status, caminhos relativos compatíveis com `BASE_URL` e metadados de retratos).

---

## 3. Decisões Fechadas

### 3.1 Direção de Arte, Postura, Spec Técnico & Higiene de Referências *(Decisão 1 Fechada)*

- **Postura & Anatomia Oficial dos 13 Heróis (alinhada à *Direção Artística Bolas de Pelo*):**
  - **Bípede Heroico de JRPG 32-bit (*Breath of Fire IV / Chrono Trigger / FFTA*)**, seguindo o piloto validado do *Vira-Lata Guerreiro da Luz de Poste* e os protótipos 32-bit de *Persa Sacerdote/Mago*: postura dinâmica de combate em duas patas, silhueta expressiva e equipamentos improvisados de bairro (sem pose ereta genérica).
  - *Contraste com o Chefão (`11`):* mantém **Don Bigode (`don-bigode.png` / `don-bigode-fase2.png`)** como o único felino **Quadrúpede Predatório / Leão de Beco** gigante (`1536×1536`, `6×6` de `256×256`), destacando sua escala de *Final Boss*.
- **Contrato Técnico Preservado (`spriteSheetSpec` — Opção A):**
  - Dimensão fixa **`640×640` px** (`4×4` células de `160×160` px), PNG RGBA transparente, `facing: "right"` (inimigos espelhados via `transform: scaleX(-1)`), `image-rendering: pixelated` e pés ancorados exatamente em **`baselineY: 146`** (zero *jitter* entre frames).
  - 4 linhas congeladas: `row 0: idle` (`4` frames, `6 fps`, loop), `row 1: attack` (`4` frames, `10 fps`), `row 2: special` (`4` frames, `10 fps`), `row 3: hurt` (`4` frames, `10 fps`).
- **Hierarquia de Escala entre as 6 Raças (altura do corpo em `idle`, desconsiderando pontas de chapéus/armas):**
  - **Pequenos / Esbeltos (`~72–78%` da altura-base):** `sphynx` (esguio, orelhas grandes) e `siames` (alongado, ágil).
  - **Médios (`~85–90%`):** `vira_lata` (atlético equilibrado), `bombaim` (musculoso/felino de mini-pantera) e `persa` (baixo, porém bem **largo e felpudo**).
  - **Colosso (`~100%` da área útil do herói):** `maine_coon` (ombros largos, juba volumosa, tufos nas orelhas — ainda claramente menor que `don-bigode`).
- **Regras de Limpeza de Frames & VFX (Handoff `10`):**
  - `special`: gato sempre visível de **corpo inteiro** dentro da célula (sem close-up de pata nem cones cortados na borda superior da célula); efeitos de tela cheia/projéteis pesados ficam com o Módulo `10`.
  - `hurt`: expressão cômica de recuo/susto real (olhos arregalados/espremidos, rabo arrepiado, gotinha/estrelinha limpa, mantendo a arma na pata para continuidade) — **sem banho vermelho/branco chapado** (o flash de impacto fica via CSS/VFX em `10`).
- **Higiene do Repositório (`Fotos animais/`):** **resolvido.** A antiga pasta `gato_persa/` já foi reorganizada dentro de `Fotos animais/` (agora com as fotos reais dos animais do autor: `Bill`, `Chrono`, `Gatinho`, `Homura`, `Oncinha`, `Querem`, `Thorfinn` e `Tifa + (Tifa+Thorfinn)` — base dos NPCs homenagem de `06`), e tanto `Fotos animais/` quanto `gato_persa/` estão bloqueados no `.gitignore`.

### 3.2 Bíblia Visual das 6 Raças × 6 Jobs & Âncoras Oficiais *(Decisão 2 Fechada)*

- **Regra de Leitura Instantânea (`0,5s` desktop/mobile):** **Raça** define porte, rosto, expressão e pelagem · **Job** define silhueta do traje, cor-assinatura e equipamento improvisado de bairro.
- **Identidade das 6 Raças:**
  - **`vira_lata` (Médio · `~88%`):** caramelo/marrom tigrado, barriga creme, topete espetado estilo Crono/Cloud, pique heroico na orelha, olhar determinado — *combinações:* `guerreiro-poste`, `fortaleza-lata`, `ninja-telhado`.
  - **`bombaim` (Médio · `~88%` — ADR-016):** pelagem **preto azeviche brilhante** com reflexos frios **azul-petróleo/índigo** (garantindo contorno 100% legível sobre o `terreno_baldio` à noite!), **olhos dourado-cobre intensos**, silhueta elegante e destemida de "mini-pantera" — *combinações:* `cavaleiro-sombrio` *(usar capa carmesim/roxa destacada para contraste contra o pelo preto!)*, `guerreiro-poste` *(capa azul heroica + Espinha dourada em alto contraste!)*.
  - **`maine_coon` (Colosso · `~100%`):** cinza-grafite/marrom escuro tigrado *(contrasta diretamente com o bege-areia de Don Bigode)*, juba enorme no peito, ombros largos, tufos pontudos nas orelhas estilo lince — *combinações:* `fortaleza-lata`, `cavaleiro-sombrio`.
  - **`persa` (Médio-Largo · `~85%`):** pelagem longa creme-pêssego ultra-felpuda, bochechas cheinhas, juba fofa, olhos âmbar-cobre e ar aristocrático — *combinações:* `sacerdote-sache`, `mago-caldeirao`.
  - **`siames` (Esbelto · `~76%`):** corpo alongado e ágil, pelagem creme com máscara facial/orelhas/patas/cauda chocolate escuro e olhos azuis brilhantes — *combinações:* `ninja-telhado`, `mago-caldeirao`.
  - **`sphynx` (Esbelto · `~74%`):** pele bege-rosada com dobrinhas sutis, orelhas enormes pontudas, olhos grandes verde-turquesa com ar místico/psiônico — *combinações:* `mago-caldeirao`, `sacerdote-sache`.
- **Identidade dos 6 Jobs (Cor-Assinatura, Traje & `attack`/`special`):**
  - **`guerreiro_luz_poste` (Azul heroico + dourado):** capa azul esvoaçante, ombreira de lata, broche de tampinha, lanterninha na cintura e **Espinha Sagrada** gigante (`attack`: golpe dourado; `special` *Corte da Espinha Sagrada*: corpo inteiro sob facho dourado + arco largo).
  - **`fortaleza_lata` (Mecha de Lata — Aço escovado + faixa âmbar + escapamentos):** **Mecha improvisado de sucata de bairro** (estilo *Mini-Gundam / Metal Slug*): corpo-cockpit de lata de lixo galvanizada com faixa amarelo-âmbar de obra, ombros quadrados blindados com rebites/latas, braços hidráulicos de cano metálico, pernas pesadas de mecha, escapamentos nas costas soltando vapor/faísca e **tampa metálica acoplada como escudo-torre**, com o gato de óculos de piloto espiando pela escotilha superior aberta (mantendo a raça 100% legível!) (`attack`: investida propulsada de escudo-mecha; `special` *Revirar a Lixeira*: sobrecarga no cockpit + ondas sônicas metálicas gigantes + vapor nos escapamentos; `hurt`: chacoalhão no cockpit com faísca/fumacinha na lataria).
  - **`ninja_telhado` (Azul-noturno + carmesim):** postura agachada ágil, cachecol carmesim comprido, bandana com chapinha de telha, kunais/tampinhas afiadas (`attack`: corte veloz; `special` *Emboscada do Telhado*: salto + corte em X + puff de fumaça).
  - **`cavaleiro_sombrio_beco` (Carmesim intenso + aço escuro/roxo):** pose feroz inclinada, capa carmesim/escura rasgada *(alto contraste com a pelagem preta do `bombaim`!)*, coleira de cravos/ombreira metálica prateada-escura, garras/lâmina com energia carmesim (`attack`: rasgo feroz sombrio; `special` *Mordida Carmesim*: investida bestial com aura carmesim).
  - **`sacerdote_sache` (Branco + vermelho/dourado + turquesa):** manto *White Mage* com recorte pras orelhas, cajado de colher de pau com guizo e **Sachê de Atum Sagrado** brilhando (`attack`: orbe dourado; `special` *Bênção do Sachê*: ergue o sachê em halo turquesa-dourado).
  - **`mago_negro_caldeirao` (Roxo estrelado + verde-poção):** chapéu pontudo torto com alfinete de segurança *(mantendo orelhas/rosto da raça bem legíveis)*, manto estrelado e cajado com **mini caldeirão borbulhando** (`attack`: faísca arcana; `special` *Sexta-Feira 13*: caldeirão fervendo + runas roxas/verdes).
- **3 Âncoras Visuais Oficializadas (da conversa *Direção Artística Bolas de Pelo*):**
  1. `vira-lata-guerreiro-poste` *(piloto 4×4 aprovado como referência-mestre, aplicando os 3 ajustes de polimento: Espinha Sagrada presente no `idle[2]` e em `hurt[0,1,3]`, além de corpo inteiro no `special[1]`)*.
  2. `persa-sacerdote-sache` *(conceito 32-bit inspirado nas fotos do Thorfinn)*.
  3. `persa-mago-caldeirao` *(conceito 32-bit inspirado nas fotos do Thorfinn)*.

### 3.3 Retratos `160×160`, Estados Extras & Plano de Produção em Ondas *(Decisão 3 Fechada)*

- **Retratos Dedicados dos Heróis (`13` arquivos `160×160` px — Opção A):**
  - Caminho oficial: `/assets/retratos/heroi-<spriteVarianteId>.png` (`160×160` px, `1` expressão heroica por combinação blindada, busto Hi-Bit Pixel Art 32-bit no padrão de `don-bigode-majestoso.png` com fundo gradiente na cor-assinatura do Job).
  - Uso exclusivo: barra de Timeline (*Sora no Kiseki*), Taverna da Dona Mimi, tela de cadastro das 13 combinações e cut-ins diagonais de *Pulo em Bando* (`10`) — preservando os heróis silenciosos estilo *DQ3* (`06`).
- **Estados `defeated` e `victory` via CSS + Partículas (`10` — Opção A):**
  - Mantém os 13 spritesheets enxutos no grid congelado `640×640` (`4×4` células `160×160`).
  - `defeated`: pose tombada sobre `hurt[3]` + dessaturação leve + partículas `Zzz` flutuando (paródia acolhedora, sem violência).
  - `victory`: pulinho ritmado (`bounce`) em `idle`/`special[0]` + estrelinhas douradas.
- **Catálogo Completo de `42` Retratos Sincronizado no `public/assets/manifest.json`:**
  - **`13` Retratos de Heróis** (`heroi-<spriteVarianteId>`, `160×160`).
  - **`29` Retratos de NPCs (`06`):** `4` VIP de Don Bigode já `"final"`, `9` de fotos reais prontos com referência em `Fotos animais/` (`Chrono` ×2, `Homura`, `Thorfinn`, `Tifa`, `Gatinho`, `Bill`, `Bell`, `Querem`) e `16` originais (`Rei Ronrom`, `Dona Mimi`, `Dona Lurdes`, `Mestre Malhado`, `Bolinha`, `Capitão Lata-Velha`, `Sombra de Veludo`, `General Paçoca`, `A Criança` coerente com `garoto1–3.jpg`/Epílogo e `Slime Peludo`), preservando `fallbackSpriteVarianteId` nos 6 NPCs combatentes.
- **Produção da Arte Final em Ondas (Opção A — executada diretamente neste chat, com revisão visual por onda):**
  - **Onda 1A (`5/5` concluídos — `final`):** `vira-lata-guerreiro-poste`, `vira-lata-fortaleza-lata` *(Mecha de Lata)*, `vira-lata-ninja-telhado`, `bombaim-guerreiro-poste`, `bombaim-cavaleiro-sombrio`.
  - **Onda 1B (`4/4` concluídos — `final`):** `maine-coon-fortaleza-lata` *(Colosso Mecha)*, `maine-coon-cavaleiro-sombrio`, `persa-sacerdote-sache`, `persa-mago-caldeirao`.
  - **Onda 1C (`4/4` concluídos — `final`):** `siames-ninja-telhado`, `siames-mago-caldeirao`, `sphynx-mago-caldeirao`, `sphynx-sacerdote-sache` (**`13/13` spritesheets de heróis fechados!**).
  - **Onda 2 (`13/13` concluídos — `final`):** `heroi-<spriteVarianteId>.png` (`160×160`, paridade total com `don-bigode-majestoso.png`).
  - **Onda 3 (`25/25` concluídos — `final`):** Sub-onda 3A (`10` de fotos reais em `Fotos animais/` + `dona-lurdes-feliz` + `slime-felino-feliz`) e Sub-onda 3B (`13` originais: `Rei Ronrom I` ×2, `Dona Mimi` ×2, `Mestre Malhado` ×2, `Capitão Lata-Velha` ×2, `Sombra de Veludo` ×2, `General Paçoca` ×2 e `Bolinha da Esquina`), fechando **`42/42` retratos `"final"`** no `public/assets/manifest.json`!

---

## 4. Decisões Pendentes para Chat Focado (Chat de Arte)

- [x] **Direção de arte, postura, spec técnico (`640×640`, `baselineY: 146`), hierarquia de escala entre raças e higiene de `Fotos animais/`** — fechada em `3.1`.
- [x] **Bíblia Visual das 6 Raças × 6 Jobs (13 Combinações Blindadas) + 3 âncoras oficiais** — fechada em `3.2`.
- [x] **Estratégia de Retratos (`13` dedicados `160×160`), estados `defeated`/`victory` via CSS+partículas, catálogo de `42` retratos no `manifest.json` e plano de produção em ondas** — fechada em `3.3`.
- [x] **Execução & Aprovação das Ondas de Produção Final:** ~~Onda 1A (`5/5`)~~ → ~~Onda 1B (`4/4`)~~ → ~~Onda 1C (`4/4`)~~ → ~~Onda 2 (`13/13` retratos de Heróis)~~ → ~~Onda 3A (`12/12`)~~ → ~~Onda 3B (`13/13`)~~ — **100% aprovado e validado (`0` erros de QA).**

---

## 5. Critério de Pronto (DoD)

- [x] Todos os 13 spritesheets verificados em `640×640` (`baselineY: 146`, transparência limpa) e marcados como `"final"` no `public/assets/manifest.json`.
- [x] Todos os 13 retratos dedicados de Heróis (`160×160`) e os 25 retratos pendentes de NPCs (`06`) gerados, validados e marcados como `"final"` no `manifest.json` (`42/42` retratos completos).
- [x] Silhuetas e cores das 6 Raças × 6 Jobs instantaneamente distinguíveis em tela desktop e mobile.
- [x] Status atualizado para `APROVADO` em `00-INDICE-MESTRE.md`.
