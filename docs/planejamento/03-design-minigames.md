# Módulo 03 — Design de Minigames (`v1.0.0`)

- **Núcleo:** A · Sistemas & Gameplay
- **Status:** `APROVADO` *(Regras, POO, Ranks `B/A/S`, recompensas e **Frente L2 — Arte Dedicada, Enquadramentos & Props Pixel Art 32-bit** 100% concluídos e auditados: `34/34` PNGs `"final"` em `public/assets/minigames/` sob a chave isolada `"minigames"` em `public/assets/manifest.json`)*
- **Versão Alvo:** `v1.0.0`
- **Depende de:** `01-sistema-batalha.md`, `08-mapa-mundi.md`
- **Alimenta:** `02-arquitetura-outros-modos.md`, `04-historia-missao-principal.md`, `05-missoes-secundarias.md`, `06-npcs-retratos-dialogos.md`, `08-mapa-mundi.md`, `12-direcao-audio.md`, `13-ui-ux-menus-design-system.md`, `15-governanca-poo-escopo-qa.md`
- **Código Alvo:** `src/domain/minigames/*` *(lógica pura/estado/pontuação POO, zero DOM)* + `src/ui/minigames/*` *(renderização e controles)*

---

## 1. Diretrizes de Escopo & POO para `v1.0.0`

Para enriquecer o jogo no estilo clássico de JRPG com a alma cômico-épica de ***Yakuza / Like a Dragon*** (tarefas cotidianas do bairro tratadas com drama de anime na **Lente Felina** × cotidiano engraçado na **Lente Humana**) **sem comprometer a entrega limpa da `v1.0.0`**:
- **Quantidade fechada na `v1.0.0`:** **6 minigames curtos e memoráveis** (`25–40` segundos por rodada), distribuídos pelos territórios liberados antes do Chefe Final, cada um com identidade *Like a Dragon* e piada felina própria.
- **Arquitetura POO exemplar e enxuta:** uma classe abstrata `MinigameBairro` em `src/domain/minigames/` (encapsulando `_pontuacao`, `_tempoRestante`, `_recorde`, `_combo`, `rank: "S" | "A" | "B"`, tick determinístico e validação pura — zero DOM) com **6 subclasses concretas polimórficas** que compartilham utilitários comuns de tempo/combo/janelas de acerto + testes automatizados no Vitest!
- **Impacto real no jogo:** jogar/vencer um minigame concede **recompensa concreta** (bônus leve na campanha, progresso de Missão Secundária `05`, pontos/títulos ou recordes), mas **nunca bloqueia** o jogador que quiser ir direto para a luta.
- **Segurança temática inviolável:** carros/motos **NUNCA atropelam gatos** — geram apenas susto cômico (arrepio + salto para o muro + quebra de combo).

---

## 2. Decisões Fechadas

### 2.1 Elenco Oficial dos 6 Minigames da `v1.0.0` (Inspiração *Yakuza / Like a Dragon*)

| ID Oficial (`minigameId`) | Nome (Lente Felina × Humana) | Terreno & Abertura (`exploracao_bairro`) | Inspiração *Yakuza / LaD* | Gênero Mecânico (`25–40s`) | Premissa Cômica |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `mini_corrida_latas` | *Grande Corrida das Relíquias Metálicas* × *Corrida das Latas na Calçada* | `rua_das_casas` (Dia · pós-Ato I) | **Can Quest** (*LaD*) | **Arcade 3 Faixas / Coleta & Desvio** | Correr pela calçada catando latas/tampinhas com *Arrancada Felina*; ao soar a buzina de moto, subir pro muro pra não levar susto (**zero atropelamento**). |
| `mini_treino_malhado` | *Templo do Ferro do Mestre Malhado* × *Academia do Gato Malhado* | `rua_das_casas` (Dia · pós-Ato I) | **RIZAP Gym** (*Yakuza 6*) | **Cadência de Repetições + Explosão Final** | Trocadilho do **Gato Malhado** (tigrado + maromba): 3 séries curtas (*Supino de Lata*, *Barra no Muro*, *Agachamento na Caixa*) na cadência verde + *Última Repetição* com pose de fisiculturismo felino! *(Lente Humana: gato tigrado se espreguiçando sério e amassando pãozinho com força).* |
| `mini_vigilia_soneca` | *Vigília Contra os Demônios do Torpor* × *Resistindo à Soneca no Sol* | `area_gramada` (Dia · pós-Ato II) | **Cinema / Luta Contra o Sono** (*LaD*) | **Reflexo / QTE contra ondas do sono** | Novelos/ovelhinhas hipnóticas avançam enquanto o gato tenta não capotar no sol quentinho; acertar a reação espanta o sono antes das pálpebras fecharem. |
| `mini_rebatida_beco` | *Torneio de Esgrima das Patas Relâmpago* × *Rebatida de Bolinha no Quintal* | `area_gramada` (Dia · pós-Ato II) | **Batting Center** (*Yakuza*) | **Timing + Leitura de Trajetória** | 6–8 arremessos variados (reto, folha seca lenta, curva de vento) de bolinhas de papel/pregadores; escolher a zona e rebater no timing exato para *HOME RUN* (derrubando alvos/carne do varal). |
| `mini_serenata_telhado` | *Ópera Trágica da Lua Cheia* × *Serenata no Muro às 2h da Manhã* | `terreno_baldio` (Noite · pós-Ato III) | **Karaoke (*Baka Mitai*)** | **Ritmo em Trilho + Modo Paixão** | Acertar notas rítmicas do miado dramático (com flashback P&B da tigela vazia e o quarteto fazendo pose de apoio). Errar demais faz o vizinho acender a luz (*"XÔ, GATO!"*). |
| `mini_pesca_corrego` | *Duelo Contra o Leviatã Abissal* × *Pesca no Córrego de 20 cm* | `pequeno_corrego` (Noite · pós-Ato IV) | **Pesca Dramática** (*Yakuza*) | **Reflexo com Finta + Micro Cabo-de-Guerra** | Ler ondulações reais (ignorando fintas de folha/chinelo), dar a patada exata e segurar o equilíbrio por 3s para puxar a sardinha sem molhar a pata (*foreshadowing* do jantar do Epílogo!). |

- **Distribuição Estratégica:** todos os 6 minigames ficam acessíveis **antes do Ato V (`quintal_do_cachorro`)**, preservando o quintal para o clímax de Don Bigode + Chrono e permitindo que todas as recompensas agreguem valor real à jornada.
- **Novo NPC sugerido para Handoff ao Módulo `06`:** `npc_mestre_malhado` (*Mestre Malhado*, coach tigrado/malhado de faixa na testa — `vira_lata`/Fortaleza ou `maine_coon`/Fortaleza dentro das 13 combinações blindadas — que comanda `mini_treino_malhado`).

### 2.2 Regras Detalhadas, Controles Acessíveis, Arquitetura POO & Acesso Duplo

- **Acesso Duplo Obrigatório (Campanha + Menu Principal):**
  - **Na Campanha (`exploracao_bairro` / Mapa-Múndi `08`):** os 6 minigames aparecem nos seus respectivos territórios conforme a escada de Atos (I→IV), integrados opcionalmente à jornada e às Missões Secundárias (`05`), sem nunca travar quem quiser avançar direto ao combate.
  - **No Menu Principal (handoff para `02` e `13`):** existe um acesso direto dedicado (**Minigames do Bairro**) para jogar qualquer minigame de forma independente, escolher o gato protagonista e disputar recordes/Ranks salvos.

#### Regras & Controles (100% Teclado + Mouse/Toque)

| ID (`minigameId`) | Duração | Regras & Loop | Teclado | Mouse / Toque |
| :--- | :-: | :--- | :--- | :--- |
| `mini_corrida_latas` | `30s` | **3 faixas** (*Muro Seguro / Calçada / Meio-Fio*). Coleta latas (`+100`) e tampinhas douradas (`+250`); a cada 4 itens carrega **Arrancada Felina** (`3s`, pontos `2×`, supera gato rival). Aviso de buzina/farol (`!!`, `1,2s`) obriga a subir pro Muro — **zero atropelamento**: ficar na faixa dispara susto cômico (`reagirAoSusto`, pula pro muro, zera combo, atordoa `0,8s`). | `↑ / ↓` *(ou `W / S`)* + `Espaço` *(Arrancada)* | Clicar/tocar na faixa desejada + botão `ARRANCADA` |
| `mini_treino_malhado` | `30s` | **3 séries × 4 repetições** (*Supino de Lata*, *Barra no Muro*, *Agachamento na Caixa*) acertando a zona verde (`BOM`) ou núcleo dourado (`PERFEITO`) na barra de contração (errar = *câimbra de pata*, zera combo e perde `0,5s`). Últimos `4s`: **`NO PAIN, NO SACHÊ!`** — toques rápidos erguem o peso final e disparam **Pose de Fisiculturismo com Brilho de Anime** (`+400`). | `Espaço` / `Enter` *(cadência e repetição final)* | Botão único `FORÇA!` *(toque no ritmo + toques rápidos no final)* |
| `mini_vigilia_soneca` | `30s` | Barra de **Alerta (`0–100%`, inicia em `80%`)** drena continuamente (efeito visual de pálpebras fechando). Ondas do sono (*ovelhinhas de novelo / Zzz*) avançam em **3 posições** (Esq / Centro / Dir); acertar recupera `+12%` Alerta e soma combo, falhar drena `-22%` Alerta. Borboleta/passarinho bônus dá `+150` e `+10%` Alerta. Alerta `0%` encerra cedo (gato capota ronronando). | `A / S / D` *(ou `← / ↓ / →`)* | Clicar/tocar direto no novelo ou nos 3 botões fixos |
| `mini_rebatida_beco` | `~30s` *(8 bolas)* | **8 arremessos fixos** em **3 zonas** (*Alta / Média / Baixa*), telegrafados antes do lançamento: *Reta* (constante), *Folha Seca* (desacelera no meio) e *Curva de Vento* (muda 1 zona com seta). Posicionar e rebater no encaixe do anel → `HOME RUN!` (`+300`, derruba alvo/carne do varal), `REBATEU` (`+150`) ou `NO VENTO` (`0`). | `↑ / ↓` *(ou `1 / 2 / 3`)* + `Espaço` *(rebater)* | Clicar/tocar direto na zona na hora exata *(1 toque mira e rebate)* |
| `mini_serenata_telhado` | `32s` | **Trilho rítmico de 3 notas** (*Miado Agudo / Ronrom Grave / Uivo Dramático*) em partitura fixa determinística (`24–28` notas). Combo `≥ 5` na 2ª metade ativa **Modo Paixão Felina** (flashback P&B da tigela vazia + quarteto fazendo pose + `1,5×` pontos). 4 erros seguidos acendem a janela do vizinho (*"XÔ, GATO!"*, `-100` pts e quebra o *Modo Paixão*, sem cortar a música). | `A / S / D` *(ou `← / ↓ / →`)* | Tocar nos 3 botões musicais sincronizados à linha de acerto |
| `mini_pesca_corrego` | `35s` *(até 4 fisgadas)* | **Ciclo em 2 tempos:** (1) *Espreita* — ler ondulações, ignorar fintas cinzas (folha/bolha falsa; errar = respingo na pata e susto `-2s`) e dar patada no `!` dourado; (2) *Micro Cabo-de-Guerra (`4s`)* — segurar/soltar para manter o cursor na zona verde até `100%` e puxar *Lambari*, *Sardinha* ou o raro ***Leviatã Dourado***. | `Espaço` *(clique no `!`; segurar/soltar no cabo-de-guerra)* | Toque único na água *(tocar no `!`; segurar/soltar no cabo-de-guerra)* |

#### Arquitetura POO (`src/domain/minigames/` — zero DOM!)

- **`abstract class MinigameBairro` (`src/domain/minigames/MinigameBairro.ts`):**
  - Atributos privados encapsulados (`_id`, `_terreno`, `_duracaoTotalMs`, `_tempoRestanteMs`, `_pontuacao`, `_combo`, `_maiorCombo`, `_status: "aguardando" | "em_andamento" | "concluido"`, `_recordeAnterior`, `_geradorAleatorio: GeradorAleatorio`).
  - Ciclo determinístico sem timers de browser: `iniciar()`, `avancarTempo(deltaMs: number): EventoMinigame[]`, `processarComando(comando: ComandoMinigame): EventoMinigame[]`, `obterEstado(): EstadoMinigame`, `obterResultado(): ResultadoMinigame`.
  - Ganchos polimórficos `protected abstract`: `aoIniciar()`, `aoAvancarTempo(deltaMs)`, `aoProcessarComando(comando)`, `obterSnapshotEspecifico()` (união discriminada por `minigameId` para renderização tipada na UI).
- **Comandos Semânticos (`ComandoMinigame`):** `"acao_principal" | "faixa_0" | "faixa_1" | "faixa_2" | "direcao_cima" | "direcao_baixo" | "segurar_inicio" | "segurar_fim" | "especial"` — tradução de teclado/mouse/toque fica 100% em `src/ui/minigames/`.
- **Eventos Bilíngues (`EventoMinigame`):** `{ tipo, pontosDelta, comboAtual, mensagemFelina, mensagemHumana, sfxId? }` — garante Lente Felina × Humana em todo feedback de minigame.
- **6 Subclasses Concretas + Utilitários Compartilhados:**
  - `CorridaLatasMinigame`, `TreinoMalhadoMinigame`, `VigiliaSonecaMinigame`, `RebatidaBecoMinigame`, `SerenataTelhadoMinigame`, `PescaCorregoMinigame`.
  - `AvaliadorJanelaTiming` (avaliação compartilhada `perfeito | bom | erro`), `FabricaMinigames` (instanciação polimórfica por `CodigoMinigame`).

### 2.3 Pontuação, Ranks (`B / A / S`), Títulos & Recompensas

- **Sem "Game Over" punitivo:** concluir a rodada sempre concede ao menos **Rank `B`** (*Participação Honrosa*), recompensando consistência (`A`) e maestria (`S`).
- **6 Relíquias Congeladas Intactas:** os minigames **não** criam novas `PetiscoReliquia` (preservando o contrato congelado de `01-sistema-batalha.md`).
- **Regra de Balanceamento (1 Bônus de Pré-Luta ativo por vez):** na Campanha (`exploracao_bairro`), concluir um minigame concede 1 **Bônus de Pré-Luta** para o próximo Ato (jogar outro minigame permite substituir ou manter o atual — nunca empilha, evitando *snowball* sobre Don Bigode e usando apenas efeitos/recursos já existentes em `src/domain/`).
- **Critério para Missões Secundárias (`05`):** quando um minigame for objetivo de Side Quest, exige **Rank `A` ou superior** para concluir a missão *(com diálogo bônus de admiração caso o jogador atinja Rank `S`)*.
- **No Menu Principal:** registra Melhor Pontuação, Melhor Rank e Títulos em `PersistenciaService`, sem interferir em uma Campanha em andamento.

| ID (`minigameId`) | Rank `B` | Rank `A` | Rank `S` | Título (Rank `S`) | Bônus de Pré-Luta na Campanha (`B` → `A` → `S`) |
| :--- | :-: | :-: | :-: | :--- | :--- |
| `mini_corrida_latas` | `< 1.200` | `≥ 1.200` | `≥ 2.200` | *Rei das Latinhas* | **Pata Ligeira:** `+1` Ponto de Garra inicial no Líder (`B`) / na Infantaria (`A`) / no Esquadrão + `Pelo Blindado` 1 turno no Líder (`S`). |
| `mini_treino_malhado` | `< 1.300` | `≥ 1.300` | `≥ 2.100` | *Gato Maromba* | **Shape em Dia (*Whey de Sardinha*):** começa com `Arrepiado` (`FuriaEffect`): Líder 1 turno (`B`) / Infantaria 1 turno (`A`) / Esquadrão 2 turnos (`S`). |
| `mini_vigilia_soneca` | `< 1.100` | `≥ 1.100` | `≥ 1.900` | *Insoníaco Solar* | **Olho Vivo:** cura HP do esquadrão antes da luta: `+25%` (`B`) / `+50%` (`A`) / `100%` HP (`S`). |
| `mini_rebatida_beco` | `< 1.000` | `≥ 1.000` | `≥ 1.700` | *Batedor do Beco* | **Mira de Home Run:** `+1` Ponto de Garra inicial no Líder (`B`) / em 2 aliados (`A`) / em todos os 4 aliados (`S`). |
| `mini_serenata_telhado` | `< 1.400` | `≥ 1.400` | `≥ 2.400` | *Pavarotti de Telhado* | **Moral da Ópera:** começa com `Pelo Blindado` (`EscudoPeloEffect`): Líder 1 turno (`B`) / Esquadrão 1 turno (`A`) / Esquadrão 2 turnos (`S`). |
| `mini_pesca_corrego` | `< 900` | `≥ 900` | `≥ 1.600` | *Caçador de Leviatã* | **Sardinha Fresca:** cura `+40%` HP (`B`) / `+75%` HP (`A`) / `100%` HP + `+1` Ponto de Garra no Líder (`S`). |

- **Meta-Título Supremo (`6× Rank S`):** atingir **Rank `S` nos 6 minigames** desbloqueia o título ***"Lenda de Kamurobeco"*** no perfil/Ranking!

### 2.4 Liberação no Menu Principal, Persistência, Assets & Áudio (SFX/BGM)

- **Menu Principal (*Minigames do Bairro*) — Opção A aprovada:**
  - **Todos os 6 minigames ficam liberados desde o início** no Menu Principal, permitindo escolher qualquer gato do Elenco Demo (`101–106`) ou cadastrado pelo jogador e jogar de imediato (ótimo para replay rápido e demonstração da entrega do IFPI).
  - Na **Campanha (`exploracao_bairro`)**, os minigames continuam desbloqueando em escada conforme os territórios são liberados nos Atos I→IV, concedendo o **Bônus de Pré-Luta** e progredindo **Missões Secundárias (`05`)**.
- **Persistência (`src/application/PersistenciaService.ts` — retrocompatível `versao: 1`):**
  - Estender `EstadoSalvoJogo` com `recordesMinigames: Partial<Record<CodigoMinigame, RecordeMinigame>>`, onde `RecordeMinigame = { readonly melhorPontuacao: number; readonly melhorRank: RankMinigame; readonly vezesJogadas: number }` (saves antigos sem esse campo carregam `{}`).
  - Pontuações, Ranks `B/A/S` e desbloqueio dos **6 Títulos + *Lenda de Kamurobeco*** são atualizados tanto nas partidas da Campanha quanto no Menu Principal.
- **Estratégia Visual & Catálogo Final de Assets (`public/assets/minigames/` · chave `"minigames"` no `manifest.json` — Frente L2 `34/34` `"final"`):**
  - **Direção de Arte:** **Hi-Bit Pixel Art 32-bit** (*Eastward / Sea of Stars / Legend of Mana / Breath of Fire IV / Chrono Trigger*), 100% alinhada à paleta solar/noturna de `public/assets/cenarios/`, `sprites/`, `retratos/` e `overworld/`, sempre resolvida via `import.meta.env.BASE_URL`.
  - **`7` Telas `1280×720` RGB dedicadas (`backgrounds` — servem também como capas exclusivas dos 6 cards `3×2` em *Minigames do Bairro* `13`):**
    1. `bg-corrida-latas.png` (`mini_corrida_latas`, Dia, `tileableX: true` — 3 faixas horizontais paralelas *Muro Seguro / Calçada / Meio-Fio*, zero veículos pintados);
    2. `bg-treino-malhado.png` (`mini_treino_malhado`, Dia — *Templo do Ferro* com estandarte icônico de patinha + haltere sem texto e tapete central livre);
    3. `bg-vigilia-soneca.png` (`mini_vigilia_soneca`, Dia — close frontal `3/4` do banco ensolarado `G2` sob a mangueira com 3 corredores *Esq/Centro/Dir*);
    4. `bg-rebatida-beco.png` (`mini_rebatida_beco`, Dia — corredor lateral plano `G4` compatível com `facing: "right"` dos 13 heróis + corda do varal limpa à direita);
    5. `bg-serenata-telhado.png` (`mini_serenata_telhado`, Noite — muro noturno `B2`, lua cheia, janela escura fechada à direita e faixa inferior escura limpa pro trilho rítmico);
    6. `vinheta-serenata-tigela-pb.png` (`mini_serenata_telhado`, P&B monocromático — flashback dramático *Baka Mitai* da tigela metálica vazia com 1 migalha na chuva para o *Modo Paixão Felina*, neutro de raça);
    7. `bg-pesca-corrego.png` (`mini_pesca_corrego`, Noite — close elevado `3/4` da água rasa `20 cm` em `C2` cobrindo `65%+` da tela + deck de pedras à esquerda).
  - **`27` Props & Sprites Pixel Art 32-bit RGBA (`36` células, alpha duro `0/255`, `0` pixels magenta residuais):**
    - *Corrida (`4`):* `corrida-lata.png` (`64×64`), `corrida-tampinha-dourada.png` (`64×64`), `corrida-alerta-moto.png` (`128×96`), `corrida-moto-passagem.png` (`256×128`, animada apenas na faixa inferior sem colisão/atropelamento após `reagirAoSusto`).
    - *Academia (`4`):* `treino-supino-lata.png` (`160×96`), `treino-barra-muro.png` (`192×160`), `treino-caixa-agachamento.png` (`160×128`), `treino-mestre-pose-maromba.png` (`320×160`, `2` frames `160×160`, `baselineY: 152` — `incentivo_haltere` + `pose_maromba_climax` do `npc_mestre_malhado`).
    - *Soneca (`3`):* `soneca-ovelha-novelo.png` (`192×96`, `2` frames `96×96`), `soneca-borboleta-bonus.png` (`128×64`, `2` frames `64×64`), `soneca-bolha-zzz.png` (`192×64`, `3` estados `64×64`: `alerta`, `sonolento_bolha`, `torpor_zzz`).
    - *Rebatida (`6`):* `rebatida-lancador.png` (`128×128`), `rebatida-bolinha-papel.png` (`64×64`), `rebatida-bolinha-folha.png` (`64×64`), `rebatida-pregador-curva.png` (`64×64`), `rebatida-alvo-lata.png` (`64×64`), `rebatida-alvo-carne.png` (`96×96`).
    - *Serenata (`3`):* `serenata-janela-vizinho.png` (`192×192`, `overlayScale: 1.42` calibrado 1:1 sobre a janela fechada em `(0.7625, 0.2972)`), `serenata-microfone.png` (`96×128`), `serenata-notas.png` (`192×64`, `3` notas `64×64`: `miado_agudo`, `ronrom_grave`, `uivo_dramatico`).
    - *Pesca (`7`):* `pesca-sombra-peixe.png` (`192×64`, `2` frames `96×64`, `runtimeOpacity: 0.68` mantendo PNG com alpha duro `0/255`), `pesca-peixe-lambari.png` (`96×64`), `pesca-peixe-sardinha.png` (`128×64`), `pesca-leviata-dourado.png` (`192×128`), `pesca-finta-folha.png` (`64×64`), `pesca-finta-chinelo.png` (`96×64`), `pesca-boia-alerta.png` (`128×64`, `2` frames `64×64`: `boia_repouso`, `fisgada_alerta`).
  - **Reuso inteligente & UI limpa (`src/ui/minigames/*`):** o gato protagonista (qualquer das `13` combinações) reusa os spritesheets `640×640` (`idle`/`attack`/`special`/`hurt`) e o ciclo lateral `walk_side` de `overworld/heroi-*.png` (`mini_corrida_latas`, com `npc-bolinha.png` de rival). Coordenadas calibradas dos 6 palcos gravadas em `manifest.json["minigames"]["stageLayouts"]`. Zero texto assado nos PNGs — placas e o balão **`"XÔ, GATO!"`** renderizam em HTML/CSS pixel-art respeitando **Lente Felina × Humana**; pálpebras fechando, barras de timing e anel de rebatida ficam em CSS/Canvas a `60 fps` (selos de `Rank S/A/B` ficam na **Frente L5**).
  - **NPC canônico (`06`):** `npc_mestre_malhado` já possui retratos `160×160` (`mestre-malhado-neutro`/`dramatico`), sprite overworld `256×64` (`L1`) e tira dedicada `treino-mestre-pose-maromba.png` (`L2`).
- **Lista Oficial de Áudio (`12-direcao-audio.md` — Frente L3 APROVADA · `6/6` BGMs dedicadas + `15` SFX):**
  - **8 SFX compartilhados:** `sfx_mini_start`, `sfx_mini_hit_bom`, `sfx_mini_hit_perfeito`, `sfx_mini_erro`, `sfx_mini_combo_fever`, `sfx_mini_rank_b`, `sfx_mini_rank_a`, `sfx_mini_rank_s`.
  - **7 SFX temáticos:** `sfx_buzina_susto` (`mini_corrida_latas`), `sfx_peso_pose` (`mini_treino_malhado`), `sfx_ronco_sono` (`mini_vigilia_soneca`), `sfx_homerun_patada` (`mini_rebatida_beco`), `sfx_vizinho_xo` (`mini_serenata_telhado`), `sfx_respingo_agua` e `sfx_peixe_fisgado` (`mini_pesca_corrego`).
  - **6 BGMs dedicadas `1:1` com `climaMusicalL3` (`manifest.json["minigames"]["stageLayouts"]`) + `definirCamadaEspecial(ativa)`:**
    - `corrida_arcade` (`mini_corrida_latas`) → **`bgm_mini_corrida`** (`C`, `152 BPM`, `8` comp. · *Arrancada Felina* `+6%` BPM + arpejo `16th`);
    - `academia_maromba` (`mini_treino_malhado`) → **`bgm_mini_academia`** (`Am`, `128 BPM`, `8` comp. = `15,0s` exatos · últimos `4s` `+10%` BPM + riff dobrado);
    - `soneca_solar` (`mini_vigilia_soneca`) → **`bgm_mini_soneca`** (`Eb`, `96 BPM`, `8` comp. = `20,0s` exatos · alerta `< 35%` filtro `1400 Hz` + `-6%` BPM);
    - `rebatida_arcade` (`mini_rebatida_beco`) → **`bgm_mini_rebatida`** (`Bb`, `132 BPM`, `8` comp. · *Combo Fever `≥ 3`* órgão triunfante + torcida);
    - `serenata_baka_mitai` (`mini_serenata_telhado`) → **`bgm_serenata_telhado`** (`Em`, **`90 BPM × 12` comp. = `32,0s` cravados** sincronizada às `24–28` notas · *Modo Paixão Felina* com *strings* agudas);
    - `pesca_espreita` (`mini_pesca_corrego`) → **`bgm_mini_pesca`** (`Am`, `108 BPM`, `8` comp. · *Micro Cabo-de-Guerra `4s`* liga `Ch4` frenético + `+15%` BPM).

### 2.5 Contratos de Handoff para os Módulos Downstream

- **Para `02` (Outros Modos) & `13` (UI/UX & Menus):** adicionar entrada **Minigames do Bairro** no Menu Principal com os 6 minigames liberados desde o início, seletor de gato protagonista, painel de recordes/Ranks (`B/A/S`) e exibição dos 6 Títulos + ***Lenda de Kamurobeco***; no HUD de cada minigame, alternar mensagens pela **Lente Felina × Humana** e garantir botões clicáveis/tocáveis espelhando o teclado.
- **Para `04` (Campanha / `ModoCampanhaCidade.ts`):** suportar `bonusPreLutaAtivo` (máximo 1 ativo por vez, aplicado no início da próxima batalha e consumido após o combate) reutilizando apenas `FuriaEffect`, `EscudoPeloEffect`, Pontos de Garra e cura de HP — sem alterar as 6 Relíquias congeladas.
- **Para `05` (Missões Secundárias):** vincular objetivos de minigame usando os 6 IDs oficiais (`mini_corrida_latas`, `mini_treino_malhado`, `mini_vigilia_soneca`, `mini_rebatida_beco`, `mini_serenata_telhado`, `mini_pesca_corrego`) com critério de conclusão **Rank `A` ou superior** (e fala bônus no Rank `S`).
- **Para `06` (NPCs, Retratos & Diálogos):** incluir o novo NPC canônico **`npc_mestre_malhado`** (*Mestre Malhado*, coach tigrado/malhado de faixa na testa, `vira_lata`/Fortaleza ou `maine_coon`/Fortaleza dentro das 13 combinações blindadas) na `rua_das_casas` (Dia), com falas nas duas lentes.
- **Para `08` (Mapa-Múndi):** distribuir os pins de minigame durante `exploracao_bairro` nos 4 territórios pré-chefe: `rua_das_casas` (`mini_corrida_latas`, `mini_treino_malhado`), `area_gramada` (`mini_vigilia_soneca`, `mini_rebatida_beco`), `terreno_baldio` (`mini_serenata_telhado`) e `pequeno_corrego` (`mini_pesca_corrego`).
- **Para `12` (Direção de Áudio — Frente L3 sincronizada):** produzir os 8 SFX compartilhados, os 7 SFX temáticos e as **6 BGMs dedicadas** (`bgm_mini_corrida`, `bgm_mini_academia`, `bgm_mini_soneca`, `bgm_mini_rebatida`, `bgm_serenata_telhado` cravada em `90 BPM × 12 comp. = 32,0s`, e `bgm_mini_pesca`) reagindo a `definirCamadaEspecial(ativa)`.
- **Para `15` (Governança POO & QA):** exigir cobertura Vitest para `MinigameBairro`, `AvaliadorJanelaTiming`, `FabricaMinigames`, as 6 subclasses (incluindo verificação determinística de Ranks `B/A/S` e zero atropelamento em `CorridaLatasMinigame`) e retrocompatibilidade de `recordesMinigames` em `PersistenciaService`.

---

## 3. Contratos Que Este Módulo Consome e Produz

- **Consome:** IDs de terrenos (`01`), catálogo de Relíquias/bônus (`01`), estado `exploracao_bairro` e escada de Atos (`04`), posições de pins no Mapa-Múndi (`08`).
- **Produz:**
  - Lista definitiva dos 6 minigames da `v1.0.0` (IDs `mini_*`, regras exatas, controles teclado + mouse/toque).
  - Contrato POO completo de `MinigameBairro` + 6 subclasses em `src/domain/minigames/` (100% testável no Vitest, zero DOM).
  - Tabela de pontuação e Ranks (`S / A / B`) + tabela de recompensas integradas à Campanha (`04`) e Missões Secundárias (`05`).
  - Lista de assets mínimos necessários (reaproveitando os cenários e sprites existentes sempre que possível!), novo NPC (`npc_mestre_malhado` para `06`) e lista de SFX para o Módulo `12`.

---

## 4. Decisões Pendentes para Chat Focado

### 4.1 Frente L2 (Onda 3.5 — Pós-Revisão Geral): Direção Visual, Telas/Fundos & Props Pixel Art dos 6 Minigames *(100% Concluída · `34/34` `"final"`)*

> Concluída substituindo o atalho antigo da Seção `2.4` pelo padrão 32-bit Hi-Bit de `07`/`08`/`11`. Todos os `34` PNGs finais estão instalados em `public/assets/minigames/` sob a chave raiz isolada `"minigames"` em `public/assets/manifest.json` (`133/133` `"final"`, `0` erros, `0` órfãos, `0` pixels magenta residuais).

- [x] **Passo L2.1 — Direção Visual & Enquadramento dos 6 Minigames:** aprovada a Opção A com **`6` fundos `1280×720` dedicados + `1` vinheta P&B `1280×720`** (`bg-corrida-latas` 3 faixas paralelas, `bg-treino-malhado` *Templo do Ferro*, `bg-vigilia-soneca` banco `G2`, `bg-rebatida-beco` corredor lateral `G4`, `bg-serenata-telhado` muro noturno + janela fechada + `vinheta-serenata-tigela-pb` *Modo Paixão*, e `bg-pesca-corrego` close noturno `3/4` da água rasa `C2`) + catálogo de `27` props RGBA e reuso dos `13` sprites de heróis/`overworld`.
- [x] **Passo L2.2 — Catálogo & Produção de Props/Sprites Pixel Art 32-bit dos Minigames:** produzidos via Google Flow (`Nano Banana Pro`, `0` créditos) e processados em Python + Pillow (flood-fill `#FF00FF`, defringe 3 passos, `BOX` downscale, alpha duro `0/255`) todos os **`34` PNGs** (`7` telas `1280×720` RGB + `27` props RGBA em `36` células), validados visualmente pelo usuário em composites `1:1` e pranchas `2×` NEAREST.
- [x] **Passo L2.3 — Sincronização de Gameplay Visual (`src/ui/minigames/*`) & `manifest.json`:** Seção `2.4` atualizada, `stageLayouts` calibrados pixel-a-pixel com ganchos `climaMusicalL3` prontos para a **Frente L3 (`12`)**, `34/34` PNGs registrados como `"final"` sob `"minigames"` em `public/assets/manifest.json` (`133/133` totais), pasta temporária `flow-l2/` removida e status devolvido a **`APROVADO`**.

---

## 5. Critério de Pronto (DoD)

- [x] Regras, interface POO (`MinigameBairro` + 6 subclasses), inputs acessíveis, Ranks (`B/A/S`), Títulos e recompensas dos 6 minigames documentados aqui.
- [x] Pacote visual definitivo de **`34/34` PNGs `"final"`** (`7` telas `1280×720` + `27` props RGBA `0/255` em `public/assets/minigames/`) auditado (`0` erros, `0` órfãos, `0` magenta) e registrado sob `"minigames"` em `public/assets/manifest.json` + reuso dos 13 sprites de heróis/overworld.
- [x] IDs `mini_*` oficiais registrados em `00-INDICE-MESTRE.md`, status atualizado para `APROVADO` e handoffs sincronizados para `02`, `04`, `05`, `06`, `08`, `12`, `13` e `15`.
