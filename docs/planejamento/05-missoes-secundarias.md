# Módulo 05 — Design das Missões Secundárias (`v1.0.0`)

- **Núcleo:** B · Narrativa & Mundo Vivo
- **Status:** `APROVADO` *(Catálogo completo das 5 Missões Secundárias da `v1.0.0` fechado: 1 por território, zero NPC extra, fluxo sem burocracia no Mapa-Múndi, escopo exclusivo da Campanha com persistência retrocompatível `versao: 1`, recompensas anti-snowball, 1º Latido Amigável de Chrono na Rodada 2 do Ato V, Epílogo progressivo + Festa do Portão, fichas bilíngues Felina × Humana, arquitetura POO pura `src/domain/quests/*` e handoffs sincronizados para `01`, `04`, `06`, `08`, `11`, `13` e `15`)*
- **Versão Alvo:** `v1.0.0`
- **Depende de:** `01-sistema-batalha.md`, `03-design-minigames.md`, `04-historia-missao-principal.md`
- **Alimenta:** `06-npcs-retratos-dialogos.md`, `08-mapa-mundi.md`, `13-ui-ux-menus-design-system.md`, `15-governanca-poo-escopo-qa.md`
- **Código Alvo:** `src/domain/quests/*` *(ex.: `MissaoSecundaria`, `GerenciadorMissoes`, zero DOM)* + integração em `ModoCampanhaCidade` / `GerenciadorJogo` / `PersistenciaService`

---

## 1. Diretrizes de Escopo & POO para `v1.0.0`

Para dar vida de RPG clássico ao bairro sem diluir o ritmo rápido do jogo:
- **Quantidade ideal na `v1.0.0`:** **4 a 5 Missões Secundárias** (*Causos do Quarteirão*), 1 por território do mapa (`rua_das_casas`, `area_gramada`, `terreno_baldio`, `pequeno_corrego`, `quintal_do_cachorro`), desbloqueadas em escada durante o estado **`exploracao_bairro`** (contrato fechado em `04-historia-missao-principal.md`)!
  - Venceu Ato I → libera ganchos da `rua_das_casas`; Ato II → `area_gramada`; Ato III → `terreno_baldio` *(incluindo arco pós-redenção de `npc_sombra_veludo`, gato preto Bombaim edgy)*; Ato IV → `pequeno_corrego` e preparativos finais pré-Ato V no `quintal_do_cachorro`.
- **Variedade sem inflar o código:** cada side quest combina elementos que o jogo já tem ou terá na `v1.0.0`:
  - Encontros de diálogo/escolha com NPC (`06`, protagonista silencioso estilo DQ3),
  - Um dos **6 Minigames oficiais (`03`)** — exigindo **Rank `A` ou superior** para concluir a missão *(com diálogo bônus de admiração em Rank `S`)*:
    - `rua_das_casas` (pós-Ato I): `mini_corrida_latas`, `mini_treino_malhado` (`npc_mestre_malhado`),
    - `area_gramada` (pós-Ato II): `mini_vigilia_soneca`, `mini_rebatida_beco`,
    - `terreno_baldio` (pós-Ato III): `mini_serenata_telhado`,
    - `pequeno_corrego` (pós-Ato IV): `mini_pesca_corrego`,
  - Uma condição tática de batalha (ex.: vencer sem perder aliados, usar Elemento de Cenário, vencer à Noite), ou
  - Um mini-chefe opcional do bairro.
- **Recompensas que importam (sem inflar as 6 Relíquias congeladas):** desbloqueiam bônus/itens narrativos, títulos/medalhas no Ranking e a **fala bônus no Epílogo** (vizinhos felinos aparecendo no portão farejando o cheiro do **macarrão com sardinha** — contrato `04`/`11`)! *(Regra sincronizada com `03`: manter as 6 `PetiscoReliquia` congeladas intactas, ou só adicionar algo se formalizado em ADR.)*
- **POO limpa:** classe `MissaoSecundaria` (com objetivos polimórficos `ObjetivoMissao`, estados `bloqueada | disponivel | ativa | concluida` e validação encapsulada) coberta por testes unitários.

---

## 2. Decisões Fechadas

### 2.1 Elenco Oficial das 5 Missões Secundárias (`v1.0.0` — *Causos do Quarteirão*)

- **Quantidade e ritmo:** exatamente **5 Missões Secundárias**, **1 por território** do Mapa-Múndi, desbloqueadas em escada durante `exploracao_bairro` (pós-Ato I até pré-Ato V).
- **Zero NPC extra para arte/retratos (`06`):** todos os 5 solicitantes reaproveitam NPCs já canônicos (`npc_mestre_malhado`, `npc_capitao_lata`, `npc_sombra_veludo`, `npc_general_pacoca` e `npc_chrono`).
- **Mix polimórfico (3 tipos reais de `ObjetivoMissao` em POO):** **3 Minigames (`Rank A+`, com fala bônus em `Rank S`)** + **1 Combate Tático Opcional** + **1 Missão Narrativa de Escolha estilo *Like a Dragon***.

| # | ID Oficial (`missaoSecundariaId`) | Terreno / Desbloqueio | NPC Solicitante | Gancho (Lente Felina × Lente Humana) | Tipo de Objetivo (POO) |
| :-: | :--- | :--- | :--- | :--- | :--- |
| **1** | `side_rua_templo_ferro` | `rua_das_casas` *(Dia · pós-Ato I)* | `npc_mestre_malhado` | Provar valor no *Templo do Ferro* (*"NO PAIN, NO SACHÊ!"*) × gato tigrado se espreguiçando sério na calçada. | **Minigame (`ObjetivoMinigame`):** `mini_treino_malhado` (**Rank `A+`**, fala bônus em `S`). |
| **2** | `side_grama_desforra_varal` | `area_gramada` *(Dia · pós-Ato II)* | `npc_capitao_lata` | Pós-derrota no Ato II, Capitão Lata-Velha convoca uma desforra honrosa de treino no gramado × gatos disputando a sombra do varal. | **Combate Tático Opcional (`ObjetivoCombateTatico`):** vencer mini-duelo opcional no gramado cumprindo condição tática (100% nas 13 combinações blindadas). |
| **3** | `side_baldio_opera_rival` | `terreno_baldio` *(Noite · pós-Ato III)* | `npc_sombra_veludo` | Arco pós-redenção do gato preto Bombaim *edgy*: por trás da pose sombria de mini-pantera, ele só queria companhia para cantar sobre a tigela vazia sob a lua. | **Minigame (`ObjetivoMinigame`):** `mini_serenata_telhado` (**Rank `A+`**, fala bônus em `S`). |
| **4** | `side_corrego_leviata_sardinha` | `pequeno_corrego` *(Noite · pós-Ato IV)* | `npc_general_pacoca` | Após cair na poça no Ato IV, General Paçoca pede ajuda para enfrentar o pavor dos 20 cm de água corrente e fisgar a sardinha lendária (*foreshadowing* do jantar). | **Minigame (`ObjetivoMinigame`):** `mini_pesca_corrego` (**Rank `A+`**, fala bônus em `S`). |
| **5** | `side_quintal_tregua_cerbero` | `quintal_do_cachorro` *(Dia · pré-Ato V)* | `npc_chrono` | Acalmar o temível *Cérbero da Cerca* antes do Ato V por meio de escolhas cômicas estilo *Like a Dragon* (descobrindo que Chrono só quer brincar/carinho). | **Narrativa de Escolha *Like a Dragon* (`ObjetivoInteracaoNpc`):** sequência curta de escolhas cômicas (`opcoesResposta` DQ3) sem combate redundante antes do chefe. |

### 2.2 Fluxo no Mapa-Múndi (`08`), Escopo de Modos & Persistência

- **Estados e Pins no Mapa-Múndi (`exploracao_bairro`):**
  - `bloqueada` *(oculto até cumprir pré-requisito de Ato)* → `disponivel` (**`!` dourado**) → `ativa` (**`!` azul**) → `pronta_para_entrega` (**`?` dourado**, reservado a cumprimento prévio na mesma campanha ou retomada de save) → `concluida` (**`✓` verde**, registrada no Diário de Missões `13`).
- **Ritmo Sakurai — Aceite e Entrega Imediata (zero burocracia):**
  - Clicar no pin `!` (ou no Card do Território do Mapa-Múndi `08`) abre diálogo curto (2–3 balões bilíngues + escolha DQ3 `[Aceitar!]` / `[Agora não]`). Ao aceitar, já oferece o botão **"Iniciar agora!"** direto para o minigame, mini-duelo ou cena do Chrono.
  - Ao cumprir o objetivo, a cena final com o NPC dispara **imediatamente** (com fala bônus de admiração se o jogador obteve **Rank `S`** no minigame), entregando a recompensa e marcando `concluida` sem obrigar viagem extra de volta ao pin `?`.
- **Reconhecimento Retroativo dentro da Mesma Campanha:**
  - Se o jogador já obteve **Rank `A+`** em `mini_treino_malhado`, `mini_serenata_telhado` ou `mini_pesca_corrego` **naquela mesma Campanha** *antes* de falar com o NPC, o domínio reconhece o feito na conversa de aceite (fala admirada) e permite concluir imediatamente, sem forçar repetição.
- **Falha Sem Punição (Zero Game Over):**
  - **Minigames (`1`, `3`, `4`):** tirar **Rank `B`** mantém o Bônus de Pré-Luta normal do Módulo `03`, exibe incentivo cômico e oferece `[Tentar de novo]` ou `[Voltar ao Mapa]` (`ativa`).
  - **Combate Tático (`2` — `side_grama_desforra_varal`):** perder ou vencer sem cumprir a condição tática **não** dispara *Fuga pra Varanda*; é um treino honroso do `npc_capitao_lata` que restaura o HP pré-treino do esquadrão e oferece `[Tentar de novo]` ou `[Voltar ao Mapa]`.
  - **Narrativa de Escolha (`5` — `side_quintal_tregua_cerbero`):** escolhas cômicas/improváveis geram reações hilárias de `npc_chrono` na hora, sem bloquear ou falhar a missão.
- **Escopo de Modos & Persistência (`PersistenciaService` — retrocompatível `versao: 1`):**
  - As 5 Missões Secundárias são jogadas, aceitas e concluídas **exclusivamente na Campanha (`exploracao_bairro`)**, respeitando a escada narrativa pós-Ato I → pré-Ato V e ativando o gancho no Epílogo daquela jornada *(recordes do Menu Principal em `Minigames do Bairro` não fecham automaticamente Side Quests da Campanha)*.
  - Estender `EstadoSalvoJogo` em `src/application/PersistenciaService.ts` com `missoesSecundariasConcluidas: readonly CodigoMissaoSecundaria[]` *(saves antigos sem esse campo carregam `[]`)*, preservando permanentemente a coleção `0/5 → 5/5`, medalhas e Títulos no Diário/Ranking (`13`) entre campanhas.

### 2.3 Recompensas, Títulos, Epílogo Progressivo & Trava Anti-*Snowball* (Don Bigode `11`)

- **Regras Invioláveis de Balanceamento:**
  - **Zero novas `PetiscoReliquia`:** as 6 Relíquias congeladas do Módulo `01` permanecem intocadas.
  - **Zero bônus permanentes empilháveis de atributos:** nenhum incremento permanente de HP/ATQ/DEF que quebre o ritmo Sakurai de `6–8` rodadas contra Don Bigode (`11`).
  - **Slot Único `bonusPreLutaAtivo` (compartilhado com `03`):** máximo **1 bônus pré-luta ativo por vez** na Campanha (ao concluir uma missão com bônus pré-luta, o jogador escolhe substituir ou manter o atual — nunca empilha; buffs aplicados antes do turno 1 seguem a nota técnica de duração efetiva `turnos + 1`).
  - **Cura Total Cortesia (*Soneca VIP*):** concluir qualquer uma das 5 Side Quests restaura 100% do HP do esquadrão e revive caídos gratuitamente (conforto QoL sem inflar teto de poder).

| ID (`missaoSecundariaId`) | Título / Medalha Permanente (`13`) | Recompensa Imediata na Campanha (sem empilhar!) |
| :--- | :--- | :--- |
| `side_rua_templo_ferro` | ***Discípulo do Sachê Maromba*** | Bônus de Pré-Luta de `mini_treino_malhado` (`03`) + **Cura Total** do esquadrão |
| `side_grama_desforra_varal` | ***Cavaleiro do Varal*** | Bônus de Pré-Luta exclusivo **Guarda de Lata** (`Pelo Blindado` 1 turno efetivo no esquadrão, no slot único `bonusPreLutaAtivo`) + **Cura Total** |
| `side_baldio_opera_rival` | ***Alma da Lua Cheia*** | Bônus de Pré-Luta de `mini_serenata_telhado` (`03`) + **Cura Total** do esquadrão |
| `side_corrego_leviata_sardinha` | ***Vencedor da Poça*** | Bônus de Pré-Luta de `mini_pesca_corrego` (`03`) + **Cura Total** do esquadrão |
| `side_quintal_tregua_cerbero` | ***Amigo do Cérbero*** | **1º Latido Amigável no Ato V** *(Opção A1 abaixo)* + **Cura Total** do esquadrão |

- **Meta-Título Supremo (`5/5` concluídas):** ***Lenda do Quarteirão*** *(par oficial de **Lenda de Kamurobeco** do Módulo `03` no Diário/Ranking `13`)*.
- **Efeito Cirúrgico da Trégua com Chrono (`side_quintal_tregua_cerbero` — Opção A1 aprovada):**
  - No Ato V (`QuintalDoCachorro`), **exclusivamente no 1º latido de Dia (Rodada 2)**, `npc_chrono` reconhece o grupo e dá um latido amigável abanando o rabo: apenas a **Infantaria aliada** fica imune a esse 1º susto de `-1` Garra (a Infantaria inimiga ainda reage normalmente) e dispara 1 reação cômica exclusiva de Don Bigode (*"TRAIDOR CANINO!!"* × *"Chrono abanou o rabo reconhecendo os gatinhos do muro!"*).
  - Da Rodada 6 em diante, `QuintalDoCachorro` volta ao comportamento normal — garantindo impacto temático hilário sem nerfar o chefe nem alterar o Desafio 5 (`treguaChronoAtiva?: boolean` opcional, padrão `false`).
- **Fala Bônus Progressiva no Epílogo (*Macarrão com Sardinha* — contrato `04` / `11`):**
  - **`0/5`:** Epílogo padrão (`EPILOGO_DONO_CAMPANHA`).
  - **`1–4/5`:** **1 fala bônus** mostrando os vizinhos já ajudados espiando no portão atraídos pelo cheiro do macarrão com sardinha.
  - **`5/5`:** **2 falas bônus (*Festa do Portão*)** — `Mestre Malhado`, `Capitão Lata-Velha`, `Sombra de Veludo`, `General Paçoca` e `Chrono` aparecem juntos no portão abanando o rabo/farejando o ar, com Mestre Malhado gritando *"CARBOIDRATO COM SARDINHA É PÓS-TREINO!"*.

### 2.4 Fichas Completas das 5 Missões Secundárias (`v1.0.0`)

Todas as falas respeitam **protagonista silencioso estilo DQ3** (`opcoesResposta` + interpolação `{nomeLider}`), **Lente Felina × Lente Humana** e **zero atropelamento**.

#### 1) `side_rua_templo_ferro` — *Provação do Templo do Ferro* × *Academia do Gato Malhado*
- **Terreno / Abertura:** `rua_das_casas` (Dia · pós-Ato I, `atoMinimoDesbloqueio: 1`).
- **NPC:** `npc_mestre_malhado` (*Mestre Malhado*).
- **Objetivo (`ObjetivoMinigame`):** atingir **Rank `A` ou superior** em `mini_treino_malhado` na Campanha atual *(reconhecimento retroativo se já atingiu `A+` nesta mesma Campanha)*.
- **Recompensa:** Título ***Discípulo do Sachê Maromba*** + Bônus de Pré-Luta de `mini_treino_malhado` (`03`) + **Cura Total**.
- **Abertura & Escolha DQ3:**
  - *Felina:* `"Belo espírito de combate, {nomeLider}! Mas sem bíceps de aço não há salvação para o quarteirão! Encara o Templo do Ferro? NO PAIN, NO SACHÊ!"`
  - *Humana:* `"Um gato tigrado musculoso se espreguiça sério na calçada encarando {nomeLider}, como se estivesse desafiando pra uma disputa de amassar pãozinho."`
  - *Opções:* **`[Bora puxar ferro!]`** *(aceita → botão "Iniciar agora!")* / **`[Agora não]`**.
- **Retry (Rank `B`):** *Felina:* `"Quase rompeu a fibra, guerreiro! Respira fundo e tenta mais uma série!"` × *Humana:* `"O gato tigrado bocejou e deu mais uma espreguiçada esperando outra tentativa."`
- **Desfecho (`Rank A` / bônus `Rank S`):**
  - *Rank A (Felina × Humana):* `"AÍ SIM! Pata firme, coração de leão! Tome o selo de Discípulo do Sachê Maromba!"` × `"Os dois gatos se espreguiçaram em sincronia perfeita e tiraram uma soneca rápida no sol."`
  - *Bônus Rank S:* `"LÁGRIMAS DE PROTEÍNA FELINA!! {nomeLider}, VOCÊ É O ESCOLHIDO DO WHEY DE SARDINHA!"` × `"O gato tigrado olhou boquiaberto enquanto {nomeLider} fazia a pose mais dramática da calçada."`

#### 2) `side_grama_desforra_varal` — *Desforra Sagrada do Varal* × *Treino na Sombra do Quintal*
- **Terreno / Abertura:** `area_gramada` (Dia · pós-Ato II, `atoMinimoDesbloqueio: 2`).
- **NPC:** `npc_capitao_lata` (*Capitão Lata-Velha*).
- **Formação Inimiga (`4v3` ágil — IDs `9601–9603`, 100% nas 13 combinações blindadas):**
  - `9601` **`Capitão Lata-Velha`** (`maine_coon` · `fortaleza_lata`, Infantaria)
  - `9602` **`Cabo Pregador`** (`vira_lata` · `ninja_telhado`, Infantaria)
  - `9603` **`Irmã Mingau`** (`persa` · `sacerdote_sache`, Retaguarda)
- **Objetivo (`ObjetivoCombateTatico`):** **vencer o treino tático E ser o esquadrão que conquista a `CarneNoVaral` (`id: "carne_no_varal"`)** antes da Guarda do Varal.
- **Recompensa:** Título ***Cavaleiro do Varal*** + Bônus de Pré-Luta exclusivo **Guarda de Lata** (`Pelo Blindado` por 1 turno efetivo no esquadrão, no slot único `bonusPreLutaAtivo`) + **Cura Total**.
- **Abertura & Escolha DQ3:**
  - *Felina:* `"{nomeLider}! A Guarda do Varal perdeu o Ato II, mas nossa honra exige um duelo de estratégia! Reaqueci os pistões do meu Colosso Mecha — vença nosso treino E abocanhe a Carne no Varal antes de nós!"`
  - *Humana:* `"O gatão cinza entalado numa lata de lixo reuniu dois amigos na sombra do varal fazendo barulhão e chamando o grupo para uma brincadeira de pega-pega valendo o petisco pendurado."`
  - *Opções:* **`[Aceito o desafio tático!]`** / **`[Volto já]`**.
- **Retry (derrota ou vitória sem `carne_no_varal` — zero *Fuga pra Varanda*, HP restaurado):**
  - *Felina:* `"Boa luta, mas quem não garante o Varal não leva a medalha! Recupere o fôlego e vamos de novo!"` × *Humana:* `"Os gatos deram uma pausa pra beber água; ninguém se machucou e já querem brincar outra vez."`
- **Desfecho:**
  - *Felina:* `"Magistral! Disciplina impecável e o Varal é seu! Aceite o manto de Cavaleiro do Varal e nossa Guarda de Lata!"` × *Humana:* `"O gatão bateu continência com a pata, dividiu a sombra da grama e todo mundo cochilou recuperando as forças."`

#### 3) `side_baldio_opera_rival` — *Ópera da Tigela Vazia* × *Serenata no Muro às 2h*
- **Terreno / Abertura:** `terreno_baldio` (Noite · pós-Ato III, `atoMinimoDesbloqueio: 3`).
- **NPC:** `npc_sombra_veludo` (*Sombra de Veludo* — gato preto Bombaim *edgy* pós-redenção).
- **Objetivo (`ObjetivoMinigame`):** atingir **Rank `A` ou superior** em `mini_serenata_telhado` na Campanha atual *(reconhecimento retroativo na mesma Campanha)*.
- **Recompensa:** Título ***Alma da Lua Cheia*** + Bônus de Pré-Luta de `mini_serenata_telhado` (`03`) + **Cura Total**.
- **Abertura & Escolha DQ3:**
  - *Felina:* `"Hmph... não ria, {nomeLider}. Nas noites solitárias eu só canto minha elegia para o fundo vazio da tigela... Cante um dueto comigo sob a lua cheia?"`
  - *Humana:* `"O gato preto todo dramático em cima do tijolo limpou a garganta com vergonha e chamou {nomeLider} pra miar junto no muro de madrugada."`
  - *Opções:* **`[Vamos cantar sob a lua!]`** / **`[Talvez depois]`**.
- **Retry (Rank `B`):** *Felina:* `"Faltou sofrimento existencial nesse miado! Vamos repetir do refrão!"` × *Humana:* `"Um vizinho acendeu a luz e fechou a cortina; o gato preto já está pronto pra tentar de novo."`
- **Desfecho (`Rank A` / bônus `Rank S`):**
  - *Rank A (Felina × Humana):* `"Incrível... pela primeira vez minha tigela parece meio cheia. Você merece o título Alma da Lua Cheia!"` × `"O gato preto ronronou emocionado fingindo que era só poeira no olho."`
  - *Bônus Rank S:* `"ESSE DUETO ECOOU ATÉ O OLIMPO DOS TELHADOS! Nem o vizinho teve coragem de gritar 'XÔ'!"` × `"Os dois gatos acertaram um miado tão harmonioso que até o vizinho da janela bateu palminha."`

#### 4) `side_corrego_leviata_sardinha` — *O Retorno do General e o Leviatã* × *Pesca no Córrego de 20 cm*
- **Terreno / Abertura:** `pequeno_corrego` (Noite · pós-Ato IV, `atoMinimoDesbloqueio: 4`).
- **NPC:** `npc_general_pacoca` (*General Paçoca*).
- **Objetivo (`ObjetivoMinigame`):** atingir **Rank `A` ou superior** em `mini_pesca_corrego` na Campanha atual *(reconhecimento retroativo na mesma Campanha)*.
- **Recompensa:** Título ***Vencedor da Poça*** + Bônus de Pré-Luta de `mini_pesca_corrego` (`03`) + **Cura Total**.
- **Abertura & Escolha DQ3:**
  - *Felina:* `"Cof... esqueça o incidente da poça, {nomeLider}! Há uma Sardinha Lendária nesse abismo de 20 cm — se você pescá-la sem molhar o orgulho, juro curar meu trauma!"`
  - *Humana:* `"General Paçoca ainda sacode a patinha molhada do Ato IV e aponta dramático para um peixinho brilhando no riacho raso do bairro."`
  - *Opções:* **`[Vou fisgar o Leviatã!]`** / **`[Melhor não molhar a pata agora]`**.
- **Retry (Rank `B`):** *Felina:* `"Água traiçoeira! Espere a ondulação real e dê a patada decisiva!"` × *Humana:* `"A patada espirrou água na cara dos dois gatos, mas Paçoca ainda quer tentar outra vez."`
- **Desfecho (`Rank A` / bônus `Rank S`):**
  - *Rank A (Felina × Humana):* `"Pelas barbas do Atlântico! Você venceu o rio sem afundar! Receba a condecoração de Vencedor da Poça!"` × `"O peixinho saltou de volta pra água depois da pose; um cheirinho de sardinha vindo da casa ao fundo deixa todo mundo curioso."`
  - *Bônus Rank S:* `"O LEVIATÃ DOURADO SE RENDEU! Meu trauma evaporou — quase posso sentir cheiro de sardinha no ar!"` × `"Paçoca ficou tão orgulhoso que até esqueceu da pata molhada enquanto farejava o cheiro do jantar lá na frente."`

#### 5) `side_quintal_tregua_cerbero` — *A Trégua do Cérbero* × *O Graveto Perdido do Chrono*
- **Terreno / Abertura:** `quintal_do_cachorro` (Dia · pré-Ato V, `atoMinimoDesbloqueio: 4`).
- **NPC:** `npc_chrono` (*Chrono*).
- **Objetivo (`ObjetivoInteracaoNpc`):** concluir a sequência interativa de **3 batidas estilo *Like a Dragon*** com `npc_chrono` (zero falha permanente / zero bloqueio).
- **Recompensa:** Título ***Amigo do Cérbero*** + **1º Latido Amigável no Ato V** (`treguaChronoAtiva = true`, imune só na Rodada 2 + reação *"TRAIDOR CANINO!!"* de Don Bigode) + **Cura Total**.
- **Sequência das 3 Batidas (`opcoesResposta` DQ3):**
  1. **Batida 1 — Aproximação:** *Felina:* `"GRRR-AU!! O Cérbero da Cerca bloqueia a fronteira com um trovão canino!"` × *Humana:* `"Chrono está latindo animado atrás do portão olhando desesperado pra baixo de um vaso."`
     - `[Arrepiar o pelo com olhar de anime]` → Chrono tomba a cabecinha confuso (avança à Batida 2).
     - `[Piscar devagar com pose digna]` → Chrono para curioso e fareja o vão da cerca (avança à Batida 2).
     - `[Oferecer a tampinha brilhante do Rei Ronrom]` → Chrono lambe, espirra e cospe fora (*"Isso não se come!"* — permite escolher outra opção ou seguir rindo à Batida 2).
  2. **Batida 2 — O Segredo do Cérbero:** *Felina:* `"Entre as sombras da cerca reluz o lendário Cetro de Madeira da Fera..."` × *Humana:* `"O graveto favorito do Chrono ficou entalado do lado de fora do portão!"`
     - `[Empurrar o "Cetro de Madeira" com a patinha pro lado do Chrono]` → **Sucesso!** Chrono faz pirueta de alegria quase derrubando a casinha (avança à Batida 3).
     - `[Miar exigindo passagem em nome da Profecia]` → Chrono acha que é pega-pega e pula abanando o rabo (*"AU-AU! BRINCA COMIGO!"* — volta à escolha para empurrar o graveto).
  3. **Batida 3 — Pacto da Cerca:** *Felina:* `"O Cérbero deposita o Cetro babado diante de {nomeLider}: 'Don Bigode vigia... mas no primeiro trovão, fingirei fúria e pouparei vocês!'"` × *Humana:* `"Chrono encostou o graveto todo babado na grade olhando com cara de melhor amigo."`
     - `[Bater a patinha no graveto (Pacto Selado)]` ou `[Ronronar solenemente e acenar com o rabo]` → **Conclui a missão!** Concede ***Amigo do Cérbero*** + Cura Total + `treguaChronoAtiva = true`.

#### Falas Bônus no Epílogo (*Macarrão com Sardinha* — `obterFalasBonusEpilogo`)
- **`1–4/5` concluídas (1 fala):**
  - *Felina:* `"Das sombras do portão, os aliados conquistados pelo caminho — {listaAliados} — surgem em silêncio reverente... todos atraídos pelo Aroma Proibido!"`
  - *Humana:* `"No portão entreaberto, os outros bichinhos que você ajudou ({listaAliados}) botaram a cabecinha pra fora farejando o cheiro do macarrão com sardinha."`
- **`5/5` concluídas (*Festa do Portão* — 2 falas):**
  - **Fala 1 (`npc_mestre_malhado` + coro):** *Felina:* `"Mestre Malhado, Capitão Lata-Velha, Sombra de Veludo e General Paçoca escalam o muro em formação lendária: 'CARBOIDRATO COM SARDINHA É PÓS-TREINO!!'"` × *Humana:* `"A turma inteira do bairro apareceu empoleirada no muro olhando a cozinha — e a criança riu gritando: 'Mãe, traz mais pratinhos que veio a vizinhança toda!'"`
  - **Fala 2 (`npc_chrono`):** *Felina:* `"Até o temível Cérbero Chrono ergue o focinho sobre a cerca com seu Cetro de Madeira, celebrando a Era da Paz do Quarteirão!"` × *Humana:* `"Chrono colocou as patas na grade abanando o rabo tão forte que parecia um ventilador esperando cair um macarrãozinho."`

---

### 2.5 Arquitetura POO Pura (`src/domain/quests/*` — Zero DOM!)

Respeitando integralmente `strict: true`, `noImplicitOverride: true`, `noUncheckedIndexedAccess: true`, `exactOptionalPropertyTypes: true` e atributos privados `_nomeAtributo`:

- **Tipos Base (`src/domain/quests/MissaoTypes.ts`):**
  - `CodigoMissaoSecundaria`: `"side_rua_templo_ferro" | "side_grama_desforra_varal" | "side_baldio_opera_rival" | "side_corrego_leviata_sardinha" | "side_quintal_tregua_cerbero"`.
  - `EstadoMissaoSecundaria`: `"bloqueada" | "disponivel" | "ativa" | "pronta_para_entrega" | "concluida"`.
  - `PinMapaMissao`: `"oculto" | "exclamacao_dourada" | "exclamacao_azul" | "interrogacao_dourada" | "concluida"`.
  - `EventoProgressoMissao` (união discriminada sem dependência de UI):
    - `{ readonly tipo: "minigame_concluido"; readonly minigameId: CodigoMinigame; readonly rank: RankMinigame; readonly naCampanhaAtual: boolean }`
    - `{ readonly tipo: "combate_opcional_concluido"; readonly missaoId: CodigoMissaoSecundaria; readonly venceu: boolean; readonly elementosUsadosPeloJogador: readonly string[]; readonly aliadosCaidos: number }`
    - `{ readonly tipo: "interacao_narrativa_concluida"; readonly missaoId: CodigoMissaoSecundaria; readonly etapaFinalAlcancada: boolean }`
  - `RecompensaMissaoSecundaria`: `{ readonly titulo: string; readonly curaTotalEsquadrao: boolean; readonly bonusPreLutaId?: string; readonly ativaTreguaChrono?: boolean }`.
- **Hierarquia Polimórfica (`src/domain/quests/ObjetivoMissao.ts`):**
  - `abstract class ObjetivoMissao`: encapsula `_descricaoFelina`, `_descricaoHumana`, `_concluido`, `_destaqueExtra` *(ex.: `rankSAlcancado`)*; métodos `public abstract avaliarEvento(evento: EventoProgressoMissao): boolean` e `public reiniciar(): void`.
  - **3 Subclasses Concretas:**
    1. `ObjetivoMinigame` — valida `minigameId`, `naCampanhaAtual === true` e `rank >= "A"` (`destaqueExtra = (rank === "S")`).
    2. `ObjetivoCombateTatico` — valida `missaoId`, `venceu === true` e `elementosUsadosPeloJogador.includes("carne_no_varal")`.
    3. `ObjetivoInteracaoNpc` — valida `missaoId` e `etapaFinalAlcancada === true`.
- **Entidade & Orquestrador (`MissaoSecundaria.ts`, `GerenciadorMissoes.ts`, `FabricaMissoesSecundarias.ts`):**
  - `MissaoSecundaria`: encapsula `_id`, `_tituloFelino`, `_tituloHumano`, `_terreno`, `_atoMinimoDesbloqueio`, `_npcId`, `_objetivo`, `_estado`, `_recompensa`; métodos `desbloquearSeElegivel(atosConcluidos)`, `aceitar(jaCumpridaNaCampanha?)`, `registrarEvento(evento)`, `entregar()`, `obterPinMapa(): PinMapaMissao`.
  - `GerenciadorMissoes`: gerencia as 5 instâncias da Campanha atual, controla `_ranksMinigamesCampanha` para reconhecimento retroativo na mesma Campanha, expõe `treguaChronoAtiva`, `listarPorTerreno(terreno)`, `contarConcluidas()`, `obterTitulosDesbloqueados()` *(incl. ***Lenda do Quarteirão*** em `5/5`)* e `obterFalasBonusEpilogo()`.
  - `FabricaMissoesSecundarias`: instancia as 5 missões oficiais + fábrica do esquadrão `9601–9603` de `side_grama_desforra_varal` (100% nas 13 combinações blindadas).
- **Persistência (`src/application/PersistenciaService.ts` — retrocompatível `versao: 1`):**
  - Adicionar `missoesSecundariasConcluidas: readonly CodigoMissaoSecundaria[]` a `EstadoSalvoJogo` (saves legados sem o campo carregam `[]`).

---

### 2.6 Contratos de Handoff para Módulos Downstream

- **Sincronização Pós-Módulo `06` (Refinamentos Canônicos Aprovados):**
  - **`npc_rex` → `npc_chrono` (**Chrono**):** o solicitante da Missão 5 (`side_quintal_tregua_cerbero`) e a flag cirúrgica da Rodada 2 passam a usar **`npc_chrono`** e **`treguaChronoAtiva`** (mantendo o `missaoSecundariaId` `side_quintal_tregua_cerbero` e todas as 3 batidas do graveto intactas, com **Chrono** na *Festa do Portão*!).
  - **`npc_mestre_malhado`:** raça/classe definitiva fechada como **`vira_lata` · `fortaleza_lata`** (`vira-lata-fortaleza-lata`).
  - **Narrativa (`src/domain/narrative/`):** as falas e escolhas DQ3 das 5 Side Quests serão executadas via `SessaoDialogo` + `BancoDialogos` definidos no Módulo `06`.
- **Para `00` (`00-INDICE-MESTRE.md`):** oficializar os 5 IDs `side_*` na Seção 4.3 e atualizar status do Módulo `05` para `APROVADO`.
- **Para `01` & `11` (`QuintalDoCachorro.ts` / Don Bigode):** aceitar flag opcional `treguaChronoAtiva?: boolean` (default `false`) + `idsAliadosProtegidos?: ReadonlySet<number>`; quando `true`, **somente na Rodada 2 (1º latido de Dia)**, proteger a Infantaria aliada contra `reagirAoSusto` e emitir evento com fala cômica de `npc_don_bigode` (*"TRAIDOR CANINO!!"*), mantendo a Rodada 6+ e o Desafio 5 100% inalterados.
- **Para `04` (`ModoCampanhaCidade.ts`):** acoplar `GerenciadorMissoes` ao estado `exploracao_bairro`, aplicar Cura Total + slot único `bonusPreLutaAtivo` (*Guarda de Lata*), restaurar HP sem *Fuga pra Varanda* em retry do treino `side_grama_desforra_varal`, repassar `treguaChronoAtiva` ao Ato V e anexar `obterFalasBonusEpilogo()` ao `EPILOGO_DONO_CAMPANHA`.
- **Para `06` (NPCs, Retratos & Diálogos):** **zero NPC novo extra** — fornecer falas curtas nas duas lentes para os 5 NPCs já canônicos (`npc_mestre_malhado`, `npc_capitao_lata`, `npc_sombra_veludo`, `npc_general_pacoca`, `npc_chrono`) cobrindo intro/aceite, retry, desfecho (normal + bônus Rank `S`), as 3 batidas *Like a Dragon* do Chrono e a *Festa do Portão* no Epílogo.
- **Para `08` (Mapa-Múndi):** exibir 1 pin de Side Quest por território usando `MissaoSecundaria.obterPinMapa()` (`!` dourado / `!` azul / `?` dourado / `✓` verde), clique direto abrindo diálogo com botão **"Iniciar agora!"** e Entrega Imediata ao cumprir o objetivo.
- **Para `13` (UI/UX, Diário & Ranking):** exibir seção **Causos do Quarteirão (`0/5 → 5/5`)** com os 5 Títulos permanentes + Meta-Título ***Lenda do Quarteirão*** sincronizados com `PersistenciaService.missoesSecundariasConcluidas`.
- **Para `15` (Governança POO & QA):** exigir testes Vitest cobrindo as 3 subclasses de `ObjetivoMissao`, transições de estado de `MissaoSecundaria`, reconhecimento retroativo na mesma Campanha (sem aceitar recordes do Menu Principal), validação das 13 combinações no esquadrão `9601–9603`, não-empilhamento de `bonusPreLutaAtivo`, efeito exclusivo na Rodada 2 de `treguaChronoAtiva`, `obterFalasBonusEpilogo()` (`0`, `1–4`, `5/5`) e retrocompatibilidade de `PersistenciaService`.

---

## 3. Contratos Que Este Módulo Consome e Produz

- **Consome:** IDs de terrenos (`01`), atos da Campanha (`04`), IDs de minigames (`03`), IDs de relíquias (`01`).
- **Produz:**
  - Catálogo fechado das Missões Secundárias da `v1.0.0` (ID `side_*`, pré-requisito de Ato/Período, objetivo verificável em código, recompensa exata).
  - Lista de NPCs secundários e falas necessárias (entregue ao Módulo `06`).
  - Ícones/estados de pin no Mapa-Múndi (`08`: `!` disponível, `?` pronta para entregar, `✓` concluída) e registro no Diário de Missões (`13`).

---

## 4. Decisões Pendentes para Chat Focado

*(Todas as decisões de design do Módulo `05` foram concluídas e aprovadas.)*

---

## 5. Critério de Pronto (DoD)

- [x] Ficha completa de cada `side_*` (ID, terreno, ato, NPC, objetivo em POO, recompensa, escolhas DQ3, texto Felino e Humano) e arquitetura POO `src/domain/quests/*` (zero DOM) documentadas aqui.
- [x] IDs oficiais (`side_*`), status `APROVADO` e handoffs sincronizados em `00-INDICE-MESTRE.md` (prontos para propagação/execução em `01`, `04`, `06`, `08`, `11`, `13` e `15`).
