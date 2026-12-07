# Módulo 11 — Chefe Final: Don Bigode (Módulo VIP — Arte, Retratos, Batalha Final & Epílogo)

- **Núcleo:** C · Arte, Interface, Espetáculo & Áudio *(Módulo VIP transversal)*
- **Status:** `APROVADO` *(Design, 7 assets VIP e **Frente L6** `100%` concluídos: `Passo L6.1` com a vinheta reimaginada `epilogo-oncinha-sardinha.png` pós-ADR-016 + Bill/Querem/Gatinho, `Passo L6.2` higiene canônica `Dona Mimi`/`Chrono` em `04`/`05` e `Passo L6.3` dualidade cômica do *Mecha de Lata* em `06`)*
- **Versão Alvo:** `v1.0.0`
- **Depende de:** `01-sistema-batalha.md`, `04-historia-missao-principal.md`, `05-missoes-secundarias.md`, `06-npcs-retratos-dialogos.md`, `10-animacoes-combos-vfx.md`, `12-direcao-audio.md`
- **Alimenta:** `09-tela-batalha.md`, `15-governanca-poo-escopo-qa.md`
- **Código/Arte Vinculados:** `src/domain/entities/GatoChefe.ts`, `src/domain/modes/ModoCampanhaCidade.ts` (`Ato V` + `EPILOGO_DONO_CAMPANHA`), `src/domain/modes/ModoDesafiosTaticos.ts` (`despertar_rei_demonio`), `public/assets/sprites/don-bigode.png`, `public/assets/sprites/don-bigode-fase2.png`

---

## 1. O Que Já Existe Hoje (Baseline Implementado)

- **Mecânica em `GatoChefe.ts`:**
  - Base `Maine Coon` + ajustes de Chefão: **`165 HP`**, `+3 Força`, `+4 Inteligência`, `+1` Ponto de Garra inicial/máximo, imune a empurrão de linha (*Peso Pesado*).
  - **Fase 1 (`100%` → `51%` HP):** *Miado do Chefão* (`3 pts`, `1.25×` ataque + aplica `Adoentado` por 2 turnos).
  - **Transição Automática (`<= 50%` HP em `override receberDano()`):** emite evento `MUDANCA_FASE`, desperta **Fase 2**, ativa `Arrepiado` (`+35%` ataque por 4 turnos) e ganha `+2` Pontos de Garra imediatos!
  - **Fase 2 (`<= 50%` HP):** *Miado do Rei Furioso* (`3 pts`, `1.55×` ataque + aplica `Arranhado` `10/turno` + **inverte flanco do alvo `Infantaria ↔ Retaguarda`**).
- **Arena do Ato V (`QuintalDoCachorro`):**
  - Começa de **Dia** (**Chrono** `npc_chrono`, ex-Rex, late nas rodadas pares assustando a Infantaria); alterna para **Noite** a cada 2 rodadas (Chrono dorme!).
  - Elementos disputáveis: *Carne no Varal do Quintal* e *Lixeira do Portão*.
  - Acompanhantes no Ato V: `Guarda Real Latão` (`vira_lata` Fortaleza) + `Mordomo do Rei` (`persa` Sacerdote).
- **Arte VIP (`manifest.json`):** protótipos iniciais substituídos pelos **7 assets VIP finais** baseados em fotos reais de **Oncinha** e de seu dono (`Fotos animais/Oncinha/` — homenagem especial ao gato real `Oncinha`, marido da gata persa durona `Querem` e pai do rebelde `Gatinho`!): 4 retratos `160×160`, 2 spritesheets `1536×1536` (`6×6` células `256×256`) e 1 vinheta `1280×720` do Epílogo.
- **Epílogo Oficial (atualizado pelos Módulos `04`, `05` e `06`):** no instante em que Don Bigode cai fazendo discurso apocalíptico, a porta da cozinha abre (`sfx_porta_creeak`) com luz dourada e **a Criança (`npc_dono`)** sai correndo revelando seu verdadeiro nome caseiro: *"Psiu! ONCINHA!! Vem comer, tem macarrão com sardinha!"* — e **pega Oncinha/Don Bigode no colo** (todo peludo e molenga com as patinhas balançando, o *Abraço Selador* na Lente Felina!), enquanto o quarteto corre atrás esperando sobrar um pouquinho!
  - **Regra Anti-Spoiler (`06` — `NpcBairro.obterTitulo`):** antes da fala da Criança no Epílogo, o título humano exibe **`Gato Fofão da Casa do Fundo`**; da fala de revelação em diante, passa a exibir **`Oncinha`**!
  - **Falas Bônus Progressivas (`05` / `06` — `obterFalasBonusEpilogo`):** `0/5` = Epílogo padrão · `1–4/5` = 1 fala bônus dos vizinhos já ajudados farejando no portão · `5/5` = ***Festa do Portão*** (2 falas: `Mestre Malhado`, `Capitão Lata-Velha`, `Sombra de Veludo` e `General Paçoca` no muro gritando *"CARBOIDRATO COM SARDINHA É PÓS-TREINO!!"*, mais **`Chrono`** abanando o rabo na cerca com o graveto!).
- **Interação Especial com `side_quintal_tregua_cerbero` (`05` / `06`):** se `treguaChronoAtiva === true`, **somente na Rodada 2 (1º latido de Dia)**, Chrono poupa a Infantaria aliada e dispara a reação cômica de Don Bigode (*"TRAIDOR CANINO!! VOLTE A LATIR PRA ELES!!"* × *"O gatão arregalou os olhos vendo Chrono abanar o rabo pros rivais!"*). Rodada 6+ e o Desafio 5 permanecem 100% inalterados.

---

## 2. Por Que Este Módulo Tem Tratamento VIP

Este é o **clímax emocional e cômico** que faz o jogador (e o professor/avaliadores!) lembrar do jogo para sempre:
1. **Identidade Visual Única (Fotos Reais → Hi-Bit Pixel Art):** preservar fielmente as manchas, pelagem, bigodes, olhos e carisma do gato real que inspira Don Bigode, vestido com adereços de paródia de Rei Demônio (coroa/capa improvisada de pano/coleira dourada!).
2. **Pacote de Retratos VIP (`4` expressões `160×160` px fechadas com `06` em `/assets/retratos/`):**
   - `don-bigode-majestoso.png` (Fase 1, olhar superior),
   - `don-bigode-furia.png` (Fase 2, pelos todos eriçados e aura roxa/carmesim),
   - `don-bigode-derrotado.png` (dramático de barriga pra cima),
   - `don-bigode-sardinha.png` (olhos enormes brilhando pelo **macarrão com sardinha** / momento do *Abraço Selador* suspenso no colo da criança!).
3. **Coreografia da Batalha Final (estilo *NieR Replicant* → paródia *Dragon Quest* / *Yo-kai Watch*):**
   - **Intro do Boss + Clichê Dragon Quest (`04`):** barra de HP especial estilizada no topo da arena + subtítulo grandioso (*"DON BIGODE — O Soberano da Casinha do Cachorro"* / Lente Humana: *"Gato fofão do vizinho deitado no sol"*), seguido da oferta clássica *"Jure lealdade a mim e lhe darei METADE DO QUARTEIRÃO... e dois biscoitos secos!"* (`[Jamais!]` / `[Metade do quarteirão?!]`).
   - **Clímax da Transição para Fase 2 (`<= 50%` HP):** *hitstop*, tela escurece por 1 segundo, diálogo relâmpago (*"Esta nem é minha forma final!"*), troca dinâmica do spritesheet `don-bigode.png` → `don-bigode-fase2.png`, aura permanente e **virada da música para o Tema Fase 2 (`12`)**!
   - **Clímax Cômico do Epílogo:** música orquestral/8-bit épica **corta bruscamente** (efeito de disco arranhando / *CREEEAK!* da porta + passos correndo da criança + chamado do **macarrão com sardinha** + Don Bigode pego no colo) → vinheta ilustrada curta + créditos rápidos e divertidos!

---

## 3. Decisões Fechadas

### 3.1 Identidade Visual VIP, Curadoria das Fotos Reais do Oncinha & Spritesheet Dedicado *(Decisão 1 Fechada)*

- **Ficha Visual Canônica do Oncinha (`Fotos animais/Oncinha/`) & Direção de Arte "Brigão de Rua Imponente":**
  - Gato tigrado cinza-amarronzado/areia (*spotted/mackerel tabby* — o padrão de pintinhas e listras que origina o nome real **Oncinha**), **porte grande, forte, musculoso e ultra-bochechudo** (*tomcat jowls* pesados de chefão intimidador de briga de rua — nunca chibi fofo!), **"M" tigrado na testa**, delineado preto saindo dos olhos pelas bochechas, narizinho rosado-terracota com contorno escuro, olhos verde-amarelados expressivos, **bigodões brancos longos** com pontinhos escuros marcados no focinho creme e **patas grossas/cauda com anéis pretos bem definidos**.
  - **Assinatura de Combate (Briga de Rua Real):** postura **Quadrúpede Predatório / Leão de Beco** nas 4 patas como um felino gigante e parrudo de rua, erguendo-se nas patas traseiras durante ataques e especiais para lutar com **patadas pesadas, unhas/garras brancas afiadas à mostra e mordida/rugido com presas**.
  - **Nota de Sincronização Narrativa (`04` / `ModoCampanhaCidade.ts`):** preservar a base mecânica `RACAS_GATO.maine_coon` no domínio (`165 HP` + *Peso Pesado*), mas atualizar textos humanos antigos ("Maine Coon bem peludo") para **"gatão tigrado bochechudo"** (fiel ao Oncinha real, mantendo a trava anti-spoiler de nunca revelar `"Oncinha"` antes do Epílogo!).
- **Figurino "Rei Demônio Improvisado":**
  - **Fase 1 (`don-bigode.png` / `majestoso`):** pose pomposa de soberano, **coroinha dourada/papelão ligeiramente de lado**, **capa improvisada de paninho roxo/carmesim** presa a uma **coleira dourada com pingente de espinha de peixe**.
  - **Fase 2 (`don-bigode-fase2.png` / `furia`):** pelo totalmente **eriçado como uma bola gigante**, capa esvoaçando, coroa torta brilhando, olhos acesos e **aura roxa/carmesim** permanente.
- **Curadoria Oficial das Fotos Reais (`Fotos animais/Oncinha/` → Assets VIP):**
  - **Corpo inteiro & Fase 1 (`don-bigode.png`):** `Recovered_jpg_file(9578).jpg` (perfil soberano na janela) + `Recovered_jpg_file(3418).jpg` (patas dianteiras listradas) + `Recovered_jpg_file(9586).jpg` (rosto bochechudo).
  - **Retrato `don-bigode-majestoso.png` (`160×160` — APROVADO):** `Recovered_jpg_file(9586).jpg` (e `9587`) — âncora oficial do porte massivo, bochechas enormes, olhar superior frio, coroa de 5 pontas, capa roxa-e-carmesim e coleira com espinha de peixe.
  - **Spritesheet Fase 2 (`don-bigode-fase2.png`) & Retrato `don-bigode-furia.png` (`160×160` — APROVADO):** `Recovered_jpg_file(9550).jpg` — gatão parrudo de briga de rua com orelhas achatadas, boca escancarada mostrando presas, **patona grossa listrada com garras afiadas em primeiro plano**, coroa faiscando e aura roxa/carmesim.
  - **Retrato `don-bigode-derrotado.png` (`160×160` — APROVADO):** mesmo busto pesado e imponente do `majestoso`, porém surrado de briga de rua (olho semicerrado, arranhões, ofegando com presas à mostra, patona apoiada e coroa amassada/torta).
  - **Retrato `don-bigode-sardinha.png` (`160×160` — APROVADO):** mesmo busto pesado e bochechudo inclinado na cozinha dourada diante da **tigela fumegante de macarrão com duas sardinhas**, pupilas dilatadas de hipnose culinária e lambendo o beiço.
- **Especificação do Spritesheet VIP Elaborado (`public/assets/manifest.json`):**
  - Diferente dos personagens comuns (`640×640`, `4×4` células `160×160`), `don-bigode.png` e `don-bigode-fase2.png` usam grid VIP dedicado **`1536×1536` px** (**`6×6`** células de **`256×256` px**, `baselineY: 232`, `1.6×` maior que os heróis comuns, `facing: "right"` espelhado via `scaleX(-1)`).
  - **6 linhas exclusivas de Chefão (`6` frames/linha = `36` frames por fase):**
    - `row 0: idle` (`6` frames, `7 fps`, loop) — postura quadrúpede de *Leão de Beco*, respiração pesada, capa ondulando, rabo grosso chicoteando;
    - `row 1: charge` (`6` frames, `9 fps`, loop — *exclusiva do Chefe*) — Telegraphing **"Carga do Rei"** (`>= 3` Garra), cravando garras e acumulando aura;
    - `row 2: attack` (`6` frames, `12 fps`) — ergue-se nas patas traseiras para golpe brutal de briga de rua com **patada de garras rasgando + bote de mordida**;
    - `row 3: special` (`6` frames, `12 fps`) — *Miado do Chefão* (Fase 1: rugido com presas e onda roxa) / *Miado do Rei Furioso* (Fase 2: investida bestial com corte em X carmesim + rugido);
    - `row 4: hurt` (`6` frames, `10 fps`) — recuo pesado de tanque (*Peso Pesado*: aguenta firme sem recuar linha, cerra os dentes e encara de volta);
    - `row 5: transform` *(Fase 1: selo estoura, pelo arrepia e aura desperta)* / `defeat` *(Fase 2: cambaleia exausto apoiando a patona e a coroa entorta)* (`6` frames, `8 fps`, `loop: false`).
  - Registrado via campo opcional **`sheetOverride`** completo em `manifest.json` (`width`, `height`, `cellWidth`, `cellHeight`, `columns`, `rows`, `baselineY` e `animations`) — zero quebra para o `spriteSheetSpec` padrão (`640×640`, `160×160`, `4×4`) das 13 combinações de heróis.
  - Os **4 retratos VIP** permanecem exatamente **`160×160` px** em `/assets/retratos/don-bigode-*.png` (contrato congelado com `06` — **Wave 5A concluída e aprovada!**).
  - **Produção VIP:** a geração e acabamento dos 2 spritesheets `1536×1536`, dos 4 retratos `160×160` e da vinheta `16:9` do Epílogo são executados diretamente neste Módulo VIP.

### 3.2 Coreografia da Batalha Final, HUD VIP & Telegraphing *(Decisão 2 Fechada)*

- **Barra de HP VIP do Chefão (Topo da Arena — Handoff `09`):**
  - Barra larga e ornamentada no topo durante o **Ato V** e o **Desafio 5**, com **selo visual na marca de `50%` (`82 HP`)** que estilhaça quando a Fase 2 desperta.
  - **Reativa à Lente + Trava Anti-Spoiler (`06`):**
    - *Lente Felina:* **`DON BIGODE`** — *Rei Demônio do Quarteirão (Fase I)* → ***Rei Demônio Desperto (Fase II)*** com borda pulsante roxa/carmesim.
    - *Lente Humana:* **`Gato Fofão da Casa do Fundo`** — *Deitado pomposo na casinha do Chrono* → *Todo eriçado arqueando as costas no quintal!* (**zero menção a "Oncinha" antes da fala da Criança no Epílogo**).
- **Abertura & Oferta Clássica Dragon Quest (`04` / `06`):**
  - No **Ato V**, entra a cena com `don-bigode-majestoso.png` + oferta *"METADE DO QUARTEIRÃO... e dois biscoitos secos!"* (`[Jamais!]` / `[Metade do quarteirão?!]` com reação cômica imediata) + *bark line* não-bloqueante de entrada (`~2,2s`) e **Tema Fase 1 (`12`)**.
- **Coreografia da Transição Fase 2 (`<= 50%` HP) & Paridade com Desafio 5:**
  - **No Ato V:** ao disparar `MUDANCA_FASE` (`<= 50%` HP), ocorre a **única pausa dramática modal do jogo** (`06`):
    1. *Hitstop* pesado (`130ms`) + *screen-shake* + escurecimento breve da arena (`~600ms`) + estilhaço do selo `50%` na barra de HP,
    2. Caixa modal VIP (`boss_vip`, `don-bigode-furia.png`): *"ESTA NEM É MINHA FORMA FINAL!!"* × *"O gatão eriçou o pelo inteiro parecendo uma bola gigante!"*,
    3. Flash púrpura/carmesim trocando `don-bigode.png` → `don-bigode-fase2.png` (via `spriteVarianteId` polimórfico), aura permanente ligada, borda da barra em Fase II e virada instantânea para o **Tema Fase 2 (`12`)**.
  - **No Desafio 5 (`despertar_rei_demonio`, `iniciarEmFase2: true`):** entra direto com `don-bigode-fase2.png`, barra já em Fase II, aura ativa e **Tema Fase 2** desde a Rodada 1 (sem oferta DQ e sem Epílogo).
- **Balanceamento Congelado + Telegraphing VIP ("Carga do Rei") & Chrono (Opção A):**
  - **Zero alteração numérica em `GatoChefe.ts`** (`165 HP`, mesmos custos `3 pts` e multiplicadores `1.25×` / `1.55×`, preservando o ritmo Sakurai de `6–8` rodadas e 100% dos testes Vitest existentes).
  - **Telegraphing VIP ("Carga do Rei"):** sempre que Don Bigode atingir `>= 3` Pontos de Garra, seu sprite exibe um **pulso/brilho de carga** e a **Lente Humana** destaca um banner explícito de ameaça:
    - *Fase 1:* **`PRÓXIMO: Miado do Chefão (+Adoentado)`** + alvo pretendido,
    - *Fase 2:* **`ALERTA: Miado do Rei Furioso (+Arranhado + Inversão de Flanco!)`** + alvo pretendido — premiando leitura tática (`Afiar Garras`, `Reposicionar`, `Mau-Olhado`, `Lata Sônica`).
  - **Interação com Chrono (`QuintalDoCachorro`):**
    - Se `treguaChronoAtiva === true`, **somente na Rodada 2 (1º latido de Dia)**, Chrono poupa a Infantaria aliada e dispara a dupla de *bark lines* (`npc_chrono` `feliz` + `npc_don_bigode` `furia`: *"TRAIDOR CANINO!! VOLTE A LATIR PRA ELES!!"*).
    - Quando o próprio Don Bigode recebe o latido do Chrono nas rodadas pares de Dia (já imune a recuo pelo *Peso Pesado*), o log exibe uma micro-reação cômica (*"Mesmo morando no mesmo quintal, Don Bigode reclamou do barulhão do Chrono!"*).

### 3.3 Storyboard Completo do Epílogo, Vinheta `16:9` & Créditos *(Decisão 3 Fechada)*

- **Apresentação Visual (Opção B aprovada — FINAL REIMAGINADA · `Passo L6.1` concluído):** além dos 4 retratos VIP `160×160`, o Epílogo inclui **1 vinheta/ilustração `16:9` (`1280×720`) dedicada em Hi-Bit Pixel Art 32-bit** — `/assets/vinhetas/epilogo-oncinha-sardinha.png` — totalmente reimaginada em perspectiva diagonal na varanda iluminada da casa ao pôr do sol: **A Criança** (`garoto1–3.jpg`) carrega o parrudo **Oncinha** no colo (*Abraço Selador*, coroinha, capa e coleira de espinha de peixe, olhões brilhando e lambendo o beiço rumo à tigela fumegante de **macarrão com sardinha** na cozinha dourada à esquerda), tendo ao fundo os outros **3 moradores reais da casa** baseados em `Fotos animais/` (**Bill** trotando feliz na varanda, **Querem** impávida na cadeira de metal e **Gatinho** carrancudo em cima da mureta de tijolos) enquanto o quarteto de heróis de 4 raças pós-ADR-016 (**Sphynx**, **Bombaim preto**, **Siamês** e **Persa**) trota alegremente atrás!
- **Sequência das 5 Batidas Cômicas:**
  1. **Batida 1 — Discurso Apocalíptico Interrompido (`don-bigode-derrotado.png` · `oncinhaRevelado: false`):** sobre `quintal-do-cachorro.png` com vinheta dramática, Don Bigode (título humano ainda **`Gato Fofão da Casa do Fundo`**) declama o monólogo final interrompido (*"...o meu império ressurgir—"* × *"O gatão tigrado bochechudo se jogou de barriga pra cima no gramado fazendo o maior drama"*).
  2. **Batida 2 — Corte Seco & Revelação de "Oncinha" (`dono-feliz.png` · `sfx_porta_creeak`):** corte seco da música épica (*record scratch* + `250ms` de silêncio) → `sfx_porta_creeak` + feixe de luz dourada + passos rápidos → entra a música alegre da cozinha e a Criança (`npc_dono`) chama: *"Psiu! ONCINHA!! Vem comer, tem macarrão com sardinha!!"*
  3. **Batida 3 — O *Abraço Selador* & Vinheta `16:9` (`don-bigode-sardinha.png` + `epilogo-oncinha-sardinha.png` · `oncinhaRevelado: true`):** revela ao vivo o título humano **`Oncinha`**, abre a ilustração `16:9` do colo + macarrão com sardinha com a fala *"E-EU DISSE PRA NÃO ME CHAMAR DE ONCINHA NA FRENTE DOS MEUS RIVAIS!! ...Espera, macarrão com sardinha?!"* e encerra a guerra épica de 15 minutos antes do jantar!
  4. **Batida 4 — Epílogo Progressivo das Side Quests (`05` / `06` — `obterFalasBonusEpilogo`):**
     - `0/5`: pula direto para a Batida 5.
     - `1–4/5`: 1 fala bônus dos vizinhos já ajudados espiando no portão.
     - `5/5` (***Festa do Portão***): 2 falas bônus — coro no muro (*Mestre Malhado*, *Capitão Lata-Velha*, *Sombra de Veludo*, *General Paçoca*: *"CARBOIDRATO COM SARDINHA É PÓS-TREINO!!"*) + `npc_chrono` (`chrono-feliz.png`) abanando o rabo na grade com o graveto!
  5. **Batida 5 — Cartão Final de Vitória & Créditos Rápidos (`~15s`, puláveis):**
     - Resumo da Campanha (quarteto campeão com sprites `idle`, rodadas, Relíquias, Side Quests `X/5` e Títulos conquistados).
     - Bloco especial **"Elenco Real de Quatro Patas"** homenageando **Oncinha** (*Don Bigode*), **Querem**, **Gatinho**, **Chrono**, **Bell**, **Homura**, **Thorfinn**, **Tifa** e **Bill** + créditos do trabalho de POO do IFPI.
     - Botões de retorno: **`[Continuar Explorando o Bairro]`** *(pós-campanha com "Oncinha" revelado)* · **`[Desafio 5: Don Bigode Desperto]`** · **`[Menu Principal]`**.

### 3.4 Cue Sheet de Áudio/VFX, Contrato POO & Registro no `manifest.json` *(Decisão 4 Fechada)*

- **Cue Sheet Sincronizado (Handoffs `10` VFX & `12` Áudio):**
  - **Ato V (Fase 1):** `bgm_chefe_fase1` entra após a oferta *"Metade do Quarteirão"*; ao atingir `>= 3` Garra toca `sfx_chefe_carga` + pulso visual de *Carga do Rei*; *Miado do Chefão* dispara `sfx_miado_chefao` + *hitstop* `90ms` + *screen-shake* médio + partículas roxas (`Adoentado`).
  - **Transição Fase 2 (`<= 50%` HP — única pausa modal):**
    - `t = 0ms`: *hitstop* `130ms` + estilhaço do selo `50%` (`sfx_selo_quebrado`) + corte seco em `bgm_chefe_fase1`;
    - `t = 130–700ms`: escurecimento da arena + *screen-shake* pesado + `sfx_fase2_despertar`;
    - `t = 700ms`: modal VIP `boss_vip` (`don-bigode-furia.png`, *"ESTA NEM É MINHA FORMA FINAL!!"*);
    - Ao confirmar modal: flash roxo/carmesim (`250ms`) trocando `don-bigode.png` → `don-bigode-fase2.png`, aura permanente ligada e virada imediata para `bgm_chefe_fase2` (órgão/coral 16-bit estilo *NieR*/*FFVI*).
  - **Fase 2 (*Miado do Rei Furioso*):** `sfx_miado_rei_furioso` + *hitstop* `110ms` + *screen-shake* pesado + riscos carmesim (`Arranhado`) + arco da **Inversão de Flanco 180°** (`10`).
  - **Epílogo (`EPILOGO_DONO_CAMPANHA`):**
    - Batida 1 (`don-bigode-derrotado.png`): acorde final dramático sustentado;
    - Batida 2: `sfx_record_scratch` (corta a música épica) + `250ms` silêncio → `sfx_porta_creeak` (ID congelado `06`) + `sfx_passos_crianca` + feixe dourado → entra `bgm_epilogo_cozinha`;
    - Batida 3 (`don-bigode-sardinha.png` + vinheta `16:9` `epilogo-oncinha-sardinha.png`): `sfx_brilho_sardinha` + revelação de **`Oncinha`**;
    - Batida 4 (*Festa do Portão* `5/5`): `sfx_latido_chrono_feliz` na fala de **Chrono**.
- **Contrato POO Cirúrgico em `src/domain/` (Zero DOM — Handoff `01` & `15`):**
  - **Polimorfismo de Sprite (`GatoChefe.ts`):** implementar `public override get spriteVarianteId(): string` retornando `this._faseAtual === 2 ? "don-bigode-fase2" : "don-bigode"` — eliminando checagens `instanceof GatoChefe` na UI (`09`).
  - **Telegraphing no Domínio (`GatoChefe.ts` / `ModoBatalha.ts`):** getter limpo `especialPronto` (`pontosHabilidade >= custoPontosEspecial`) + alerta descritivo de fase/alvo no `PainelLenteHumana` sem alterar nenhum valor numérico congelado (`165 HP`, custos e multiplicadores).
  - **QA (`15`):** testes Vitest cobrindo `spriteVarianteId` em Fase 1/2 (e `iniciarEmFase2: true`), `especialPronto`, `treguaChronoAtiva` exclusiva da Rodada 2 e trava anti-spoiler de `Oncinha` antes do Epílogo.
- **Pacote VIP no `public/assets/manifest.json` (`7` Assets Finais):**
  - `sprites["don-bigode"]` e `sprites["don-bigode-fase2"]`: `sheetOverride` VIP (`1536×1536`, `6×6` células `256×256`, `baselineY: 232`, `animations` com `idle`, `charge`, `attack`, `special`, `hurt`, `transform`/`defeat`).
  - Nova seção `retratos` (`160×160` px, contrato `06`): `don-bigode-majestoso`, `don-bigode-furia`, `don-bigode-derrotado`, `don-bigode-sardinha`.
  - Nova seção `vinhetas` (`1280×720` px): `epilogo-oncinha-sardinha` (`/assets/vinhetas/epilogo-oncinha-sardinha.png`).

---

## 4. Decisões Pendentes para Chat Focado (Chat VIP do Chefe Final)

- [x] **Curadoria das Fotos Reais do Gato:** fechada em `3.1` usando `Fotos animais/Oncinha/`.
- [x] **Escala Especial na Arena:** fechada em `3.1` — spritesheet VIP elaborado **`1536×1536`** (`6×6` células `256×256`, `baselineY: 232`, 6 animações exclusivas de Chefe, postura Quadrúpede Predatório / Leão de Beco, `sheetOverride` no `manifest.json`).
- [x] **Mecânica Adicional & Coreografia da Batalha Final:** fechada em `3.2` — Barra VIP com selo `50%` + anti-spoiler, transição modal única da Fase 2, paridade do Desafio 5, Telegraphing *Carga do Rei* e interações com Chrono (Opção A).
- [x] **Storyboard da Cena do Epílogo:** fechada em `3.3` — 5 batidas cômicas + vinheta `16:9` dedicada (`epilogo-oncinha-sardinha.png`, Opção B) + *Festa do Portão* + créditos *"Elenco Real de Quatro Patas"*.
- [x] **Cue Sheet de Áudio/VFX & Contrato POO:** fechada em `3.4` — 3 BGMs + 9 SFX, `spriteVarianteId` polimórfico, `especialPronto` e estrutura `manifest.json`.
- [x] **Produção & Aprovação da Arte VIP do Oncinha (Passo 5):** **Wave 5A (`4` retratos `160×160`), Wave 5B (`2` spritesheets `1536×1536` `6×6` células `256×256`) e Wave 5C (`vinheta 1280×720` com dono baseado em `garoto1–3.jpg` e 4 raças distintas)** concluídas, aprovadas e registradas como `"final"` em `public/assets/manifest.json`.

### 4.1 Frente L6 (Onda 3.5 — Pós-Revisão Geral): Coesão Pós-ADR-016 na Vinheta do Epílogo & Higiene Canônica (`04`, `05`, `06`) — **CONCLUÍDA (`L6.1`–`L6.3` ✅)**

> Aberta para alinhar os últimos vestígios pré-ADR-016 / pré-Módulo `06`/`07` antes da codificação de `BancoDialogos` e `ModoCampanhaCidade`.

- [x] **Passo L6.1 — Revisão & Reimaginação da Vinheta `epilogo-oncinha-sardinha.png` Pós-ADR-016 (`laranja` → `bombaim` + Família da Casa):** vinheta `1280×720` totalmente reimaginada e promovida em `public/assets/vinhetas/epilogo-oncinha-sardinha.png` com nova composição diagonal na varanda ao pôr do sol, preservando o garoto buscando Oncinha para o macarrão com sardinha, atualizando o quarteto de heróis para **`bombaim` (Gato Preto de olhos dourados)** e incluindo ao fundo os outros 3 animais reais da casa (**Bill**, **Querem** e **Gatinho**); Seção `3.3` sincronizada.
- [x] **Passo L6.2 — Higiene Integral do Corpo de `04-historia-missao-principal.md` e `05-missoes-secundarias.md`:** todas as menções residuais substituídas integralmente no corpo de `04`, `05` (e rastros pontuais em `01` e `03`) — `npc_dona_lurdes` na Taverna → `npc_dona_mimi` (*Dona Mimi*, mantendo `npc_dona_lurdes` na calçada / `MulherQueAlimentaGatos`); `npc_rex` / `Rex` / `treguaRexAtiva` / `ativaTreguaRex` → `npc_chrono` / `Chrono` / `treguaChronoAtiva` / `ativaTreguaChrono` — deixando zero ambiguidade para a Onda 4.
- [x] **Passo L6.3 — Dualidade Cômica do `Mecha de Lata` (`fortaleza_lata` em `06` e textos de combate):** calibrada a piada visual pós-Módulo `07` em `06-npcs-retratos-dialogos.md` (ficha de `npc_capitao_lata`, Ato II, *bark lines* e diretriz transversal para `FortalezaDeLata.ts`) e em `05-missoes-secundarias.md` (`side_grama_desforra_varal`): **Lente Felina** = *Mecha Colosso Hidráulico de Sucata* × **Lente Humana** = *gato entalado numa lata de lixo fazendo barulhão*.

---

## 5. Critério de Pronto (DoD)

- [x] Sprites finais `don-bigode.png` e `don-bigode-fase2.png` (`1536×1536`, `6×6` células `256×256`), 4 retratos VIP (`160×160`) e vinheta `epilogo-oncinha-sardinha.png` (`1280×720`) baseados nas fotos reais do **Oncinha** (e `garoto1–3.jpg`) e registrados como `"final"` no `public/assets/manifest.json`.
- [x] Roteiro completo da Intro, Transição Fase 2, Cue Sheet de Áudio/VFX, Contrato POO e Epílogo do Dono aprovado (Felino + Humano + dicas para `09`, `10`, `12` e `15`).
- [x] Status atualizado para `APROVADO` em `11-chefe-final-don-bigode.md` e `00-INDICE-MESTRE.md`.
