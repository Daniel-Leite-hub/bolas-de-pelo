# Módulo 04 — História & Design da Missão Principal (Campanha)

- **Núcleo:** B · Narrativa & Mundo Vivo
- **Status:** `APROVADO` *(Bíblia da Campanha fechada: Prólogo DQ3 + 5 Atos + Exploração Livre + Foreshadowing + Epílogo da Criança e do Macarrão com Sardinha; pronto para alimentar `05`, `06`, `08`, `11`, `12` e implementação)*
- **Versão Alvo:** `v1.0.0`
- **Depende de:** `01-sistema-batalha.md`
- **Alimenta:** `05-missoes-secundarias.md`, `06-npcs-retratos-dialogos.md`, `08-mapa-mundi.md`, `11-chefe-final-don-bigode.md`, `12-direcao-audio.md`
- **Código Vinculado:** `src/domain/modes/ModoCampanhaCidade.ts`

---

## 1. O Que Já Existe Hoje (Baseline Implementado)

- **Premissa:** Paródia melodramática da *Jornada do Herói* de JRPG clássico (profecia, vila ameaçada, relíquias lendárias, rival sombrio redimido, travessia impossível e Rei Demônio de 2 fases) — culminando na **virada cômica do Epílogo**, quando a porta da cozinha abre e o dono chama os gatos para comer!
- **Progressão dos 5 Atos já codificada em `ATOS_CAMPANHA`:**
  1. **Ato I — *O Chamado do Poste Sagrado*** (`rua_das_casas`, Dia, `2v2`): Dona Lurdes (*A Oráculo da Calçada*) alerta sobre o Sachê Dourado selado por Don Bigode. Inimigos: *Patrulha da Calçada* (`Bolinha da Esquina`, `Fumaça Agourenta`). Após vitória: Draft de Relíquia + **Recrutamento do 3º aliado**.
  2. **Ato II — *A Floresta da Sombra Eterna*** (`area_gramada`, Dia, `3v3`): disputa pela Carne no Varal contra *Guarda do Varal* (`Capitão Lata-Velha`, `Sussurro da Copa`, `Irmã Mingau`). Após vitória: Draft de Relíquia + **Recrutamento do 4º aliado**.
  3. **Ato III — *As Ruínas do Rival Sombrio*** (`terreno_baldio`, Noite, `4v4`): duelo melodramático contra `Sombra de Veludo` (*"Vocês jamais conheceram a dor de ver o fundo da tigela com ração só nas bordas!"*) + *Legião do Mato Alto*.
  4. **Ato IV — *A Travessia do Rio da Perdição*** (`pequeno_corrego`, Noite, `4v4`): o terror felino de molhar as patas num riacho raso de 20 cm contra `General Paçoca` e a *Guarda Real do Córrego*.
  5. **Ato V — *O Trono de Cérbero e o Rei Demônio*** (`quintal_do_cachorro`, Dia, `4v3`): confronto final contra **Don Bigode (2 Fases)** + `Guarda Real Latão` + `Mordomo do Rei` sob os latidos de **Chrono** (`npc_chrono`, ex-Rex no baseline) → encerrado imediatamente por `EPILOGO_DONO_CAMPANHA`.
- **Ciclo entre atos:** Soneca no Muro (`50%` HP perdido + revive caídos com `50%` + recarrega cargas) + Draft `1 de 3` Relíquias (`PetiscoReliquia`) + Recrutamento flexível (cadastro próprio OU 2 errantes sorteados).

---

## 2. Contratos Que Este Módulo Consome e Produz

- **Consome:** terrenos (`01`), 13 combinações blindadas (`01`), relíquias (`01`), minigames (`03`), planejamento VIP da batalha final (`11`).
- **Produz:**
  - **Bíblia da Jornada do Herói (5 Atos):** escalada emocional, clichês homenageados em cada ato, ganchos de transição no Mapa-Múndi (`08`) e momento exato em que cada **Missão Secundária (`05`)** e **Minigame (`03`)** abre no bairro.
  - **Roteiro de Cenas (`CenaNarrativa`):** sempre com versão **Lente Felina** + versão **Lente Humana** + expressão de retrato do falante (contrato com `06`).
  - **Arco dos Heróis & Rivais:** personalidade dos membros do Elenco Demo (`101–106`) e dos chefes intermediários (`Capitão Lata-Velha`, `Sombra de Veludo`, `General Paçoca`).

---

## 3. Decisões Fechadas

### 3.1 Protagonista Silencioso & Premissa de Abertura (Paródia *Dragon Quest III*)
- **Voz da Party:** O protagonista e os membros do esquadrão **não têm voz ativa** (estilo *Dragon Quest III*). A interação do jogador nas cenas narrativas acontece exclusivamente via **perguntas pré-determinadas** (escolhas curtas como *Sim / Não* ou respostas pontuais), com reação dos NPCs nas duas lentes (**Lente Felina** × **Lente Humana**, onde a resposta do gato é descrita por gestos felinos como piscar, ronronar ou lamber a pata).
- **Contrato de Domínio (`src/domain/`):** `FalaDialogo` / `CenaNarrativa` evoluirá para suportar perguntas fechadas (`opcoesResposta`) e interpolação do `{nomeLider}` sem exigir árvores de diálogo por classe/raça — mantendo `src/domain/` 100% livre de DOM.
- **Abertura da Campanha (Prólogo DQ3):** O jogo abre como uma paródia direta do início de *Dragon Quest III*: o herói tem uma audiência com um **Rei**, que lhe confia a missão de derrotar o Rei Demônio (**Don Bigode**) e o envia para **recrutar os demais membros do grupo**.

### 3.2 Abertura DQ3, Rei Ronrom I, Taverna & Recrutamento do Quarteto (Opção B — DQ3 Puro)
- **Novo NPC Canônico — O Rei (`npc_rei_ronrom`):** **Rei Ronrom I**, *Soberano da Varanda* (Lente Felina) × *um gatão idoso e pomposo deitado numa caixa de papelão na varanda da `rua_das_casas`* (Lente Humana). Entrega ao herói a missão de derrotar **Don Bigode**, faz a pergunta clássica *"Aceitas esta sagrada missão? [Sim / Não]"* (com o loop cômico de DQ3 *"Mas tu deves!"* em caso de recusa) e orienta o herói a montar seu bando. *(Entregue ao Módulo `06` para retrato e ficha).*
- **A "Taverna de Patty" do Bairro:** a **Varanda / Janela da Dona Mimi** (`npc_dona_mimi`, em `rua_das_casas`), batizada na Lente Felina de ***Taverna do Leite Morno*** (e na Lente Humana de *o cantinho aconchegante dos potinhos de leite morno na janela onde a gata Dona Mimi reúne os gatos do bairro*), preservando **`npc_dona_lurdes`** intacta no elemento de batalha `MulherQueAlimentaGatos` e na relíquia `tigela_ouro_dona_lurdes`.
- **Recrutamento DQ3 Puro (Quarteto já no Prólogo):**
  1. O jogador escolhe/define seu **1º Herói (Líder)**.
  2. Audiência com **Rei Ronrom I**.
  3. Visita à **Taverna do Leite Morno (`npc_dona_mimi`)** para recrutar os **3 companheiros restantes**, formando o **esquadrão completo de 4 gatos** (`2 Infantaria + 2 Retaguarda`) já antes do Ato I!
- **Pool da Taverna unificado com o Elenco Demo (`101–106`):** os recrutas canônicos disponíveis na Taverna são os membros do Elenco Demo (`Arthur de Poste`, `Morgana Caldeirão`, `Kuro da Telha`, `Pantera Carmesim`, `Frei Mingau`, `Sir Latão`) que ainda não estejam na party — somados a qualquer gato cadastrado pelo próprio jogador.
- **Impacto Técnico Registrado (`ModoCampanhaCidade.ts` / Módulo `01`):**
  - Substitui o recrutamento pós-Ato I/II pelo recrutamento completo no Prólogo (mantendo o Draft de `1 de 3` Relíquias e a Soneca no Muro após cada Ato).
  - Como a party luta com **4 heróis desde o Ato I**, os esquadrões inimigos dos **Atos I e II** serão escalados (respeitando estritamente as **13 combinações blindadas** e o ritmo Sakurai de `4–6` rodadas), a detalhar na escaleta do Passo 3 (com registro de ADR quando levado ao código).

### 3.3 Ritmo Entre Atos, Exploração Livre no Mapa-Múndi & Derrota (Paródia DQ3)
- **Exploração Livre (`exploracao_bairro`):** Após vencer um Ato, escolher `1 de 3` Relíquias (`PetiscoReliquia`) e aplicar a **Soneca no Muro** (`+50%` HP perdido + revive caídos com `50%` + recarrega cargas), a campanha entra no estado **`exploracao_bairro`** no **Mapa-Múndi (`08`)**:
  - O Mapa-Múndi serve tanto para o deslocamento entre os Atos quanto para **exploração livre** dos territórios já liberados, dando acesso aos **Minigames (`03`)**, **Missões Secundárias (`05`)** e NPCs (`06`) — sem nunca travar quem quiser avançar direto ao próximo Ato.
  - A **Taverna do Leite Morno** (`rua_das_casas`) permanece **acessível a qualquer momento entre Atos** para trocar membros do quarteto (aplicando automaticamente as Relíquias já conquistadas aos novos integrantes).
- **Escada de Desbloqueio (Ganchos para `03`, `05` e `08`):**
  - **Prólogo → Ato I:** apenas `rua_das_casas` aberta (Rei Ronrom I → Taverna do Leite Morno → Ato I).
  - **Venceu Ato I (`rua_das_casas`)** → libera `area_gramada` (Ato II) + abre ganchos de Side Quest/Minigame da `rua_das_casas`.
  - **Venceu Ato II (`area_gramada`)** → libera `terreno_baldio` (Ato III) + abre ganchos da `area_gramada`.
  - **Venceu Ato III (`terreno_baldio`)** → libera `pequeno_corrego` (Ato IV) + abre ganchos do `terreno_baldio` (incluindo o arco pós-redenção de `Sombra de Veludo`).
  - **Venceu Ato IV (`pequeno_corrego`)** → libera `quintal_do_cachorro` (Ato V) + abre últimos ganchos opcionais pré-chefe, com aviso cômico antes de encarar Don Bigode.
- **Derrota em Batalha — Opção A (*Fuga pra Varanda*, paródia DQ3):**
  - Sem Game Over punitivo: se o esquadrão cair em qualquer Ato, os gatos recuam assustados para a varanda da `rua_das_casas`.
  - **Rei Ronrom I** dá uma bronca cômica (*Felino:* "Recuaram?! A profecia não aceita sonecas fora de hora!" × *Humano:* "Os gatos levaram um susto e correram pra varanda, mas dois minutos depois já querem voltar"), restaura totalmente o grupo (Soneca na Varanda) e devolve ao `exploracao_bairro` mantendo todas as Relíquias e progresso, podendo ajustar o time na Taverna ou tentar o Ato novamente.

### 3.4 Escaleta Aprovada — Prólogo & Atos I a III

| Etapa | Terreno / Período | Clichê JRPG & Escolha do Herói Silencioso | Formação Inimiga (100% nas 13 Combinações) | Gancho de Saída |
| :--- | :--- | :--- | :--- | :--- |
| **Prólogo — *O Despertar da Profecia*** | `rua_das_casas` (Dia) | Paródia de *Dragon Quest III*: `npc_rei_ronrom` na varanda pergunta *"Aceitas salvar o quarteirão?"* → **`[Sim!]` / `[Não...]`** (loop *"Mas tu deves!"*). Entrega "Tesouro Real" cômico simbólico (tampinha brilhante) e envia à **Taverna do Leite Morno** (`npc_dona_mimi`) para recrutar os 3 aliados (fecha 4 gatos). | — *(sem combate)* | Libera **Ato I** na `rua_das_casas`. |
| **Ato I — *O Chamado do Poste Sagrado*** | `rua_das_casas` (Dia) | Vila natal bloqueada ("pedágio da estrada"). `Bolinha da Esquina` cobra pedágio de petisco → **`[Nunca! Em guarda!]` / `[Só na base da patada!]`**. | **`4v3` (Patrulha da Calçada):** `Bolinha da Esquina` (`vira_lata`/Guerreiro, Inf.), `Faísca do Muro` (`bombaim`/Guerreiro, Inf.), `Fumaça Agourenta` (`siames`/Mago Negro, Ret.). | Vitória: `Bolinha` alerta sobre `Capitão Lata-Velha`. Draft + Soneca → `exploracao_bairro` (abre `area_gramada` + ganchos `03`/`05` da `rua_das_casas`). |
| **Ato II — *A Floresta da Sombra Eterna*** | `area_gramada` (Dia) | Guardião orgulhoso da Relíquia (*Carne no Varal*). `Capitão Lata-Velha` desafia o grupo → **`[Viemos pela Carne!]` / `[Vamos amassar essa lata!]`**. | **`4v4` (Guarda do Varal):** `Capitão Lata-Velha` (`maine_coon`/Fortaleza, Inf.), `Sussurro da Copa` (`siames`/Ninja, Inf.), `Irmã Mingau` (`persa`/Sacerdote, Ret. — rival/prima cômica de `Frei Mingau`), `Cabo Pregador` (`vira_lata`/Ninja, Ret.). | Vitória: tampa de lata rola pelo gramado; aviso da chegada da noite e do **Rival Sombrio**. Draft + Soneca → `exploracao_bairro` (abre `terreno_baldio` + ganchos da `area_gramada`). |
| **Ato III — *As Ruínas do Rival Sombrio*** | `terreno_baldio` (Noite) | O Rival *edgy* sob a lua cheia (virada para a 2ª metade). `Sombra de Veludo` declama a dor do fundo da tigela e questiona o poder da amizade → **`[Com certeza!]` / `[Só vim pelo sachê.]`**. | **`4v4` (Legião do Mato Alto):** `Sombra de Veludo` (`bombaim`/Cavaleiro Sombrio, Inf.), `Garras da Meia-Noite` *(ex-`Kuro do Muro`)* (`siames`/Ninja, Inf.), `Bruxo da Poeira` (`sphynx`/Mago Negro, Ret.), `Oráculo de Telha` (`persa`/Mago Negro, Ret.). | Vitória/Redenção: `Sombra de Veludo` reconhece o grupo, aponta o **Rio da Perdição** e abre gancho para sua Side Quest (`05`). Draft + Soneca → `exploracao_bairro` (abre `pequeno_corrego` + ganchos do `terreno_baldio`). |

- **Ajustes Canônicos de Personagens Fechados:**
  - **`Sombra de Veludo` (`npc_sombra_veludo` — ADR-016):** oficialmente da raça **`bombaim` (Gato Preto)** — uma "mini-pantera" preta de olhos dourados dramaticíssima em cima de um tijolo recitando poesia trágica sobre o fundo vazio da tigela!
  - **`Garras da Meia-Noite` (ID `9302`):** substitui `Kuro do Muro` no Ato III para evitar colisão de nomes com `Kuro da Telha` (`103`, Elenco Demo).
  - **`Irmã Mingau` (ID `9203`):** mantida no Ato II como piada leve de rival/parente de `Frei Mingau` (`105`).
  - **Nome Oficial da Taverna:** ***Taverna do Leite Morno*** (`rua_das_casas`, gerida pela gata `npc_dona_mimi` — *Dona Mimi*).

### 3.5 Escaleta Aprovada — Atos IV & V + Epílogo da Criança & Macarrão com Sardinha

| Etapa | Terreno / Período | Clichê JRPG & Escolha do Herói Silencioso | Formação Inimiga (100% nas 13 Combinações) | Gancho / Transição |
| :--- | :--- | :--- | :--- | :--- |
| **Ato IV — *A Travessia do Rio da Perdição*** | `pequeno_corrego` (Noite) | Provação elemental impossível (para gatos: **20 cm de água corrente!**). `General Paçoca` desafia o líder → **`[Atravessaremos!]` / `[Vou pular pelas pedras!]`**. | **`4v4` (Guarda Real do Córrego):** `General Paçoca` (`maine_coon`/Cavaleiro Sombrio, Inf.), `Escudeiro Balde` (`vira_lata`/Fortaleza, Inf.), `Arcano da Garoa` (`sphynx`/Mago Negro, Ret.), `Clérigo do Atum` (`persa`/Sacerdote, Ret.). | `Paçoca` cai numa poça em pânico teatral e avisa que o sol está nascendo e **Chrono acordou**. Draft + Soneca → `exploracao_bairro` (libera `quintal_do_cachorro` + aviso amigável de preparação pré-chefe). |
| **Ato V — *O Trono de Cérbero e o Rei Demônio*** | `quintal_do_cachorro` (Dia) | **Clássico absoluto de *Dragon Quest*!** Na casinha do cachorro (enquanto `npc_chrono` late de Dia), **Don Bigode** oferece: *"Jure lealdade a mim e lhe darei METADE DO QUARTEIRÃO... e dois biscoitos secos!"* → **`[Jamais!]` / `[Metade do quarteirão?!]`** *(aceitar gera reação cômica curta antes do combate começar!)*. | **`4v3` (Império do Quarteirão):** `Don Bigode` (`GatoChefe` 165 HP, 2 Fases, Inf.), `Guarda Real Latão` (`vira_lata`/Fortaleza, Inf.), `Mordomo do Rei` (`persa`/Sacerdote, Ret.). | Aos `<= 50%` HP dispara **Fase 2** (*Módulo VIP `11`*). Ao cair, o discurso apocalíptico é cortado bruscamente por **`EPILOGO_DONO_CAMPANHA`**. |

- **Virada Cômica Oficial do Epílogo (`EPILOGO_DONO_CAMPANHA` — entrega para `06`, `11` e `12`):**
  - **`npc_dono` é uma Criança (Tutora de Don Bigode):** mantém o ID congelado `npc_dono` para compatibilidade de contratos.
  - **O Jantar:** em vez de sachê, **Don Bigode vai receber macarrão com sardinha**, e **a criança chama e vem correndo pegá-lo no colo!**
  - **Lente Felina:** *CREEEAK!* Uma luz dourada irrompe dos céus; a *Pequena Entidade Suprema* surge em velocidade estelar e captura o temível Rei Demônio num *Abraço Selador* inescapável, proclamando o banquete proibido (**macarrão com sardinha!**). Suspenso no ar com as patinhas balançando, Don Bigode decreta uma trégua milenar (*"M-macarrão com sardinha?! Guerreiros da Luz, considerem isto uma trégua... Ei, solta a minha barriga!!"*).
  - **Lente Humana:** A porta da cozinha abre e **uma criança** sai correndo pro quintal chamando: *"Psiu! Vem comer, tem macarrão com sardinha!"*, **pega o Don Bigode no colo** (todo peludo e molenga com as patinhas penduradas) e leva pra dentro — enquanto o quarteto corre atrás de rabo em pé esperando sobrar um pouquinho! A "guerra épica" inteira durou 15 minutos antes do jantar.
  - **Gancho Opcional Pós-Side Quests (`05` / `11`):** se o jogador completou as Missões Secundárias do bairro, o Epílogo ganha 1 fala bônus rápida mostrando os vizinhos felinos (ex.: `Sombra de Veludo` e companhia) aparecendo no portão farejando o cheiro do macarrão com sardinha.

### 3.6 Linha do Tempo de *Foreshadowing* (Os 15 Minutos do Macarrão com Sardinha)

| Momento | Lente Felina (Profecia Apocalíptica) | Lente Humana (Realidade na Cozinha) |
| :--- | :--- | :--- |
| **Prólogo** | Rei Ronrom alerta: *"O Grande Relógio da Cozinha avança — o Ritual da Panela já começou!"* | Uma voz de criança grita lá dentro: *"Mãeee, falta muito pro jantar?!"* |
| **Ato I (Vitória)** | *"Um estalo metálico ecoa pelos céus distantes!"* | Som de lata de sardinha sendo aberta na cozinha da casa do fundo. |
| **Ato II (Vitória)** | *"O aroma proibido dos Sete Mares sopra sobre a floresta!"* | Cheirinho irresistível de macarrão com sardinha escapando pela janela — os gatos param 1s farejando o ar. |
| **Ato III (Vitória)** | `Sombra de Veludo` ouve *"o Eco dos Passos da Pequena Entidade"* além dos muros. | A criança passou correndo pela sala batendo a colher no pratinho. |
| **Ato IV (Vitória)** | *"O Farol do Destino acende no horizonte — o Trono aguarda!"* | A luz da cozinha acendeu e a criança encostou o rosto na vidraça procurando onde o gatão se meteu. |
| **Ato V → Epílogo** | *CREEEAK!* Luz dourada, *Abraço Selador* da Pequena Entidade e o nome proibido: **macarrão com sardinha**! | A criança abre a porta chamando para o **macarrão com sardinha** e **vem correndo pegar Don Bigode no colo**! |

### 3.7 Contratos de Handoff para os Próximos Módulos
- **Sincronização Pós-Módulo `06` (Refinamentos Canônicos Aprovados):**
  - **Anfitriã da *Taverna do Leite Morno*:** oficializada como a gata **`npc_dona_mimi` (Dona Mimi)**, mantendo **`npc_dona_lurdes` (Dona Lurdes)** intacta no elemento de batalha `MulherQueAlimentaGatos` e na relíquia `tigela_ouro_dona_lurdes`.
  - **Renomeação do Cachorro (`Rex` → `Chrono`):** o *Cérbero da Cerca* do Ato V passa a ser **`npc_chrono` (Chrono)**, baseado em foto real.
  - **Revelação Oficial do Epílogo (`Don Bigode` = `Oncinha`):** durante toda a campanha (título humano `Gato Fofão da Casa do Fundo`, com proteção anti-spoiler), o chefe é chamado de **Don Bigode**; no Epílogo, **A Criança (`npc_dono`)** o chama pelo nome caseiro **Oncinha** para comer macarrão com sardinha!
  - **Sincronização Visual Pós-Módulo `11`:** preservar a base mecânica `RACAS_GATO.maine_coon` (`165 HP` + *Peso Pesado*) em `GatoChefe.ts`, mas substituir descrições humanas antigas (`"Maine Coon bem peludo"`) por **`"gatão tigrado bochechudo"`** (fiel ao Oncinha real, mantendo anti-spoiler até o Epílogo).
- **Para `01` / `ModoCampanhaCidade.ts`:** suportar `opcoesResposta` em `FalaDialogo` (via `src/domain/narrative/`), estado `exploracao_bairro`, Prólogo DQ3 com recrutamento do quarteto (4 gatos na Taverna da Dona Mimi), troca na Taverna entre atos, derrota = *Fuga pra Varanda*, escalonamento de inimigos dos Atos I (`4v3` com `Faísca do Muro`) e II (`4v4` com `Cabo Pregador`), renomeação `Kuro do Muro` → `Garras da Meia-Noite` e `Rex` → `Chrono`, e atualização de `EPILOGO_DONO_CAMPANHA` com revelação de **Oncinha** (registrar ADR ao alterar `ModoCampanhaCidade.ts`).
- **Para `03` (Minigames) & `05` (Missões Secundárias):** desbloqueio progressivo por território conquistado no estado `exploracao_bairro`; gancho pós-redenção de `Sombra de Veludo` após Ato III; gancho opcional de fala bônus no Epílogo ao zerar as Side Quests.
- **Para `06` (NPCs, Retratos & Diálogos):** novo NPC obrigatório **`npc_rei_ronrom`** (*Rei Ronrom I* na caixa de papelão); **`npc_dona_mimi`** (*Dona Mimi*, gata) como anfitriã da ***Taverna do Leite Morno*** (mantendo `npc_dona_lurdes` na calçada / `MulherQueAlimentaGatos`); **`npc_sombra_veludo`** oficialmente **`bombaim` (Gato Preto)** dramático (ADR-016); **`npc_chrono`** (*Chrono*, cachorro do quintal baseado em foto real); **`npc_dono`** definido como **a Criança** que chama Don Bigode (*Oncinha*) para comer macarrão com sardinha e o pega no colo.
- **Para `08` (Mapa-Múndi):** `exploracao_bairro` entre Atos com acesso permanente à **Taverna do Leite Morno** na `rua_das_casas` e aviso amigável pré-Ato V no `quintal_do_cachorro`.
- **Para `11` (Chefe Final VIP) & `12` (Áudio):** oferta DQ *"Metade do Quarteirão"* na intro do Ato V; corte brusco da música épica no Epílogo (*CREEEAK!* da porta + passos correndo da criança + chamado do macarrão com sardinha + expressão VIP de Don Bigode no colo/olhos brilhando pela sardinha).

---

## 4. Decisões Pendentes para Chat Focado

*(Todas as decisões de design do Módulo `04` foram concluídas e aprovadas.)*

---

## 5. Critério de Pronto (DoD)

- [x] Escaleta completa do Prólogo + 5 Atos + Interlúdios (`exploracao_bairro`) + *Foreshadowing* + ganchos para `03`, `05`, `06`, `08`, `11` e `12` aprovados.
- [x] Todos os inimigos/recrutas respeitam estritamente as **13 combinações blindadas** (`00-INDICE-MESTRE.md`).
- [x] Status atualizado para `APROVADO` em `04-historia-missao-principal.md` e `00-INDICE-MESTRE.md`.
