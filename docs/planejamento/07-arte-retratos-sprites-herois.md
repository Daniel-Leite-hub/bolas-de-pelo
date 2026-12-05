# Módulo 07 — Arte, Retratos & Sprites dos Heróis

- **Núcleo:** C · Arte, Interface, Espetáculo & Áudio
- **Status:** `EM_PROGRESSO` *(13 spritesheets protótipos prontos e mapeados em `public/assets/manifest.json`; falta arte final + retratos)*
- **Versão Alvo:** `v1.0.0`
- **Depende de:** `01-sistema-batalha.md`, `06-npcs-retratos-dialogos.md`
- **Alimenta:** `09-tela-batalha.md`, `10-animacoes-combos-vfx.md`, `13-ui-ux-menus-design-system.md`
- **Arte Vinculada:** `public/assets/manifest.json`, `public/assets/sprites/*.png`

---

## 1. O Que Já Existe Hoje (Baseline de Arte)

- **Estilo oficial (`manifest.json`):** `Hi-Bit Pixel Art 32-bit (PS1/GBA)`, renderizado com `image-rendering: pixelated` e inimigos espelhados via `transform: scaleX(-1)`.
- **Especificação técnica dos spritesheets (`spriteSheetSpec`):**
  - Dimensão total: `640×640` (`4` colunas × `4` linhas de células `160×160`), `baselineY: 146`, `facing: "right"`.
  - Linha 0: `idle` (`4` frames, `6 fps`, loop).
  - Linha 1: `attack` (`4` frames, `10 fps`, sem loop).
  - Linha 2: `special` (`4` frames, `10 fps`, sem loop).
  - Linha 3: `hurt` (`4` frames, `10 fps`, sem loop).
- **13 spritesheets das combinações blindadas já presentes em `public/assets/sprites/` (`status: "prototype"`):**
  1. `vira-lata-guerreiro-poste.png`
  2. `vira-lata-fortaleza-lata.png`
  3. `vira-lata-ninja-telhado.png`
  4. `laranja-cavaleiro-sombrio.png`
  5. `laranja-guerreiro-poste.png`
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

## 3. Decisões Pendentes para Chat Focado (Chat de Arte)

- [ ] **Revisão visual dos 13 protótipos atuais:** consistência de escala entre raças (ex.: `maine_coon` visivelmente maior que `siames`/`sphynx`), transparência/recorte de pixels, contraste contra cenários claros (Dia) e escuros (Noite).
- [ ] **Estratégia de Retratos dos Heróis (`160×160` px — alinhado a `06`):** criar 13 retratos dedicados (1 por combinação blindada) ou recortes estilizados de busto derivados dos spritesheets finais? *(Lembrete `06`: heróis são silenciosos — 1 expressão base por combinação já atende Timeline, Taverna, Cadastro e Cut-ins!)*
- [ ] **Frames extras opcionais:** precisamos de um estado visual de `defeated` (caído/cochilando) e `victory` (pose de vitória), ou fazemos `defeated` via pose/overlay de CSS + partículas de `Zzz`?
- [ ] **Higiene do repositório:** definir o destino da pasta local `gato_persa/` (manter fora do Git via `.gitignore` como referência local ou mover referências selecionadas).

---

## 4. Critério de Pronto (DoD)

- [ ] Todos os 13 spritesheets verificados em `640×640` sem artefatos de fundo e marcados como `"final"` no `public/assets/manifest.json`.
- [ ] Retratos dos heróis gerados e registrados no `manifest.json`.
- [ ] Silhuetas e cores das 6 Raças × 6 Jobs instantaneamente distinguíveis em tela desktop e mobile.
- [ ] Status atualizado em `00-INDICE-MESTRE.md`.
