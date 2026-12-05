# Módulo 10 — Animações de Combos, VFX & *Game Feel* ("Juice")

- **Núcleo:** C · Arte, Interface, Espetáculo & Áudio
- **Status:** `PLANEJAMENTO` *(mecânica de `Pulo em Bando` já existe no domínio; falta coreografia de combos entre personagens, cut-ins e VFX)*
- **Versão Alvo:** `v1.0.0`
- **Depende de:** `01-sistema-batalha.md`, `07-arte-retratos-sprites-herois.md`, `09-tela-batalha.md`, `11-chefe-final-don-bigode.md`
- **Alimenta:** `09-tela-batalha.md`, `12-direcao-audio.md`
- **Código Vinculado:** `src/domain/modes/ModoBatalha.ts` *(disparo de `PULO_EM_BANDO`)*, `src/ui/vfx/*` *(a criar)*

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

## 3. Contratos Que Este Módulo Consome e Produz

- **Consome:** tipos de `EventoCombate` (`01`), `spriteSheetSpec` e retratos (`07`), coordenadas de palco (`09`).
- **Produz:**
  - Catálogo fechado de **Combos Duplos Nomeados** (`comboId`, par de `CodigoJobGato`, nome Felino, descrição Humana, cor do cut-in e sequência temporal em milissegundos).
  - Especificação técnica do motor de fila de animações (`SequenciadorCombate` em `src/ui/` — consome `EventoCombate[]` em sequência limpa, suportando velocidades `1x`, `2x` e `Instantâneo`).
  - Lista de gatilhos sonoros sincronizados frame-a-frame para o Módulo `12` (Áudio).

---

## 4. Decisões Pendentes para Chat Focado

- [ ] **Combos Duplos Nomeados são puramente visuais/narrativos sobre o *Pulo em Bando* ou ganham um micro-bônus mecânico** (ex.: `+10%` dano ou frase especial na Lente Humana)?
- [ ] **Lista final de 4 a 6 combos nomeados** (cobrindo duplas de Infantaria e duplas de Retaguarda para recompensar formações criativas!).
- [ ] **Tecnologia dos VFX:** 100% CSS + SVG pixelado + Canvas leve em overlay (zero dependência pesada, super leve para GitHub Pages)?
- [ ] **Animação de Inversão de Flanco 180° (`Ninja` e `Don Bigode`):** os dois gatos trocam de posição com arco de salto no ar e seta giratória?

---

## 5. Critério de Pronto (DoD)

- [ ] Tabela de timings (ms), cut-ins, partículas e combos nomeados documentada.
- [ ] Sincronização garantida com `09-tela-batalha.md` e `12-direcao-audio.md`.
- [ ] Status atualizado em `00-INDICE-MESTRE.md`.
