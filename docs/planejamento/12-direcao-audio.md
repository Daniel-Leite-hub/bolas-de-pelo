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
4. **`bgm_chefe_fase1` (`11`):** dramático/pomposo, paródia de chefe de castelo (entra no Ato V após a oferta *"Metade do Quarteirão"*).
5. **`bgm_chefe_fase2` (`11`):** frenético, coral/órgão 16-bit épico estilo *NieR* / *FFVI* (dispara na troca para Fase 2 do Ato V e desde a Rodada 1 no Desafio 5).
6. **`bgm_epilogo_cozinha` (`11` / `04`):** **corte brusco** (`sfx_record_scratch` + `250ms` silêncio → `sfx_porta_creeak` + `sfx_passos_crianca` + chamado de **Oncinha** pro **macarrão com sardinha**) entrando numa musiquinha fofa e calma de cozinha/vitória!

### 2.2 Catálogo de SFX Essenciais (Web Audio API Procedural — 100% Offline)
- **UI & Diálogos:** clique de menu, confirmação, erro/exceção POO (`DominioError`), "blip" curto de voz em diálogo (tom diferente por NPC/gato!), troca de `Lente Felina ↔ Humana`.
- **Combate, Combos & VFX (`10` — contrato fechado de `20` SFX sincronizados frame-a-frame via `onSfx(sfxId)`):**
  - *Combate Base (`7`):* `sfx_ataque_arranhao`, `sfx_critico_impacto`, `sfx_esquiva_whoosh`, `sfx_tampa_clang` (*absorvidoPorTampa* / Mecha bloqueando susto), `sfx_escudo_quebrado`, `sfx_afiar_garras`, `sfx_cochilo_ronrono`.
  - *Especiais & Movimento (`7`):* `sfx_especial_corte`, `sfx_especial_lata_sonica` (vapor Mecha + Lata Sônica), `sfx_especial_magia`, `sfx_cura_sache`, `sfx_susto_miado`, `sfx_inversao_flanco`, `sfx_peso_pesado` (resistência Maine Coon / Don Bigode).
  - *Combos, Perspectiva & Vitória (`6`):* `sfx_combo_cutin`, `sfx_combo_impacto`, `sfx_combo_final_fanfarra` (`combo_final_quarteirao` contra Don Bigode), `sfx_turno_dia_noite`, `sfx_troca_lente`, `sfx_vitoria_fanfarra` *(suprimido no Ato V contra Don Bigode para preservar o acorde suspenso + corte seco `sfx_record_scratch` do Epílogo `11`; toca normalmente no Desafio 5 e demais lutas)*.
- **Foreshadowing Narrativo & Cue Sheet VIP Don Bigode/Epílogo (`04` / `06` / `11` — 10 SFX fechados):**
  - *Foreshadowing Atos I–IV:* lata de sardinha abrindo (Ato I), sopro suave de cozinha (Ato II), colher batendo no prato (Ato III), clique de interruptor (Ato IV).
  - *Batalha Final VIP (`11`):* `sfx_chefe_carga`, `sfx_miado_chefao`, `sfx_selo_quebrado`, `sfx_fase2_despertar`, `sfx_miado_rei_furioso`.
  - *Epílogo & Festa do Portão (`06` / `11`):* `sfx_record_scratch`, `sfx_porta_creeak`, `sfx_passos_crianca`, `sfx_brilho_sardinha`, `sfx_latido_chrono_feliz`.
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
