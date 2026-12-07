# Módulo 06 — Design de NPCs, Retratos & Diálogos

- **Núcleo:** B · Narrativa & Mundo Vivo
- **Status:** `APROVADO` *(Especificação completa fechada: 19 NPCs — 11 núcleo com `npc_dona_mimi` e `npc_chrono`, 7 pets homenagem fotos reais e `npc_slime_felino` DQ5 —, 29 retratos 160×160, POO pura em `src/domain/narrative/`, Mapa-Múndi sem ciclo Dia/Noite, banco completo de diálogos bilíngues com revelação de Oncinha, bark lines não-bloqueantes e handoffs sincronizados para `04`, `05`, `07`, `08`, `09`, `11`, `13` e `15`)*
- **Versão Alvo:** `v1.0.0`
- **Depende de:** `03-design-minigames.md`, `04-historia-missao-principal.md`, `05-missoes-secundarias.md`, `11-chefe-final-don-bigode.md`
- **Alimenta:** `07-arte-retratos-sprites-herois.md`, `08-mapa-mundi.md`, `09-tela-batalha.md`, `11-chefe-final-don-bigode.md`, `13-ui-ux-menus-design-system.md`
- **Código/Arte Vinculados:** `src/domain/narrative/*` (`DialogoTypes`, `NpcBairro`, `SessaoDialogo`, `CatalogoNpcs`, `BancoDialogos`), `src/domain/modes/ModoCampanhaCidade.ts` (`FalaDialogo`, `CenaNarrativa`), `public/assets/manifest.json` *(nova seção `retratos`)*

---

## 1. Elenco Definitivo de NPCs (`v1.0.0` — 19 NPCs) · *(Decisão 1 Fechada)*

### 1.1 Regras Canônicas Fechadas no Passo 1
- **Raça definitiva de `npc_mestre_malhado`:** **`vira_lata` · `fortaleza_lata`** (`vira-lata-fortaleza-lata`) — evitando colisão de combinação com `Capitão Lata-Velha` (`maine_coon` · `fortaleza_lata`) e reforçando o trocadilho do gato rajado/malhado de rua.
- **Dona da Taverna do Leite Morno (`npc_dona_mimi`) × `npc_dona_lurdes`:** a anfitriã da ***Taverna do Leite Morno*** (recrutamento no Prólogo e troca de grupo entre Atos) passa a ser a gata **Dona Mimi (`npc_dona_mimi`)**, preservando **Dona Lurdes (`npc_dona_lurdes`)** intacta no elemento de batalha congelado `MulherQueAlimentaGatos` e na relíquia `tigela_ouro_dona_lurdes`.
- **Renomeação `Rex` → `Chrono` (`npc_chrono`):** o cachorro do `quintal_do_cachorro` passa a se chamar **Chrono**, modelado a partir de **foto real** do cachorro do autor *(sem quebra de IDs congelados no código — requer apenas atualização de textos em `QuintalDoCachorro.ts`, `CicloDiaNoite.ts`, `ModoCampanhaCidade.ts`, `ModoDesafiosTaticos.ts` e sincronização com `04`, `05` e `11`)*.
- **Revelação do Epílogo (`Don Bigode` = `Oncinha`):** durante toda a campanha (e nas lendas do bairro), o chefe final é conhecido como **Don Bigode** (*Rei Demônio do Quarteirão*); no Epílogo, quando **A Criança (`npc_dono`)** abre a porta da cozinha chamando para o **macarrão com sardinha**, seu verdadeiro nome caseiro é revelado como **Oncinha**!
- **Representação Visual de `npc_dono` (A Criança Tutora):** retrato Hi-Bit Pixel Art 32-bit alegre e direto de uma criança sorridente de pijama/camiseta caseira segurando uma colher (ou de braços abertos). O momento do colo (*Abraço Selador*) fica no 4º retrato VIP de Don Bigode (`11`).
- **Trilha de Fotos Reais (`awaiting_real_pet_photos`):** assim como **Don Bigode / Oncinha (`11`)**, os retratos de **Chrono** (`npc_chrono`) e de **todos os 7 NPCs Homenagem** (`npc_bill`, `npc_homura`, `npc_thorfinn`, `npc_tifa`, `npc_bell`, `npc_gatinho`, `npc_querem`) serão gerados em Hi-Bit Pixel Art 32-bit a partir de **fotos reais** dos animais do autor.
- **Escopo dos 8 NPCs Extras (7 Homenagens + 1 Easter Egg DQ5):** aparecem apenas como moradores conversáveis nos territórios durante `exploracao_bairro` (Mapa-Múndi `08`), com falas curtas bilíngues (*Lente Felina* × *Lente Humana*), **sem interferir na história principal nem nas 5 Missões Secundárias (`05`)**.

### 1.2 Grupo A — Núcleo da História, Mecânicas & Side Quests (`11` NPCs)

| `npcId` (Contrato) | Nome no Jogo | Título Felino ↔ Título Humano | Visual / Combinação & Papel | Onde Aparece |
| :--- | :--- | :--- | :--- | :--- |
| `npc_rei_ronrom` | **Rei Ronrom I** | *Soberano da Varanda* ↔ *Gatão Idoso da Caixa* | Gatão idoso fofo de bigodes brancos, coroa de papelão amassada e paninho como capa numa caixa. Pomposo estilo rei de DQ3 (*"Mas tu deves!"*). | Prólogo DQ3, *Fuga pra Varanda*, `rua_das_casas` |
| `npc_dona_mimi` | **Dona Mimi** | *Anfitriã da Taverna do Leite Morno* ↔ *Gata Chefe da Janela* | Gata acolhedora de aventalzinho/laço organizando pires de leite morno na janela/varanda. Comanda recrutamento DQ3 e troca de grupo. | `rua_das_casas` (Taverna do Leite Morno — Prólogo e entre Atos) |
| `npc_dona_lurdes` | **Dona Lurdes** | *Oráculo da Calçada* ↔ *Vizinha da Casa 42* | Senhora simpática de óculos, avental florido e tigela de ração/sachê. *(Preserva `MulherQueAlimentaGatos` e `tigela_ouro_dona_lurdes`).* | `rua_das_casas` (Dia — Elemento de batalha e falas da calçada) |
| `npc_mestre_malhado` | **Mestre Malhado** | *Sensei do Templo do Ferro* ↔ *Gato Rajado da Calçada* | **`vira_lata` · `fortaleza_lata`** (`vira-lata-fortaleza-lata`). Gato rajado/malhado de faixa vermelha na testa e halteres de lata (*"NO PAIN, NO SACHÊ!"*). | `rua_das_casas` (Dia · pós-Ato I), `mini_treino_malhado`, `side_rua_templo_ferro`, *Festa do Portão* |
| `npc_bolinha` | **Bolinha da Esquina** | *Batedor do Império* ↔ *Gatinho Folgado da Rua* | `vira_lata` · `guerreiro_luz_poste`. Bandaninha torta e graveto/espinha; valentão de 1ª fase que cobra pedágio de petisco. | Ato I (`rua_das_casas`) |
| `npc_capitao_lata` | **Capitão Lata-Velha** | *Guardião do Varal* ↔ *Gatão Entalado na Lixeira* | `maine_coon` · `fortaleza_lata` (**Colosso Mecha de Lata**). *Felina:* pilota um *Mecha Colosso Hidráulico de Sucata* com postura militar honrada (*"Pela honra do Varal!"*). *Humana:* gatão cinza entalado numa lata de lixo fazendo barulhão com a tampa. | Ato II (`area_gramada`), `side_grama_desforra_varal`, *Festa do Portão* |
| `npc_sombra_veludo` | **Sombra de Veludo** | *Rival Sombrio do Beco* ↔ *Gato Preto Dramático* | `bombaim` · `cavaleiro_sombrio_beco` *(ADR-016)*. Gato preto Bombaim (*mini-pantera* de olhos dourados) dramaticíssimo de pano escuro em cima dum tijolo sofrendo pelo fundo da tigela. | Ato III (`terreno_baldio`), `side_baldio_opera_rival`, *Festa do Portão* |
| `npc_general_pacoca` | **General Paçoca** | *Comandante da Guarda Real* ↔ *Gatão com Medo de Poça* | `maine_coon` · `cavaleiro_sombrio_beco`. Estrategista pomposo que perde a pose ao molhar a pata na água rasa. | Ato IV (`pequeno_corrego`), `side_corrego_leviata_sardinha`, *Festa do Portão* |
| `npc_chrono` | **Chrono** *(ex-Rex)* | *Cérbero da Cerca* ↔ *Chrono, Cachorro do Quintal* | **Foto real (`awaiting_real_pet_photos`).** Cachorro carinhoso e animado que late de Dia, dorme à Noite e ama seu graveto. | Ato V, `QuintalDoCachorro`, `side_quintal_tregua_cerbero` e *Festa do Portão* |
| `npc_dono` | **A Criança** | *Pequena Entidade Suprema* ↔ *A Criança (Casa do Fundo)* | Retrato Hi-Bit 32-bit alegre de criança sorridente de roupa caseira com colher/braços abertos. Chama **"Oncinha"** para o **macarrão com sardinha**! | *Foreshadowing* (Prólogo–Ato IV) e Epílogo (`EPILOGO_DONO_CAMPANHA`) |
| `npc_don_bigode` | **Don Bigode** *(nome real: **Oncinha**)* | *Rei Demônio do Quarteirão* ↔ *Oncinha, Gato Fofão da Casa do Fundo* | **Foto real (Módulo VIP `11` — `GatoChefe`).** Vilão teatral com coroa/capa que derrete ao ouvir o nome real + macarrão com sardinha. | Ato V, Desafio 5 e Epílogo |

### 1.3 Grupo B — Moradores Homenagem (Animais Reais · Apenas Falas no Mapa · `7` NPCs)

> Todos os 7 retratos deste grupo usam a trilha **`awaiting_real_pet_photos`** (gerados em Hi-Bit Pixel Art 32-bit com base em fotos reais) e aparecem apenas para conversa opcional em `exploracao_bairro`, **sem interferir na história principal ou nas Side Quests**.

| `npcId` (Contrato) | Nome no Jogo | Território (`exploracao_bairro`) | Título Felino ↔ Título Humano | Perfil & Vínculo Canônico |
| :--- | :--- | :--- | :--- | :--- |
| `npc_homura` | **Homura** | `rua_das_casas` | *Sentinela das Sombras Arredias* ↔ *Homura, Gatinha Vira-Lata Arredia* | Gatinha `vira_lata` desconfiada e assustada; espia de trás do muro/vaso e recua a qualquer barulhinho. |
| `npc_thorfinn` | **Thorfinn** | `area_gramada` | *Sábio do Sono Eterno* ↔ *Thorfinn, Gato Persa Dorminhoco* | Gato `persa` ultra dorminhoco tirando soneca épica no sol da grama; marido da **Tifa**. |
| `npc_tifa` | **Tifa** | `area_gramada` | *Arauto da Energia Infinita* ↔ *Tifa, Gatinha Persa Animada* | Gatinha `persa` super animada e brincalhona tentando acordar o marido **Thorfinn** pra correr no gramado. |
| `npc_gatinho` | **Gatinho** | `terreno_baldio` | *Príncipe Rebelde do Muro* ↔ *Gatinho, Filho Rebelde da Casa do Fundo* | Gato rebelde e orgulhoso, filho do **Oncinha** (*Don Bigode*) e da **Querem** — vive brigando com o pai e resmungando das "frescuras" de Rei Demônio dele. |
| `npc_bill` | **Bill** | `pequeno_corrego` | *Cavaleiro do Pântano Sagrado* ↔ *Bill, Cachorro Apaixonado por Lama* | Cachorro felizão que adora brincar e rolar na lama da margem do córrego — choque cultural hilário com o pavor felino de água! |
| `npc_bell` | **Bell** | `quintal_do_cachorro` | *Dama Alegre da Cerca* ↔ *Bell, Poodle Bobona e Alegre* | Poodle super bobona, fofa e alegre, esposa do **Chrono**, sempre animada e abanando o rabinho perto da cerca. |
| `npc_querem` | **Querem** | `quintal_do_cachorro` | *Imperatriz de Ferro do Lar* ↔ *Querem, Gata Persa Durona* | Gata `persa` durona e cheia de atitude, esposa do **Oncinha** (*Don Bigode*) — a única criatura do quarteirão que bota moral no "Rei Demônio"! |

### 1.4 Grupo C — Easter Egg *Dragon Quest V* (Apenas Fala no Mapa · `1` NPC)

| `npcId` (Contrato) | Nome no Jogo | Território (`exploracao_bairro`) | Título Felino ↔ Título Humano | Perfil & Referência |
| :--- | :--- | :--- | :--- | :--- |
| `npc_slime_felino` | **Slime Peludo** | `terreno_baldio` *(cantinho misterioso)* | *Visitante Gelatinoso de Outro Reino* ↔ *Bolinha Azul Peluda Estranhamente Redonda* | Homenagem clássica a **Dragon Quest V**: um slime azul com pelagem, orelhinhas e bigode de gato que repete a famosa frase (*"Eu não sou um slime mau! \*Slurp-miau!\*"*). |

---

## 2. Sistema de Retratos, Expressões & Moldura Reativa (`Decisão 2 Fechada`)

### 2.1 Especificação Técnica (`public/assets/manifest.json`)
- **Dimensão & Estilo:** `160×160` px em **Hi-Bit Pixel Art 32-bit (PS1/GBA)** (`image-rendering: pixelated`), alinhado à célula `160×160` dos spritesheets `4×4` já presentes em `public/assets/manifest.json`.
- **Caminho Oficial:** `/assets/retratos/<slug>-<expressao>.png` (sempre resolvido em runtime com `import.meta.env.BASE_URL`).
- **Fallback Automático Durante Produção:**
  - NPCs combatentes (`npc_bolinha`, `npc_capitao_lata`, `npc_sombra_veludo`, `npc_general_pacoca`, `npc_mestre_malhado`, `npc_don_bigode`) apontam `fallbackSpriteVarianteId` para o frame `idle[0]` (`160×160`) do seu spritesheet correspondente em `manifest.json`.
  - NPCs não-combatentes usam cartão/silhueta SVG leve temporária até a arte final entrar.
- **União Fechada de Expressões (`ExpressaoRetrato` — 7 valores):**
  - **Padrão (`3`):** `"neutro" | "feliz" | "dramatico"`.
  - **VIP Chefe Final (`4` — unificando `06` e `11`):** `"majestoso" | "furia" | "derrotado" | "sardinha"`.

### 2.2 Contrato da Moldura Reativa à Lente, Anti-Spoiler & Narrador
- **Reatividade Instantânea (`Lente Felina` ↔ `Lente Humana`):** alternar a lente durante um diálogo troca imediatamente:
  1. O texto (`textoFelino` ↔ `textoHumano`),
  2. O nome/cargo exibido (`tituloFelino` ↔ `tituloHumano`),
  3. O estilo da moldura:
     - **Lente Felina:** moldura ornamentada JRPG colorida por facção (`aliado_bairro` = dourado quente, `imperio` = carmesim/roxo, `boss_vip` = púrpura imperial com brilho dourado, `morador_homenagem` = âmbar/verde aconchegante, `easter_egg_dq` = azul-slime),
     - **Lente Humana:** cartão polaroid/crachá acolhedor de vizinhança em tons quentes.
- **Regra Anti-Spoiler (`Don Bigode` → `Oncinha`):**
  - Antes da cena em que **A Criança (`npc_dono`)** chama no Epílogo, o título humano de `npc_don_bigode` exibe **`Gato Fofão da Casa do Fundo`** (nunca revela `"Oncinha"` antes da hora).
  - Na fala de revelação do Epílogo em diante (e no pós-campanha), o nome/título humano passa a exibir **`Oncinha`**!
- **Narrador Épico (`npcId` ausente):** usa a caixa de diálogo sem retrato de personagem, exibindo apenas um pequeno brasão SVG leve (patinha de Dia / lua crescente à Noite) — zero PNG extra.
- **Heróis Silenciosos (Handoff para `07`):** por seguirem *Dragon Quest III*, os heróis da party **não têm balões de fala** — seus retratos (`07`) destinam-se exclusivamente ao HUD de batalha, à Taverna da Dona Mimi e às placas de seleção (`1` retrato base por combinação ou por Raça+Job).

### 2.3 Checklist Fechado dos `29` Retratos de NPCs (`13` Fotos Reais + `16` Pixel Art Original)

| Grupo | `npcId` | Expressões Fechadas (Arquivos em `/assets/retratos/`) | Qtd | Moldura Felina | Origem / Status no `manifest.json` | Fallback Sprite |
| :--- | :--- | :--- | :-: | :--- | :--- | :--- |
| **A · VIP `11`** | `npc_don_bigode` | `don-bigode-majestoso.png`, `don-bigode-furia.png`, `don-bigode-derrotado.png`, `don-bigode-sardinha.png` | `4` | `boss_vip` | **`final`** *(Módulo VIP `11`)* | `don-bigode` / `don-bigode-fase2` |
| **A · Núcleo** | `npc_rei_ronrom` | `rei-ronrom-neutro.png`, `rei-ronrom-dramatico.png` | `2` | `aliado_bairro` | **`final`** *(Módulo `07`)* | — |
| **A · Núcleo** | `npc_dona_mimi` | `dona-mimi-neutro.png`, `dona-mimi-feliz.png` | `2` | `aliado_bairro` | **`final`** *(Módulo `07`)* | — |
| **A · Núcleo** | `npc_mestre_malhado` | `mestre-malhado-neutro.png`, `mestre-malhado-dramatico.png` | `2` | `aliado_bairro` | **`final`** *(Módulo `07`)* | `vira-lata-fortaleza-lata` |
| **A · Núcleo** | `npc_capitao_lata` | `capitao-lata-neutro.png`, `capitao-lata-dramatico.png` | `2` | `imperio` | **`final`** *(Módulo `07`)* | `maine-coon-fortaleza-lata` |
| **A · Núcleo** | `npc_sombra_veludo` | `sombra-veludo-dramatico.png`, `sombra-veludo-feliz.png` | `2` | `imperio` | **`final`** *(Módulo `07`)* | `bombaim-cavaleiro-sombrio` |
| **A · Núcleo** | `npc_general_pacoca` | `general-pacoca-neutro.png`, `general-pacoca-dramatico.png` | `2` | `imperio` | **`final`** *(Módulo `07`)* | `maine-coon-cavaleiro-sombrio` |
| **A · Núcleo** | `npc_chrono` | `chrono-dramatico.png`, `chrono-feliz.png` | `2` | `aliado_bairro` | **`final`** *(foto real · Módulo `07`)* | — |
| **A · Pontual** | `npc_dona_lurdes` | `dona-lurdes-feliz.png` | `1` | `aliado_bairro` | **`final`** *(Módulo `07`)* | — |
| **A · Pontual** | `npc_bolinha` | `bolinha-dramatico.png` | `1` | `imperio` | **`final`** *(Módulo `07`)* | `vira-lata-guerreiro-poste` |
| **A · Pontual** | `npc_dono` | `dono-feliz.png` | `1` | `aliado_bairro` | **`final`** *(foto real · Módulo `07`)* | — |
| **B · Homenagem** | `npc_homura` | `homura-neutro.png` | `1` | `morador_homenagem` | **`final`** *(foto real · Módulo `07`)* | — |
| **B · Homenagem** | `npc_thorfinn` | `thorfinn-neutro.png` | `1` | `morador_homenagem` | **`final`** *(foto real · Módulo `07`)* | — |
| **B · Homenagem** | `npc_tifa` | `tifa-feliz.png` | `1` | `morador_homenagem` | **`final`** *(foto real · Módulo `07`)* | — |
| **B · Homenagem** | `npc_gatinho` | `gatinho-dramatico.png` | `1` | `morador_homenagem` | **`final`** *(foto real · Módulo `07`)* | — |
| **B · Homenagem** | `npc_bill` | `bill-feliz.png` | `1` | `morador_homenagem` | **`final`** *(foto real · Módulo `07`)* | — |
| **B · Homenagem** | `npc_bell` | `bell-feliz.png` | `1` | `morador_homenagem` | **`final`** *(foto real · Módulo `07`)* | — |
| **B · Homenagem** | `npc_querem` | `querem-dramatico.png` | `1` | `morador_homenagem` | **`final`** *(foto real · Módulo `07`)* | — |
| **C · Easter Egg** | `npc_slime_felino` | `slime-felino-feliz.png` | `1` | `easter_egg_dq` | **`final`** *(Módulo `07`)* | — |
| **TOTAL** | **19 NPCs** | **29 arquivos `160×160` PNG** | **`29`** | **5 temas** | **`29/29` `"final"` no `manifest.json` (`100%`)** | **6 fallbacks preservados** |

> **Micro-expressividade CSS (`13` / `09`):** além da troca de expressão, a caixa de diálogo aplica animações leves por clima (pulinho em `feliz`, tremidinha em `dramatico`/`furia`, brilho suave em `sardinha`), garantindo vivacidade mesmo nos NPCs de retrato único.

---

## 3. Contrato POO de NPCs & Banco de Diálogos (`src/domain/narrative/`) · *(Decisão 3 Fechada)*

### 3.1 Regras Arquiteturais (Zero DOM & Retrocompatibilidade)
- **Localização:** `src/domain/narrative/` (`DialogoTypes.ts`, `NpcBairro.ts`, `SessaoDialogo.ts`, `CatalogoNpcs.ts`, `BancoDialogos.ts`, `index.ts`), **zero imports de DOM/HTML/CSS/Audio**.
- **Strict TypeScript:** `strict: true`, `noImplicitOverride: true`, `noUncheckedIndexedAccess: true`, `exactOptionalPropertyTypes: true` e atributos privados `_nomeAtributo`.
- **Retrocompatibilidade com `ModoCampanhaCidade.ts`:** `FalaDialogo` e `CenaNarrativa` são reexportadas a partir de `src/domain/narrative/`, mantendo todos os campos originais (`falante`, `papel`, `textoFelino`, `textoHumano`) e adicionando apenas metadados opcionais.

### 3.2 Tipos & Classes Encapsuladas
- **`DialogoTypes.ts`:**
  - `CodigoNpc`: união fechada com exatamente os **19 `npcId`s** da Seção 1.
  - `CategoriaNpc`: `"historia_mecanica" | "morador_homenagem" | "easter_egg_dq"`.
  - `TemaMolduraNpc`: `"aliado_bairro" | "imperio" | "boss_vip" | "morador_homenagem" | "easter_egg_dq"`.
  - `ExpressaoRetrato`: `"neutro" | "feliz" | "dramatico" | "majestoso" | "furia" | "derrotado" | "sardinha"`.
  - `OpcaoRespostaDialogo` *(protagonista silencioso estilo DQ3)*:
    - `{ readonly id: string; readonly rotulo: string; readonly efeito?: "avancar" | "loop_fala" | "aceitar_missao" | "recusar_missao"; readonly reacaoImediata?: Omit<FalaDialogo, "opcoesResposta"> }`.
    - Cobre de forma enxuta e determinística o loop *"Mas tu deves!"* do Rei Ronrom I, a oferta *"Metade do Quarteirão"* de Don Bigode e as 3 batidas da side quest do Chrono.
  - `FalaDialogo`:
    - `{ readonly falante: string; readonly papel: string; readonly textoFelino: string; readonly textoHumano: string; readonly npcId?: CodigoNpc; readonly expressao?: ExpressaoRetrato; readonly tituloFelino?: string; readonly tituloHumano?: string; readonly sfxId?: string; readonly opcoesResposta?: readonly OpcaoRespostaDialogo[] }`.
  - `FalaMapaNpc`: `{ readonly id: string; readonly npcId: CodigoNpc; readonly terreno: CodigoTerreno; readonly atoMinimo?: number; readonly requerCampanhaConcluida?: boolean; readonly expressao?: ExpressaoRetrato; readonly textoFelino: string; readonly textoHumano: string }`.
  - `GatilhoBarkCombate`: `"entrada_campo" | "especial" | "mudanca_fase" | "tregua_chrono" | "derrota"`.
  - `BarkLineCombate`: `{ readonly npcId: CodigoNpc; readonly gatilho: GatilhoBarkCombate; readonly expressao: ExpressaoRetrato; readonly textoFelino: string; readonly textoHumano: string }`.
- **`NpcBairro`:** encapsula a ficha canônica de um NPC (`_id`, `_nome`, `_categoria`, `_terrenoPadrao`, `_tituloFelino`, `_tituloHumano`, `_temaMoldura`, `_expressoesDisponiveis`, `_expressaoPadrao`, `_origemArte`, `_fallbackSpriteVarianteId?`, `_racaCombate?`, `_jobCombate?`), expondo:
  - `resolverExpressao(desejada?: ExpressaoRetrato): ExpressaoRetrato` *(garante expressão válida do NPC)*,
  - `obterChaveRetrato(expressao?: ExpressaoRetrato): string` *(retorna `<slug>-<expressao>`, sem acoplamento de URL/Vite)*,
  - `obterTitulo(lente: "felina" | "humana", contexto?: { readonly oncinhaRevelado?: boolean }): string` *(impõe a proteção anti-spoiler de **Oncinha** até o Epílogo!)*.
- **`SessaoDialogo`:** máquina de estados POO pura para executar uma `CenaNarrativa` com interpolação `{nomeLider}` e `{listaAliados}`, avanço de balões, tratamento de `opcoesResposta` (`avancar`, `loop_fala` com `reacaoImediata`, `aceitar_missao`, `recusar_missao`) e leitura bilíngue (`obterFalaAtual()`, `avancar()`, `escolherOpcao(opcaoId)`, `estaConcluida`).
- **`CatalogoNpcs` & `BancoDialogos`:** registro único dos 19 `NpcBairro`, consulta de moradores/falas por território no Mapa-Múndi, cenas da Campanha/Side Quests/Minigames e busca de *bark lines* por `npcId` + gatilho.

### 3.3 Mapa-Múndi Simplificado (Sem Ciclo Dia/Noite) & *Bark Lines* Sakurai
- **Mapa-Múndi (`exploracao_bairro` — Handoff para `08`):** o Mapa-Múndi **não terá ciclo de Dia e Noite** (simplificação deliberada de UX/escopo!). Todos os NPCs presentes em um território liberado ficam **sempre visíveis e conversáveis** durante `exploracao_bairro` (com falas rotativas ou reativas ao progresso de Atos/Epílogo).
  - *Importante:* o ciclo **Dia ↔ Noite em batalha** (`CicloDiaNoite.ts`, `MulherQueAlimentaGatos`, latidos de `Chrono` em `QuintalDoCachorro`) permanece **100% intacto e congelado** (`01-sistema-batalha.md`).
- ***Bark Lines* em Batalha (Handoff para `09`):** balão flutuante curto (**1 linha**, `~2,2s`, **não-bloqueante** — preserva o ritmo rápido Sakurai) para `entrada_campo`, `especial`, `tregua_chrono` e `derrota`. A pausa dramática modal com *hitstop* fica reservada **exclusivamente** para a **Transição de Fase 2 de Don Bigode** (`11`).

---

## 4. Banco de Diálogos Estruturado (Lente Felina × Lente Humana)

### 4.1 Prólogo DQ3, *Fuga pra Varanda* & Epílogo (**Oncinha**) · *(Decisão 4A Fechada)*

- **Prólogo — Audiência na Varanda (`npc_rei_ronrom`):**
  1. `neutro`: *Felina:* `"Aproxima-te, {nomeLider}! Don Bigode selou o Sachê Dourado, e o Grande Relógio da Cozinha já avança! Aceitas salvar o quarteirão?"` × *Humana:* `"Um gatão idoso deitado numa caixa de papelão na varanda encara {nomeLider} enquanto uma voz infantil grita lá dentro: 'Mãeee, falta muito pro jantar?!'"` *(Foreshadowing 1/6)*
     - `opcoesResposta`: **`[Sim!]`** (`efeito: "avancar"`) / **`[Não...]`** (`efeito: "loop_fala"`, `reacaoImediata` em `dramatico`: `"Mas tu deves!! A profecia não aceita recusas!"` × `"O gatão bateu a patinha indignado na caixa até {nomeLider} concordar."`).
  2. `neutro`: *Felina:* `"Bravíssimo! Toma esta Relíquia Real (uma tampinha brilhante) e vai à Taverna do Leite Morno falar com Dona Mimi para reunir teus 3 aliados!"` × *Humana:* `"Rei Ronrom empurrou uma tampinha de refrigerante com a pata e apontou pro pires de leite na janela ao lado."`
- **Prólogo — Taverna do Leite Morno (`npc_dona_mimi`):**
  1. `feliz`: *Felina:* `"Bem-vindo à Taverna do Leite Morno, {nomeLider}! O leite tá quentinho e os bravos do bairro aguardam — escolha seus 3 companheiros!"` × *Humana:* `"Dona Mimi ronronou simpática na janela cercada de potinhos enquanto os gatinhos do bairro se juntavam em volta."`
  - *Retorno entre Atos (`exploracao_bairro`):* `neutro` · `"Precisa reorganizar o bando, {nomeLider}? Um leitinho morno e já trocamos a formação!"` × `"Dona Mimi deu espaço perto dos potinhos para outros gatos do bairro entrarem no grupo."`
- **Derrota (*Fuga pra Varanda* — `npc_rei_ronrom`):**
  - `dramatico`: *Felina:* `"Recuaram?! A profecia não prevê sonecas fora de hora! Descansem na varanda, ajustem o bando com Dona Mimi e voltem à luta!"` × *Humana:* `"Os gatos tomaram um susto e correram pra varanda; dois minutos depois já descansaram e querem voltar pro quintal."`
- **Epílogo Oficial (`EPILOGO_DONO_CAMPANHA` — Revelação de **Oncinha** + Macarrão com Sardinha):**
  1. `npc_don_bigode` (`derrotado`, `oncinhaRevelado: false` → título humano **`Gato Fofão da Casa do Fundo`**):
     - *Felina:* `"Impossível...! Minha Era das Trevas... desfeita! Mas escutem, mortais: enquanto houver muros sob a lua, o meu império ressurgir—"` × *Humana:* `"O gatão peludo se jogou de barriga pra cima no gramado fazendo o maior drama depois de perder a brincadeira."`
  2. `npc_dono` (`feliz`, `sfxId: "sfx_porta_creeak"`):
     - *Felina:* `"*CREEEAK!* Uma luz dourada corta os céus! A Pequena Entidade Suprema avança em velocidade estelar com o Abraço Selador: 'Psiu! ONCINHA!! Vem comer, tem macarrão com sardinha!!'"` × *Humana:* `"A porta da cozinha abriu e a criança saiu correndo pro quintal: 'Psiu! Oncinha! Vem comer, tem macarrão com sardinha!' — e pegou o gatão no colo!"`
  3. `npc_don_bigode` (`sardinha`, `oncinhaRevelado: true` → título humano **`Oncinha`**):
     - *Felina:* `"E-EU DISSE PRA NÃO ME CHAMAR DE ONCINHA NA FRENTE DOS MEUS RIVAIS!! ...Espera, macarrão com sardinha?! Guerreiros da Luz, considerem isto uma trégua milenar! Ei, solta minha barriga!!"` × *Humana:* `"Suspenso no colo todo molenga com as patinhas balançando, 'Oncinha' arregalou os olhos pro cheiro da cozinha — enquanto o quarteto correu atrás de rabo em pé. A guerra épica inteira durou 15 minutos antes do jantar!"`
  - **Falas Bônus Pós-Side Quests (`05`, sincronizadas com `Chrono`):**
    - `1–4/5`: lista os aliados ajudados espiando no portão farejando o macarrão com sardinha.
    - `5/5` (*Festa do Portão*): **Fala 1 (`npc_mestre_malhado`)** com o coro no muro (*"CARBOIDRATO COM SARDINHA É PÓS-TREINO!!"*); **Fala 2 (`npc_chrono`, `feliz`)**: *Felina:* `"Até o temível Cérbero Chrono ergue o focinho sobre a cerca com seu Cetro de Madeira, celebrando a Era da Paz do Quarteirão!"` × *Humana:* `"Chrono colocou as patas na grade abanando o rabo tão forte que parecia um ventilador esperando cair um macarrãozinho."`

### 4.2 Os 7 Moradores Homenagem & Easter Egg *Dragon Quest V* (`exploracao_bairro`) · *(Decisão 4A Fechada)*

> Sempre visíveis em seus territórios (Mapa-Múndi sem ciclo Dia/Noite), com **2 falas rotativas** (1 fala fixa no `Slime Peludo`), sem interferir na história principal ou nas Side Quests e **sem dar spoiler de "Oncinha"**.

| `npcId` | Território | Fala 1 (Lente Felina × Lente Humana) | Fala 2 (Lente Felina × Lente Humana) |
| :--- | :--- | :--- | :--- |
| `npc_homura` | `rua_das_casas` | `"P-pare aí, {nomeLider}! Quem anda pela calçada sem avisar?! ...Ah, são aliados. Mesmo assim não chega tão perto!"` × `"Homura espiou detrás do vaso com os olhões arregalados e deu dois passinhos pra trás desconfiada."` | `"Shhh! Ouviu esse ruído sinistro?! ...Era só uma folha seca, mas eu juro que podia ser uma emboscada!"` × `"Uma folha caiu no muro e Homura deu um pulinho de susto antes de fingir que não foi nada."` |
| `npc_thorfinn` | `area_gramada` | `"Zzz... Um verdadeiro guerreiro não tem inimigos, {nomeLider}... só tem sono. Zzz..."` × `"Thorfinn está completamente esparramado no sol da grama roncando baixinho no meio da tarde."` | `"Só mais cinco minutinhos, Tifa... estou meditando no plano astral da soneca..."` × `"Thorfinn abriu um olho por meio segundo, bocejou e virou pro outro lado pra continuar dormindo."` |
| `npc_tifa` | `area_gramada` | `"Acorda, Thorfinn!! O sol tá perfeito pra patrulhar a floresta! Ei, {nomeLider}, me ajuda a levantar esse dorminhoco!"` × `"Tifa está pulando animadíssima em volta do Thorfinn tentando convencê-lo a brincar no gramado."` | `"Eu dou dez voltas nesse campo antes do meu marido sequer terminar um bocejo! Vamos com tudo, pessoal!"` × `"A gatinha persa saiu dando corridinhas alegres pela grama cheia de energia."` |
| `npc_gatinho` | `terreno_baldio` | `"Hmph! Nem me fale do meu pai metido a 'Rei Demônio'... a gente vive brigando! Ele se acha o dono do quarteirão, mas quem manda em casa é minha mãe Querem!"` × `"Gatinho bufou todo emburrado depois de mais uma discussão com o pai — mas se acalma na hora quando lembra da mãe."` | `"Todo mundo treme ouvindo 'Don Bigode'... tsc! Se o bairro soubesse o apelido fofinho que meu pai tem dentro de casa, esse império caía hoje!"` × `"O filho do gatão deu uma risadinha debochada pensando no nome real do pai — mas se recusou a contar."` |
| `npc_bill` | `pequeno_corrego` | `"AU-AU! Vocês felinos temem esse riacho raso?! Contemplem a glória desta poça de lama sagrada — venham rolar comigo!"` × `"Bill está se esbaldando todo sujo de barro na beira do córrego, abanando o rabo na maior felicidade."` | `"Quanto mais lama na armadura, maior a honra! Só espero que a Entidade do Chuveiro não descubra hoje!"` × `"Bill sacudiu as orelhas espalhando gotinhas de lama pra todo lado — os gatos recuaram três metros."` |
| `npc_bell` | `quintal_do_cachorro` | `"Oi, oi, heróis!! Vieram ver meu marido Chrono?! Ele faz pose de Cérbero bravo na cerca, mas comigo é um bobão!"` × `"Bell veio saltitando toda feliz e bobona pela grama, balançando o rabinho pra todo mundo."` | `"Aiii, visita no quintal!! Vamos correr em círculos até ficar tontinho?! Eu começo!!"` × `"A poodle deu duas voltinhas girando atrás do próprio rabo e sorriu com a língua de fora."` |
| `npc_querem` | `quintal_do_cachorro` | `"Recado pro meu marido: manda ele parar com esse teatro de 'Rei Demônio' e voltar pra dentro antes de esfriar a janta!"` × `"Querem olhou de braços cruzados com cara de quem manda na casa inteira — ninguém ousa discutir com ela."` | `"O bairro inteiro morre de medo dele, né? Hah! Aqui em casa basta uma encarada minha que o 'soberano' abaixa as orelhas na hora!"` × `"A gata persa deu uma patada firme no chão, deixando claro quem realmente comanda aquele quintal."` |
| `npc_slime_felino` | `terreno_baldio` | `"Eu não sou um slime mau! *Slurp-miau!*"` × `"Uma bolinha azulada peluda estranhamente redonda com orelhinhas de gato piscou inocente e soltou um miado gelatinoso."` | *(Fala clássica única de homenagem a Dragon Quest V — sempre repete a mesma frase!)* |

### 4.3 Atos I–V — Abertura, Escolha DQ3 & Vitória (com *Foreshadowing* 2–5) · *(Decisão 4B Fechada)*

- **Ato I (`rua_das_casas` — `npc_dona_lurdes` + `npc_bolinha`):**
  - *Abertura:* `npc_dona_lurdes` (`feliz`): `"Ô meus dengos! Tomem cuidado na calçada — o gatinho fofão lá do quintal anda todo exibido hoje!"` × `"Dona Lurdes abriu a janela sorrindo e colocou potinhos fresquinhos no muro."` Em seguida, `npc_bolinha` (`dramatico`): `"Alto lá, {nomeLider}! Pedágio de petisco em nome de Don Bigode!"` × `"Um vira-lata folgado com bandaninha torta encarou o grupo no meio da calçada."` → **`[Nunca! Em guarda!]`** / **`[Só na base da patada!]`**.
  - *Vitória:* `npc_bolinha` (`dramatico`): `"Gah! Vocês são duros na queda... mas o Capitão Lata-Velha espera no gramado!"` × `"Bolinha correu pro muro fingindo que já ia embora mesmo."` Em seguida, **Narrador Épico** (*Foreshadowing 2/6*): `"Um estalo metálico ecoa pelos céus distantes!"` × `"Lá da cozinha da casa do fundo veio o som inconfundível de uma lata de sardinha abrindo."`
- **Ato II (`area_gramada` — `npc_capitao_lata`):**
  - *Abertura:* `npc_capitao_lata` (`dramatico`): `"Ninguém tocará na Relíquia Pendurada nos Céus! Escotilhas seladas, vapor no máximo — pela honra do Varal, {nomeLider}, encarem meu Colosso Mecha!"` × `"Um gatão cinza entalado até o pescoço numa lata de lixo bate a tampa no chão fazendo um barulhão perto do varal."` → **`[Viemos pela Carne!]`** / **`[Vamos amassar essa lata!]`**.
  - *Vitória:* `npc_capitao_lata` (`neutro`): `"Meus pistões de latão... luta honrosa! Cuidado — o Rival Sombrio espera nas Ruínas do Terreno Baldio!"` × `"O gatão saiu rolando entalado dentro da lata de lixo fazendo barulhão até o muro, acenando com a pata de fora."` Em seguida, **Narrador Épico** (*Foreshadowing 3/6*): `"O aroma proibido dos Sete Mares sopra pela floresta!"` × `"Um cheirinho irresistível de macarrão com sardinha escapou da janela — os gatos pararam 1s farejando."`
- **Ato III (`terreno_baldio` — `npc_sombra_veludo`, gato preto Bombaim *edgy*):**
  - *Abertura:* `npc_sombra_veludo` (`dramatico`): `"Heh... {nomeLider}, vocês jamais conheceram a dor de ver o fundo da tigela com ração só nas bordas! Acham mesmo que o poder da amizade vence a noite?"` × `"Um gato preto de olhos dourados dramaticíssimo, enrolado num pano escuro em cima de um tijolo, miou alto pra lua."` → **`[Com certeza!]`** / **`[Só vim pelo sachê.]`**.
  - *Vitória / Redenção:* `npc_sombra_veludo` (`feliz`): `"Tsc... talvez exista mesmo luz neste beco. Atravessem o Rio da Perdição... Espere — ouviram o Eco dos Passos da Pequena Entidade?"` × `"O gato preto lambeu a pata fingindo não ligar, enquanto a criança passou correndo pela sala batendo a colher no pratinho."` *(Foreshadowing 4/6)*.
- **Ato IV (`pequeno_corrego` — `npc_general_pacoca`):**
  - *Abertura:* `npc_general_pacoca` (`neutro`): `"Contemplem o horror absoluto, {nomeLider}: ÁGUA CORRENTE! A Guarda Real jamais recua!"` × `"Os gatos estão todos na ponta das patas tentando não molhar o pelo num riachinho de 20 cm."` → **`[Atravessaremos!]`** / **`[Vou pular pelas pedras!]`**.
  - *Vitória:* `npc_general_pacoca` (`dramatico`): `"AI, MOLHOU MINHA PATA!! RECUAR COM DIGNIDADE! Cuidado — o Cérbero Chrono já acordou na cerca!"` × `"Paçoca escorregou numa poça chacoalhando a patinha com nojo; na casa do fundo, a luz da cozinha acendeu e a criança encostou o rosto na vidraça procurando o gatão."` *(Foreshadowing 5/6)*.
- **Ato V (`quintal_do_cachorro` — `npc_don_bigode` + `npc_chrono`):**
  - *Abertura (clichê Dragon Quest):* `npc_don_bigode` (`majestoso`, `oncinhaRevelado: false` → título humano `Gato Fofão da Casa do Fundo`): `"BWAHAHAHA! Chegaram ao Trono de Chrono! {nomeLider}, jure lealdade a mim e lhe darei METADE DO QUARTEIRÃO... e dois biscoitos secos!"` × `"O gatão fofão da casa do fundo está deitado todo pomposo na casinha enquanto Chrono late animado na cerca."`
    - `opcoesResposta`: **`[Jamais!]`** (`efeito: "avancar"`) / **`[Metade do quarteirão?!]`** (`efeito: "avancar"`, `reacaoImediata` em `majestoso`/`furia`: `"Haha, sábia escolh— ESPERA! Meu território não se divide! Em guarda!!"` × `"O gatão arregalou os olhos sem saber o que fazer e deu um miado dramático pra começar a brincadeira."`).
  - *Vitória:* dispara imediatamente **`EPILOGO_DONO_CAMPANHA`** (Seção 4.1 — revelação de **Oncinha** + macarrão com sardinha + Falas Bônus de Side Quests).

### 4.4 Conversas de Mapa do Grupo A (`exploracao_bairro` · sem Dia/Noite) & Sync Side Quests (`05`)

- **`npc_rei_ronrom` (`rua_das_casas`):** `neutro` · `"Avante, {nomeLider}! Cada território libertado nos aproxima do Sachê Dourado... e da minha próxima soneca."` × `"Rei Ronrom bocejou confortavelmente dentro da caixa de papelão acompanhando o movimento do quarteirão."`
- **`npc_dona_lurdes` (`rua_das_casas`):** `feliz` · `"Ô meu dengo, se precisarem de forças durante o Dia, lembrem da minha tigela na calçada!"` × `"Dona Lurdes sorriu da janela lembrando que sempre deixa potinho fresquinho pro grupo durante a tarde."`
- **NPCs de Side Quests (`npc_mestre_malhado`, `npc_capitao_lata`, `npc_sombra_veludo`, `npc_general_pacoca`, `npc_chrono`):** utilizam o roteiro bilíngue completo fechado no Módulo `05` *(com **`Chrono`** substituindo `Rex` em `side_quintal_tregua_cerbero` e na flag `treguaChronoAtiva`)* + 1 fala curta pós-missão de incentivo até o confronto final!

### 4.5 *Bark Lines* de Combate (`09` — 1 linha, `~2,2s`, não-bloqueantes) · *(Decisão 4B Fechada)*

| `npcId` | Gatilho | Expressão | Lente Felina × Lente Humana |
| :--- | :--- | :--- | :--- |
| `npc_bolinha` | `entrada_campo` | `dramatico` | `"Ninguém cruza esta calçada sem pagar pedágio!"` × `"Bolinha arrepiou a cauda bloqueando o meio-fio."` |
| `npc_bolinha` | `especial` | `dramatico` | `"Provem o Corte da Espinha da Esquina!"` × `"Bolinha deu um bote teatral agitando o graveto."` |
| `npc_bolinha` | `derrota` | `dramatico` | `"Argh! O muro me chama — retirada estratégica!"` × `"Bolinha pulou pro muro fingindo que cansou."` |
| `npc_capitao_lata` | `entrada_campo` | `dramatico` | `"Motores de sucata online! Pela honra do Varal, ninguém passará!"` × `"O gatão se enfiou numa lata de lixo fazendo um barulhão com a tampa."` |
| `npc_capitao_lata` | `especial` | `dramatico` | `"Formação Colosso Hidráulico — REVIRAR A LIXEIRA!"` × `"Capitão Lata-Velha chacoalhou a lata onde está entalado fazendo barulhão!"` |
| `npc_capitao_lata` | `derrota` | `neutro` | `"Chassi superaquecido... saúdo vossa disciplina!"` × `"A lata tombou de lado na grama e o gatão pôs a patinha pra fora batendo continência."` |
| `npc_sombra_veludo` | `entrada_campo` | `dramatico` | `"Contemplem o abismo do fundo da tigela!"` × `"O gato preto fez pose dramática no tijolo."` |
| `npc_sombra_veludo` | `especial` | `dramatico` | `"Mordida Carmesim das Sombras Noturnas!"` × `"Sombra de Veludo avançou dramático sob a lua."` |
| `npc_sombra_veludo` | `derrota` | `feliz` | `"Tsc... talvez exista luz neste bairro."` × `"O gato preto lambeu a pata fingindo que não ligou."` |
| `npc_general_pacoca` | `entrada_campo` | `neutro` | `"Avante, Guarda Real — mas sem pisar na água!"` × `"Paçoca andou na pontinha das patas longe da poça."` |
| `npc_general_pacoca` | `especial` | `dramatico` | `"Fúria Seca da Guarda Real!"` × `"Paçoca deu um salto calculado evitando cada gota."` |
| `npc_general_pacoca` | `derrota` | `dramatico` | `"NÃO NA POÇA!! MINHA PATA MOLHOU!!"` × `"Paçoca correu pro seco chacoalhando a patinha."` |
| `npc_chrono` | `especial` | `dramatico` | `"GRRR-AU!! O TROVÃO DO CÉRBERO ECOA!"` × `"Chrono deu um latido animado encostado na cerca!"` |
| `npc_chrono` | `tregua_chrono` | `feliz` | `"AU-AU! (Pacto do Cetro de Madeira!)"` × `"Chrono deu uma piscadinha abanando o rabo só pro seu grupo!"` |
| `npc_don_bigode` | `entrada_campo` | `majestoso` | `"Ajoelhem-se perante o Rei Demônio do Quarteirão!"` × `"O gatão peludo olhou de cima da casinha todo pomposo."` |
| `npc_don_bigode` | `especial` | `majestoso` | `"Sinta o peso do Miado do Chefão!"` × `"O gatão soltou um miadão grave fazendo pose."` |
| `npc_don_bigode` | `mudanca_fase` *(modal VIP `11`)* | `furia` | `"ESTA NEM É MINHA FORMA FINAL!!"` × `"O gatão eriçou o pelo inteiro parecendo uma bola gigante!"` |
| `npc_don_bigode` | `tregua_chrono` | `furia` | `"TRAIDOR CANINO!! VOLTE A LATIR PRA ELES!!"` × `"O gatão arregalou os olhos vendo Chrono abanar o rabo pros rivais!"` |
| `npc_don_bigode` | `derrota` | `derrotado` | `"Impossível... meu império não pode cair..."` × `"O gatão se jogou de barriga pra cima no gramado."` |

> **Diretriz Cômica Pós-Módulo `07` (`Passo L6.3` — Dualidade do *Mecha de Lata* `fortaleza_lata`):** para todos os gatos da classe `fortaleza_lata` (`vira-lata-fortaleza-lata` e `maine-coon-fortaleza-lata` — `Sir Latão`, `Capitão Lata-Velha`, `Guarda Real Latão`, `Escudeiro Balde`), preservar o contraste visual entre **Lente Felina** (*Mecha Colosso Hidráulico de Sucata* — chassi blindado de latão, escotilha selada, pistões/vapor de guerra e canhão de Lata Sônica) × **Lente Humana** (*gato entalado numa lata de lixo fazendo barulhão* — batendo a tampa no asfalto com CLANG ou rolando preso dentro da lata). Aplicar esta mesma dualidade nas `mensagem` / `mensagemHumana` de `FortalezaDeLata.ts` (`afiarGarras`, `reagirAoSusto`, `usarHabilidadeEspecial`) na Onda 4!

### 4.6 Contratos de Handoff Finais (Para Todos os Módulos Downstream & Upstream)

- **Para `04` (História Principal) & `05` (Missões Secundárias):**
  - Oficializar `npc_dona_mimi` (*Dona Mimi*, gata) como anfitriã da ***Taverna do Leite Morno*** (mantendo `npc_dona_lurdes` intacta em `MulherQueAlimentaGatos` e `tigela_ouro_dona_lurdes`).
  - Sincronizar a renomeação **`Rex` → `Chrono`** (`npc_chrono`, `treguaChronoAtiva` em `side_quintal_tregua_cerbero` e textos de `QuintalDoCachorro.ts` / `CicloDiaNoite.ts` / `ModoCampanhaCidade.ts` / `ModoDesafiosTaticos.ts` na fase de implementação).
  - Registrar a revelação oficial do nome caseiro **Oncinha** no Epílogo (`EPILOGO_DONO_CAMPANHA`).
- **Para `07` (Arte Heróis) & `11` (Chefe Final VIP):**
  - Consumir o checklist fechado de **`29` retratos `160×160` px** (`/assets/retratos/<slug>-<expressao>.png`), sendo **`13` na trilha `awaiting_real_pet_photos`** (`4` de Don Bigode/Oncinha + `2` de Chrono + `7` dos Moradores Homenagem) e **`16` em pixel art original**.
  - Expressões VIP de `npc_don_bigode` unificadas: `majestoso`, `furia`, `derrotado`, `sardinha`.
  - Heróis da party são silenciosos estilo *DQ3* (retratos `07` apenas para HUD de batalha, Taverna da Dona Mimi e placas de seleção).
- **Para `08` (Mapa-Múndi):**
  - **Mapa-Múndi sem ciclo Dia/Noite:** todos os NPCs de cada território liberado ficam sempre visíveis em `exploracao_bairro` (mantendo o ciclo Dia/Noite congelado exclusivamente nas batalhas).
  - Posicionar os **7 Moradores Homenagem** + **`npc_slime_felino`** nos 5 territórios conforme Seções 1.3–1.4 (`rua_das_casas`: Homura; `area_gramada`: Thorfinn + Tifa; `terreno_baldio`: Gatinho + Slime Peludo; `pequeno_corrego`: Bill; `quintal_do_cachorro`: Bell + Querem) com interação leve de fala (sem interferir na campanha/side quests).
- **Para `09` (Tela de Batalha) & `13` (UI/UX & Design System):**
  - Implementar caixa de diálogo com **Moldura Reativa à Lente** (5 temas Felinos ↔ cartão de bairro Humano), trava anti-spoiler de **Oncinha** via `NpcBairro.obterTitulo()`, micro-animações CSS por expressão, brasão SVG para Narrador Épico e *bark lines* flutuantes não-bloqueantes (`~2,2s`, pausa modal só na Fase 2 de Don Bigode).
- **Para `15` (Governança POO & QA):**
  - Exigir cobertura Vitest de `src/domain/narrative/`: `NpcBairro` (19 NPCs, `resolverExpressao()`, `obterChaveRetrato()`, anti-spoiler de **Oncinha**), `SessaoDialogo` (interpolação `{nomeLider}`, loop *"Mas tu deves!"*, oferta *"Metade do Quarteirão"*), `CatalogoNpcs` e `BancoDialogos`, verificando **zero imports de DOM** em `src/domain/narrative/`.

---

## 5. Contratos Que Este Módulo Consome e Produz

- **Consome:** escaleta da Campanha (`04`), catálogo de Minigames (`03`), catálogo das 5 Missões Secundárias (`05`), especificações VIP de Don Bigode (`11`).
- **Produz:**
  - Fichas de personalidade, bordões e aparência dos **19 NPCs** (`11` núcleo + `7` homenagem fotos reais + `1` easter egg DQ5).
  - **Lista fechada de `29` retratos `160×160`** (arquivo, expressão, tema de moldura, status `planned` / `awaiting_real_pet_photos`) para a Arte (`07`, `11`) registrar no `manifest.json`.
  - **Arquitetura POO pura (`src/domain/narrative/`)** e **Banco de Diálogos Estruturado** (`FalaDialogo` bilíngue Felina × Humana) cobrindo Prólogo, Atos I–V + *foreshadowing*, *Fuga pra Varanda*, Epílogo com revelação **Oncinha** + *Festa do Portão*, conversas no Mapa-Múndi (sem ciclo Dia/Noite), Minigames/Side Quests e *bark lines* de batalha.

---

## 6. Decisões Pendentes para Chat Focado

*(Todas as decisões de design do Módulo `06` foram concluídas e aprovadas.)*

---

## 7. Critério de Pronto (DoD)

- [x] Todos os 19 NPCs possuem `npcId` oficial, ficha visual, tabela de expressões e falas duplas (`textoFelino` + `textoHumano`).
- [x] Checklist de 29 retratos (`160×160` px, `13` de fotos reais + `16` originais) entregue para os Módulos `07` (Heróis) e `11` (Don Bigode) + trilha de fotos reais registrada.
- [x] Arquitetura POO pura (`src/domain/narrative/`, zero DOM), Mapa-Múndi sem ciclo Dia/Noite, *bark lines* não-bloqueantes e handoffs documentados.
- [x] Status atualizado para `APROVADO` em `00-INDICE-MESTRE.md`.
