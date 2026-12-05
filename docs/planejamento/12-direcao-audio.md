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
1. **Tema do Mapa do Bairro:** alegre e aconchegante estilo *Yo-kai Watch* / cidadezinha de JRPG *(nota `06`: o Mapa-Múndi não possui ciclo Dia/Noite; eventual variação Dia/Noite de áudio fica restrita às batalhas!)*.
2. **Tema de Batalha Comum:** enérgico e rápido estilo *FF / Chrono Trigger*.
3. **Tema de Minigames (`03`):** tema geral ritmado/brincalhão + **faixa dedicada `bgm_serenata_telhado` (`~32s`)** — paródia dramática de *Baka Mitai* sincronizada à partitura de 24–28 notas do Karaoke felino.
4. **Tema do Chefe Final — Don Bigode Fase 1 (`11`):** dramático/pomposo, paródia de chefe de castelo.
5. **Tema do Chefe Final — Don Bigode Fase 2 (`11`):** frenético, coral/órgão 16-bit épico estilo *NieR* / *FFVI*.
6. **Epílogo da Criança (`11` / `04`):** **corte brusco** (record scratch / *CREEEAK!* da porta da cozinha + passos correndo da criança + chamado do **macarrão com sardinha**) entrando numa musiquinha fofa e calma de cozinha/vitória!

### 2.2 Catálogo de SFX Essenciais (Web Audio API Procedural — 100% Offline)
- **UI & Diálogos:** clique de menu, confirmação, erro/exceção POO (`DominioError`), "blip" curto de voz em diálogo (tom diferente por NPC/gato!), troca de `Lente Felina ↔ Humana`.
- **Combate:** arranhão básico, golpe crítico, habilidade especial, `Afiar Garras` (metal/escudo), `Cochilo da Tarde` (ronronado suave), cura/sachê, `Pulo em Bando` (fanfarra de cut-in!), esquiva (*whoosh*), `Susto` (buzina curta/latido do **Chrono** + miado assustado), quebra de escudo, transição Fase 2.
- **Foreshadowing Narrativo & Epílogo (`04` / `06`):** estalo metálico de lata de sardinha abrindo (Ato I), cheiro/sopro suave de cozinha (Ato II), colher batendo no prato (Ato III), clique de interruptor acendendo a luz (Ato IV) e **`sfx_porta_creeak`** *(ID oficial usado em `06` na fala da Criança!)* + passos rápidos da criança (Epílogo).
- **Minigames (`03` — contrato fechado de 15 SFX):**
  - **8 compartilhados:** `sfx_mini_start`, `sfx_mini_hit_bom`, `sfx_mini_hit_perfeito`, `sfx_mini_erro`, `sfx_mini_combo_fever`, `sfx_mini_rank_b`, `sfx_mini_rank_a`, `sfx_mini_rank_s`.
  - **7 temáticos:** `sfx_buzina_susto` (`mini_corrida_latas`), `sfx_peso_pose` (`mini_treino_malhado`), `sfx_ronco_sono` (`mini_vigilia_soneca`), `sfx_homerun_patada` (`mini_rebatida_beco`), `sfx_vizinho_xo` (`mini_serenata_telhado`), `sfx_respingo_agua` e `sfx_peixe_fisgado` (`mini_pesca_corrego`).
- **Missões Secundárias (`05`):** missão aceita e missão concluída (`fanfarra curta`).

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
