# Game Design Document (GDD) — *Bolas de Pelo: Guerra dos Becos*

> Documento vivo de concepção, mecânicas, referências e narrativa do projeto para a disciplina de Programação Orientada a Objetos (IFPI — ADS, Prof. Ely).

---

## 1. Visão Geral e Pilares de Game Design

**Premissa:** Em uma cidade pequena acolhedora (com casas, muros, árvores, área gramada, terreno baldio, um pequeno córrego e a temida casa com cachorro), gangues de gatos disputam o domínio dos territórios do bairro em batalhas táticas por turnos.

### Pilares inspirados em Masahiro Sakurai (*Creating Games*)
1. **Risk & Reward (Risco e Recompensa):** Toda escolha tática envolve contrapartida real. Exemplo: *Afiar Garras* recupera `+2` Pontos de Garra com proteção (*Pelo Blindado*), enquanto *Cochilo da Tarde* recupera `+3` pontos mas deixa a guarda aberta.
2. **Push & Pull (Ritmo de Pressão e Recuo):** Alternância entre preparação (acumular Pontos de Garra, aplicar debuffs, proteger a linha) e explosão (habilidades especiais e punição de fraquezas).
3. **Clareza Visual e Feedback Imediato (*Juice*):** Leitura instantânea de posição (Infantaria vs Retaguarda), barras de vida, marcadores discretos de Pontos de Garra (`0–5`/`6`), *hitstop* (micro-pausa no impacto), *screen-shake* em críticos e textos flutuantes de dano.
4. **Fácil de Aprender, Profundo de Dominar:** Interface direta por turno, mas com camadas integradas de **Raça × Classe × Formação 2×2 × Terreno × Status**.

### Referências Principais
- **Unicorn Overlord:** Formação 2×2 (**2 Infantaria + 2 Retaguarda**), cobertura de linha e papéis posicionais.
- **Shin Megami Tensei IV:** Debuffs impactantes (*Adoentado* enfraquecendo ataque, cura e defesa) e recompensa de ritmo ao explorar críticos/fraquezas.
- **Sora no Kiseki (Trails in the Sky) & FFXII:** Linha do tempo visível de ordem de turnos por velocidade e estratégias de IA configuráveis.
- **Final Fantasy Tactics Advance & Dofus:** Terrenos reais interferindo diretamente nas regras de combate.
- **Fire Emblem:** Sinergia entre aliados e ataques combinados em grupo.
- **Dragon Quest VIII & Yo-kai Watch:** Carisma leve, gestão de foco/tensão e universo cotidiano de bairro com superstições felinas.
- **NieR Replicant:** Clima marcante nos confrontos de chefe com transição de fases.

---

## 2. Sistema de Combate e Formação 2×2

### Economia de Recursos — *Pontos de Garra*
Substitui barras grandes de mana (`0–100`) por pontos discretos (`0–5`, ou `0–6` em classes/raças focadas em habilidades):
- **Ataque Básico:** causa dano + gera **`+1` Ponto de Garra**.
- **Afiar Garras:** gera **`+2` Pontos de Garra** + ativa *Pelo Blindado* por 1 turno.
- **Cochilo da Tarde:** gera **`+3` Pontos de Garra** (sem escudo defensivo).
- **Habilidade Especial:** consome `2` a `3` Pontos de Garra (dispara `EnergiaInsuficienteError` quando insuficientes).

### Formação Tática (Até 4 Gatos por Esquadrão)
- **Infantaria (Linha de Frente — até 2 gatos):** Protege a Retaguarda contra ataques de alcance `corpo_a_corpo`. Jobs de linha de frente (`GuerreiroDaLuzDePoste`, `CavaleiroSombrioDoBeco`, `FortalezaDeLata`) recebem bônus ofensivo aqui.
- **Retaguarda (Linha de Apoio — até 2 gatos):** Protegida contra ataques corpo a corpo enquanto houver Infantaria viva. Jobs de alcance `distancia` (`MagoNegroDeCaldeirao`, `SacerdoteDoSache`) ganham bônus de eficiência atrás; ataques `furtivo` (`NinjaDoTelhado`) atravessam a cobertura.

### Efeitos de Status Polimórficos (`EfeitoStatus`)
| Status | Tipo | Função Tática Distinta |
| :--- | :---: | :--- |
| **Arranhado** (`SangramentoEffect`) | Debuff | **Dano contínuo puro:** `10` de dano direto por turno ignorando defesa e escudo (`+25%` contra Sphynx). |
| **Adoentado** (`DoenteEffect`) | Debuff | **Enfraquecimento puro (sem DoT):** `-20%` ataque, `-40%` cura recebida e `+15%` dano sofrido. |
| **Arrepiado** (`FuriaEffect`) | Buff | **Pressão ofensiva:** `+30%` de ataque por 2 turnos. |
| **Pelo Blindado** (`EscudoPeloEffect`) | Buff | **Mitigação defensiva:** `-35%` de dano direto recebido. |

---

## 3. 6 Raças Reimaginadas (7 Atributos + Trade-off) e 6 Jobs de Paródia JRPG

### Ritmo Rápido & Separação Composição (`RacaGato`) × Herança (`Gato`)
- **Ritmo de Combate:** Calibrado para **3–5 turnos** no Duelo 1v1, **4–6 rodadas** no 4v4 e **6–8 rodadas** no Boss (Vida base entre `55–95 HP` e Defesa linear `defesa × 0,35`).
- **6 Raças Reimaginadas (`RacaGato` — Composição) e Restrição de Classes (13 Combinações Blindadas):** cada raça define os **7 atributos iniciais** (`Vida`, `Pontos de Garra`, `Força`, `Defesa`, `Velocidade`, `Furtividade`, `Inteligência`), **1 Bônus + 1 Fraqueza Cômica** e a lista **blindada no domínio** de classes permitidas (lançando `CombinacaoRacaClasseError` para as 23 combinações proibidas):
  1. **Vira-Lata (SRD)** *(versátil da rua — 3 classes: Guerreiro, Fortaleza, Ninja)*: equilibrado (`72 HP`); `+20%` curas recebidas / `Cochilo` gera `+2` pts (dorme de olho aberto).
  2. **Bombaim (Gato Preto)** *(2 classes: Cavaleiro Sombrio, Guerreiro)*: mini-pantera destemida (`74 HP`, `For 23`, `3/5` pts); no susto não perde pontos e ganha `Fúria` (*Coragem de Pantera*) / `Afiar Garras` sem escudo (*Orgulho Intempestivo*).
  3. **Maine Coon** *(2 classes: Fortaleza, Cavaleiro Sombrio)*: colosso (`95 HP`, `For 22`, `Def 14`, `Vel 7`); imune a empurrão de linha / `+15%` dano sofrido à distância (alvo gigante).
  4. **Persa** *(2 classes: Sacerdote, Mago Negro)*: aristocrata (`80 HP`, `Def 16`, `Int 17`, `2/6` pts); `Cochilo` cura `+12` HP / `-10%` dano em ataques básicos (preserva a manicure).
  5. **Siamês** *(2 classes: Ninja, Mago Negro)*: acrobata (`60 HP`, `Vel 20`, `Furt 19`); 1º ataque na luta dá `+25%` de dano / `+15%` dano sofrido corpo a corpo (corpo esguio).
  6. **Sphynx** *(2 classes: Mago Negro, Sacerdote)*: telepata pelado (`55 HP`, `Def 4`, `Int 23`, `3/6` pts); `+20%` potência em habilidades de Inteligência / `+25%` dano de `Sangramento` e `+15%` no frio do `Pequeno Córrego`.

### Os 6 Jobs de Paródia JRPG (Zero Sobreposição) + 1 Chefão Final
1. `GuerreiroDaLuzDePoste` *(ex-`Guerreiro`)* — **Hero / Warrior of Light:** `_bonusAtaque` via `super.atacar()` + *Corte da Espinha Sagrada* quebra *Pelo Blindado* do alvo e ativa *Arrepiado*.
2. `MagoNegroDeCaldeirao` *(ex-`Mago`)* — **Black Mage / Hexer:** único especialista jogável em *Adoentado* (*Sexta-Feira 13* ignora Defesa) e dreno de Pontos de Garra (*Mau-Olhado*).
3. `NinjaDoTelhado` — **Ninja / Thief:** único com esquiva + crítico (+1 pt Press Turn) + *Emboscada do Telhado* virando `Infantaria ↔ Retaguarda` (respeitando Peso Pesado do Maine Coon).
4. `CavaleiroSombrioDoBeco` — **Dark Knight / Berserker:** único especialista jogável em *Arranhado (Sangramento)* + força escalando até `+55%` com vida perdida + roubo de vida.
5. `SacerdoteDoSache` — **White Mage / Cleric:** único curandeiro/purificador de aliados (`3` sachês por luta) + *Miar Sagrado* com auto-cura e retorno de `1 pt` no 1v1.
6. `FortalezaDeLata` — **Heavy Knight / Paladin na Lixeira:** Tampa de Lata com cargas (absorve 50%, recarregável em `afiarGarras`), **imune a sustos** e único que **causa susto** jogando *Lata Sônica* (ou acha sardinha quando ferido).
7. `GatoChefe` (**Don Bigode, Rei Demônio do Quarteirão**) — Paródia de Final Boss com `165 HP` e 2 fases (desperta Fase 2 aos 50% de vida).

---

## 4. Cenário da Cidade Pequena, Elementos Interativos & Campanha

Cada um dos 5 terrenos da cidade combina regras passivas, perigos ambientais (como sustos de motos/carros — **sempre apenas o susto, nunca atropelamento**) e **Elementos Interativos disputáveis** no turno:

1. **Rua das Casas & Cruzamento:** Susto aleatório de Carros/Motos ao atravessar (evitável com Furtividade ou Tampa de Lata). Itens: **Lixeira da Calçada** + **Mulher que Alimenta Gatos** (de Dia, escala com Inteligência).
2. **Área Gramada & Árvores:** Sombra reforça *Cochilo da Tarde*. Itens: **Subir nas Árvores** (Furtividade) + **Carne no Varal** (disputada — cura + *Arrepiado*!).
3. **Terreno Baldio (Terra & Mato Alto):** Poeira e mato favorecem Furtividade na Retaguarda. Item: **Lixeira Enferrujada**.
4. **Pequeno Córrego:** Gatos odeiam se molhar (Infantaria perde Velocidade; água reduz sangramento e potencializa Inteligência). Item: **Árvores na Margem**.
5. **Quintal da Casa com Cachorro (Chefão Final):** De Dia, o cachorro late na cerca assustando a Infantaria; de Noite, dorme. Itens: **Carne no Varal do Quintal** + **Lixeira do Portão** + confronto contra **Don Bigode** (2 fases).

---

## 5. Modos de Jogo, Relíquias, Sinergia e Multiplayer

- **Mecânicas Transversais do Motor (`ModoBatalha`):**
  - **Linha do Tempo por Velocidade** (*Sora no Kiseki*), afetada por terrenos (ex.: Infantaria `-3` Velocidade no `PequenoCorrego`).
  - **Pulo em Bando:** ataque de apoio automático (`35%` do ataque, `1x` por aliado/rodada) do parceiro vivo na **mesma fileira** quando um aliado acerta Crítico ou Especial ofensivo.
  - **Hora da Ração:** tensão crescente (`+25%` dano cumulativo por rodada a partir da rodada `6` no 1v1 ou `8` em equipe), garantindo lutas sempre rápidas.
  - **Relíquias Passivas (`PetiscoReliquia` — Draft 1 de 3 na Campanha e modo livre em Desafios/Multiplayer):** *Sardinha Excalibur*, *Caixa de Papelão +1*, *Erva-de-Gato Proibida*, *Coleira de Guizo Silencioso*, *Tigela de Ouro da Dona Lurdes* e *Manual de Parkour do Telhado* — gerenciáveis no menu **Formação 2×2 & Artefatos** (`F` / `I`).
  - **6 Combos Duplos Nomeados (`CatalogoCombos`)** sobre *Pulo em Bando* + finisher *Patada Suprema do Quarteirão*.
- **Os 4 Modos Principais + 6 Minigames (100% Offline-First · Dual Web & Windows 11):**
  1. **Duelo de Muro (1v1 — obrigatório no edital):** terreno + Dia/Noite + Cenário, com opção **vs IA**, **2 Jogadores Local**, **Simulação IA vs IA** e **Luta Rápida Aleatória**.
  2. **Campanha Épica — *A Jornada do Herói Felino* (Prólogo + Mapa-Múndi `2560×1440` + 5 Atos + 5 Causos + Epílogo):**
     - Prólogo na Varanda (*Rei Ronrom I*) seguido do recrutamento inicial (`1 → 4` gatos) na **Taverna do Leite Morno** (*Dona Mimi*, com troca livre durante a exploração).
     - Exploração top-down do bairro (`23` POIs, filinha `1→4`, barreiras progressivas, Viagem Rápida em `Tab`), **6 Minigames** gerando `BonusPreLuta` (slot único) e **5 Missões Secundárias (*Causos do Quarteirão*)**, incluindo a **Trégua de Chrono** (poupa a Infantaria aliada na Rodada 2 contra Don Bigode).
     - Draft de Relíquia + **Soneca no Muro** (`50%`) entre atos + **Fuga pra Varanda** em derrota (sem Game Over punitivo).
     - **Epílogo progressivo de Oncinha:** celebra o final feliz do macarrão com sardinha com falas extras conforme os Causos concluídos (`0` / `1–4` / `5/5` *Festa do Portão*) e créditos do elenco real de animais.
  3. **Desafios Táticos — *5 Provas do Beco* (Iniciante → Lendário):**
     - 5 fases curadas liberadas desde o início (*1. Quebra-Lata*, *2. Travessia do Perigo*, *3. Gelo e Sangue*, *4. A Arte da Sabotagem*, *5. O Despertar do Rei Demônio* com Don Bigode Fase 2 de Dia), com **Time Recomendado**, **Meu Esquadrão**, menu de **Formação & Artefatos** e **Rank S / A / B**.
  4. **Multiplayer Local (`CanalLocal` — `ADR-017`):**
     - **PvP Solo (1v1)**, **PvP em Equipe (2×2)**, **Co-op em Equipe (2–4 jogadores)** e **IA vs IA (Táticas)**, presets `Gangue do Beco` e `Corte Don Bigode`, menu de **Formação & Artefatos** por equipe e **Vizinhança Interativa** (opt-in, Rodada 2+, cooldown 2r, limite 3/3). Porta hexagonal `CanalPartida` preservada para adaptador online remoto em `v1.1+`.
  5. **6 Minigames do Bairro (`MinigameBairro`):** *Corrida das Latas*, *Templo do Ferro do Mestre Malhado*, *Vigília da Soneca*, *Rebatida de Beco*, *Serenata do Telhado* (`32s`, 26 notas com síntese vocal felina por 3 formantes) e *Pesca no Córrego de 20 cm*.

---

## 6. Diferencial Assinatura — Sistema de *Perspectiva do Bairro*

Unifica três camadas complementares de mudança de perspectiva (State Pattern + Polimorfismo):

1. **Perspectiva de Horário (`Dia ↔ Noite`):** Alterna a cada **2 rodadas** (ou por eventos).
   - **Tarde de Sol (Dia):** `Cochilo da Tarde` ao sol concede `+8` de cura extra (`+18` na Área Gramada); `SacerdoteDoSache` ganha `+10%` cura; Dona Lurdes está na janela e o cachorro **Chrono** está acordado.
   - **Madrugada (Noite):** Paleta noturna e **Visão Noturna** — `MagoNegroDeCaldeirao`, `NinjaDoTelhado` e `CavaleiroSombrioDoBeco` recebem bônus de crítico/esquiva/poder; Dona Lurdes recolhe-se e **Chrono** dorme.
2. **Perspectiva Tática no Campo (`Inversão de Flanco 180°`):** Habilidades como *Emboscada do Telhado* (`NinjaDoTelhado`) e *Miado do Rei Furioso* na Fase 2 (`GatoChefe`) invertem posições (`Infantaria ↔ Retaguarda`), expondo linhas protegidas (exceto contra a imunidade *Peso Pesado* do Maine Coon).
3. **Perspectiva de Percepção (`Lente Felina ↔ Lente Humana`):** Alternável no HUD a qualquer momento:
   - **Olhar Felino:** Narrativa épica de Jornada do Herói e guerra territorial dos gatos.
   - **Olhar Humano:** Mostra o que um vizinho na janela realmente vê (humor cotidiano), **revela a intenção exata do próximo movimento da IA no PvE** (sabotável!) **ou o Alerta de Ameaças Públicas no PvP**, além do Radar do Bairro (Dia/Noite, próximo latido do **Chrono** e cargas dos Elementos de Cenário).

---

## 7. Planejamento Modular Integrado (Multi-Chat)

Para detalhar narrativa, missões secundárias, minigames, NPCs, retratos, arte de heróis/cenários/mapa, combos, chefe final (Don Bigode), áudio, UI/UX e entrega POO sem perder sincronia entre frentes paralelas, o planejamento operacional está dividido em **15 módulos integrados** a partir do índice central:

- **[Índice Mestre de Planejamento Modular (`docs/planejamento/00-INDICE-MESTRE.md`)](./planejamento/00-INDICE-MESTRE.md)** — Contratos compartilhados, grafo de dependências, escopo `v1.0.0` (incluindo Missões Secundárias e Minigames enxutos) e protocolo padrão de abertura/fechamento de chats especializados.
