# Módulo 10 — Animações de Combos, VFX & *Game Feel* ("Juice")

- **Núcleo:** C · Arte, Interface, Espetáculo & Áudio
- **Status:** `APROVADO` *(Coreografias, timings, `CatalogoCombos`, `SequenciadorCombate`, `20` SFX e **Frente L4** 100% concluídos — `18/18` spritesheets RGBA Hi-Bit Pixel Art 32-bit em `public/assets/vfx/` + chave isolada `"vfx"` em `public/assets/manifest.json`)*
- **Versão Alvo:** `v1.0.0`
- **Depende de:** `01-sistema-batalha.md`, `07-arte-retratos-sprites-herois.md`, `09-tela-batalha.md`, `11-chefe-final-don-bigode.md`
- **Alimenta:** `09-tela-batalha.md`, `12-direcao-audio.md`
- **Código Vinculado:** `src/domain/types/CombateTypes.ts`, `src/domain/battle/CatalogoCombos.ts` *(a criar — zero DOM)*, `src/domain/modes/ModoBatalha.ts` *(disparo de `PULO_EM_BANDO`)*, `src/ui/vfx/*` *(a criar)*

---

## 1. O Que Já Existe Hoje (Baseline no Domínio)

- **Pulo em Bando (já implementado em `ModoBatalha.ts`):** quando um gato acerta um **Crítico** ou **Habilidade Especial ofensiva**, o aliado vivo na **mesma fileira** (`Infantaria` ou `Retaguarda`) dispara automaticamente um ataque combinado de apoio (`35%` do ataque, subindo para `50%` com `Manual de Parkour do Telhado`, `1x` por aliado/rodada), emitindo um `EventoCombate` do tipo `"PULO_EM_BANDO"`.
- **Animações base de spritesheet (`manifest.json` — 100% `"final"` via Módulos `07` e `11`):**
  - Heróis (`13/13` finais): `640×640` (`4×4` células `160×160`, `baselineY: 146`: `idle`, `attack`, `special`, `hurt`), com `special` sempre de corpo inteiro (efeitos de tela cheia/projéteis ficam neste módulo `10`) e `hurt` sem banho chapado (hit-flash vermelho/branco fica via CSS/VFX aqui!). Nota temática: `fortaleza_lata` é um **Mecha de Lata** com escapamentos de vapor/faísca.
  - **Retratos de Cut-in (`13/13` finais):** `/assets/retratos/heroi-<spriteVarianteId>.png` (`160×160`) já prontos para faixas diagonais de *Pulo em Bando*!
  - **Estados `defeated` & `victory` (delegados do Módulo `07` para CSS + Partículas aqui):** `defeated` = pose tombada sobre `hurt[3]` + dessaturação leve + `Zzz` flutuando; `victory` = pulinho `bounce` em `idle`/`special[0]` + estrelinhas douradas.
  - **Chefe Final VIP (`11` — `sheetOverride`):** `1536×1536` (`6×6` células `256×256`: `idle`, `charge`, `attack`, `special`, `hurt`, `transform` na Fase 1 / `defeat` na Fase 2).

---

## 2. Visão para Animações de Combos entre Personagens (estilo *Chrono Trigger* / *Fire Emblem* / *Persona*)

Para criar espetáculo inesquecível **sem destruir o ritmo rápido** (duração total de um combo: **`0.9s` a `1.4s`**, pulável/acelerável em `2x`):
1. **Coreografia Padrão de *Pulo em Bando* (qualquer dupla na mesma fileira):**
   - Faixa diagonal rápida (**Cut-in** de `0.35s`) mostrando os retratos dos dois gatos lado a lado + nome do golpe!
   - Avanço sincronizado (dash CSS/Canvas) dos dois sprites + flash de impacto + *hitstop* (`80ms`) + *screen-shake* + número flutuante estilizado `"COMBO!"`.
2. **Combos Duplos Nomeados (Sinergias Específicas entre Jobs — candidatos para escolher 4 a 6 icônicos na `v1.0.0`):**
   - `combo_guerreiro_ninja` — **"Corte Sombra do Poste"** *(Guerreiro + Ninja na Infantaria)*: golpe em X luminoso + sombrio.
   - `combo_guerreiro_fortaleza` — **"Bari-Lata Heroica"** *(Guerreiro + Fortaleza)*: arremesso de tampa + corte aéreo.
   - `combo_cavaleiro_ninja` — **"Frenesi do Beco Escuro"** *(Cavaleiro Sombrio + Ninja)*: corte duplo carmesim + névoa roxa.
   - `combo_mago_sacerdote` — **"Eclipse do Sachê"** *(Mago Negro + Sacerdote na Retaguarda)*: raio sombrio + onda dourada de luz!
   - `combo_cavaleiro_fortaleza` — **"Demolição da Caçamba"** *(Cavaleiro Sombrio + Fortaleza)*: pancada pesada com tremor de tela.
   - *(Opcional)* **Combo Supremo do Quarteto** ou animação especial contra **Don Bigode (`11`)**!
3. **Biblioteca de *Game Feel* ("Juice" — Masahiro Sakurai):**
   - **Hitstop:** `50ms` (ataque básico), `90ms` (crítico / *Miado do Chefão*), `110ms` (*Miado do Rei Furioso* + riscos carmesim + arco 180°), `130ms` (transição Fase 2 de Don Bigode).
   - **Screen-shake:** micro (ataque), médio (especial/combo/*Miado do Chefão*), pesado (*Miado do Rei Furioso* / transição Fase 2 / latido do **Chrono**).
   - **Cue Sheet VIP de Don Bigode (`11` — timings fechados):**
     - *Carga do Rei (`>= 3` Garra):* row 1 `charge` + pulso visual de aura;
     - *Transição Fase 2 (`<= 50%` HP — única pausa modal):* `t=0ms` hitstop `130ms` + estilhaço do selo `50%` → `t=130–700ms` escurecimento + shake pesado + row 5 `transform` → `t=700ms` modal `boss_vip` (`don-bigode-furia.png`) → confirmação: flash roxo/carmesim `250ms` trocando spritesheet para `don-bigode-fase2.png` + aura permanente;
     - *Derrota Fase 2:* row 5 `defeat` → vinheta `16:9` `epilogo-oncinha-sardinha.png` com feixe dourado na Batida 2/3!
   - **VFX Leves (Canvas/CSS/SVG pixelado):** riscos de garra, partículas de maldição roxa (`Adoentado`), gotas/garras vermelhas (`Arranhado`), aura elétrica/pelos eriçados (`Arrepiado`), escudo metálico (`Pelo Blindado`), corações/peixes dourados (`Cura`), exclamação cômica `!` + pulo no ar (`Susto`).
   - **Transições de Perspectiva:** escurecimento azul-índigo suave + vaga-lumes/postes acendendo ao virar para **Noite**; flash quente ao virar para **Dia**; efeito sutil de lente ao alternar **Felina ↔ Humana**.

---

## 3. Decisões Fechadas

### 3.1 Combos Duplos Nomeados, Contrato POO & Combo Final Contra Don Bigode *(Decisão 1 Fechada)*

- **Regra Mecânica vs. Espetáculo (Opção A — Zero Risco ao Balanceamento `01`):**
  - Os **Combos Duplos Nomeados** sobre o *Pulo em Bando* são **100% visuais e narrativos**, preservando intactos os multiplicadores calibrados de `01` (`35%` base / `50%` com `Manual de Parkour do Telhado`, `1×` por aliado/rodada) e todos os `39+` testes Vitest existentes.
  - **Contrato POO Cirúrgico em `src/domain/` (Zero DOM):**
    - Nova classe/catálogo puro `CatalogoCombos` em `src/domain/battle/CatalogoCombos.ts` (lookup simétrico por par não-ordenado de `CodigoJobGato`: `(jobA, jobB) === (jobB, jobA)`).
    - Extensão opcional retrocompatível em `EventoCombate` (`src/domain/types/CombateTypes.ts`, já prevista no Módulo `01`): `iniciadorComboId?: number`, `comboId?: CodigoComboDuplo`, `comboNome?: string`.
    - `ModoBatalha.tentarPuloEmBando()` consulta `CatalogoCombos.resolverCombo(ator.codigoJob, parceiro.codigoJob)`: se houver combo nomeado, preenche `comboId`, `comboNome`, `iniciadorComboId: ator.id` e as falas bilíngues exclusivas (`mensagem` Felina e `mensagemHumana`); caso contrário, preenche `iniciadorComboId: ator.id` mantendo a **Coreografia Padrão de *Pulo em Bando***.
- **Catálogo Oficial dos 6 Combos Duplos Nomeados (`v1.0.0`):**

| # | `comboId` | Par de Jobs (`CodigoJobGato`) | Fileira Típica | Nome (Lente Felina) | Log Lente Felina (modelo) | Log Lente Humana (modelo) | Paleta Assinatura |
| :-: | :--- | :--- | :---: | :--- | :--- | :--- | :--- |
| **1** | `combo_guerreiro_ninja` | `guerreiro_luz_poste` + `ninja_telhado` | Infantaria | **Corte Sombra do Poste** | *"{A} e {B} cruzaram o ar em Corte Sombra do Poste contra {Alvo} (+{D} dano)!"* | *"{A} distraiu {Alvo} embaixo do poste enquanto {B} pulou certeiro do muro!"* | Dourado `#F5C542` × Azul-noturno `#1E3A8A` |
| **2** | `combo_guerreiro_fortaleza` | `guerreiro_luz_poste` + `fortaleza_lata` | Infantaria | **Bari-Lata Heroica** | *"{A} e {B} detonaram a Bari-Lata Heroica em {Alvo} (+{D} dano)!"* | *"{A} pegou impulso na tampa da lixeira de {B} e deu um patão de cinema em {Alvo}!"* | Dourado `#F5C542` × Aço/Âmbar `#D97706` |
| **3** | `combo_cavaleiro_ninja` | `cavaleiro_sombrio_beco` + `ninja_telhado` | Infantaria | **Frenesi do Beco Escuro** | *"{A} e {B} rasgaram as sombras em Frenesi do Beco Escuro contra {Alvo} (+{D} dano)!"* | *"{A} e {B} viraram um redemoinho de pelo escuro no meio do beco em cima de {Alvo}!"* | Carmesim `#DC2626` × Roxo-noite `#581C87` |
| **4** | `combo_cavaleiro_fortaleza` | `cavaleiro_sombrio_beco` + `fortaleza_lata` | Infantaria | **Demolição da Caçamba** | *"{A} e {B} esmagaram a defesa de {Alvo} com Demolição da Caçamba (+{D} dano)!"* | *"{A} e {B} empurraram a lata de metal fazendo um estardalhaço no asfalto contra {Alvo}!"* | Carmesim `#DC2626` × Aço/Âmbar `#B45309` |
| **5** | `combo_mago_sacerdote` | `mago_negro_caldeirao` + `sacerdote_sache` | Retaguarda | **Eclipse do Sachê** | *"{A} e {B} alinharam luz e agouro em Eclipse do Sachê sobre {Alvo} (+{D} dano)!"* | *"Enquanto {A} encarava sinistro, {B} balançou o sachê deixando {Alvo} totalmente confuso!"* | Roxo-arcano `#9333EA` × Turquesa/Ouro `#14B8A6` |
| **6** | `combo_mago_ninja` | `mago_negro_caldeirao` + `ninja_telhado` | Retaguarda | **Agouro das Telhas** | *"{A} e {B} choveram maldição e tampinhas em Agouro das Telhas sobre {Alvo} (+{D} dano)!"* | *"{A} miou assustador no telhado enquanto {B} jogava tampinhas lá de cima em {Alvo}!"* | Roxo-arcano `#7E22CE` × Carmesim `#E11D48` |

  - *Fallback garantido:* qualquer outra dupla viva na mesma fileira (ex.: dois gatos do mesmo Job ou `guerreiro_luz_poste` + `cavaleiro_sombrio_beco`, `sacerdote_sache` + `ninja_telhado`, etc.) dispara a **Coreografia Padrão de *Pulo em Bando*** com os dois retratos `160×160` lado a lado e badge `"PULO EM BANDO!"`.
- **Combo Final Especial Visual (`combo_final_quarteirao` — *"Patada Suprema do Quarteirão"*):**
  - **Gatilho:** puramente visual/cinematográfico disparado pelo `SequenciadorCombate` (`src/ui/vfx/`) no **golpe letal** de um herói aliado que derruba **`GatoChefe` (`Don Bigode` — Fase 2)** para `0 HP` (no **Ato V** e no **Desafio 5**), sem alterar nenhuma regra ou dano do domínio!
  - **Participantes:** adapta-se dinamicamente aos **`1–4` heróis vivos** do esquadrão aliado (cut-in horizontal estilo *All-Out Attack* com os retratos `160×160` dos sobreviventes + avanço sincronizado + nuvem/estrela de impacto + *hitstop* dramático), entregando direto na animação `defeat` (row 5 de `don-bigode-fase2.png`) → Batida 1 do Epílogo (`11`)!
  - **Textos Dual-Lente do Finisher:**
    - *Lente Felina:* **`PATADA SUPREMA DO QUARTEIRÃO!`** — *"O bando reuniu toda a honra dos becos no golpe derradeiro contra o Rei Demônio!"*
    - *Lente Humana:* **`BOLO DE PELO FINAL!`** — *"Todos os gatos pularam juntos numa nuvem de poeira de desenho animado até o gatão cair de barriga pra cima!"*

### 3.2 Stack Técnica dos VFX, Coreografia de Cut-ins, Inversão 180° & Estados `defeated`/`victory` *(Decisão 2 Fechada)*

- **Stack Técnica Oficial (Opção A Evoluída — Híbrido Leve Zero Dependências + Spritesheets Hi-Bit 32-bit da Frente L4):**
  - **Camada 0 — Spritesheets Pixel Art 32-bit (`public/assets/vfx/*.png`, chave `"vfx"` no `manifest.json`):** `18` tiras horizontais `N×1` RGBA (`0/255`, `image-rendering: pixelated`, `blendMode: "normal"`, escala travada ao `--stage-scale` do palco `1280×720`) cobrindo `ATAQUE`, `CRITICO`, os `6` Especiais dos Jobs + projétil *Lata Sônica*, os `2` Especiais VIP de Don Bigode, os `6` Combos Duplos Nomeados e a nuvem cartoon *All-Out* de `combo_final_quarteirao` — desenhadas diretamente sobre o palco acima dos sprites (via `ControladorVfx` / `drawImage` no `<canvas>` overlay com `imageSmoothingEnabled = false`, **sem consumir o teto de `80` partículas**), pausando exatamente no `impactFrame` durante o *hitstop*.
  - **Camada 1 — CSS Keyframes (`transform`/`filter`/`clip-path` na GPU):** dash dos sprites, hit-flash branco→vermelho (usando `hurt` limpo dos 13 sprites finais de `07`), *screen-shake* no palco, faixas diagonais de cut-in, filtro Dia↔Noite, moldura da Lente Felina↔Humana e poses `defeated`/`victory`.
  - **Camada 2 — SVG Pixelado Inline (`shape-rendering="crispEdges"`, apenas símbolos/UI de leitura):** seta giratória `180°` da Inversão de Flanco, exclamação `!` de susto, estilhaço do selo `50%` na Barra VIP de Don Bigode e badges bilíngues estilizados (`COMBO!`, `CRÍTICO!`, `ESQUIVOU!`, `TAMPA!`, `PESO PESADO!`).
  - **Camada 3 — 1 `<canvas>` 2D Leve em Overlay (`pointer-events: none`, `imageSmoothingEnabled = false`, pool fixo ≤ `80` partículas quadradas `2×2`–`4×4` px):** partículas complementares/persistentes dos `4` Status, vapor/faíscas do **Mecha de Lata**, orbes de roubo de vida retornando ao Cavaleiro Sombrio, corações/peixinhos da Cura, estrelinhas douradas de vitória, vaga-lumes da Noite e `Zzz`.
  - **Acessibilidade (`prefers-reduced-motion`):** reduz amplitude de *screen-shake* em `75%`, substitui flashes de tela inteira por fade suave, limita partículas ambientais e exibe os spritesheets de VFX diretamente no `impactFrame` estático com fade suave de `180ms`.
- **Coreografia & Timings dos Cut-ins (`1x` base · `2x` divide por `2` · `Instantâneo` pula direto ao estado final):**
  - **Combo Duplo Nomeado (`1150ms` em `1x`):**
    1. `0–350ms`: faixa diagonal dupla entrando pelas bordas com os `2` retratos `160×160` (`heroi-<spriteVarianteId>.png`), paleta assinatura da dupla e título Felino *(ou badge + micro-subtítulo na Lente Humana)* + fundo escurecido (`opacity: 0.45`);
    2. `350–650ms`: avanço sincronizado (ou disparo em conjunto na Retaguarda) com `special`/`attack` + VFX assinatura do par;
    3. `650–740ms`: impacto + ***hitstop* `90ms`** + hit-flash branco→vermelho no alvo + *screen-shake* médio + badge **`COMBO!`** + número flutuante estilizado;
    4. `740–1150ms`: retorno elástico aos slots + dissipação das partículas.
  - **Coreografia Padrão de *Pulo em Bando* (qualquer outra dupla na mesma fileira — `900ms` em `1x`):** cut-in compacto (`0–280ms`) com os 2 retratos + badge `"PULO EM BANDO!"` → dash sincronizado (`280–520ms`) → impacto + *hitstop* `80ms` + *shake* médio (`520–600ms`) → retorno (`600–900ms`).
  - **Combo Final `combo_final_quarteirao` (*Patada Suprema do Quarteirão* — `1750ms` em `1x`, pulável com clique/Espaço):**
    1. `0–500ms`: faixa horizontal *All-Out* dividida em **`1` a `4` painéis diagonais** (um por herói vivo!) com retratos `160×160` + banner **`PATADA SUPREMA DO QUARTEIRÃO!`** *(Humana: **`BOLO DE PELO FINAL!`**)*;
    2. `500–1050ms`: sobreviventes convergem sobre Don Bigode numa **nuvem de poeira pixelada estilo desenho animado** (linhas radiais, garras e faíscas);
    3. `1050–1200ms`: flash branco-dourado + ***hitstop* `150ms`** + *screen-shake* pesado;
    4. `1200–1750ms`: heróis pousam em pose triunfante enquanto Don Bigode roda `defeat` (row 5 de `don-bigode-fase2.png`) → entrega direto à **Batida 1 do Epílogo (`11`)** (ou tela de vitória no Desafio 5).
- **Animação de Inversão de Flanco 180° & Reposicionamento:**
  - **Inversão bem-sucedida (`inverterFlancoAlvo: true` — `Ninja`, `Don Bigode` Fase 2, `Lata Sônica` · `520ms`):** arco parabólico no ar entre Infantaria ↔ Retaguarda + **seta giratória `180°` SVG pixelada** + rastro pontilhado + poeirinha no pouso.
  - **Resistência por *Peso Pesado* (`inverterFlancoAlvo: false` em `Maine Coon` / `Don Bigode` · `280ms`):** micro-recuo travado (`6px` vai-e-volta) + ícone de **âncora/escudo pixelado** + badge **`PESO PESADO!`** + faísca nos pés (zero deslocamento de slot).
  - **Reposicionar voluntário (`REPOSICIONAR` · `320ms`):** salto rápido e limpo sem *shake* (ação gratuita de turno mantém ritmo Sakurai).
- **Estados `defeated` e `victory` (Delegados do Módulo `07`):**
  - **`defeated`:** ao zerar HP (heróis e inimigos comuns), executa `hurt[0..3]` → trava em **`hurt[3]` tombado** (`rotate(-14deg)` ancorado em `baselineY`), dessaturação leve (`grayscale(45%) brightness(0.82)`) + partículas **`Zzz`** subindo em loop suave *(exceto `Don Bigode` Fase 2, que usa sua row 5 dedicada `defeat`)*.
  - **`victory`:** nos sobreviventes do esquadrão vencedor, pulinho ritmado (`bounce` CSS de `6px` em `idle`/`special[0]`) + **estrelinhas douradas** no Canvas overlay (com jatos festivos de vapor nos escapamentos quando houver **Mecha de Lata** `fortaleza_lata`).

### 3.3 Biblioteca de *Game Feel* ("Juice" Sakurai), VFX por Evento, Status, Perspectiva & Cue Sheet VIP *(Decisão 3 Fechada)*

- **Assinaturas Globais de Impacto:**
  - **Hit-flash CSS (sobre o `hurt` limpo dos 13 sprites de `07`):** `0–60ms` branco puro (`brightness(2.8) saturate(0)`) → `60–140ms` vermelho-impacto (`sepia(1) hue-rotate(-50deg) saturate(4)`).
  - **3 Níveis de *Screen-Shake*:** `micro` (`±2px · 120ms`), `medio` (`±5px · 200ms`), `pesado` (`±9px · 320ms`) — reduzidos em `75%` sob `prefers-reduced-motion`.
  - **Números Flutuantes Pixelados (Popups):** dano comum **Branco** com borda preta · Crítico/Combo **Dourado (`1.35×`)** com bounce elástico · Sangramento `Arranhado` **Carmesim** · Cura **Verde-esmeralda** · Pontos de Garra **Ciano/Ouro (`±N 🐾`)**.
- **Tabela Mestre de Timings (`1x`) por `TipoEventoCombate`:**

| `TipoEventoCombate` | Duração (`1x`) | *Hitstop* | *Shake* | Assinatura Visual |
| :--- | :---: | :---: | :---: | :--- |
| `ATAQUE` | `420ms` | `50ms` | `micro` | Dash curto + risco de garra SVG *(se `absorvidoPorTampa`: faísca aço + badge `TAMPA!`)* |
| `CRITICO` | `560ms` | `90ms` | `medio` | Micro-zoom `1.04×` + corte dourado + faíscas + badge **`CRÍTICO!`** |
| `ESQUIVA` | `380ms` | `0ms` | `—` | Salto lateral (`±18px`) + *afterimage* fantasma (`opacity: 0.4`) + badge **`ESQUIVOU!`** |
| `HABILIDADE` (6 Jobs) | `680–820ms` | `80–90ms` | `medio` | **Guerreiro:** facho de poste + arco dourado + estilhaço de escudo · **Fortaleza (Mecha):** vapor/faísca + Lata Sônica com ondas SVG *(ou sardinha + solda na tampa se `<= 50%` HP)* · **Ninja:** puff de fumaça + corte em X + Inversão 180° · **Cavaleiro:** aura/rasgo carmesim + orbes de roubo de vida voltando ao ator · **Mago:** caldeirão + runas roxas/verdes sobre o alvo · **Sacerdote:** halo turquesa/ouro + corações/peixinhos *(ou raio dourado + auto-cura em Miar Sagrado)* |
| `CURA` | `520ms` | `0ms` | `—` | Halo turquesa-dourado + corações/peixinhos subindo + popup verde *(+ brilho de purificação se limpou debuffs)* |
| `AFIAR_GARRAS` | `420ms` | `0ms` | `—` | Faíscas no chão + `+2 🐾` + brilho `Pelo Blindado` *(Bombaim: faísca sem escudo · Fortaleza: solda `+1` carga na tampa)* |
| `COCHILO_DA_TARDE` | `460ms` | `0ms` | `—` | Postura baixa relaxada + `Zzz` mornos + `+3 🐾` *(+ `+HP` verde no Persa / Sol do Dia)* |
| `SUSTO` | `480ms` | `0ms` | `micro` | Exclamação **`!`** + salto vertical `-22px` *(Bombaim: arrepiado sem recuar · Fortaleza: flash metálico `CLANG!` + badge `BLINDADO!`)* |
| `STATUS_TICK` / `STATUS_APLICADO` | `360ms` | `0ms` | `micro` *(tick)* | Pulso na cor do status + popup rápido sem quebrar o ritmo |
| `CENARIO` / `RELIQUIA` / `HORA_DA_RACAO` / `TERRITORIO` / `VIZINHANCA` | `450–650ms` | `0ms` | `micro` *(ou `pesado` no latido do Chrono)* | Banner compacto no topo + partículas temáticas (*Hora da Ração* = pulso âmbar nas bordas; *Chrono* = onda sonora de latido + *bark line* `~2,2s` não-bloqueante) |

- **VFX Persistentes dos 4 Status (Opção A — Clean & Legível, preservando a pixel art dos 13 heróis):**
  - `Arranhado` (`SangramentoEffect`): `2–3` gotinhas carmesim sutis na base + risco vermelho no tick.
  - `Adoentado` (`DoenteEffect`): `3` bolhinhas roxo-esverdeadas lentas subindo.
  - `Arrepiado` (`FuriaEffect`): faíscas elétricas âmbar/vermelhas ao redor do corpo.
  - `Pelo Blindado` (`EscudoPeloEffect`): contorno/hexágono ciano-prateado discreto (estilhaça em fragmentos ao ser quebrado pelo *Guerreiro*).
- **Transições de Horário & Perspectiva:**
  - **Dia → Noite (`650ms`):** filtro azul-índigo suave (mantendo contraste do `bombaim` preto via reflexos azul-petróleo!) + cones quentes de poste/janela + `10–15` vaga-lumes pixelados lentos no Canvas.
  - **Noite → Dia (`550ms`):** clarão dourado matinal suave + raios de sol oblíquos sutis + encerramento dos vaga-lumes.
  - **Toggle `Lente Felina 🐾 ↔ Lente Humana 🪟` (`260ms`, não-bloqueante, utilizável a qualquer instante):** vinheta épica dourada ↔ moldura cotidiana de "janela da vizinhança" + estalo óptico leve + atualização instantânea de badges, cut-ins e log.
- **Integração 100% Fiel ao Cue Sheet VIP de Don Bigode (`11`):**
  - *Carga do Rei (`especialPronto === true`, `>= 3` Garra):* `charge` (row 1) + pulso roxo/dourado sob as patas.
  - *Miado do Chefão (Fase 1):* `special` (row 3) + onda roxa + *hitstop* `90ms` + *shake* médio + nuvem `Adoentado`.
  - *Transição Fase 2 (`MUDANCA_FASE` — única pausa modal):* `t=0ms` *hitstop* `130ms` + estilhaço SVG do selo `50%` → `t=130–700ms` escurecimento + *shake* pesado + `transform` (row 5) → `t=700ms` modal `boss_vip` (`don-bigode-furia.png`) → confirmação: flash púrpura/carmesim `250ms` trocando spritesheet para `don-bigode-fase2.png` + aura permanente ligada.
  - *Miado do Rei Furioso (Fase 2):* `special` (row 3) + corte em X carmesim + *hitstop* `110ms` + *shake* pesado + Inversão de Flanco 180°.
  - *Derrota → Epílogo:* `combo_final_quarteirao` (`1750ms`) → `defeat` (row 5) → feixe de luz dourada da porta da cozinha na Batida 2 → vinheta `16:9` `epilogo-oncinha-sardinha.png`.

### 3.4 Arquitetura POO/UI do `SequenciadorCombate` & Handoff de Gatilhos Sonoros (`12`) *(Decisão 4 Fechada)*

- **Separação Estrita POO (`src/domain/` — Zero DOM/CSS/Audio):**
  - `src/domain/battle/CatalogoCombos.ts`: catálogo puro com `CodigoComboDuplo` (os `6` IDs oficiais), lookup simétrico `resolverCombo(jobA, jobB)` e geração de textos bilíngues (`mensagem` Felina × `mensagemHumana`).
  - **Extensão cirúrgica em `EventoCombate`** (`src/domain/types/CombateTypes.ts`): 5 campos opcionais retrocompatíveis — `iniciadorComboId?: number`, `comboId?: CodigoComboDuplo`, `comboNome?: string`, `absorvidoPorTampa?: boolean`, `quebrouEscudo?: boolean` *(elimina parsing frágil de strings na UI e preserva 100% dos 39+ testes Vitest!)*.
- **Motor de Fila & VFX na Camada de UI (`src/ui/vfx/` — 4 módulos enxutos):**
  1. **`SequenciadorCombate`:** consome `readonly EventoCombate[]` em fila assíncrona cancelável (`reproduzirLote(eventos, contextoPalco)` + `pularAtual()`), suportando **`VelocidadeAnimacao = "1x" | "2x" | "instantaneo"`**:
     - **Botão de velocidade na barra da batalha (`09`):** alterna em ciclo direto **`1x → 2x → Instantâneo`** (padrão `1x`; além de skip imediato com clique/Espaço durante cut-ins!).
     - Em `2x`, divide durações por `2` mantendo *hitstop* mínimo legível (`≥ 40ms`).
     - Em `"instantaneo"`, aplica o estado final imediatamente *(preservando apenas a pausa modal única da Fase 2 de Don Bigode no Ato V e a entrega ao Epílogo)*.
     - Agrupa `HABILIDADE`/`CRITICO` + `PULO_EM_BANDO` sem pausa morta e detecta o golpe letal em `GatoChefe` Fase 2 para disparar `combo_final_quarteirao`.
     - Consome do Módulo `09` apenas a interface **`ContextoPalco`** (`obterCoordenadaSlot(gatoId)`, `obterElementoSprite(gatoId)`, `aplicarShake(nivel)`, `abrirModalFase2()`), mantendo `09` e `10` desacoplados.
  2. **`ControladorSpritesheet`:** lê `spriteSheetSpec` (`4×4` `640×640`) ou `sheetOverride` (`6×6` `1536×1536`) do `manifest.json` usando `gato.spriteVarianteId` polimórfico + `import.meta.env.BASE_URL` (**zero `instanceof`** na UI!).
  3. **`MotorParticulasCanvas`:** 1 `<canvas>` 2D overlay com pool fixo (`≤ 80` partículas quadradas `2×2`–`4×4` px) e loop `requestAnimationFrame` auto-suspenso quando ocioso (`0%` CPU parada).
  4. **`RenderizadorCutIn` + `FabricaSvgVfx`:** monta overlays de cut-in (`heroi-<spriteVarianteId>.png`) e formas SVG `crispEdges`, disparando callbacks injetados `onSfx(sfxId)` nos timestamps exatos.
- **Catálogo Fechado de `20` Gatilhos Sonoros de Combate & VFX (Handoff Módulo `12` — timestamps `1x`):**

| Grupo | `sfxId` | Gatilho / Timestamp (`1x`) |
| :--- | :--- | :--- |
| **Combate Base (`7`)** | `sfx_ataque_arranhao` | `t=180ms` impacto de `ATAQUE` |
| | `sfx_critico_impacto` | `t=220ms` junto ao *hitstop* `90ms` de `CRITICO` |
| | `sfx_esquiva_whoosh` | `t=80ms` salto lateral de `ESQUIVA` |
| | `sfx_tampa_clang` | `t=180ms` `absorvidoPorTampa` ou bloqueio metálico de `SUSTO` na `fortaleza_lata` |
| | `sfx_escudo_quebrado` | `t=240ms` estilhaço de `Pelo Blindado` (`quebrouEscudo`) |
| | `sfx_afiar_garras` | `t=120ms` faíscas de `AFIAR_GARRAS` |
| | `sfx_cochilo_ronrono` | `t=100ms` início de `COCHILO_DA_TARDE` |
| **Especiais & Movimento (`7`)** | `sfx_especial_corte` | `t=260ms` especiais cortantes (`guerreiro_luz_poste`, `cavaleiro_sombrio_beco`, `ninja_telhado`) |
| | `sfx_especial_lata_sonica` | `t=260ms` `Revirar a Lixeira` (vapor Mecha + Lata Sônica) |
| | `sfx_especial_magia` | `t=240ms` `Sexta-Feira 13` / aplicação de `Adoentado` |
| | `sfx_cura_sache` | `t=180ms` `CURA` / `Bênção do Sachê` |
| | `sfx_susto_miado` | `t=60ms` `SUSTO` com exclamação `!` |
| | `sfx_inversao_flanco` | `t=120ms` arco `180°` (`inverterFlancoAlvo: true`) e `REPOSICIONAR` |
| | `sfx_peso_pesado` | `t=60ms` batida grave de resistência *Peso Pesado* (Maine Coon / Don Bigode) |
| **Combos, Perspectiva & Vitória (`6`)** | `sfx_combo_cutin` | `t=0ms` fanfarra rápida na entrada do cut-in (*Pulo em Bando* / 6 Combos Nomeados) |
| | `sfx_combo_impacto` | `t=650ms` impacto sincronizado do Combo Nomeado (`t=520ms` no Padrão) |
| | `sfx_combo_final_fanfarra` | `t=0ms` + impacto épico `t=1050ms` no `combo_final_quarteirao` contra Don Bigode |
| | `sfx_turno_dia_noite` | `t=0ms` transição `Dia ↔ Noite` (`CicloDiaNoite`) |
| | `sfx_troca_lente` | `t=0ms` clique óptico no toggle `Lente Felina ↔ Humana` |
| | `sfx_vitoria_fanfarra` | `t=0ms` entrada no estado `victory` *(**suprimido no Ato V contra Don Bigode** para preservar o acorde suspenso + `sfx_record_scratch` da Batida 1→2 do Epílogo `11`; toca normalmente no Desafio 5 e demais lutas!)* |

  - *Preservação total do Cue Sheet VIP (`06`/`11`):* os `10` SFX VIP/Epílogo (`sfx_chefe_carga`, `sfx_miado_chefao`, `sfx_selo_quebrado`, `sfx_fase2_despertar`, `sfx_miado_rei_furioso`, `sfx_record_scratch`, `sfx_porta_creeak`, `sfx_passos_crianca`, `sfx_brilho_sardinha`, `sfx_latido_chrono_feliz`) são acionados exatamente pelos mesmos IDs congelados.
- **Resumo de Handoffs Fechados:**
  - **`01` (Sistema de Batalha):** `CatalogoCombos` em `src/domain/battle/` + 5 campos opcionais em `EventoCombate`, zero alteração numérica.
  - **`09` (Tela de Batalha):** ciclo `1x → 2x → Instantâneo` na barra superior, interface `ContextoPalco`, `ControladorSpritesheet` polimórfico e overlay de `<canvas>` + cut-in.
  - **`12` (Direção de Áudio):** catálogo fechado de `20` SFX de combate/VFX com timestamps exatos + regra de supressão da fanfarra de vitória no Ato V.
  - **`15` (QA/POO):** testes Vitest para `CatalogoCombos` (simetria `(A,B)===(B,A)` e fallback), metadados opcionais em `EventoCombate` (`iniciadorComboId`, `comboId`, `absorvidoPorTampa`, `quebrouEscudo`) e `SequenciadorCombate` em modo `"instantaneo"`.

### 3.5 Frente L4 Concluída — Catálogo Oficial dos `18` Spritesheets de VFX Pixel Art 32-bit (`104` Frames) & Contrato de Integração

- **Direção & Especificação Fechada (`public/assets/vfx/` · chave isolada `"vfx"` em `public/assets/manifest.json`):**
  - Produzidos no Google Flow (`Nano Banana 2.1`, `16:9`, `x2`, **`0 créditos`**), recortados com detecção de calhas em Python + Pillow, descontaminados em `RGBA` (`0/255`, **`0` pixels magenta residuais**, **`0` células vazias** nas `104` células, `2,69 MB` totais) e validados visualmente em pranchas `2× NEAREST` e composites `1:1` sobre os `5` cenários de batalha reimaginados (Dia, Noite e Chefe VIP).
  - **Resoluções & Escala:** `128×128` (`4f`, `512×128`) para impacto básico/projétil em loop · `192×192` (`6f`, `1152×192`) para Especiais dos `6` Jobs, Crítico e os `6` Combos Duplos · `256×256` (`6f`, `1536×256`) para os `2` Especiais VIP de Don Bigode e a nuvem *All-Out* de `combo_final_quarteirao` — todos renderizados com o mesmo `--stage-scale = stageWidth / 1280` dos sprites (`image-rendering: pixelated`) e `blendMode: "normal"` para nitidez idêntica no Dia e na Noite.
  - **Âncoras, Espelhamento & Integração (`SequenciadorCombate` + `AssetResolver`):**
    - `center`: centro do torso do alvo (`baselineY - spriteCellHeight * 0.45`, escalando automaticamente para heróis `160×160` e Don Bigode `256×256`);
    - `bottom_center`: alinhado ao `baselineY` do alvo (`vfx-esp-mago`, `vfx-esp-sacerdote`, `vfx-combo-cavaleiro-fortaleza`);
    - `projetil`: interpola do ator até o centro do alvo em `travelMs: 220` (`vfx-proj-lata-sonica`, loop `4f`, seguido de `vfx-esp-fortaleza` no impacto);
    - `mirrorOnSquadB: true`: espelha via `scaleX(-1)` quando o atacante pertence ao Esquadrão B;
    - `impactFrame` *(0-indexed)*: frame exato congelado durante o *hitstop* (`50–150ms`) e usado sob `prefers-reduced-motion` com fade suave `180ms`; em `vfx-combo-final-quarteirao`, `boilLoopFrames: [1, 2, 3, 4]` fervilham entre `500–1050ms` culminando no estouro KO `impactFrame: 5` em `t=1050ms`;
    - **`AssetResolver` (`13`):** adicionar helper `obterUrlVfx(vfxId)` usando `import.meta.env.BASE_URL` (compatível com `/bolas-de-pelo/` no GitHub Pages) e suporte a `VelocidadeAnimacao` (`1x` `fps` nativo · `2x` dobra `fps` · `"instantaneo"` pula o strip).

| # | `vfxId` (`public/assets/vfx/<id>.png`) | Categoria / Vínculo | Strip (`W×H`) | Célula × Frames | `fps` | `impactFrame` | Âncora | Espelha Esq. B | `sfxSync` |
| :-: | :--- | :--- | :---: | :---: | :-: | :-: | :---: | :-: | :--- |
| **1** | `vfx-esp-guerreiro` | `guerreiro_luz_poste` (*Corte da Espinha Sagrada*) | `1152×192` | `192×192 × 6f` | `14` | `2` | `center` | Sim | `sfx_especial_corte` |
| **2** | `vfx-proj-lata-sonica` | `fortaleza_lata` (*Projétil Lata Sônica* · `travelMs: 220`) | `512×128` | `128×128 × 4f` *(loop)* | `16` | — | `projetil` | Sim | `sfx_especial_lata_sonica` |
| **3** | `vfx-esp-fortaleza` | `fortaleza_lata` (*Explosão Clang / Revirar a Lixeira*) | `1152×192` | `192×192 × 6f` | `14` | `2` | `center` | Sim | `sfx_especial_lata_sonica` |
| **4** | `vfx-esp-ninja` | `ninja_telhado` (*Emboscada do Telhado*) | `1152×192` | `192×192 × 6f` | `16` | `2` | `center` | Sim | `sfx_especial_corte` |
| **5** | `vfx-esp-cavaleiro` | `cavaleiro_sombrio_beco` (*Mordida Carmesim*) | `1152×192` | `192×192 × 6f` | `14` | `2` | `center` | Sim | `sfx_especial_corte` |
| **6** | `vfx-esp-mago` | `mago_negro_caldeirao` (*Sexta-Feira 13*) | `1152×192` | `192×192 × 6f` | `13` | `2` | `bottom_center` | Não | `sfx_especial_magia` |
| **7** | `vfx-esp-sacerdote` | `sacerdote_sache` (*Bênção do Sachê / Miar Sagrado*) | `1152×192` | `192×192 × 6f` | `13` | `2` | `bottom_center` | Não | `sfx_cura_sache` |
| **8** | `vfx-boss-miado-f1` | `don-bigode` F1 (*Miado do Chefão*) | `1536×256` | `256×256 × 6f` | `13` | `2` | `center` | Sim | `sfx_miado_chefao` |
| **9** | `vfx-boss-miado-f2` | `don-bigode-fase2` F2 (*Miado do Rei Furioso*) | `1536×256` | `256×256 × 6f` | `14` | `2` | `center` | Sim | `sfx_miado_rei_furioso` |
| **10** | `vfx-impacto-garra` | `ATAQUE` básico | `512×128` | `128×128 × 4f` | `16` | `1` | `center` | Sim | `sfx_ataque_arranhao` |
| **11** | `vfx-impacto-critico` | `CRITICO` + *Pulo em Bando* padrão | `1152×192` | `192×192 × 6f` | `16` | `2` | `center` | Sim | `sfx_critico_impacto` |
| **12** | `vfx-combo-guerreiro-ninja` | `combo_guerreiro_ninja` (*Corte Sombra do Poste*) | `1152×192` | `192×192 × 6f` | `15` | `3` | `center` | Sim | `sfx_combo_impacto` |
| **13** | `vfx-combo-guerreiro-fortaleza` | `combo_guerreiro_fortaleza` (*Bari-Lata Heroica*) | `1152×192` | `192×192 × 6f` | `15` | `3` | `center` | Sim | `sfx_combo_impacto` |
| **14** | `vfx-combo-cavaleiro-ninja` | `combo_cavaleiro_ninja` (*Frenesi do Beco Escuro*) | `1152×192` | `192×192 × 6f` | `16` | `3` | `center` | Sim | `sfx_combo_impacto` |
| **15** | `vfx-combo-cavaleiro-fortaleza` | `combo_cavaleiro_fortaleza` (*Demolição da Caçamba*) | `1152×192` | `192×192 × 6f` | `14` | `2` | `bottom_center` | Sim | `sfx_combo_impacto` |
| **16** | `vfx-combo-mago-sacerdote` | `combo_mago_sacerdote` (*Eclipse do Sachê*) | `1152×192` | `192×192 × 6f` | `14` | `3` | `center` | Não | `sfx_combo_impacto` |
| **17** | `vfx-combo-mago-ninja` | `combo_mago_ninja` (*Agouro das Telhas*) | `1152×192` | `192×192 × 6f` | `15` | `3` | `center` | Sim | `sfx_combo_impacto` |
| **18** | `vfx-combo-final-quarteirao` | `combo_final_quarteirao` (*Patada Suprema do Quarteirão* · `boilLoopFrames: [1..4]`) | `1536×256` | `256×256 × 6f` | `11` | `5` | `center` | Não | `sfx_combo_final_fanfarra` |

---

## 4. Contratos Que Este Módulo Consome e Produz

- **Consome:** tipos de `EventoCombate` (`01`), `spriteSheetSpec` e retratos (`07`), coordenadas de palco (`09`), Cue Sheet VIP de Don Bigode (`11`).
- **Produz:**
  - Catálogo fechado de **Combos Duplos Nomeados** + **Combo Final** (`CatalogoCombos` em `src/domain/battle/CatalogoCombos.ts`, zero DOM).
  - Especificação técnica do motor de fila de animações (`SequenciadorCombate` em `src/ui/vfx/` — consome `EventoCombate[]` em sequência limpa, suportando velocidades `1x`, `2x` e `Instantâneo`).
  - Biblioteca de timings (ms), VFX leves, estados `defeated`/`victory`, Inversão 180° e lista de gatilhos sonoros sincronizados frame-a-frame para o Módulo `12` (Áudio).

---

## 5. Decisões Pendentes para Chat Focado

- [x] **Combos Duplos Nomeados são puramente visuais/narrativos sobre o *Pulo em Bando* ou ganham um micro-bônus mecânico** — fechada em `3.1` (Opção A: puramente visuais/narrativos + metadados POO limpos em `EventoCombate`, zero alteração no balanceamento de `01`).
- [x] **Lista final de 4 a 6 combos nomeados (+ Combo Final contra Don Bigode)** — fechada em `3.1`: 6 combos cobrindo todos os 6 Jobs (`Infantaria` + `Retaguarda`) + fallback padrão + `combo_final_quarteirao` (*Patada Suprema do Quarteirão*) no golpe letal em Don Bigode.
- [x] **Tecnologia dos VFX:** fechada em `3.2` (Opção A — híbrido leve zero dependências: CSS Keyframes + SVG pixelado `crispEdges` + 1 `<canvas>` 2D overlay com pool ≤ `80` partículas + `prefers-reduced-motion`).
- [x] **Coreografia de Cut-ins, Inversão de Flanco 180° (`Ninja` e `Don Bigode`) e estados `defeated`/`victory`:** fechada em `3.2` (Combo Nomeado `1150ms`, Padrão `900ms`, Combo Final `1750ms`, Inversão `520ms` / *Peso Pesado* `280ms` / Reposicionar `320ms`, `defeated` `hurt[3]+Zzz` e `victory` `bounce+estrelinhas`).
- [x] **Tabela completa de *Game Feel* ("Juice" Sakurai), VFX por evento, transições Dia↔Noite/Lente e Cue Sheet VIP (`11`):** fechada em `3.3` (Hit-flash `60+80ms`, 3 níveis de shake, tabela de timings por `TipoEventoCombate`, status clean Opção A, Dia↔Noite `650/550ms`, Lente `260ms` e Cue Sheet VIP `11` preservado).
- [x] **Arquitetura do `SequenciadorCombate` (`src/ui/vfx/*`) e tabela de gatilhos SFX para o Módulo `12`:** fechada em `3.4` (`CatalogoCombos` + 5 metadados opcionais em `EventoCombate`, 4 módulos enxutos em `src/ui/vfx/`, ciclo `1x → 2x → Instantâneo`, interface `ContextoPalco`, `20` SFX sincronizados + regra do Epílogo no Ato V).

### 5.1 Frente L4 (Onda 3.5 — Pós-Revisão Geral): Artes Pixel Art 32-bit dos Golpes Especiais, Projéteis & Impactos de Combos

> Aberta porque os spritesheets `640×640` animam a pose `special` no atacante, mas delegar 100% dos projéteis e explosões sobre o alvo a polígonos `<svg>` inline pareceria "vetor de navegador" sobre os cenários e personagens 32-bit Hi-Bit. Pasta dedicada: `public/assets/vfx/` (nova chave `"vfx"` em `public/assets/manifest.json`).

- [x] **Passo L4.1 — Spec Técnico dos Spritesheets de VFX Pixel Art 32-bit:** fechado em `3.2` e `3.5` (`18` tiras horizontais `N×1` RGBA `0/255` em `128×128`, `192×192` e `256×256`, `blendMode: "normal"`, âncoras `center`/`bottom_center`/`projetil`, `mirrorOnSquadB`, `impactFrame` no *hitstop*, teto `≤ 80` partículas preservado e `prefers-reduced-motion`).
- [x] **Passo L4.2 — Produção dos VFX dos `6` Especiais dos Jobs + `2` Especiais VIP de Don Bigode:** concluído e aprovado (`9/9` PNGs · `52` frames: `vfx-esp-guerreiro`, `vfx-proj-lata-sonica`, `vfx-esp-fortaleza`, `vfx-esp-ninja`, `vfx-esp-cavaleiro`, `vfx-esp-mago`, `vfx-esp-sacerdote`, `vfx-boss-miado-f1` e `vfx-boss-miado-f2`), validados em `2× NEAREST` e composites `1:1` (Dia, Noite e Chefe VIP).
- [x] **Passo L4.3 — Produção dos Impactos Básicos, `6` Combos Duplos & *Patada Suprema do Quarteirão* (`combo_final_quarteirao`):** concluído e aprovado (`9/9` PNGs · `52` frames: `vfx-impacto-garra`, `vfx-impacto-critico`, os `6` `vfx-combo-*` nomeados e a nuvem cartoon *All-Out* `vfx-combo-final-quarteirao`), promovidos como `"final"` em `public/assets/vfx/` + chave isolada `"vfx"` em `public/assets/manifest.json` (`152/152` auditados com `0` erros, `0` órfãos e `0` magenta residual).

---

## 6. Critério de Pronto (DoD)

- [x] Tabela de timings (ms), cut-ins, partículas, combos nomeados e `18/18` spritesheets RGBA `"final"` (`104` frames) da Frente L4 documentados e registrados em `public/assets/manifest.json`.
- [x] Sincronização garantida com `01-sistema-batalha.md`, `09-tela-batalha.md` e `12-direcao-audio.md`.
- [x] Status atualizado para `APROVADO` em `00-INDICE-MESTRE.md`.
