# Módulo 12 — Direção de Áudio (BGM, SFX & Transições Sonoras)

- **Núcleo:** C · Arte, Interface, Espetáculo & Áudio
- **Status:** `PLANEJAMENTO` *(controle de `audioMudo` já persistido em `GerenciadorJogo` e `PersistenciaService`)*
- **Versão Alvo:** `v1.0.0`
- **Depende de:** `03-design-minigames.md`, `04-historia-missao-principal.md`, `10-animacoes-combos-vfx.md`, `11-chefe-final-don-bigode.md`
- **Alimenta:** `08-mapa-mundi.md`, `09-tela-batalha.md`, `13-ui-ux-menus-design-system.md`
- **Código Alvo:** `src/ui/audio/AudioService.ts` *(Web Audio API procedural + suporte opcional a trilhas chiptune em `public/assets/audio/`)*

---

## 1. O Que Já Existe Hoje (Baseline)

- `GerenciadorJogo.audioMudo` + `PersistenciaService` já salvam e restauram a preferência de som/mudo do jogador entre sessões.
- O jogo segue estética **32-bit / Hi-Bit Pixel Art (PS1/GBA)**, combinando super bem com **SFX 8-bit/16-bit via Web Audio API** (zero peso de download, latência zero!) e **trilhas BGM chiptune/JRPG leves** (ou sintetizador Web Audio em loop).

---

## 2. Mapa Sonoro do Jogo

### 2.1 Trilhas Musicais (BGM — 5 a 6 temas enxutos)
1. **Tema do Mapa do Bairro (Dia / Noite):** alegre e aconchegante estilo *Yo-kai Watch* / cidadezinha de JRPG (à Noite, versão mais misteriosa/suave).
2. **Tema de Batalha Comum:** enérgico e rápido estilo *FF / Chrono Trigger*.
3. **Tema de Minigames (`03`):** ritmado, leve e brincalhão.
4. **Tema do Chefe Final — Don Bigode Fase 1 (`11`):** dramático/pomposo, paródia de chefe de castelo.
5. **Tema do Chefe Final — Don Bigode Fase 2 (`11`):** frenético, coral/órgão 16-bit épico estilo *NieR* / *FFVI*.
6. **Epílogo da Criança (`11` / `04`):** **corte brusco** (record scratch / *CREEEAK!* da porta da cozinha + passos correndo da criança + chamado do **macarrão com sardinha**) entrando numa musiquinha fofa e calma de cozinha/vitória!

### 2.2 Catálogo de SFX Essenciais (Web Audio API Procedural — 100% Offline)
- **UI & Diálogos:** clique de menu, confirmação, erro/exceção POO (`DominioError`), "blip" curto de voz em diálogo (tom diferente por NPC/gato!), troca de `Lente Felina ↔ Humana`.
- **Combate:** arranhão básico, golpe crítico, habilidade especial, `Afiar Garras` (metal/escudo), `Cochilo da Tarde` (ronronado suave), cura/sachê, `Pulo em Bando` (fanfarra de cut-in!), esquiva (*whoosh*), `Susto` (buzina curta/latido do Rex + miado assustado), quebra de escudo, transição Fase 2.
- **Foreshadowing Narrativo (`04`):** estalo metálico de lata de sardinha abrindo (Ato I), cheiro/sopro suave de cozinha (Ato II), colher batendo no prato (Ato III), clique de interruptor acendendo a luz (Ato IV) e *CREEEAK!* + passos rápidos da criança (Epílogo).
- **Minigames & Missões:** acerto perfeito, erro leve, conquista de Rank S/A/B, missão concluída (`fanfarra curta`).

---

## 3. Decisões Pendentes para Chat Focado

- [ ] **Estratégia de BGM:** compor loops leves em Web Audio API (100% autocontido e zero risco de direitos autorais) **ou** usar arquivos `.ogg`/`.mp3` chiptune CC0/originais em `public/assets/audio/`?
- [ ] **Controle de Volume:** apenas botão `Som / Mudo` na barra superior ou dois controles discretos (`Música` + `Efeitos`)?
- [ ] **Desbloqueio de AudioContext:** garantir inicialização segura no primeiro clique do usuário (política de autoplay dos navegadores).

---

## 4. Critério de Pronto (DoD)

- [ ] Catálogo fechado de BGMs e SFX sincronizado com `03`, `10` e `11`.
- [ ] Contrato de `AudioService` definido (`tocarSfx(id)`, `tocarBgm(id)`, `alternarMudo()`, `definirPeriodo(dia|noite)`).
- [ ] Status atualizado em `00-INDICE-MESTRE.md`.
